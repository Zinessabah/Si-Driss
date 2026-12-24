/**
 * Construction (incrémentale) de l'index vectoriel du RAG officiel.
 *
 * - Découvre les documents via discoverProgrammeFiles (mêmes règles d'étanchéité PC/SM).
 * - Découpe chaque document avec ragChunker, calcule un hash de source.
 * - N'embarque (embedding) que les documents nouveaux ou modifiés ; les documents
 *   inchangés réutilisent leurs vecteurs existants (copie des lignes).
 * - Écrit l'index de façon atomique via vectorStore.
 */

import fs from 'fs';
import path from 'path';
import { DOCS_DIR } from './config';
import {
  discoverProgrammeFiles,
  getFreshExtractedPdfText,
  type DiscoveredFile,
} from './rag';
import { chunkDocumentFile, RAG_CHUNKER_VERSION, type RagChunk } from './ragChunker';
import {
  EmbeddingError,
  embedTexts,
  resolveEmbeddingConfig,
  type EmbeddingConfig,
} from './embeddings';
import {
  VECTOR_INDEX_VERSION,
  checkIndexCompatibility,
  getDefaultIndexDir,
  getIndexStats,
  loadIndex,
  normalizeVector,
  readManifest,
  writeIndex,
  type LoadedVectorIndex,
  type StoredChunk,
  type StoredDocument,
  type VectorIndexManifest,
} from './vectorStore';

export class RagIndexError extends Error {
  code: 'NO_EMBEDDING_CONFIG' | 'DOC_NOT_FOUND' | 'BUILD_FAILED' | 'DIMENSION_MISMATCH';

  constructor(code: RagIndexError['code'], message: string) {
    super(message);
    this.name = 'RagIndexError';
    this.code = code;
  }
}

export interface RagIndexJobState {
  running: boolean;
  phase: 'idle' | 'discovering' | 'chunking' | 'embedding' | 'writing' | 'completed' | 'error';
  totalDocs: number;
  processedDocs: number;
  skippedDocs: number;
  failedDocs: number;
  totalChunks: number;
  embeddedChunks: number;
  currentDoc: string;
  message: string;
  lastError?: string;
  startedAt?: string;
  finishedAt?: string;
}

export interface BuildRagIndexOptions {
  force?: boolean;
  relativePath?: string;
  indexDir?: string;
  docsDir?: string;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  retryDelayMs?: number;
  /** Délai entre deux documents (anti-quota), 0 par défaut dans les tests. */
  delayMs?: number;
  signal?: AbortSignal;
}

export interface BuildRagIndexResult {
  indexDir: string;
  provider: string;
  model: string;
  dim: number;
  totalDocs: number;
  processedDocs: number;
  skippedDocs: number;
  failedDocs: number;
  totalChunks: number;
  embeddedChunks: number;
  durationMs: number;
}

let jobState: RagIndexJobState = createIdleState();

function createIdleState(): RagIndexJobState {
  return {
    running: false,
    phase: 'idle',
    totalDocs: 0,
    processedDocs: 0,
    skippedDocs: 0,
    failedDocs: 0,
    totalChunks: 0,
    embeddedChunks: 0,
    currentDoc: '',
    message: 'Index vectoriel prêt à être construit.',
  };
}

function resetJobState(partial: Partial<RagIndexJobState> = {}): void {
  jobState = { ...createIdleState(), ...partial };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toPosixPath(p: string): string {
  return p.replace(/\\/g, '/');
}

function normalizeRelative(p: string): string {
  return toPosixPath(String(p || '').trim()).replace(/^docs\/programme\//, '').replace(/^\/+/, '');
}

function readDocTextForChunking(doc: DiscoveredFile): Promise<string | undefined> | string | undefined {
  if (doc.structured) return undefined;
  const isPdf = doc.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) return undefined; // chunkDocumentFile lit le fichier texte directement
  const sidecarPath = `${doc.absolutePath}.extracted.txt`;
  return getFreshExtractedPdfText(doc.absolutePath, sidecarPath);
}

interface PendingDoc {
  doc: StoredDocument;
  oldRows: Map<string, number>;
  newVectors: Map<string, Float32Array>;
}

function chunkToStored(chunk: RagChunk): StoredChunk {
  return {
    id: chunk.id,
    docRelativePath: chunk.docRelativePath,
    docName: chunk.docName,
    branch: chunk.branch,
    category: chunk.category,
    kind: chunk.kind,
    page: chunk.page,
    pages: chunk.pages,
    ...(chunk.exerciseNumber != null ? { exerciseNumber: chunk.exerciseNumber } : {}),
    ...(chunk.title ? { title: chunk.title } : {}),
    ...(chunk.adapte ? { adapte: true } : {}),
    text: chunk.text,
    charCount: chunk.charCount,
    row: 0,
  };
}

async function runBuildOnce(
  config: EmbeddingConfig,
  opts: Required<Pick<BuildRagIndexOptions, 'force' | 'indexDir' | 'docsDir'>> & BuildRagIndexOptions,
  startTime: number
): Promise<BuildRagIndexResult> {
  const indexDir = opts.indexDir;
  const targetRel = opts.relativePath ? normalizeRelative(opts.relativePath) : null;
  const existingManifest = readManifest(indexDir);
  let existingLoaded: LoadedVectorIndex | null = null;
  let baseManifest: VectorIndexManifest | null = null;

  // En mode ciblé (--doc), on conserve les autres documents de l'index existant
  // même avec force=true : seul le document ciblé est reconstruit.
  if (existingManifest && (!opts.force || targetRel)) {
    const compat = checkIndexCompatibility(existingManifest, config);
    if (compat.compatible) {
      existingLoaded = loadIndex(indexDir);
      if (existingLoaded) baseManifest = existingManifest;
      else console.warn('[RAG Index] Index existant illisible, reconstruction complète.');
    } else {
      console.log(`[RAG Index] Index existant ignoré : ${compat.reason}`);
    }
  }

  jobState.phase = 'discovering';
  const discovered = discoverProgrammeFiles(opts.docsDir);
  let docs = discovered;
  if (targetRel) {
    docs = discovered.filter(
      (d) => normalizeRelative(d.relativePath) === targetRel || d.name === opts.relativePath
    );
    if (docs.length === 0) {
      throw new RagIndexError('DOC_NOT_FOUND', `Document introuvable dans le corpus : ${opts.relativePath}`);
    }
  }

  jobState.totalDocs = docs.length;
  jobState.processedDocs = 0;
  jobState.skippedDocs = 0;
  jobState.failedDocs = 0;
  jobState.embeddedChunks = 0;

  const pending: Record<string, PendingDoc> = {};
  let dim: number | null = baseManifest?.dim ?? null;

  // Les documents absents du lot ciblé (ou supprimés du corpus) sont conservés
  // uniquement s'ils sont encore découverts et non ciblés.
  if (baseManifest) {
    for (const rel of Object.keys(baseManifest.docs)) {
      const stillExists = discovered.some((d) => toPosixPath(d.relativePath) === rel);
      if (stillExists && (!targetRel || rel === targetRel)) {
        // Sera traité/écrasé dans la boucle ci-dessous.
        continue;
      }
      if (!stillExists) continue; // document supprimé : on le retire de l'index
      if (targetRel && rel !== targetRel) {
        const existingDoc = baseManifest.docs[rel];
        const oldRows = new Map<string, number>();
        for (const c of existingDoc.chunks) oldRows.set(c.id, c.row);
        pending[rel] = {
          doc: { sourceHash: existingDoc.sourceHash, chunks: existingDoc.chunks.map((c) => ({ ...c })) },
          oldRows,
          newVectors: new Map(),
        };
      }
    }
  }

  for (const doc of docs) {
    const rel = toPosixPath(doc.relativePath);
    jobState.currentDoc = rel;
    jobState.phase = 'chunking';

    const existingDoc = baseManifest?.docs[rel];
    const existingLoadedDoc = existingLoaded ? baseManifest?.docs[rel] : null;

    try {
      const content = await readDocTextForChunking(doc);
      const chunked = chunkDocumentFile(doc, content as string | undefined);
      if (!chunked || chunked.chunks.length === 0) {
        jobState.skippedDocs++;
        jobState.processedDocs++;
        continue;
      }

      if (existingDoc && existingLoaded && existingLoadedDoc && !opts.force && existingDoc.sourceHash === chunked.sourceHash) {
        const oldRows = new Map<string, number>();
        for (const c of existingDoc.chunks) oldRows.set(c.id, c.row);
        pending[rel] = {
          doc: { sourceHash: existingDoc.sourceHash, chunks: existingDoc.chunks.map((c) => ({ ...c })) },
          oldRows,
          newVectors: new Map(),
        };
        jobState.skippedDocs++;
        jobState.totalChunks += existingDoc.chunks.length;
        jobState.processedDocs++;
        continue;
      }

      jobState.phase = 'embedding';
      const chunks = chunked.chunks.map(chunkToStored);
      const vectors = await embedTexts(
        config,
        chunked.chunks.map((c) => c.embedText),
        {
          fetchImpl: opts.fetchImpl,
          retryDelayMs: opts.retryDelayMs,
          signal: opts.signal,
        }
      );

      const batchDim = vectors[0]?.length ?? 0;
      if (dim != null && batchDim !== dim) {
        throw new RagIndexError(
          'DIMENSION_MISMATCH',
          `Dimension d'embedding incohérente avec l'index existant (${batchDim} ≠ ${dim}).`
        );
      }
      dim = batchDim;

      const newVectors = new Map<string, Float32Array>();
      chunks.forEach((chunk, idx) => {
        newVectors.set(chunk.id, normalizeVector(vectors[idx]));
      });
      pending[rel] = {
        doc: { sourceHash: chunked.sourceHash, chunks },
        oldRows: new Map(),
        newVectors,
      };
      jobState.embeddedChunks += chunks.length;
      jobState.totalChunks += chunks.length;
      jobState.processedDocs++;
    } catch (err: any) {
      if (err instanceof RagIndexError) throw err;
      if (err instanceof EmbeddingError && !err.retryable && (err.status === 401 || err.status === 403)) {
        throw err; // erreur de configuration : inutile de continuer
      }
      console.warn(`[RAG Index] Échec du document ${rel} :`, err?.message || err);
      jobState.failedDocs++;
      jobState.processedDocs++;
    }

    if (opts.delayMs && opts.delayMs > 0 && jobState.processedDocs < jobState.totalDocs) {
      await sleep(opts.delayMs);
    }
    if (opts.signal?.aborted) {
      throw new RagIndexError('BUILD_FAILED', 'Construction de l’index annulée.');
    }
  }

  if (dim == null) {
    // Aucun document embarqué (corpus vide ou tout en échec).
    dim = existingLoaded?.manifest.dim ?? 0;
  }
  if (!dim || dim <= 0) {
    throw new RagIndexError('BUILD_FAILED', "Aucun chunk n'a pu être indexé (corpus vide ou erreurs d'embedding).");
  }

  jobState.phase = 'writing';
  const docKeys = Object.keys(pending).sort();
  const manifest: VectorIndexManifest = {
    version: VECTOR_INDEX_VERSION,
    chunkerVersion: RAG_CHUNKER_VERSION,
    provider: config.provider,
    model: config.model,
    dim,
    builtAt: new Date().toISOString(),
    docs: {},
  };

  let rowCount = 0;
  for (const rel of docKeys) {
    manifest.docs[rel] = pending[rel].doc;
    for (const chunk of pending[rel].doc.chunks) {
      chunk.row = rowCount++;
    }
  }

  const flatVectors = new Float32Array(rowCount * dim);
  for (const rel of docKeys) {
    const entry = pending[rel];
    for (const chunk of entry.doc.chunks) {
      const targetOffset = chunk.row * dim;
      const fresh = entry.newVectors.get(chunk.id);
      if (fresh) {
        flatVectors.set(fresh, targetOffset);
        continue;
      }
      const oldRow = entry.oldRows.get(chunk.id);
      if (
        oldRow == null ||
        !existingLoaded ||
        existingLoaded.manifest.dim !== dim ||
        oldRow * dim + dim > existingLoaded.vectors.length
      ) {
        throw new RagIndexError(
          'BUILD_FAILED',
          `Vecteur introuvable pour le chunk inchangé ${chunk.id} — reconstruction complète requise (utilisez --force).`
        );
      }
      flatVectors.set(
        existingLoaded.vectors.subarray(oldRow * dim, oldRow * dim + dim),
        targetOffset
      );
    }
  }

  writeIndex(manifest, flatVectors, indexDir);

  const totalChunks = rowCount;
  const durationMs = Date.now() - startTime;
  jobState.running = false;
  jobState.phase = 'completed';
  jobState.totalChunks = totalChunks;
  jobState.currentDoc = '';
  jobState.finishedAt = new Date().toISOString();
  jobState.message = `Index vectoriel construit : ${Object.keys(manifest.docs).length} document(s), ${totalChunks} chunk(s), ${jobState.embeddedChunks} chunk(s) embarqué(s).`;

  return {
    indexDir,
    provider: config.provider,
    model: config.model,
    dim,
    totalDocs: Object.keys(manifest.docs).length,
    processedDocs: jobState.processedDocs,
    skippedDocs: jobState.skippedDocs,
    failedDocs: jobState.failedDocs,
    totalChunks,
    embeddedChunks: jobState.embeddedChunks,
    durationMs,
  };
}

/**
 * Construit ou met à jour l'index vectoriel (fonction principale, awaitable).
 */
export async function buildRagIndex(options: BuildRagIndexOptions = {}): Promise<BuildRagIndexResult> {
  const env = options.env || process.env;
  let config: EmbeddingConfig | null;
  try {
    config = resolveEmbeddingConfig(env);
  } catch (err: any) {
    throw new RagIndexError('NO_EMBEDDING_CONFIG', err?.message || 'Configuration d’embedding invalide.');
  }
  if (!config) {
    throw new RagIndexError(
      'NO_EMBEDDING_CONFIG',
      'Aucune configuration d’embedding : définissez EMBEDDING_PROVIDER/EMBEDDING_MODEL (ex. Ollama local ou clé Gemini).'
    );
  }

  const resolved = {
    ...options,
    force: Boolean(options.force),
    indexDir: options.indexDir ? path.resolve(options.indexDir) : getDefaultIndexDir(),
    docsDir: options.docsDir ? path.resolve(options.docsDir) : DOCS_DIR,
  };

  const startedAt = new Date().toISOString();
  const startTime = Date.now();
  resetJobState({ running: true, phase: 'discovering', startedAt, message: 'Construction de l’index vectoriel...' });

  try {
    const result = await runBuildOnce(config, resolved, startTime);
    return result;
  } catch (err: any) {
    if (err instanceof RagIndexError && err.code === 'DIMENSION_MISMATCH') {
      // L'index existant ne correspond plus au modèle : reconstruction complète.
      console.warn('[RAG Index] Reconstruction complète suite à un changement de dimension.');
      resetJobState({ running: true, phase: 'discovering', startedAt, message: 'Reconstruction complète de l’index...' });
      try {
        return await runBuildOnce(config, { ...resolved, force: true }, startTime);
      } catch (retryErr: any) {
        jobState.running = false;
        jobState.phase = 'error';
        jobState.lastError = retryErr?.message || String(retryErr);
        jobState.finishedAt = new Date().toISOString();
        jobState.message = `Erreur : ${jobState.lastError}`;
        throw retryErr;
      }
    }
    jobState.running = false;
    jobState.phase = 'error';
    jobState.lastError = err?.message || String(err);
    jobState.finishedAt = new Date().toISOString();
    jobState.message = `Erreur : ${jobState.lastError}`;
    throw err;
  }
}

/** Lance la construction en arrière-plan (route admin), sans bloquer la requête HTTP. */
export function startRagIndexBuild(options: BuildRagIndexOptions = {}): {
  started: boolean;
  alreadyRunning: boolean;
  status: ReturnType<typeof getRagIndexStatus>;
} {
  if (jobState.running) {
    return { started: false, alreadyRunning: true, status: getRagIndexStatus() };
  }
  const delayEnv = parseInt(String(process.env.RAG_INDEX_DELAY_MS || ''), 10);
  const delayMs = options.delayMs ?? (Number.isFinite(delayEnv) ? Math.max(0, delayEnv) : 250);
  void buildRagIndex({ ...options, delayMs }).catch((err) => {
    console.warn('[RAG Index] Construction en arrière-plan échouée :', err?.message || err);
  });
  return { started: true, alreadyRunning: false, status: getRagIndexStatus() };
}

export function getRagIndexStatus(indexDir: string = getDefaultIndexDir()): {
  running: boolean;
  phase: RagIndexJobState['phase'];
  totalDocs: number;
  processedDocs: number;
  skippedDocs: number;
  failedDocs: number;
  totalChunks: number;
  embeddedChunks: number;
  currentDoc: string;
  message: string;
  lastError?: string;
  startedAt?: string;
  finishedAt?: string;
  configured: boolean;
  config: { provider: string; model: string; batchSize: number } | null;
  indexDir: string;
  index: ReturnType<typeof getIndexStats> | null;
  compatible: boolean | null;
  compatibilityReason?: string;
} {
  let configured = false;
  let configSummary: { provider: string; model: string; batchSize: number } | null = null;
  let resolved: EmbeddingConfig | null = null;
  let configError: string | undefined;
  try {
    resolved = resolveEmbeddingConfig(process.env);
    configured = Boolean(resolved);
    if (resolved) {
      configSummary = {
        provider: resolved.provider,
        model: resolved.model,
        batchSize: resolved.batchSize,
      };
    }
  } catch (err: any) {
    configError = err?.message || 'Configuration d’embedding invalide.';
  }

  const manifest = readManifest(indexDir);
  let compatible: boolean | null = null;
  let compatibilityReason: string | undefined = configError;
  if (manifest && resolved) {
    const compat = checkIndexCompatibility(manifest, resolved);
    compatible = compat.compatible;
    compatibilityReason = compat.reason;
  }

  return {
    ...jobState,
    configured,
    config: configSummary,
    indexDir,
    index: manifest ? getIndexStats(manifest) : null,
    compatible,
    ...(compatibilityReason ? { compatibilityReason } : {}),
  };
}
