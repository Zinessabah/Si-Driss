/**
 * Point d'entrée de la recherche vectorielle pour le RAG Si Driss.
 *
 * Le mode vectoriel est « auto » par défaut : il s'active dès qu'une
 * configuration d'embedding ET un index compatible existent, sinon le RAG
 * mots-clés existant (rag.ts) prend le relais sans erreur.
 *
 * Variable d'environnement :
 * - VECTOR_RAG_ENABLED : true/1/on → activé ; false/0/off → désactivé ; vide/auto → auto.
 */

import {
  embedQuery,
  resolveEmbeddingConfig,
  type EmbeddingConfig,
  type EmbedTextsOptions,
} from './embeddings';
import {
  checkIndexCompatibility,
  getDefaultIndexDir,
  getLoadedIndex,
  searchVectorIndex,
  type LoadedVectorIndex,
  type VectorSearchHit,
} from './vectorStore';

export interface VectorRagSettings {
  /** true si autorisé par la configuration (auto ou explicitement activé). */
  enabled: boolean;
  topK: number;
  candidateK: number;
  minScore: number;
  maxContextChars: number;
}

function parseBoolLike(raw: string | undefined): boolean | null {
  const v = String(raw ?? '').trim().toLowerCase();
  if (!v || v === 'auto') return null;
  if (['false', '0', 'off', 'no', 'non'].includes(v)) return false;
  if (['true', '1', 'on', 'yes', 'oui'].includes(v)) return true;
  return null;
}

function parseIntClamped(raw: string | undefined, fallback: number, min: number, max: number): number {
  const n = parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function parseFloatClamped(raw: string | undefined, fallback: number, min: number, max: number): number {
  const n = parseFloat(String(raw ?? '').replace(',', '.'));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function getVectorRagSettings(env: NodeJS.ProcessEnv = process.env): VectorRagSettings {
  const flag = parseBoolLike(env.VECTOR_RAG_ENABLED);
  const topK = parseIntClamped(env.VECTOR_RAG_TOP_K, 5, 1, 12);
  return {
    enabled: flag !== false,
    topK,
    candidateK: Math.max(topK * 3, 12),
    minScore: parseFloatClamped(env.VECTOR_RAG_MIN_SCORE, 0.35, 0, 1),
    maxContextChars: parseIntClamped(env.VECTOR_RAG_MAX_CONTEXT_CHARS, 12_000, 1_000, 60_000),
  };
}

export interface VectorRagReadiness {
  available: boolean;
  configured: boolean;
  indexed: boolean;
  compatible: boolean;
  reason?: string;
  config?: Pick<EmbeddingConfig, 'provider' | 'model' | 'batchSize'>;
  manifest?: { provider: string; model: string; dim: number; builtAt: string };
}

/**
 * Indique si le chemin vectoriel est utilisable (configuration + index compatible).
 * Ne fait aucun appel réseau.
 */
export function getVectorRagReadiness(
  options: { env?: NodeJS.ProcessEnv; indexDir?: string } = {}
): VectorRagReadiness {
  const env = options.env || process.env;
  let config: EmbeddingConfig | null = null;
  let reason: string | undefined;
  try {
    config = resolveEmbeddingConfig(env);
    if (!config) reason = "Aucune configuration d'embedding (EMBEDDING_PROVIDER/EMBEDDING_MODEL ou clé Gemini/Ollama).";
  } catch (err: any) {
    reason = err?.message || 'Configuration d’embedding invalide.';
  }

  const indexDir = options.indexDir || getDefaultIndexDir();
  const index = getLoadedIndex(indexDir);
  if (!index) {
    return {
      available: false,
      configured: Boolean(config),
      indexed: false,
      compatible: false,
      reason: reason || `Aucun index vectoriel lisible dans ${indexDir}.`,
      ...(config ? { config: { provider: config.provider, model: config.model, batchSize: config.batchSize } } : {}),
    };
  }

  const manifest = {
    provider: index.manifest.provider,
    model: index.manifest.model,
    dim: index.manifest.dim,
    builtAt: index.manifest.builtAt,
  };

  if (!config) {
    return {
      available: false,
      configured: false,
      indexed: true,
      compatible: false,
      reason,
      manifest,
    };
  }

  const compat = checkIndexCompatibility(index.manifest, config);
  return {
    available: compat.compatible,
    configured: true,
    indexed: true,
    compatible: compat.compatible,
    ...(compat.reason ? { reason: compat.reason } : {}),
    config: { provider: config.provider, model: config.model, batchSize: config.batchSize },
    manifest,
  };
}

export function isVectorRagAvailable(
  useVectorOverride?: boolean,
  options: { env?: NodeJS.ProcessEnv; indexDir?: string } = {}
): boolean {
  const env = options.env || process.env;
  if (useVectorOverride === false) return false;
  const settings = getVectorRagSettings(env);
  if (useVectorOverride !== true && !settings.enabled) return false;
  return getVectorRagReadiness({ ...options, env }).available;
}

export interface VectorRagSearchResult {
  hits: VectorSearchHit[];
  index: LoadedVectorIndex;
  config: EmbeddingConfig;
  settings: VectorRagSettings;
}

export interface SearchVectorChunksOptions {
  /**
   * undefined : suit VECTOR_RAG_ENABLED (auto par défaut) ;
   * true : force la tentative si les ressources existent (évaluation) ;
   * false : désactive le vectoriel pour cet appel.
   */
  useVector?: boolean;
  /** 'only' = uniquement les sujets/corrigés adaptés ; 'exclude' = jamais les adaptés. */
  adapteFilter?: 'only' | 'exclude';
  env?: NodeJS.ProcessEnv;
  indexDir?: string;
  embedFn?: (config: EmbeddingConfig, text: string) => Promise<number[] | null>;
  fetchImpl?: EmbedTextsOptions['fetchImpl'];
  retryDelayMs?: number;
  topK?: number;
  candidateK?: number;
  minScore?: number;
  signal?: AbortSignal;
}

/**
 * Recherche les chunks vectoriellement pertinents pour une requête.
 * Retourne null si le chemin vectoriel n'est pas disponible (repli mots-clés) ;
 * retourne un résultat (éventuellement avec 0 hit) si la recherche a bien eu lieu.
 */
export async function searchVectorChunks(
  query: string,
  branch: 'PC' | 'SM',
  options: SearchVectorChunksOptions = {}
): Promise<VectorRagSearchResult | null> {
  const env = options.env || process.env;
  const settings = getVectorRagSettings(env);
  if (options.useVector === false) return null;
  if (options.useVector !== true && !settings.enabled) return null;

  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) return null;

  let config: EmbeddingConfig | null = null;
  try {
    config = resolveEmbeddingConfig(env);
  } catch (err: any) {
    console.warn('[RAG Vectoriel] Configuration d’embedding invalide :', err?.message || err);
    return null;
  }
  if (!config) return null;

  const indexDir = options.indexDir || getDefaultIndexDir();
  const index = getLoadedIndex(indexDir);
  if (!index) return null;

  const preCompat = checkIndexCompatibility(index.manifest, config);
  if (!preCompat.compatible) {
    return null;
  }

  let queryVector: number[] | null = null;
  try {
    if (options.embedFn) {
      queryVector = await options.embedFn(config, cleanQuery);
    } else {
      queryVector = await embedQuery(config, cleanQuery, {
        fetchImpl: options.fetchImpl,
        retryDelayMs: options.retryDelayMs,
        signal: options.signal,
      });
    }
  } catch (err: any) {
    console.warn('[RAG Vectoriel] Embedding de la requête impossible, repli mots-clés :', err?.message || err);
    return null;
  }
  if (!queryVector || queryVector.length === 0) return null;

  const postCompat = checkIndexCompatibility(index.manifest, config, queryVector.length);
  if (!postCompat.compatible) {
    console.warn('[RAG Vectoriel] Index incompatible avec la requête :', postCompat.reason);
    return null;
  }

  const hits = searchVectorIndex(index, queryVector, {
    branch,
    topK: options.candidateK ?? settings.candidateK,
    minScore: options.minScore ?? settings.minScore,
    adapteFilter: options.adapteFilter,
  });

  return { hits, index, config, settings };
}
