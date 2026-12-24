/**
 * Stockage de l'index vectoriel du RAG officiel.
 *
 * Corpus visé : ~3,3 Mo de texte, quelques milliers de chunks. Aucune base
 * vectorielle externe n'est nécessaire : un manifeste JSON + un fichier binaire
 * Float32Array (vecteurs normalisés, ordre ligne-major) suffisent, avec une
 * recherche par similarité cosinus en force brute (quelques millisecondes).
 */

import fs from 'fs';
import path from 'path';
import { ROOT_DIR } from './config';
import type { DocumentBranch, DocumentCategory } from './rag';
import type { RagChunkKind } from './ragChunker';
import { RAG_CHUNKER_VERSION } from './ragChunker';
import type { EmbeddingConfig } from './embeddings';

export const VECTOR_INDEX_VERSION = 1;
export const MANIFEST_FILE = 'manifest.json';
export const VECTORS_FILE = 'vectors.bin';

export class VectorIndexError extends Error {
  code: 'DIMENSION_MISMATCH' | 'INVALID_INDEX' | 'NOT_FOUND';

  constructor(code: VectorIndexError['code'], message: string) {
    super(message);
    this.name = 'VectorIndexError';
    this.code = code;
  }
}

export interface StoredChunk {
  id: string;
  docRelativePath: string;
  docName: string;
  branch: DocumentBranch;
  category: DocumentCategory;
  kind: RagChunkKind;
  page: number | null;
  pages: number[];
  exerciseNumber?: number;
  title?: string;
  /** Sujet/corrigé adapté (2PC — aménagements santé). */
  adapte?: boolean;
  text: string;
  charCount: number;
  /** Ligne dans vectors.bin. */
  row: number;
}

export interface StoredDocument {
  sourceHash: string;
  chunks: StoredChunk[];
}

export interface VectorIndexManifest {
  version: number;
  chunkerVersion: number;
  provider: string;
  model: string;
  dim: number;
  builtAt: string;
  docs: Record<string, StoredDocument>;
}

export interface LoadedVectorIndex {
  manifest: VectorIndexManifest;
  vectors: Float32Array;
  rowCount: number;
}

export interface VectorSearchOptions {
  /** Filière de l'élève : les chunks de l'autre filière sont toujours exclus. */
  branch: 'PC' | 'SM';
  topK?: number;
  minScore?: number;
  categories?: DocumentCategory[];
  excludeCategories?: DocumentCategory[];
  kinds?: RagChunkKind[];
  /** 'only' = uniquement les sujets/corrigés adaptés ; 'exclude' = jamais les adaptés. */
  adapteFilter?: 'only' | 'exclude';
}

export interface VectorSearchHit {
  chunk: StoredChunk;
  score: number;
}

export function getDefaultIndexDir(): string {
  const custom = String(process.env.RAG_INDEX_DIR || '').trim();
  return custom ? path.resolve(custom) : path.join(ROOT_DIR, 'data', 'embeddings');
}

export function normalizeVector(input: ArrayLike<number>): Float32Array {
  const vec = input instanceof Float32Array ? input : Float32Array.from(input);
  let sumSquares = 0;
  for (let i = 0; i < vec.length; i++) {
    const v = vec[i];
    sumSquares += v * v;
  }
  const norm = Math.sqrt(sumSquares);
  const out = new Float32Array(vec.length);
  if (norm > 0 && Number.isFinite(norm)) {
    for (let i = 0; i < vec.length; i++) out[i] = vec[i] / norm;
  }
  return out;
}

export function flattenIndex(manifest: VectorIndexManifest, vectors: Float32Array): StoredChunk[] {
  const chunks: StoredChunk[] = [];
  for (const rel of Object.keys(manifest.docs).sort()) {
    chunks.push(...manifest.docs[rel].chunks);
  }
  return chunks.sort((a, b) => a.row - b.row);
}

export function writeIndex(
  manifest: VectorIndexManifest,
  vectors: Float32Array,
  indexDir: string = getDefaultIndexDir()
): void {
  fs.mkdirSync(indexDir, { recursive: true });

  const expectedLength = countRows(manifest) * manifest.dim;
  if (vectors.length !== expectedLength) {
    throw new VectorIndexError(
      'INVALID_INDEX',
      `Taille des vecteurs incohérente : ${vectors.length} valeurs pour ${countRows(manifest)} lignes × ${manifest.dim} dimensions.`
    );
  }

  const vectorsPath = path.join(indexDir, VECTORS_FILE);
  const manifestPath = path.join(indexDir, MANIFEST_FILE);
  const vectorsTmp = `${vectorsPath}.tmp-${process.pid}-${Date.now()}`;
  const manifestTmp = `${manifestPath}.tmp-${process.pid}-${Date.now()}`;

  // Les vecteurs d'abord, le manifeste ensuite : un lecteur ne voit jamais un
  // manifeste pointant vers un fichier de vecteurs incomplet.
  fs.writeFileSync(vectorsTmp, Buffer.from(vectors.buffer, vectors.byteOffset, vectors.byteLength));
  fs.renameSync(vectorsTmp, vectorsPath);
  fs.writeFileSync(manifestTmp, JSON.stringify(manifest), 'utf-8');
  fs.renameSync(manifestTmp, manifestPath);
  invalidateIndexCache(indexDir);
}

function countRows(manifest: VectorIndexManifest): number {
  let maxRow = -1;
  for (const doc of Object.values(manifest.docs || {})) {
    for (const chunk of doc.chunks || []) {
      if (chunk.row > maxRow) maxRow = chunk.row;
    }
  }
  return maxRow + 1;
}

export function readManifest(indexDir: string = getDefaultIndexDir()): VectorIndexManifest | null {
  try {
    const manifestPath = path.join(indexDir, MANIFEST_FILE);
    if (!fs.existsSync(manifestPath)) return null;
    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    if (!parsed || typeof parsed !== 'object' || typeof parsed.dim !== 'number' || typeof parsed.docs !== 'object') {
      return null;
    }
    return parsed as VectorIndexManifest;
  } catch {
    return null;
  }
}

export function loadIndex(indexDir: string = getDefaultIndexDir()): LoadedVectorIndex | null {
  try {
    const manifest = readManifest(indexDir);
    if (!manifest) return null;
    const vectorsPath = path.join(indexDir, VECTORS_FILE);
    if (!fs.existsSync(vectorsPath)) return null;
    const buf = fs.readFileSync(vectorsPath);
    if (buf.byteLength % 4 !== 0) return null;
    const expectedRows = countRows(manifest);
    if (buf.byteLength !== expectedRows * manifest.dim * 4) return null;
    // Copie dans un Float32Array aligné.
    const vectors = new Float32Array(expectedRows * manifest.dim);
    const view = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
    vectors.set(view);
    return { manifest, vectors, rowCount: expectedRows };
  } catch (err) {
    console.warn('[VectorStore] Index illisible :', (err as any)?.message || err);
    return null;
  }
}

let cachedIndex: { key: string; index: LoadedVectorIndex } | null = null;

function fileSignature(indexDir: string): string {
  try {
    const m = fs.statSync(path.join(indexDir, MANIFEST_FILE));
    const v = fs.statSync(path.join(indexDir, VECTORS_FILE));
    return `${path.resolve(indexDir)}|${m.mtimeMs}|${m.size}|${v.mtimeMs}|${v.size}`;
  } catch {
    return '';
  }
}

/** Charge l'index avec un cache invalidé dès que les fichiers changent. */
export function getLoadedIndex(indexDir: string = getDefaultIndexDir()): LoadedVectorIndex | null {
  const key = fileSignature(indexDir);
  if (!key) {
    cachedIndex = null;
    return null;
  }
  if (cachedIndex && cachedIndex.key === key) {
    return cachedIndex.index;
  }
  const index = loadIndex(indexDir);
  cachedIndex = index ? { key, index } : null;
  return index;
}

export function invalidateIndexCache(_indexDir?: string): void {
  cachedIndex = null;
}

/** Vérifie que l'index correspond au fournisseur/modèle d'embedding courant. */
export function checkIndexCompatibility(
  manifest: VectorIndexManifest,
  config: Pick<EmbeddingConfig, 'provider' | 'model'>,
  dimension?: number
): { compatible: boolean; reason?: string } {
  if (manifest.version !== VECTOR_INDEX_VERSION) {
    return { compatible: false, reason: `Version d'index obsolète (${manifest.version} ≠ ${VECTOR_INDEX_VERSION}).` };
  }
  if (manifest.chunkerVersion !== RAG_CHUNKER_VERSION) {
    return {
      compatible: false,
      reason: `Découpage obsolète (${manifest.chunkerVersion} ≠ ${RAG_CHUNKER_VERSION}).`,
    };
  }
  if (manifest.provider !== config.provider || manifest.model !== config.model) {
    return {
      compatible: false,
      reason: `Index construit avec ${manifest.provider}/${manifest.model}, configuration actuelle ${config.provider}/${config.model}.`,
    };
  }
  if (dimension != null && manifest.dim !== dimension) {
    return {
      compatible: false,
      reason: `Dimension d'embedding incompatible (index ${manifest.dim}, requête ${dimension}).`,
    };
  }
  return { compatible: true };
}

/**
 * Recherche les chunks les plus proches d'une requête.
 * Filtre de filière appliqué AVANT le scoring : un document SM ne peut jamais
 * être retourné pour un élève PC (et inversement), sauf documents partagés ALL
 * (cours/séries COMMUN uniquement — les examens ne sont jamais ALL).
 */
export function searchVectorIndex(
  index: LoadedVectorIndex,
  queryVector: ArrayLike<number>,
  options: VectorSearchOptions
): VectorSearchHit[] {
  const { manifest, vectors } = index;
  if (queryVector.length !== manifest.dim) {
    throw new VectorIndexError(
      'DIMENSION_MISMATCH',
      `Dimension de requête incompatible : index ${manifest.dim}, requête ${queryVector.length}.`
    );
  }
  const q = normalizeVector(queryVector);
  const dim = manifest.dim;
  const topK = Math.max(1, options.topK ?? 6);
  const minScore = options.minScore ?? 0;
  const allowedBranches = new Set<DocumentBranch>([options.branch, 'ALL']);
  const categories = options.categories ? new Set(options.categories) : null;
  const excludeCategories = options.excludeCategories ? new Set(options.excludeCategories) : null;
  const kinds = options.kinds ? new Set(options.kinds) : null;

  const hits: VectorSearchHit[] = [];
  for (const docKey of Object.keys(manifest.docs)) {
    const doc = manifest.docs[docKey];
    for (const chunk of doc.chunks) {
      if (!allowedBranches.has(chunk.branch)) continue;
      // Double vérification explicite de l'étanchéité inter-filière.
      if (chunk.branch !== 'ALL' && chunk.branch !== options.branch) continue;
      if (categories && !categories.has(chunk.category)) continue;
      if (excludeCategories && excludeCategories.has(chunk.category)) continue;
      if (kinds && !kinds.has(chunk.kind)) continue;
      if (options.adapteFilter === 'only' && chunk.adapte !== true) continue;
      if (options.adapteFilter === 'exclude' && chunk.adapte === true) continue;

      const offset = chunk.row * dim;
      if (offset < 0 || offset + dim > vectors.length) continue;
      let score = 0;
      for (let i = 0; i < dim; i++) {
        score += vectors[offset + i] * q[i];
      }
      if (!Number.isFinite(score) || score < minScore) continue;
      hits.push({ chunk, score });
    }
  }

  hits.sort((a, b) => b.score - a.score || a.chunk.id.localeCompare(b.chunk.id));
  return hits.slice(0, topK);
}

export function getIndexStats(manifest: VectorIndexManifest): {
  docs: number;
  chunks: number;
  dim: number;
  provider: string;
  model: string;
  builtAt: string;
  byBranch: Record<string, number>;
  byCategory: Record<string, number>;
} {
  const byBranch: Record<string, number> = {};
  const byCategory: Record<string, number> = {};
  let chunks = 0;
  for (const doc of Object.values(manifest.docs || {})) {
    for (const chunk of doc.chunks || []) {
      chunks++;
      byBranch[chunk.branch] = (byBranch[chunk.branch] || 0) + 1;
      byCategory[chunk.category] = (byCategory[chunk.category] || 0) + 1;
    }
  }
  return {
    docs: Object.keys(manifest.docs || {}).length,
    chunks,
    dim: manifest.dim,
    provider: manifest.provider,
    model: manifest.model,
    builtAt: manifest.builtAt,
    byBranch,
    byCategory,
  };
}
