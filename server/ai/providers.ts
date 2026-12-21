import type { Request } from 'express';
import dns from 'dns/promises';
import net from 'net';
import '../config'; // charge dotenv avant les lectures de process.env ci-dessous

export type SupportedProvider =
  | 'gemini'
  | 'groq'
  | 'openai'
  | 'anthropic'
  | 'deepseek'
  | 'mistral'
  | 'nvidia'
  | 'openrouter'
  | 'custom';

export function sanitizeApiKey(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/[\u200B-\u200D\uFEFF\u00A0\u2028\u2029]/g, '')
    .replace(/^(export\s+)?([A-Z0-9_]*API_KEY|[A-Z0-9_]*TOKEN)\s*[:=]\s*/i, '')
    .replace(/^Bearer\s+/i, '')
    .replace(/^["'`«“‘]+|["'`»”’]+$/g, '')
    .replace(/\s+/g, '')
    .trim();
}

export const DEFAULT_MODELS: Record<SupportedProvider, string> = {
  gemini: 'gemini-3.8-flash',
  groq: 'openai/gpt-oss-120b',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-7-sonnet-20250219',
  deepseek: 'deepseek-flash',
  mistral: 'mistral-small-latest',
  nvidia: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
  openrouter: 'openrouter/free',
  custom: 'llama3.3',
};

export const DEFAULT_BASE_URLS: Partial<Record<SupportedProvider, string>> = {
  groq: 'https://api.groq.com/openai/v1',
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1',
  // Canonical DeepSeek endpoint (no /v1): https://api.deepseek.com/chat/completions
  deepseek: 'https://api.deepseek.com',
  mistral: 'https://api.mistral.ai/v1',
  nvidia: 'https://integrate.api.nvidia.com/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  custom: process.env.OLLAMA_BASE_URL || 'http://localhost:11434/v1',
};

// Remap legacy DeepSeek V3/R1 model names to current V4 generation models
export const LEGACY_DEEPSEEK_MODELS: Record<string, string> = {
  'deepseek-chat': 'deepseek-flash',
  'deepseek-reasoner': 'deepseek-v4-pro',
};

// Remap deprecated Groq models to active free production equivalents
export const LEGACY_GROQ_MODELS: Record<string, string> = {
  'llama-3.3-70b-versatile': 'openai/gpt-oss-120b',
  'deepseek-r1-distill-llama-70b': 'openai/gpt-oss-120b',
  'llama-3.1-8b-instant': 'openai/gpt-oss-20b',
  'mixtral-8x7b-32768': 'openai/gpt-oss-20b',
  'qwen/qwen3.6-27b': 'qwen/qwen3.8-27b',
  'qwen/qwen3-32b': 'qwen/qwen3.8-27b',
};

// Remap deprecated NVIDIA NIM endpoints (404/410) to verified active endpoints
export const LEGACY_NVIDIA_MODELS = new Set([
  'meta/llama-3.3-70b-instruct',
  'meta/llama-4-maverick',
  'meta/llama-3.1-8b-instruct',
  'deepseek-ai/deepseek-v3',
  'deepseek-ai/deepseek-v3.2',
  'deepseek-ai/deepseek-r1',
  'deepseek-ai/deepseek-v4.1-flash',
  'qwen/qwen3-235b-a22b',
]);

const DEEPSEEK_REASONING_EFFORTS = new Set(['none', 'low', 'high', 'max', 'minimal', 'medium', 'xhigh']);

// Fallback models for Gemini — active free-tier compatible IDs
export const GEMINI_FAST_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-2.5-flash',
  'gemini-flash-latest',
];

// Retired or unsupported Gemini models silently rewritten to the active free default.
const RETIRED_GEMINI_MODELS = new Set([
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash-thinking',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
]);

export interface ResolvedAIConfig {
  provider: SupportedProvider;
  apiKey: string;
  model: string;
  baseUrl?: string;
  /** True when the client sent its own key (vs. server env fallback). Server keys must never be sent to client-chosen URLs. */
  clientProvidedKey: boolean;
  /** DeepSeek thinking-mode effort: none/low/high/max (aliases accepted). Undefined = API default (enabled, high). */
  reasoningEffort?: string;
}

/**
 * SSRF guard: custom/local providers (Ollama) may only target loopback, RFC1918
 * or host.docker.internal endpoints over http(s).
 */
export function isAllowedLocalBaseUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (host === 'localhost' || host === 'host.docker.internal' || host === '::1' || host === '[::1]') {
      return true;
    }
    const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (m) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (a > 255 || b > 255 || Number(m[3]) > 255 || Number(m[4]) > 255) return false;
      if (a === 127 || a === 10) return true;
      if (a === 172 && b >= 16 && b <= 31) return true;
      if (a === 192 && b === 168) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function isPrivateOrLocalAddress(address: string): boolean {
  const family = net.isIP(address);
  if (family === 4) {
    const p = address.split('.').map(Number);
    return (
      p[0] === 0 ||
      p[0] === 10 ||
      p[0] === 127 ||
      (p[0] === 169 && p[1] === 254) ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) ||
      p[0] >= 224
    );
  }
  if (family === 6) {
    const a = address.toLowerCase();
    return (
      a === '::' ||
      a === '::1' ||
      a.startsWith('fc') ||
      a.startsWith('fd') ||
      a.startsWith('fe80') ||
      a.startsWith('::ffff:127.') ||
      a.startsWith('::ffff:10.') ||
      a.startsWith('::ffff:192.168.') ||
      /^::ffff:172\.(1[6-9]|2\d|3[01])\./.test(a) ||
      a.startsWith('::ffff:169.254.')
    );
  }
  return true;
}

function invalidBaseUrlError(message: string): Error {
  const error: any = new Error(message);
  error.code = 'INVALID_BASE_URL';
  error.statusCode = 400;
  return error;
}

/**
 * SSRF guard pour une URL distante fournie par le client (BYOK passerelle).
 * Refuse tout ce qui n'est pas HTTPS public : loopback, RFC1918, link-local,
 * métadonnées cloud, `.local`, adresses résolues vers ces plages.
 * Le fournisseur `custom`/Ollama garde son propre guard loopback/RFC1918.
 */
export async function assertSafeRemoteBaseUrl(rawUrl: string): Promise<void> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw invalidBaseUrlError('URL de passerelle invalide.');
  }
  if (parsed.protocol !== 'https:') {
    throw invalidBaseUrlError('Une passerelle distante doit utiliser HTTPS.');
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === 'metadata.google.internal'
  ) {
    throw invalidBaseUrlError('URL de passerelle locale ou interne refusée.');
  }

  let addresses: string[];
  if (net.isIP(host)) {
    addresses = [host];
  } else {
    try {
      addresses = (await dns.lookup(host, { all: true, verbatim: true })).map((entry) => entry.address);
    } catch {
      throw invalidBaseUrlError('Impossible de résoudre le domaine de la passerelle.');
    }
  }

  if (addresses.length === 0 || addresses.some(isPrivateOrLocalAddress)) {
    throw invalidBaseUrlError('URL de passerelle résolue vers une adresse interne refusée.');
  }
}

export function remapProviderModel(provider: SupportedProvider, rawModel?: string): string {
  let model = rawModel || DEFAULT_MODELS[provider] || 'gemini-3.8-flash';
  if (provider === 'gemini' && (RETIRED_GEMINI_MODELS.has(model) || !model.startsWith('gemini-'))) {
    return 'gemini-3.8-flash';
  }
  if (provider === 'groq' && LEGACY_GROQ_MODELS[model]) {
    return LEGACY_GROQ_MODELS[model];
  }
  if (provider === 'nvidia' && LEGACY_NVIDIA_MODELS.has(model)) {
    return DEFAULT_MODELS.nvidia;
  }
  if (provider === 'deepseek') {
    if (LEGACY_DEEPSEEK_MODELS[model]) return LEGACY_DEEPSEEK_MODELS[model];
    if (model !== 'deepseek-flash' && model !== 'deepseek-v4-pro') return 'deepseek-flash';
  }
  if (
    provider === 'openrouter' &&
    (model === 'google/gemini-2.5-flash' ||
      model === 'google/gemini-4-carbon' ||
      model === 'meta-llama/llama-3.3-70b-instruct:free' ||
      model === 'meta-llama/llama-3.2-3b-instruct:free')
  ) {
    return 'openrouter/free';
  }
  return model;
}

export async function resolveAIConfig(req: Request): Promise<ResolvedAIConfig> {
  const headerProvider = (req.headers['x-ai-provider'] as string) || '';
  const bodyProvider = (req.body?.provider as string) || '';

  // Determine provider: Client header -> Client body -> Env default -> Auto-detect from env keys
  let provider = (headerProvider || bodyProvider || process.env.AI_PROVIDER || '').toLowerCase() as SupportedProvider;

  if (!provider || !DEFAULT_MODELS[provider]) {
    if (process.env.GEMINI_API_KEY) provider = 'gemini';
    else if (process.env.GROQ_API_KEY) provider = 'groq';
    else if (process.env.OPENAI_API_KEY) provider = 'openai';
    else if (process.env.ANTHROPIC_API_KEY) provider = 'anthropic';
    else if (process.env.DEEPSEEK_API_KEY) provider = 'deepseek';
    else if (process.env.MISTRAL_API_KEY) provider = 'mistral';
    else if (process.env.NVIDIA_API_KEY) provider = 'nvidia';
    else if (process.env.OPENROUTER_API_KEY) provider = 'openrouter';
    else if (process.env.OLLAMA_BASE_URL) provider = 'custom';
    else provider = 'gemini';
  }

  // Extract key
  const headerKey = (req.headers['x-ai-key'] as string) || (req.headers['x-gemini-api-key'] as string) || '';
  const bodyKey = (req.body?.apiKey as string) || '';
  const clientProvidedKey = sanitizeApiKey(headerKey || bodyKey);
  let apiKey = clientProvidedKey;

  // Fallback to provider-specific or generic env key if not passed by client
  if (!apiKey) {
    switch (provider) {
      case 'gemini':
        apiKey = sanitizeApiKey(process.env.GEMINI_API_KEY || process.env.AI_API_KEY || '');
        break;
      case 'groq':
        apiKey = sanitizeApiKey(process.env.GROQ_API_KEY || process.env.AI_API_KEY || '');
        break;
      case 'openai':
        apiKey = sanitizeApiKey(process.env.OPENAI_API_KEY || process.env.AI_API_KEY || '');
        break;
      case 'anthropic':
        apiKey = sanitizeApiKey(process.env.ANTHROPIC_API_KEY || process.env.AI_API_KEY || '');
        break;
      case 'deepseek':
        apiKey = sanitizeApiKey(process.env.DEEPSEEK_API_KEY || process.env.AI_API_KEY || '');
        break;
      case 'mistral':
        apiKey = sanitizeApiKey(process.env.MISTRAL_API_KEY || process.env.AI_API_KEY || '');
        break;
      case 'nvidia':
        apiKey = sanitizeApiKey(process.env.NVIDIA_API_KEY || process.env.AI_API_KEY || '');
        break;
      case 'openrouter':
        apiKey = sanitizeApiKey(process.env.OPENROUTER_API_KEY || process.env.AI_API_KEY || '');
        break;
      case 'custom':
        apiKey = sanitizeApiKey(process.env.CUSTOM_API_KEY || process.env.AI_API_KEY || '');
        break;
    }
  }

  // Model
  const headerModel = (req.headers['x-ai-model'] as string) || '';
  const bodyModel = (req.body?.model as string) || '';
  const model = remapProviderModel(provider, headerModel || bodyModel || process.env.AI_MODEL || DEFAULT_MODELS[provider]);

  // DeepSeek thinking-mode effort control (header/body/env), validated against the API vocabulary
  let reasoningEffort: string | undefined;
  if (provider === 'deepseek') {
    const rawEffort = String(
      (req.headers['x-ai-reasoning-effort'] as string) ||
        req.body?.reasoningEffort ||
        process.env.DEEPSEEK_REASONING_EFFORT ||
        ''
    )
      .toLowerCase()
      .trim();
    if (rawEffort && DEEPSEEK_REASONING_EFFORTS.has(rawEffort)) {
      reasoningEffort = rawEffort;
    }
  }

  // Base URL — SSRF protection:
  // A client-supplied baseUrl is honored ONLY (a) for the local `custom` provider and
  // restricted to loopback/RFC1918 hosts, or (b) when the client also supplied its OWN
  // API key (BYOK against their own gateway). A server env key is never sent to a
  // client-chosen URL. Une passerelle distante doit être HTTPS et résoudre vers une
  // adresse publique : sinon le serveur pouvait être utilisé comme proxy interne.
  const headerBaseUrl = (req.headers['x-ai-base-url'] as string) || '';
  const bodyBaseUrl = (req.body?.baseUrl as string) || '';
  const clientBaseUrl = headerBaseUrl || bodyBaseUrl;

  if (clientBaseUrl) {
    if (provider === 'custom') {
      if (!isAllowedLocalBaseUrl(clientBaseUrl)) {
        throw invalidBaseUrlError(
          'URL locale non autorisée : seuls localhost / réseau privé (Ollama) sont acceptés pour le fournisseur Custom.'
        );
      }
    } else if (!clientProvidedKey) {
      const error: any = new Error(
        'URL personnalisée interdite sans clé API client : fournis ta propre clé pour utiliser une passerelle personnalisée.'
      );
      error.code = 'BASE_URL_REQUIRES_CLIENT_KEY';
      error.statusCode = 400;
      throw error;
    } else {
      await assertSafeRemoteBaseUrl(clientBaseUrl);
    }
  }

  const baseUrl = clientBaseUrl || process.env.AI_BASE_URL || DEFAULT_BASE_URLS[provider] || '';

  // Validation: Custom/Local endpoints don't strictly require a key
  if (provider !== 'custom' && !apiKey) {
    const error: any = new Error(
      `Clé API requise pour le fournisseur ${provider.toUpperCase()}. Renseignez votre clé ou configurez une variable d'environnement.`
    );
    error.code = 'API_KEY_REQUIRED';
    error.statusCode = 401;
    throw error;
  }

  return { provider, apiKey, model, baseUrl, clientProvidedKey: Boolean(clientProvidedKey), reasoningEffort };
}

/**
 * Résout la configuration IA uniquement à partir des variables d'environnement
 * du serveur (sans requête HTTP ni clé d'élève). Utilisée pour les traitements
 * de fond (génération des insights précalculés) et les scripts CLI.
 * Retourne null si aucun fournisseur exploitable n'est configuré.
 */
export function resolveServerAIConfig(env: NodeJS.ProcessEnv = process.env): ResolvedAIConfig | null {
  let provider = (env.AI_PROVIDER || '').trim().toLowerCase() as SupportedProvider;
  const validProviders: SupportedProvider[] = [
    'gemini',
    'groq',
    'openai',
    'anthropic',
    'deepseek',
    'mistral',
    'nvidia',
    'openrouter',
    'custom',
  ];
  if (!provider || !validProviders.includes(provider)) {
    if (env.GEMINI_API_KEY) provider = 'gemini';
    else if (env.GROQ_API_KEY) provider = 'groq';
    else if (env.OPENAI_API_KEY) provider = 'openai';
    else if (env.ANTHROPIC_API_KEY) provider = 'anthropic';
    else if (env.DEEPSEEK_API_KEY) provider = 'deepseek';
    else if (env.MISTRAL_API_KEY) provider = 'mistral';
    else if (env.NVIDIA_API_KEY) provider = 'nvidia';
    else if (env.OPENROUTER_API_KEY) provider = 'openrouter';
    else if (env.OLLAMA_BASE_URL || env.AI_BASE_URL) provider = 'custom';
    else return null;
  }

  let apiKey = '';
  switch (provider) {
    case 'gemini':
      apiKey = sanitizeApiKey(env.GEMINI_API_KEY || env.AI_API_KEY || '');
      break;
    case 'groq':
      apiKey = sanitizeApiKey(env.GROQ_API_KEY || env.AI_API_KEY || '');
      break;
    case 'openai':
      apiKey = sanitizeApiKey(env.OPENAI_API_KEY || env.AI_API_KEY || '');
      break;
    case 'anthropic':
      apiKey = sanitizeApiKey(env.ANTHROPIC_API_KEY || env.AI_API_KEY || '');
      break;
    case 'deepseek':
      apiKey = sanitizeApiKey(env.DEEPSEEK_API_KEY || env.AI_API_KEY || '');
      break;
    case 'mistral':
      apiKey = sanitizeApiKey(env.MISTRAL_API_KEY || env.AI_API_KEY || '');
      break;
    case 'nvidia':
      apiKey = sanitizeApiKey(env.NVIDIA_API_KEY || env.AI_API_KEY || '');
      break;
    case 'openrouter':
      apiKey = sanitizeApiKey(env.OPENROUTER_API_KEY || env.AI_API_KEY || '');
      break;
    case 'custom':
      apiKey = sanitizeApiKey(env.CUSTOM_API_KEY || env.AI_API_KEY || '');
      break;
  }

  const baseUrl = (env.AI_BASE_URL || DEFAULT_BASE_URLS[provider] || (provider === 'custom' ? env.OLLAMA_BASE_URL || '' : '') || '').replace(/\/+$/, '');
  if (provider === 'custom' && !baseUrl) return null;
  if (provider !== 'custom' && !apiKey) return null;

  const model = remapProviderModel(provider, env.AI_MODEL || DEFAULT_MODELS[provider]);

  let reasoningEffort: string | undefined;
  if (provider === 'deepseek') {
    const rawEffort = String(env.DEEPSEEK_REASONING_EFFORT || '').toLowerCase().trim();
    if (rawEffort && DEEPSEEK_REASONING_EFFORTS.has(rawEffort)) reasoningEffort = rawEffort;
  }

  return {
    provider,
    apiKey,
    model,
    baseUrl,
    clientProvidedKey: false,
    ...(reasoningEffort ? { reasoningEffort } : {}),
  };
}
