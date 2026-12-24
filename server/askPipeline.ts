/**
 * Pipeline « Ask » multi-étapes :
 * 1. un modèle planifie jusqu'à 5 recherches (JSON strict) ;
 * 2. chaque recherche interroge l'index vectoriel (filtre strict PC/SM) puis
 *    un modèle rédige une réponse partielle citée ;
 * 3. un modèle synthétise la réponse finale avec les sources [S1], [S2]…
 */

import type { ResolvedAIConfig } from './ai/providers';
import { generateUnifiedCompletion } from './ai/completion';
import { searchVectorChunks } from './ragVector';
import type { VectorSearchHit } from './vectorStore';
import { isAdaptedChunkInfo, resolveAdaptedExamFilter } from './adaptedExam';
import {
  FINAL_ANSWER_SYSTEM_PROMPT,
  PARTIAL_ANSWER_SYSTEM_PROMPT,
  buildFinalUserMessage,
  buildPartialUserMessage,
  buildStrategySystemPrompt,
} from './askPrompts';

export class AskError extends Error {
  code: 'VECTOR_UNAVAILABLE' | 'NO_SEARCH_TERMS' | 'AI_ERROR';

  constructor(code: AskError['code'], message: string) {
    super(message);
    this.name = 'AskError';
    this.code = code;
  }
}

export interface AskSearch {
  term: string;
  instructions: string;
}

export interface AskSource {
  key: string;
  id: string;
  docRelativePath: string;
  docName: string;
  branch: string;
  category: string;
  kind: string;
  pages: number[];
  exerciseNumber?: number;
  title?: string;
  /** Sujet/corrigé adapté (2PC — aménagements santé). */
  adapte?: boolean;
}

export type AskEvent =
  | { type: 'strategy'; reasoning: string; searches: AskSearch[] }
  | { type: 'answer'; term: string; instructions: string; content: string }
  | { type: 'final_answer'; content: string; sources: AskSource[]; model: string }
  | { type: 'complete' };

export interface AskPipelineOptions {
  question: string;
  branch: 'PC' | 'SM';
  aiConfig: ResolvedAIConfig;
  /** Injectable pour les tests ; par défaut recherche vectorielle réelle. */
  retrieve?: (
    term: string,
    branch: 'PC' | 'SM',
    options?: { adapteFilter?: 'only' | 'exclude' }
  ) => Promise<{ hits: VectorSearchHit[] } | null>;
  onEvent?: (event: AskEvent) => void;
  maxSearches?: number;
  maxHitsPerSearch?: number;
}

export interface AskPipelineResult {
  reasoning: string;
  searches: AskSearch[];
  partialAnswers: { term: string; instructions: string; content: string }[];
  finalAnswer: string;
  sources: AskSource[];
  model: string;
}

const MAX_EXCERPT_CHARS = 1800;

function parseJsonObject(raw: string): any {
  const cleaned = String(raw || '')
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('JSON invalide');
  }
}

function normalizeSearches(parsed: any, maxSearches: number): { reasoning: string; searches: AskSearch[] } {
  const reasoning = typeof parsed?.reasoning === 'string' ? parsed.reasoning.trim() : '';
  const rawSearches = Array.isArray(parsed?.searches) ? parsed.searches : [];
  const searches: AskSearch[] = [];
  for (const item of rawSearches) {
    if (!item || typeof item !== 'object') continue;
    const term = typeof item.term === 'string' ? item.term.trim() : '';
    if (!term) continue;
    const instructions = typeof item.instructions === 'string' ? item.instructions.trim() : '';
    searches.push({ term, instructions });
    if (searches.length >= maxSearches) break;
  }
  return { reasoning, searches };
}

function chunkPages(hit: VectorSearchHit): number[] {
  const c = hit.chunk;
  if (Array.isArray(c.pages) && c.pages.length > 0) return c.pages.filter((p) => typeof p === 'number' && p >= 1);
  if (typeof c.page === 'number' && c.page >= 1) return [c.page];
  return [];
}

function formatExcerpts(hits: VectorSearchHit[], sourceKeyById: Map<string, string>): string {
  return hits
    .map((hit) => {
      const key = sourceKeyById.get(hit.chunk.id) || 'S?';
      const pages = chunkPages(hit);
      const details: string[] = [];
      if (isAdaptedChunkInfo(hit.chunk)) details.push('SUJET ADAPTÉ (2PC — aménagements santé)');
      if (pages.length > 0) details.push(`page(s) ${pages.join(', ')}`);
      if (hit.chunk.exerciseNumber != null) details.push(`exercice ${hit.chunk.exerciseNumber}`);
      if (hit.chunk.title) details.push(hit.chunk.title);
      const text = String(hit.chunk.text || '').trim().slice(0, MAX_EXCERPT_CHARS);
      return `[${key}] Document : ${hit.chunk.docName}${details.length ? ` | ${details.join(' | ')}` : ''}\n${text}`;
    })
    .join('\n\n---\n\n');
}

async function defaultRetrieve(
  term: string,
  branch: 'PC' | 'SM',
  options?: { adapteFilter?: 'only' | 'exclude' }
): Promise<{ hits: VectorSearchHit[] } | null> {
  const res = await searchVectorChunks(term, branch, {
    useVector: true,
    candidateK: 8,
    adapteFilter: options?.adapteFilter,
  });
  return res ? { hits: res.hits } : null;
}

export async function runAskPipeline(options: AskPipelineOptions): Promise<AskPipelineResult> {
  const question = String(options.question || '').trim();
  const branch = options.branch;
  const maxSearches = Math.max(1, Math.min(5, options.maxSearches ?? 5));
  const maxHits = Math.max(1, Math.min(10, options.maxHitsPerSearch ?? 6));
  const retrieve = options.retrieve || defaultRetrieve;
  const emit = (event: AskEvent) => {
    try {
      options.onEvent?.(event);
    } catch {
      /* l'échec d'écriture SSE ne doit pas interrompre le pipeline */
    }
  };

  // Étape 1 — stratégie de recherche
  const strategyResult = await generateUnifiedCompletion(
    options.aiConfig,
    [{ role: 'user', content: question }],
    buildStrategySystemPrompt(branch),
    true
  );
  let parsedStrategy: any;
  try {
    parsedStrategy = parseJsonObject(strategyResult.text);
  } catch {
    throw new AskError(
      'NO_SEARCH_TERMS',
      'Le modèle n’a pas renvoyé de stratégie de recherche exploitable (JSON invalide). Reformule ta question ou change de modèle dans « Choisir Moteur IA ».'
    );
  }
  const { reasoning, searches } = normalizeSearches(parsedStrategy, maxSearches);
  if (searches.length === 0) {
    throw new AskError(
      'NO_SEARCH_TERMS',
      'Le modèle n’a proposé aucun terme de recherche pour cette question. Reformule-la ou change de modèle dans « Choisir Moteur IA ».'
    );
  }
  emit({ type: 'strategy', reasoning, searches });

  // Étape 2 — récupération vectorielle + réponses partielles (séquentiel, respecte les quotas)
  const sources: AskSource[] = [];
  const sourceKeyById = new Map<string, string>();
  const partialAnswers: { term: string; instructions: string; content: string }[] = [];
  let lastModel = strategyResult.model;
  // Détecté sur la question d'origine (et non sur les termes reformulés par le modèle)
  // pour ne jamais mélanger sujets standard et sujets adaptés.
  const adapteFilter = resolveAdaptedExamFilter(question);

  for (const search of searches) {
    const retrieved = await retrieve(search.term, branch, { adapteFilter });
    if (!retrieved) {
      throw new AskError(
        'VECTOR_UNAVAILABLE',
        "Recherche transversale indisponible : configuration d'embedding ou index vectoriel manquant. Configure EMBEDDING_PROVIDER/EMBEDDING_MODEL puis lance « npm run rag:index »."
      );
    }

    const hits = (retrieved.hits || [])
      .filter((h) => h && h.chunk && (h.chunk.branch === branch || h.chunk.branch === 'ALL'))
      .slice(0, maxHits);

    for (const hit of hits) {
      const chunk = hit.chunk;
      if (sourceKeyById.has(chunk.id)) continue;
      const key = `S${sources.length + 1}`;
      sourceKeyById.set(chunk.id, key);
      sources.push({
        key,
        id: chunk.id,
        docRelativePath: chunk.docRelativePath,
        docName: chunk.docName,
        branch: chunk.branch,
        category: chunk.category,
        kind: chunk.kind,
        pages: chunkPages(hit),
        ...(chunk.exerciseNumber != null ? { exerciseNumber: chunk.exerciseNumber } : {}),
        ...(chunk.title ? { title: chunk.title } : {}),
        ...(isAdaptedChunkInfo(chunk) ? { adapte: true } : {}),
      });
    }

    if (hits.length === 0) {
      const content = "Aucun extrait officiel pertinent n'a été trouvé pour cette recherche.";
      partialAnswers.push({ term: search.term, instructions: search.instructions, content });
      emit({ type: 'answer', term: search.term, instructions: search.instructions, content });
      continue;
    }

    const excerpts = formatExcerpts(hits, sourceKeyById);
    const partialUser = buildPartialUserMessage({
      question,
      term: search.term,
      instructions: search.instructions,
      excerpts,
    });
    // Les erreurs fournisseur remontent telles quelles : la route les classifie
    // (message clair, clé invalide, quota…).
    const partialResult = await generateUnifiedCompletion(
      options.aiConfig,
      [{ role: 'user', content: partialUser }],
      PARTIAL_ANSWER_SYSTEM_PROMPT,
      false
    );
    const partialContent = String(partialResult.text || '').trim();
    if (!partialContent) {
      throw new AskError('AI_ERROR', 'Le modèle a renvoyé une réponse partielle vide.');
    }
    lastModel = partialResult.model || lastModel;
    partialAnswers.push({ term: search.term, instructions: search.instructions, content: partialContent });
    emit({ type: 'answer', term: search.term, instructions: search.instructions, content: partialContent });
  }

  // Aucun extrait trouvé dans tout le corpus officiel : réponse honnête sans appel IA supplémentaire.
  if (sources.length === 0) {
    const finalAnswer =
      "Aucun extrait des documents officiels du programme ne correspond à cette question. " +
      'Essaie de préciser le chapitre (ex. « dipôle RC », « RLC forcé », « décroissance radioactive ») ou de reformuler ta question.';
    emit({ type: 'final_answer', content: finalAnswer, sources: [], model: lastModel });
    emit({ type: 'complete' });
    return {
      reasoning,
      searches,
      partialAnswers,
      finalAnswer,
      sources: [],
      model: lastModel,
    };
  }

  // Étape 3 — réponse finale citée
  const finalUser = buildFinalUserMessage({
    question,
    reasoning,
    searches,
    partialAnswers: partialAnswers.map((a) => ({ term: a.term, content: a.content })),
    sources: sources.map((s) => ({
      key: s.key,
      docName: s.docName,
      pages: s.pages,
      exerciseNumber: s.exerciseNumber,
      title: s.title,
      ...(s.adapte ? { adapte: true } : {}),
    })),
  });
  const finalResult = await generateUnifiedCompletion(
    options.aiConfig,
    [{ role: 'user', content: finalUser }],
    FINAL_ANSWER_SYSTEM_PROMPT,
    false
  );
  const finalAnswer = String(finalResult.text || '').trim();
  if (!finalAnswer) {
    throw new AskError('AI_ERROR', 'Le modèle a renvoyé une réponse finale vide.');
  }
  lastModel = finalResult.model || lastModel;
  emit({ type: 'final_answer', content: finalAnswer, sources, model: lastModel });
  emit({ type: 'complete' });

  return {
    reasoning,
    searches,
    partialAnswers,
    finalAnswer,
    sources,
    model: lastModel,
  };
}
