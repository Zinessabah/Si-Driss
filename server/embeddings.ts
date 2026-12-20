/**
 * Client d'embeddings pour le RAG vectoriel.
 *
 * Deux familles d'API sont supportées :
 * - Gemini natif (REST `batchEmbedContents`) ;
 * - tout endpoint OpenAI-compatible `/embeddings` (OpenAI, Mistral, OpenRouter,
 *   Ollama local, passerelle personnalisée).
 *
 * La configuration est volontairement lue dans les variables d'environnement
 * (jamais dans les clés d'un élève) : l'index vectoriel des documents officiels
 * est partagé par tous les élèves.
 */

export type EmbeddingProvider = 'gemini' | 'openai' | 'mistral' | 'openrouter' | 'ollama' | 'custom';

export interface EmbeddingConfig {
  provider: EmbeddingProvider;
  model: string;
  apiKey: string;
  baseUrl: string;
  batchSize: number;
}

export interface EmbedTextsOptions {
  signal?: AbortSignal;
  /** Injectable pour les tests. */
  fetchImpl?: typeof fetch;
  /** Délai de base entre deux tentatives (ms), surchargeable pour les tests. */
  retryDelayMs?: number;
  timeoutMs?: number;
}

const DEFAULT_MODELS: Record<EmbeddingProvider, string> = {
  gemini: 'gemini-embedding-001',
  openai: 'text-embedding-3-small',
  mistral: 'mistral-embed',
  openrouter: 'openai/text-embedding-3-small',
  ollama: 'nomic-embed-text',
  custom: '',
};

const DEFAULT_BASE_URLS: Record<EmbeddingProvider, string> = {
  gemini: 'https://generativelanguage.googleapis.com/v1beta',
  openai: 'https://api.openai.com/v1',
  mistral: 'https://api.mistral.ai/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  ollama: 'http://localhost:11434/v1',
  custom: '',
};

const KEY_ENV_VAR: Record<EmbeddingProvider, string[]> = {
  gemini: ['EMBEDDING_API_KEY', 'GEMINI_API_KEY', 'AI_API_KEY'],
  openai: ['EMBEDDING_API_KEY', 'OPENAI_API_KEY', 'AI_API_KEY'],
  mistral: ['EMBEDDING_API_KEY', 'MISTRAL_API_KEY', 'AI_API_KEY'],
  openrouter: ['EMBEDDING_API_KEY', 'OPENROUTER_API_KEY', 'AI_API_KEY'],
  ollama: ['EMBEDDING_API_KEY', 'OLLAMA_API_KEY', 'CUSTOM_API_KEY'],
  custom: ['EMBEDDING_API_KEY', 'CUSTOM_API_KEY', 'AI_API_KEY'],
};

const MAX_ATTEMPTS = 3;
const DEFAULT_TIMEOUT_MS = 60_000;
const QUERY_CACHE_MAX = 200;
const queryCache = new Map<string, number[]>();

export class EmbeddingError extends Error {
  status?: number;
  retryable: boolean;

  constructor(message: string, options: { status?: number; retryable?: boolean } = {}) {
    super(message);
    this.name = 'EmbeddingError';
    this.status = options.status;
    this.retryable = options.retryable ?? false;
  }
}

function cleanEnv(value: string | undefined): string {
  return String(value || '').trim().replace(/^["'`]+|["'`]+$/g, '');
}

function parseProvider(raw: string): EmbeddingProvider | null {
  const v = raw.trim().toLowerCase();
  if (v === 'gemini' || v === 'google') return 'gemini';
  if (v === 'openai') return 'openai';
  if (v === 'mistral') return 'mistral';
  if (v === 'openrouter') return 'openrouter';
  if (v === 'ollama') return 'ollama';
  if (v === 'custom' || v === 'openai-compatible' || v === 'local') return 'custom';
  return null;
}

/**
 * Résout la configuration d'embedding à partir de l'environnement.
 * Retourne null si aucun fournisseur exploitable n'est configuré.
 */
export function resolveEmbeddingConfig(env: NodeJS.ProcessEnv = process.env): EmbeddingConfig | null {
  const explicitProvider = cleanEnv(env.EMBEDDING_PROVIDER);
  let provider: EmbeddingProvider | null = explicitProvider ? parseProvider(explicitProvider) : null;
  if (explicitProvider && !provider) {
    throw new EmbeddingError(
      `EMBEDDING_PROVIDER invalide : "${explicitProvider}" (attendu : gemini, openai, mistral, openrouter, ollama, custom).`
    );
  }

  // Auto-détection : Gemini si une clé Gemini est présente, sinon Ollama si une URL locale est configurée.
  if (!provider) {
    if (cleanEnv(env.EMBEDDING_API_KEY) && cleanEnv(env.EMBEDDING_MODEL)) {
      // Clé + modèle fournis sans fournisseur : on suppose un endpoint OpenAI-compatible.
      provider = cleanEnv(env.EMBEDDING_BASE_URL) ? 'custom' : 'openai';
    } else if (cleanEnv(env.GEMINI_API_KEY) || cleanEnv(env.AI_API_KEY)) {
      provider = 'gemini';
    } else if (cleanEnv(env.OLLAMA_BASE_URL)) {
      provider = 'ollama';
    } else {
      return null;
    }
  }

  const model = cleanEnv(env.EMBEDDING_MODEL) || DEFAULT_MODELS[provider];
  if (!model) {
    throw new EmbeddingError(
      `EMBEDDING_MODEL est requis pour le fournisseur "${provider}".`
    );
  }

  let apiKey = '';
  for (const varName of KEY_ENV_VAR[provider]) {
    const candidate = cleanEnv(env[varName]);
    if (candidate) {
      apiKey = candidate;
      break;
    }
  }

  let baseUrl = cleanEnv(env.EMBEDDING_BASE_URL) || DEFAULT_BASE_URLS[provider];
  if (provider === 'ollama' && !cleanEnv(env.EMBEDDING_BASE_URL)) {
    baseUrl = cleanEnv(env.OLLAMA_BASE_URL) || DEFAULT_BASE_URLS.ollama;
  }
  if (!baseUrl) {
    throw new EmbeddingError(
      `EMBEDDING_BASE_URL est requis pour le fournisseur "${provider}".`
    );
  }
  // Un endpoint OpenAI-compatible doit finir par /v1 (sans slash final).
  baseUrl = baseUrl.replace(/\/+$/, '');

  const needsKey = provider !== 'ollama' && provider !== 'custom';
  if (needsKey && !apiKey) {
    throw new EmbeddingError(
      `Clé d'embedding requise pour "${provider}" (EMBEDDING_API_KEY ou clé du fournisseur).`
    );
  }

  const rawBatch = parseInt(cleanEnv(env.EMBEDDING_BATCH_SIZE) || '32', 10);
  const batchSize = Number.isFinite(rawBatch) ? Math.max(1, Math.min(128, rawBatch)) : 32;

  return { provider, model, apiKey, baseUrl, batchSize };
}

/** Vrai si une configuration d'embedding exploitable est disponible. */
export function isEmbeddingConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  try {
    return resolveEmbeddingConfig(env) !== null;
  } catch {
    return false;
  }
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function extractErrorMessage(bodyText: string, status: number): string {
  const compact = String(bodyText || '').replace(/\s+/g, ' ').trim();
  const truncated = compact.length > 300 ? `${compact.slice(0, 300)}…` : compact;
  return truncated || `HTTP ${status}`;
}

function validateVectors(vectors: any, expectedCount: number): number[][] {
  if (!Array.isArray(vectors) || vectors.length !== expectedCount) {
    throw new EmbeddingError(
      `Réponse d'embedding invalide : ${Array.isArray(vectors) ? vectors.length : 'non-tableau'} vecteur(s) reçu(s) pour ${expectedCount} texte(s).`
    );
  }
  let dim = -1;
  const out: number[][] = [];
  for (const vec of vectors) {
    if (!Array.isArray(vec) || vec.length === 0) {
      throw new EmbeddingError("Réponse d'embedding invalide : vecteur vide ou non numérique.");
    }
    if (dim === -1) dim = vec.length;
    else if (vec.length !== dim) {
      throw new EmbeddingError(
        `Réponse d'embedding invalide : dimension incohérente (${dim} puis ${vec.length}).`
      );
    }
    for (const value of vec) {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new EmbeddingError("Réponse d'embedding invalide : valeur non finie.");
      }
    }
    out.push(vec);
  }
  return out;
}

async function requestBatch(
  config: EmbeddingConfig,
  texts: string[],
  opts: Required<Pick<EmbedTextsOptions, 'fetchImpl' | 'timeoutMs'>> & { signal?: AbortSignal }
): Promise<number[][]> {
  const timeoutSignal = AbortSignal.timeout(opts.timeoutMs);
  const signal = opts.signal ? AbortSignal.any([opts.signal, timeoutSignal]) : timeoutSignal;

  let url: string;
  let headers: Record<string, string> = { 'Content-Type': 'application/json' };
  let body: Record<string, unknown>;

  if (config.provider === 'gemini') {
    const modelName = config.model.replace(/^models\//, '');
    url = `${config.baseUrl}/models/${encodeURIComponent(modelName)}:batchEmbedContents`;
    headers['x-goog-api-key'] = config.apiKey;
    body = {
      requests: texts.map((text) => ({
        model: `models/${modelName}`,
        content: { parts: [{ text }] },
      })),
    };
  } else {
    const root = config.baseUrl.replace(/\/+$/, '');
    url = root.endsWith('/embeddings') ? root : `${root}/embeddings`;
    if (config.apiKey) headers['Authorization'] = `Bearer ${config.apiKey}`;
    if (config.provider === 'openrouter') {
      headers['HTTP-Referer'] = 'https://sidriss-bac.maroc';
      headers['X-Title'] = 'Si Driss Bac BIOF';
    }
    body = { model: config.model, input: texts };
  }

  let response: Response;
  try {
    response = await opts.fetchImpl(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    });
  } catch (err: any) {
    if (opts.signal?.aborted) {
      throw new EmbeddingError('Requête d’embedding annulée.', { retryable: false });
    }
    throw new EmbeddingError(
      `Erreur réseau lors de l’appel d’embedding : ${err?.message || err}`,
      { retryable: true }
    );
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new EmbeddingError(
      `Erreur du fournisseur d’embedding (${response.status}) : ${extractErrorMessage(errText, response.status)}`,
      { status: response.status, retryable: isRetryableStatus(response.status) }
    );
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    throw new EmbeddingError("Réponse d'embedding illisible (JSON invalide).");
  }

  if (config.provider === 'gemini') {
    const vectors = Array.isArray(data?.embeddings)
      ? data.embeddings.map((e: any) => e?.values)
      : null;
    return validateVectors(vectors, texts.length);
  }

  const items = Array.isArray(data?.data) ? data.data : null;
  if (!items) {
    throw new EmbeddingError("Réponse d'embedding invalide : champ 'data' manquant.");
  }
  const ordered = items.every((item: any) => typeof item?.index === 'number')
    ? [...items].sort((a: any, b: any) => a.index - b.index)
    : items;
  return validateVectors(
    ordered.map((item: any) => item?.embedding),
    texts.length
  );
}

/**
 * Calcule les embeddings d'une liste de textes, par lots, avec reprise sur
 * erreurs transitoires (429 / 5xx / réseau).
 */
export async function embedTexts(
  config: EmbeddingConfig,
  texts: string[],
  options: EmbedTextsOptions = {}
): Promise<number[][]> {
  if (!Array.isArray(texts) || texts.length === 0) return [];
  const cleaned = texts.map((t) => String(t ?? '').trim());
  if (cleaned.some((t) => !t)) {
    throw new EmbeddingError('Impossible de calculer un embedding pour un texte vide.');
  }

  const fetchImpl = options.fetchImpl || fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const retryBase = options.retryDelayMs ?? 500;
  const batchSize = Math.max(1, config.batchSize || 32);
  const all: number[][] = [];

  for (let start = 0; start < cleaned.length; start += batchSize) {
    const batch = cleaned.slice(start, start + batchSize);
    let lastError: EmbeddingError | null = null;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        const vectors = await requestBatch(config, batch, {
          fetchImpl,
          timeoutMs,
          signal: options.signal,
        });
        all.push(...vectors);
        lastError = null;
        break;
      } catch (err: any) {
        const embedErr =
          err instanceof EmbeddingError
            ? err
            : new EmbeddingError(String(err?.message || err), { retryable: true });
        lastError = embedErr;
        if (!embedErr.retryable || attempt >= MAX_ATTEMPTS || options.signal?.aborted) {
          throw embedErr;
        }
        await sleep(retryBase * attempt, options.signal);
      }
    }
    if (lastError) throw lastError;
  }

  // Vérifie que toutes les dimensions sont cohérentes entre lots.
  const dim = all[0]?.length ?? 0;
  for (const vec of all) {
    if (vec.length !== dim) {
      throw new EmbeddingError(
        `Réponse d'embedding invalide : dimension incohérente entre lots (${dim} puis ${vec.length}).`
      );
    }
  }
  return all;
}

/**
 * Embedding d'une requête unique, avec petit cache LRU en mémoire.
 */
export async function embedQuery(
  config: EmbeddingConfig,
  query: string,
  options: EmbedTextsOptions = {}
): Promise<number[] | null> {
  const text = String(query || '').trim();
  if (!text) return null;

  const key = `${config.provider}|${config.model}|${text}`;
  const cached = queryCache.get(key);
  if (cached) {
    // Touche LRU : on remet l'entrée en fin de Map.
    queryCache.delete(key);
    queryCache.set(key, cached);
    return cached;
  }

  const vectors = await embedTexts(config, [text], options);
  const vector = vectors[0] || null;
  if (vector) {
    queryCache.set(key, vector);
    if (queryCache.size > QUERY_CACHE_MAX) {
      const oldest = queryCache.keys().next().value;
      if (oldest !== undefined) queryCache.delete(oldest);
    }
  }
  return vector;
}

export function clearEmbeddingQueryCache(): void {
  queryCache.clear();
}
