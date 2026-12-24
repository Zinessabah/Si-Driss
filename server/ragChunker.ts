/**
 * Découpage du corpus officiel en chunks pour le RAG vectoriel.
 *
 * Le corpus Si Driss est déjà structuré (examens/séries : un fichier .md par
 * exercice + manifeste JSON ; cours/cadres PDF : texte extrait avec marqueurs
 * de page et bloc de transcription visuelle). On s'appuie sur cette structure
 * plutôt que sur un découpage fixe en tokens :
 * - 1 chunk par exercice (sous-découpé si trop long, jamais au milieu d'une formule) ;
 * - cours/cadres découpés par page puis par unités (paragraphes/phrases) avec
 *   recouvrement, en préservant les délimiteurs mathématiques ;
 * - figures décodées isolées dans des chunks dédiés.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { DiscoveredFile, DocumentBranch, DocumentCategory } from './rag';
import { splitPdfIntoPages } from './pdfPaging';
import { SCIENTIFIC_VISION_MARKER } from './visionExtractor';
import { isAdaptedDocumentInfo } from './adaptedExam';

export const RAG_CHUNKER_VERSION = 2;

/** Taille cible d'un chunk en caractères (~400-500 tokens en français). */
export const MAX_CHUNK_CHARS = 1800;
/** Recouvrement entre chunks consécutifs (~15 %). */
export const CHUNK_OVERLAP_CHARS = 270;
/** En deçà, un fragment est considéré comme du bruit. */
export const MIN_CHUNK_CHARS = 40;

export type RagChunkKind = 'exercise' | 'text' | 'figure';

export interface RagChunk {
  id: string;
  docRelativePath: string;
  docName: string;
  branch: DocumentBranch;
  category: DocumentCategory;
  kind: RagChunkKind;
  /** Page principale du chunk si unique, sinon null. */
  page: number | null;
  /** Toutes les pages couvertes par le chunk. */
  pages: number[];
  exerciseNumber?: number;
  title?: string;
  /** Document adapté (2PC — aménagements santé). */
  adapte?: boolean;
  text: string;
  /** Texte enrichi (préfixe contextuel) réellement envoyé à l'embedding. */
  embedText: string;
  charCount: number;
}

export interface ChunkedDocument {
  relativePath: string;
  name: string;
  branch: DocumentBranch;
  category: DocumentCategory;
  sourceHash: string;
  chunks: RagChunk[];
}

function sha256(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function cleanForChunk(raw: string): string {
  return String(raw || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function stripFrontmatter(md: string): string {
  return md.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trim();
}

/**
 * Découpe un texte en unités (paragraphes, lignes, phrases) sans jamais couper
 * à l'intérieur d'un délimiteur mathématique `$...$`, `$$...$$`, `\(...\)`,
 * `\[...\]` ou d'un environnement `\begin{...}...\end{...}`.
 */
export function splitTextIntoUnits(text: string): string[] {
  const src = String(text || '').replace(/\r\n?/g, '\n');
  const units: string[] = [];
  let start = 0;
  let inInlineDollar = false;
  let inDisplayDollar = false;
  let inParenMath = false;
  let inBracketMath = false;
  let envDepth = 0;

  const flush = (end: number) => {
    if (end <= start) return;
    const piece = src.slice(start, end);
    if (piece.trim()) units.push(piece);
    start = end;
  };

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];

    if (ch === '\\') {
      // Délimiteurs \( \) \[ \] et environnements \begin{...} / \end{...}
      if (next === '(' && !inParenMath && !inInlineDollar && !inDisplayDollar) {
        inParenMath = true;
        i++;
        continue;
      }
      if (next === ')' && inParenMath) {
        inParenMath = false;
        i++;
        continue;
      }
      if (next === '[' && !inBracketMath && !inInlineDollar && !inDisplayDollar) {
        inBracketMath = true;
        i++;
        continue;
      }
      if (next === ']' && inBracketMath) {
        inBracketMath = false;
        i++;
        continue;
      }
      if (src.startsWith('\\begin{', i)) envDepth++;
      else if (src.startsWith('\\end{', i)) envDepth = Math.max(0, envDepth - 1);
      // Sauter le caractère échappé (ex. \$ ne doit pas ouvrir de mode math).
      i++;
      continue;
    }

    if (ch === '$') {
      if (next === '$') {
        inDisplayDollar = !inDisplayDollar;
        i++;
      } else if (!inDisplayDollar && !inParenMath && !inBracketMath) {
        inInlineDollar = !inInlineDollar;
      }
      continue;
    }

    const mathOpen = inInlineDollar || inDisplayDollar || inParenMath || inBracketMath || envDepth > 0;
    if (mathOpen) continue;

    // Frontières autorisées hors mode mathématique
    if (ch === '\n') {
      if (next === '\n') {
        // Paragraphe
        let end = i + 2;
        while (end < src.length && src[end] === '\n') end++;
        flush(end);
        i = end - 1;
      } else {
        flush(i + 1);
      }
      continue;
    }

    // Fin de phrase : « . », « ! », « ? » suivi d'un espace (pas les décimales)
    if ((ch === '.' || ch === '!' || ch === '?') && /\s/.test(next || '')) {
      const prev = src[i - 1];
      const isDecimalDot = ch === '.' && /\d/.test(prev || '');
      if (!isDecimalDot) flush(i + 1);
    }
  }

  flush(src.length);
  return units;
}

function pickOverlapUnits(units: string[], maxChars: number): string[] {
  if (maxChars <= 0) return [];
  const picked: string[] = [];
  let total = 0;
  for (let i = units.length - 1; i >= 0; i--) {
    const len = units[i].length;
    if (len > maxChars) break;
    if (total + len > maxChars) break;
    picked.unshift(units[i]);
    total += len;
  }
  return picked;
}

/**
 * Découpe un texte en chunks d'au plus `maxChars` caractères, avec recouvrement
 * par unités complètes (aucune coupure dans une formule).
 */
export function splitTextIntoChunks(
  text: string,
  options: { maxChars?: number; overlapChars?: number; minChars?: number } = {}
): string[] {
  const maxChars = Math.max(200, options.maxChars ?? MAX_CHUNK_CHARS);
  const overlapChars = Math.max(0, Math.min(options.overlapChars ?? CHUNK_OVERLAP_CHARS, maxChars - 100));
  const minChars = options.minChars ?? MIN_CHUNK_CHARS;

  const cleaned = cleanForChunk(text);
  if (!cleaned) return [];
  if (cleaned.length <= maxChars) return [cleaned];

  const units = splitTextIntoUnits(cleaned);
  const chunks: string[] = [];
  let currentUnits: string[] = [];
  let currentLen = 0;

  const flushChunk = () => {
    if (currentUnits.length === 0) return;
    const textChunk = currentUnits.join('').trim();
    if (textChunk) chunks.push(textChunk);
  };

  for (const rawUnit of units) {
    const unit = rawUnit;
    if (!unit.trim()) continue;

    // Unité démesurée (ex. bloc de formules ou environnement LaTeX géant) :
    // on la conserve intacte dans son propre chunk plutôt que de risquer une
    // coupure au milieu d'une formule ou d'un environnement.
    if (unit.length > maxChars) {
      flushChunk();
      currentUnits = [];
      currentLen = 0;
      chunks.push(unit.trim());
      continue;
    }

    if (currentUnits.length > 0 && currentLen + unit.length > maxChars) {
      flushChunk();
      const overlap = pickOverlapUnits(currentUnits, overlapChars);
      currentUnits = overlap;
      currentLen = overlap.reduce((acc, u) => acc + u.length, 0);
    }
    currentUnits.push(unit);
    currentLen += unit.length;
  }
  flushChunk();

  // Fusionne un dernier chunk minuscule dans le précédent si ça reste raisonnable.
  if (chunks.length > 1 && chunks[chunks.length - 1].length < minChars) {
    const tail = chunks.pop()!;
    const prev = chunks[chunks.length - 1];
    if (prev.length + tail.length <= maxChars * 1.25) {
      chunks[chunks.length - 1] = `${prev}\n${tail}`.trim();
    } else {
      chunks.push(tail);
    }
  }

  return chunks.filter((c) => c.trim().length > 0);
}

function describeDocument(doc: {
  name: string;
  branch: DocumentBranch;
  category: DocumentCategory;
  adapte?: boolean;
}): string {
  const branchLabel = doc.branch === 'ALL' ? 'PC/SM (commun)' : doc.branch;
  const categoryLabels: Record<DocumentCategory, string> = {
    examens: 'examen national',
    series: "série d'exercices",
    corriges: 'corrigé',
    cours: 'cours',
    cadres: 'cadre de référence',
    autre: 'document',
  };
  const adaptedLabel =
    doc.adapte
      ? doc.category === 'corriges'
        ? 'corrigé ADAPTÉ (2PC — élèves avec difficultés de santé / aménagements)'
        : 'examen national ADAPTÉ (sujet adapté 2PC — élèves avec difficultés de santé / aménagements)'
      : categoryLabels[doc.category] || 'document';
  return `Document officiel 2BAC ${branchLabel} — ${adaptedLabel} : ${doc.name}`;
}

export function buildEmbeddingText(params: {
  docName: string;
  branch: DocumentBranch;
  category: DocumentCategory;
  text: string;
  title?: string;
  exerciseNumber?: number;
  pages?: number[];
  adapte?: boolean;
}): string {
  const descriptor = describeDocument({
    name: params.docName,
    branch: params.branch,
    category: params.category,
    adapte: params.adapte,
  });
  const parts = [descriptor];
  if (params.exerciseNumber != null) {
    parts.push(`Exercice ${params.exerciseNumber}${params.title ? ` : ${params.title}` : ''}`);
  } else if (params.title) {
    parts.push(params.title);
  }
  if (params.pages && params.pages.length > 0) {
    parts.push(`page(s) ${params.pages.join(', ')}`);
  }
  return `${parts.join(' — ')}\n${params.text}`;
}

function uniqueSortedPages(pages: (number | undefined | null)[]): number[] {
  return [...new Set(pages.filter((p): p is number => typeof p === 'number' && p >= 1))].sort((a, b) => a - b);
}

function pageFromVisionBlock(block: string): number | null {
  const m = block.match(/^--\s*(\d+)\s+of\s+\d+\s*--$/m);
  if (!m) return null;
  const page = parseInt(m[1], 10);
  return Number.isFinite(page) && page >= 1 ? page : null;
}

function extractFigureTitle(block: string): string | undefined {
  const m = block.match(/---\s*\[FIGURE[^:\]]*:\s*([^\]]+)\]/i);
  return m ? m[1].trim().slice(0, 160) : undefined;
}

/** Découpe la zone de transcription visuelle en chunks « figure ». */
function buildFigureChunks(
  doc: DiscoveredFile,
  visionContent: string
): RagChunk[] {
  const chunks: RagChunk[] = [];
  if (!visionContent || !visionContent.trim()) return chunks;

  const lines = visionContent.replace(/\r\n?/g, '\n').split('\n');
  const blocks: string[] = [];
  let current: string[] = [];
  const isFigureStart = (line: string) => /^---\s*\[FIGURE/i.test(line.trim());

  for (const line of lines) {
    if (/^={10,}\s*$/.test(line.trim())) continue;
    if (isFigureStart(line)) {
      if (current.join('\n').trim()) blocks.push(current.join('\n'));
      current = [line];
    } else if (current.length > 0) {
      current.push(line);
    }
  }
  if (current.join('\n').trim()) blocks.push(current.join('\n'));

  // Si aucun bloc « FIGURE » n'a été détecté mais qu'il reste du texte utile,
  // on le découpe comme du texte normal pour ne rien perdre.
  if (blocks.length === 0) {
    const fallback = splitTextIntoChunks(visionContent, { maxChars: MAX_CHUNK_CHARS });
    fallback.forEach((text, idx) => {
      chunks.push(makeChunk(doc, {
        kind: 'figure',
        page: null,
        pages: [],
        text,
        index: idx,
      }));
    });
    return chunks;
  }

  let idx = 0;
  for (const rawBlock of blocks) {
    const block = cleanForChunk(rawBlock.replace(/^--\s*\d+\s+of\s+\d+\s*--$/gm, '').trim());
    if (block.length < MIN_CHUNK_CHARS) continue;
    const page = pageFromVisionBlock(rawBlock);
    const title = extractFigureTitle(block);
    const pieces = splitTextIntoChunks(block, { maxChars: MAX_CHUNK_CHARS });
    for (const text of pieces) {
      chunks.push(makeChunk(doc, {
        kind: 'figure',
        page,
        pages: page ? [page] : [],
        title,
        text,
        index: idx++,
      }));
    }
  }
  return chunks;
}

function makeChunk(
  doc: DiscoveredFile,
  params: {
    kind: RagChunkKind;
    page: number | null;
    pages: number[];
    exerciseNumber?: number;
    title?: string;
    text: string;
    index: number;
  }
): RagChunk {
  const pages = uniqueSortedPages(params.pages);
  const adapte = isAdaptedDocumentInfo({
    name: doc.name,
    relativePath: doc.relativePath,
    id: doc.structured?.id,
    titre: doc.structured?.titre,
    adapte: doc.structured?.adapte,
  });
  const baseId = `${doc.relativePath}#${params.kind}`;
  const scope = params.exerciseNumber != null
    ? `ex${params.exerciseNumber}`
    : params.page != null
    ? `p${params.page}`
    : 'sec';
  return {
    id: `${baseId}-${scope}-${params.index}`,
    docRelativePath: doc.relativePath.replace(/\\/g, '/'),
    docName: doc.name,
    branch: doc.branch,
    category: doc.category,
    kind: params.kind,
    page: params.page,
    pages,
    ...(params.exerciseNumber != null ? { exerciseNumber: params.exerciseNumber } : {}),
    ...(params.title ? { title: params.title } : {}),
    ...(adapte ? { adapte: true } : {}),
    text: params.text,
    embedText: buildEmbeddingText({
      docName: doc.name,
      branch: doc.branch,
      category: doc.category,
      text: params.text,
      title: params.title,
      exerciseNumber: params.exerciseNumber,
      pages,
      adapte,
    }),
    charCount: params.text.length,
  };
}

function chunkStructuredDocument(doc: DiscoveredFile): ChunkedDocument {
  const manifest = doc.structured!;
  const dir = path.dirname(doc.absolutePath);
  const chunks: RagChunk[] = [];
  const hashParts: string[] = [JSON.stringify(manifest)];

  for (const ex of manifest.exercices || []) {
    let content = '';
    try {
      content = stripFrontmatter(fs.readFileSync(path.join(dir, ex.fichier), 'utf-8'));
    } catch {
      continue;
    }
    hashParts.push(`${ex.fichier}:${content}`);
    const cleaned = cleanForChunk(content);
    if (!cleaned) continue;
    const title = (ex.titre || `Exercice ${ex.numero}`).trim();
    const pages = uniqueSortedPages(ex.pages || []);
    const pieces = splitTextIntoChunks(cleaned, { maxChars: MAX_CHUNK_CHARS });
    pieces.forEach((piece, idx) => {
      const text = idx === 0 ? `${title}\n\n${piece}` : `${title} (suite)\n\n${piece}`;
      chunks.push(makeChunk(doc, {
        kind: 'exercise',
        page: pages.length === 1 ? pages[0] : null,
        pages,
        exerciseNumber: ex.numero,
        title,
        text,
        index: idx,
      }));
    });
  }

  return {
    relativePath: doc.relativePath.replace(/\\/g, '/'),
    name: doc.name,
    branch: doc.branch,
    category: doc.category,
    sourceHash: sha256(hashParts.join('\n')),
    chunks,
  };
}

function chunkLooseContent(doc: DiscoveredFile, rawContent: string): ChunkedDocument {
  const raw = String(rawContent || '');
  const cleanedRaw = raw.replace(/\r\n?/g, '\n');
  let bodyOnly = cleanedRaw;
  let visionContent = '';

  const markerIdx = cleanedRaw.indexOf(SCIENTIFIC_VISION_MARKER);
  if (markerIdx !== -1) {
    bodyOnly = cleanedRaw.slice(0, markerIdx);
    visionContent = cleanedRaw.slice(markerIdx + SCIENTIFIC_VISION_MARKER.length);
  }

  const chunks: RagChunk[] = [];

  // Corps : découpage par pages quand les marqueurs `-- N of M --` existent.
  const { pages } = splitPdfIntoPages(bodyOnly, (s) => s.toLowerCase());
  let textIndex = 0;
  for (const pageSlice of pages) {
    const pageText = cleanForChunk(pageSlice.text);
    if (!pageText) continue;
    const pieces = splitTextIntoChunks(pageText, { maxChars: MAX_CHUNK_CHARS });
    for (const piece of pieces) {
      if (piece.length < MIN_CHUNK_CHARS && pages.length > 1) continue;
      chunks.push(makeChunk(doc, {
        kind: 'text',
        page: pageSlice.page,
        pages: [pageSlice.page],
        text: piece,
        index: textIndex++,
      }));
    }
  }

  if (visionContent.trim()) {
    chunks.push(...buildFigureChunks(doc, visionContent));
  }

  return {
    relativePath: doc.relativePath.replace(/\\/g, '/'),
    name: doc.name,
    branch: doc.branch,
    category: doc.category,
    sourceHash: sha256(cleanedRaw),
    chunks,
  };
}

/**
 * Produit les chunks d'un document officiel découvert.
 * `content` peut être fourni (ex. texte extrait frais d'un PDF) ; sinon le
 * sidecar `.extracted.txt` ou le fichier texte est lu depuis le disque.
 */
export function chunkDocumentFile(doc: DiscoveredFile, content?: string): ChunkedDocument | null {
  if (doc.structured) {
    return chunkStructuredDocument(doc);
  }

  let raw = content;
  if (raw == null) {
    const isPdf = doc.name.toLowerCase().endsWith('.pdf');
    const target = isPdf ? `${doc.absolutePath}.extracted.txt` : doc.absolutePath;
    try {
      if (!fs.existsSync(target)) return null;
      raw = fs.readFileSync(target, 'utf-8');
    } catch {
      return null;
    }
  }
  if (!String(raw).trim()) return null;
  return chunkLooseContent(doc, raw);
}
