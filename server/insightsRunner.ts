/**
 * Génération des insights précalculés (résumés, points clés, pièges du barème)
 * pour les documents officiels, via la configuration IA serveur.
 *
 * - Jamais avec la clé d'un élève : configuration d'environnement uniquement.
 * - Incrémental : un insight dont le hash source est à jour n'est pas régénéré.
 * - Écriture au fil de l'eau (chaque insight est sauvegardé dès qu'il est prêt).
 */

import { DOCS_DIR } from './config';
import {
  discoverProgrammeFiles,
  getInsightTextForDiscoveredFile,
  type DocumentCategory,
} from './rag';
import { resolveServerAIConfig, type ResolvedAIConfig } from './ai/providers';
import { generateUnifiedCompletion } from './ai/completion';
import { classifyProviderError } from './ai/errors';
import {
  ALL_INSIGHT_KINDS,
  computeSourceHash,
  getFreshInsights,
  getInsightKindsForCategory,
  readInsightsFile,
  writeInsight,
  type InsightKind,
} from './insights';
import { INSIGHT_DEFINITIONS, buildInsightUserMessage } from './insightPrompts';

export class InsightsError extends Error {
  code: 'NO_AI_CONFIG' | 'DOC_NOT_FOUND' | 'GENERATION_FAILED' | 'QUOTA_EXHAUSTED';

  constructor(code: InsightsError['code'], message: string) {
    super(message);
    this.name = 'InsightsError';
    this.code = code;
  }
}

export interface InsightsJobState {
  running: boolean;
  phase: 'idle' | 'discovering' | 'reading' | 'generating' | 'completed' | 'error';
  totalDocs: number;
  processedDocs: number;
  skippedDocs: number;
  failedDocs: number;
  generatedCount: number;
  currentDoc: string;
  message: string;
  lastError?: string;
  startedAt?: string;
  finishedAt?: string;
}

export interface GenerateInsightsOptions {
  relativePath?: string;
  kinds?: InsightKind[];
  force?: boolean;
  docsDir?: string;
  env?: NodeJS.ProcessEnv;
  /** Délai entre deux appels IA (ms), pour respecter les quotas. */
  delayMs?: number;
  /** Catégories à traiter en priorité (puis le reste dans l'ordre de découverte). */
  priorityCategories?: DocumentCategory[];
  /** Délai de base (ms) du backoff sur erreurs temporaires (429/5xx/réseau). */
  retryBaseDelayMs?: number;
  /** Nombre maximal de tentatives par insight sur erreur temporaire. */
  maxRetries?: number;
  signal?: AbortSignal;
}

export interface GenerateInsightsResult {
  provider: string;
  model: string;
  totalDocs: number;
  processedDocs: number;
  skippedDocs: number;
  failedDocs: number;
  generatedCount: number;
  durationMs: number;
}

let jobState: InsightsJobState = createIdleState();

function createIdleState(): InsightsJobState {
  return {
    running: false,
    phase: 'idle',
    totalDocs: 0,
    processedDocs: 0,
    skippedDocs: 0,
    failedDocs: 0,
    generatedCount: 0,
    currentDoc: '',
    message: 'Génération des insights prête.',
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeRel(p: string): string {
  return String(p || '').replace(/\\/g, '/').replace(/^docs\/programme\//, '').replace(/^\/+/, '').trim();
}

function stripThinking(text: string): string {
  return String(text || '')
    .replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, '')
    .replace(/^\s*thinking\b[\s\S]*?<\/think>/i, '')
    .trim();
}

export async function generateInsightsForDocs(
  options: GenerateInsightsOptions = {}
): Promise<GenerateInsightsResult> {
  const env = options.env || process.env;
  const config: ResolvedAIConfig | null = resolveServerAIConfig(env);
  if (!config) {
    throw new InsightsError(
      'NO_AI_CONFIG',
      'Aucune configuration IA serveur : définissez AI_PROVIDER et la clé correspondante (ex. GEMINI_API_KEY) ou Ollama (OLLAMA_BASE_URL).'
    );
  }

  const docsDir = options.docsDir || DOCS_DIR;
  const startedAt = new Date().toISOString();
  const startTime = Date.now();
  jobState = {
    ...createIdleState(),
    running: true,
    phase: 'discovering',
    startedAt,
    message: 'Découverte des documents officiels...',
  };

  try {
    const discovered = discoverProgrammeFiles(docsDir);
    const targetRel = options.relativePath ? normalizeRel(options.relativePath) : null;
    let docs = discovered;
    if (targetRel) {
      docs = discovered.filter(
        (d) => normalizeRel(d.relativePath) === targetRel || d.name === options.relativePath
      );
      if (docs.length === 0) {
        throw new InsightsError('DOC_NOT_FOUND', `Document introuvable dans le corpus : ${options.relativePath}`);
      }
    }

    const priorityCategories = (options.priorityCategories || []).filter(Boolean);
    if (priorityCategories.length > 0) {
      const rank = (cat: DocumentCategory) => {
        const idx = priorityCategories.indexOf(cat);
        return idx === -1 ? priorityCategories.length : idx;
      };
      docs = [...docs].sort((a, b) => rank(a.category) - rank(b.category));
    }

    const delayEnv = parseInt(String(env.INSIGHTS_DELAY_MS || ''), 10);
    const delayMs = options.delayMs ?? (Number.isFinite(delayEnv) ? Math.max(0, delayEnv) : 1200);
    const requestedKinds = options.kinds && options.kinds.length > 0
      ? options.kinds.filter((k) => ALL_INSIGHT_KINDS.includes(k))
      : null;

    const maxRetriesRaw = options.maxRetries ?? parseInt(String(env.INSIGHTS_MAX_RETRIES || ''), 10);
    const maxRetries = Number.isFinite(maxRetriesRaw) && maxRetriesRaw > 0 ? Math.min(10, maxRetriesRaw) : 4;
    const retryBaseRaw = options.retryBaseDelayMs ?? parseInt(String(env.INSIGHTS_RETRY_BASE_MS || ''), 10);
    const retryBaseMs = Number.isFinite(retryBaseRaw) && retryBaseRaw >= 0 ? retryBaseRaw : 15_000;

    jobState.totalDocs = docs.length;
    jobState.processedDocs = 0;
    jobState.skippedDocs = 0;
    jobState.failedDocs = 0;
    jobState.generatedCount = 0;

    for (const file of docs) {
      if (options.signal?.aborted) {
        throw new InsightsError('GENERATION_FAILED', 'Génération des insights annulée.');
      }
      const rel = normalizeRel(file.relativePath);
      jobState.currentDoc = rel;
      jobState.phase = 'reading';

      let text = '';
      try {
        text = await getInsightTextForDiscoveredFile(file);
      } catch (err: any) {
        console.warn(`[Insights] Lecture impossible pour ${rel}:`, err?.message || err);
      }

      if (!text || text.trim().length < 50) {
        jobState.skippedDocs++;
        jobState.processedDocs++;
        continue;
      }

      const sourceHash = computeSourceHash(text);
      const allowedKinds = getInsightKindsForCategory(file.category);
      const kinds = requestedKinds
        ? requestedKinds.filter((k) => allowedKinds.includes(k))
        : allowedKinds;
      const fresh = options.force ? null : getFreshInsights(file.absolutePath, sourceHash);
      const missing = kinds.filter((k) => !fresh?.[k]);

      if (missing.length === 0) {
        jobState.skippedDocs++;
        jobState.processedDocs++;
        continue;
      }

      jobState.phase = 'generating';
      let docFailed = false;

      for (const kind of missing) {
        if (options.signal?.aborted) {
          throw new InsightsError('GENERATION_FAILED', 'Génération des insights annulée.');
        }
        let insightDone = false;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
          try {
            const def = INSIGHT_DEFINITIONS[kind];
            const userMessage = buildInsightUserMessage({
              docName: file.name,
              branch: file.branch,
              category: file.category,
              text,
              env,
            });
            const result = await generateUnifiedCompletion(
              config,
              [{ role: 'user', content: userMessage }],
              def.systemPrompt,
              false
            );
            const clean = stripThinking(result.text);
            if (clean.length < 30) {
              throw new Error('Réponse IA vide ou trop courte pour un insight exploitable.');
            }
            writeInsight(file.absolutePath, sourceHash, kind, {
              text: clean,
              generatedAt: new Date().toISOString(),
              model: result.model,
              provider: config.provider,
            });
            jobState.generatedCount++;
            console.log(`[Insights] ${rel} — ${kind} généré (${result.model})`);
            insightDone = true;
            break;
          } catch (err: any) {
            const classified = classifyProviderError(err, config.provider);
            if (classified.isAuthError) {
              throw new InsightsError(
                'GENERATION_FAILED',
                classified.userMessage || 'Clé IA refusée par le fournisseur.'
              );
            }
            if (classified.category === 'QUOTA') {
              throw new InsightsError(
                'QUOTA_EXHAUSTED',
                `${classified.userMessage || 'Quota IA épuisé.'} ` +
                  'Progression sauvegardée : relance « npm run insights » plus tard pour reprendre.'
              );
            }
            const retryable =
              classified.retryable ||
              classified.category === 'RATE_LIMIT' ||
              classified.category === 'UPSTREAM' ||
              classified.category === 'NETWORK';

            if (retryable && attempt < maxRetries) {
              const waitMs = Math.min(180_000, retryBaseMs * Math.pow(2, attempt - 1));
              console.warn(
                `[Insights] ${rel} — ${kind} : ${classified.category || 'erreur temporaire'} (tentative ${attempt}/${maxRetries}), attente ${Math.round(waitMs / 1000)} s…`
              );
              await sleep(waitMs);
              continue;
            }
            if (retryable) {
              throw new InsightsError(
                'QUOTA_EXHAUSTED',
                `Limite ou quota du fournisseur IA atteint (${classified.category || 'temporaire'}). ` +
                  'Progression sauvegardée : relance « npm run insights » plus tard pour reprendre là où tu t’es arrêté.'
              );
            }
            console.warn(`[Insights] Échec ${kind} pour ${rel}:`, err?.message || err);
            docFailed = true;
            break;
          }
        }

        if (insightDone && delayMs > 0) {
          // Jitter léger pour lisser les appels et respecter les limites par minute.
          await sleep(delayMs + Math.floor(Math.random() * Math.min(1000, Math.max(0, delayMs))));
        } else if (!insightDone && delayMs > 0) {
          await sleep(delayMs);
        }
      }

      if (docFailed) jobState.failedDocs++;
      jobState.processedDocs++;
    }

    const durationMs = Date.now() - startTime;
    jobState.running = false;
    jobState.phase = 'completed';
    jobState.currentDoc = '';
    jobState.finishedAt = new Date().toISOString();
    jobState.message = `Insights : ${jobState.generatedCount} généré(s), ${jobState.skippedDocs} document(s) déjà à jour, ${jobState.failedDocs} échec(s).`;

    return {
      provider: config.provider,
      model: config.model,
      totalDocs: docs.length,
      processedDocs: jobState.processedDocs,
      skippedDocs: jobState.skippedDocs,
      failedDocs: jobState.failedDocs,
      generatedCount: jobState.generatedCount,
      durationMs,
    };
  } catch (err: any) {
    jobState.running = false;
    jobState.phase = 'error';
    jobState.lastError = err?.message || String(err);
    jobState.finishedAt = new Date().toISOString();
    jobState.message = `Erreur : ${jobState.lastError}`;
    throw err;
  }
}

export function startInsightsBuild(options: GenerateInsightsOptions = {}): {
  started: boolean;
  alreadyRunning: boolean;
  status: ReturnType<typeof getInsightsStatus>;
} {
  if (jobState.running) {
    return { started: false, alreadyRunning: true, status: getInsightsStatus() };
  }
  void generateInsightsForDocs(options).catch((err) => {
    console.warn('[Insights] Génération en arrière-plan échouée :', err?.message || err);
  });
  return { started: true, alreadyRunning: false, status: getInsightsStatus() };
}

export function getInsightsStatus(options: { env?: NodeJS.ProcessEnv; docsDir?: string } = {}): InsightsJobState & {
  configured: boolean;
  config: { provider: string; model: string } | null;
  docsWithInsights: number;
  insightsByKind: Record<InsightKind, number>;
} {
  const env = options.env || process.env;
  const docsDir = options.docsDir || DOCS_DIR;
  let config: ResolvedAIConfig | null = null;
  try {
    config = resolveServerAIConfig(env);
  } catch {
    config = null;
  }

  const insightsByKind: Record<InsightKind, number> = {
    resume_dense: 0,
    points_cles: 0,
    pieges_bareme: 0,
  };
  let docsWithInsights = 0;
  try {
    for (const file of discoverProgrammeFiles(docsDir)) {
      const sidecar = readInsightsFile(file.absolutePath);
      if (!sidecar) continue;
      let hasAny = false;
      for (const kind of ALL_INSIGHT_KINDS) {
        if (sidecar.insights[kind]) {
          insightsByKind[kind]++;
          hasAny = true;
        }
      }
      if (hasAny) docsWithInsights++;
    }
  } catch {
    /* statut indicatif */
  }

  return {
    ...jobState,
    configured: Boolean(config),
    config: config ? { provider: config.provider, model: config.model } : null,
    docsWithInsights,
    insightsByKind,
  };
}
