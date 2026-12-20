/**
 * Classification des erreurs des fournisseurs d'IA.
 *
 * Transforme les erreurs brutes (souvent un JSON imbriqué Google/OpenAI…)
 * en catégories exploitables côté API : code HTTP, message utilisateur en
 * français, caractère retryable, et distinction clé invalide / quota.
 */

export type ProviderErrorCategory =
  | 'AUTH'
  | 'RATE_LIMIT'
  | 'QUOTA'
  | 'CONTEXT_LENGTH'
  | 'NETWORK'
  | 'UPSTREAM'
  | 'INVALID_REQUEST'
  | 'UNKNOWN';

export interface ProviderErrorInfo {
  category: ProviderErrorCategory;
  status: number | null;
  retryable: boolean;
  /** Vrai pour une clé refusée / non authentifiée (401 ou 403 d'accès). */
  isAuthError: boolean;
  /** Message clair en français pour l'élève (fourni pour les catégories connues). */
  userMessage?: string;
  rawMessage: string;
}

const PROVIDER_LABELS: Record<string, string> = {
  gemini: 'Gemini',
  groq: 'Groq',
  openai: 'OpenAI',
  anthropic: 'Anthropic (Claude)',
  deepseek: 'DeepSeek',
  mistral: 'Mistral',
  nvidia: 'NVIDIA NIM',
  openrouter: 'OpenRouter',
  custom: 'Ollama / personnalisé',
};

const GEMINI_AUTH_MESSAGE =
  "Clé Gemini refusée par Google (401) : elle est invalide, révoquée ou d'un type non accepté " +
  "(les anciennes clés AIza… non restreintes sont refusées depuis juin 2026). " +
  "Recrée une clé sur https://aistudio.google.com/api-keys (elle commence par AQ.…), " +
  "puis re-saisis-la dans « Choisir Moteur IA ».";

function getProviderLabel(provider?: string): string {
  const key = String(provider || '').toLowerCase();
  return PROVIDER_LABELS[key] || 'Le fournisseur';
}

function extractStatus(err: any, combined: string): number | null {
  const direct = Number(err?.status ?? err?.statusCode ?? err?.response?.status ?? 0);
  if (direct >= 400 && direct < 600) return direct;
  const codeInJson = combined.match(/"code"\s*:\s*(\d{3})\b/);
  if (codeInJson) {
    const n = parseInt(codeInJson[1], 10);
    if (n >= 400 && n < 600) return n;
  }
  const statusMatch = combined.match(/\b(400|401|403|404|408|413|429|500|502|503|504)\b/);
  if (statusMatch) return parseInt(statusMatch[1], 10);
  return null;
}

export function classifyProviderError(err: any, provider?: string): ProviderErrorInfo {
  const rawMessage = String(err?.message ?? err ?? '');
  const combined = `${rawMessage} ${err?.status ?? ''} ${err?.statusCode ?? ''} ${err?.code ?? ''}`.toLowerCase();
  const status = extractStatus(err, combined);
  const isGemini = String(provider || '').toLowerCase() === 'gemini' || /googleapis\.com|gemini/.test(combined);

  const hasInvalidKeySignal =
    combined.includes('access_token_type_unsupported') ||
    combined.includes('api key not valid') ||
    combined.includes('api_key_invalid') ||
    combined.includes('invalid api key') ||
    combined.includes('invalid_api_key') ||
    combined.includes('incorrect api key') ||
    combined.includes('invalid x-api-key') ||
    combined.includes('invalid authentication credentials');

  // 1. Clé refusée / non authentifiée
  if (hasInvalidKeySignal || status === 401) {
    const userMessage =
      isGemini
        ? GEMINI_AUTH_MESSAGE
        : `Clé ${getProviderLabel(provider)} refusée par le fournisseur (401). ` +
          'Vérifie que la clé est complète et active, ou régénère-la, puis re-saisis-la dans « Choisir Moteur IA ».';
    return {
      category: 'AUTH',
      status: status ?? 401,
      retryable: false,
      isAuthError: true,
      userMessage,
      rawMessage,
    };
  }

  if (status === 403 || combined.includes('permission_denied') || combined.includes('forbidden')) {
    return {
      category: 'AUTH',
      status: 403,
      retryable: false,
      isAuthError: true,
      userMessage:
        `Accès refusé par ${getProviderLabel(provider)} (403). ` +
        'Vérifie les restrictions de la clé (API autorisée, IP, référent) et que l’API est bien activée pour ce projet.',
      rawMessage,
    };
  }

  // 2. Quota épuisé (ne pas confondre avec une limite de débit temporaire)
  if (
    combined.includes('insufficient_quota') ||
    combined.includes('exceeded your current quota') ||
    combined.includes('credit balance is too low') ||
    combined.includes('no credits remaining') ||
    combined.includes('billing')
  ) {
    return {
      category: 'QUOTA',
      status: status ?? 429,
      retryable: false,
      isAuthError: false,
      userMessage:
        `Le quota ou le crédit ${getProviderLabel(provider)} est épuisé. ` +
        'Attends la réinitialisation, ajoute du crédit ou choisis un autre moteur IA dans « Choisir Moteur IA ».',
      rawMessage,
    };
  }

  // 3. Limite de débit temporaire
  if (status === 429 || combined.includes('rate limit') || combined.includes('rate_limit') || combined.includes('too many requests') || combined.includes('resource_exhausted')) {
    return {
      category: 'RATE_LIMIT',
      status: 429,
      retryable: true,
      isAuthError: false,
      userMessage: 'Limite de requêtes atteinte temporairement (429). Patiente une minute avant de réessayer.',
      rawMessage,
    };
  }

  // 4. Contexte trop long
  if (
    combined.includes('context length') ||
    combined.includes('context_length_exceeded') ||
    combined.includes('maximum context') ||
    combined.includes('token limit') ||
    combined.includes('context window')
  ) {
    return {
      category: 'CONTEXT_LENGTH',
      status,
      retryable: false,
      isAuthError: false,
      userMessage:
        'Le document sélectionné est trop long pour la fenêtre de contexte du modèle. ' +
        'Réduis le nombre de documents joints ou choisis un modèle avec un contexte plus large.',
      rawMessage,
    };
  }

  // 5. Erreur réseau / délai
  if (
    combined.includes('fetch failed') ||
    combined.includes('econnreset') ||
    combined.includes('etimedout') ||
    combined.includes('enotfound') ||
    combined.includes('connection refused') ||
    combined.includes('timeout') ||
    combined.includes('timed out')
  ) {
    return {
      category: 'NETWORK',
      status,
      retryable: true,
      isAuthError: false,
      userMessage: 'Impossible de joindre le fournisseur IA (réseau ou délai dépassé). Réessaie dans un instant.',
      rawMessage,
    };
  }

  // 6. Fournisseur indisponible
  if (status === 500 || status === 502 || status === 503 || status === 504 || combined.includes('unavailable') || combined.includes('overloaded')) {
    return {
      category: 'UPSTREAM',
      status: status ?? 503,
      retryable: true,
      isAuthError: false,
      userMessage: 'Les serveurs de l’IA connaissent une forte affluence temporaire. Réessaie dans quelques secondes.',
      rawMessage,
    };
  }

  // 7. Requête invalide
  if (status === 400 || status === 404 || status === 413 || combined.includes('invalid argument')) {
    return {
      category: 'INVALID_REQUEST',
      status: status ?? 400,
      retryable: false,
      isAuthError: false,
      rawMessage,
    };
  }

  return {
    category: 'UNKNOWN',
    status,
    retryable: false,
    isAuthError: false,
    rawMessage,
  };
}
