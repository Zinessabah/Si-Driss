/**
 * Budget de contexte en tokens.
 *
 * Estimation volontairement sans dépendance (pas de tiktoken) : conservative
 * pour le français, l'arabe et le LaTeX (mots × 1,3 avec plancher 1 token
 * pour 4 caractères). Sert à tronquer proprement un contexte documentaire en
 * incluant l'avis de troncature DANS le budget.
 */

export interface TokenBudgetResult {
  text: string;
  truncated: boolean;
  tokensBefore: number;
  tokensAfter: number;
}

export function estimateTokens(input: string): number {
  const s = String(input ?? '');
  if (!s.trim()) return 0;
  const words = s.trim().split(/\s+/).length;
  return Math.max(Math.ceil(s.length / 4), Math.ceil(words * 1.3));
}

export function buildTruncationNotice(maxTokens: number): string {
  return `\n\n[Texte tronqué pour respecter le budget de contexte (${maxTokens} tokens).]`;
}

function longestPrefixWithinBudget(text: string, maxTokens: number): number {
  if (maxTokens <= 0) return 0;
  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (estimateTokens(text.slice(0, mid)) <= maxTokens) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return low;
}

/**
 * Tronque un texte pour qu'il tienne dans `maxTokens` (avis de troncature inclus).
 * La coupe se fait autant que possible sur une frontière de mot/ligne.
 */
export function truncateToTokenBudget(
  input: string,
  maxTokens: number,
  options: { notice?: string } = {}
): TokenBudgetResult {
  const text = String(input ?? '');
  const tokensBefore = estimateTokens(text);

  if (!text || tokensBefore <= maxTokens) {
    return { text, truncated: false, tokensBefore, tokensAfter: tokensBefore };
  }

  if (!Number.isFinite(maxTokens) || maxTokens <= 0) {
    return { text: '', truncated: true, tokensBefore, tokensAfter: 0 };
  }

  const notice = options.notice ?? buildTruncationNotice(maxTokens);
  const noticeTokens = estimateTokens(notice);
  const bodyBudget = maxTokens - noticeTokens;

  if (bodyBudget <= 0) {
    return {
      text: notice.trim(),
      truncated: true,
      tokensBefore,
      tokensAfter: estimateTokens(notice.trim()),
    };
  }

  let cut = longestPrefixWithinBudget(text, bodyBudget);
  // Recul vers une frontière de mot ou de ligne pour ne pas couper au milieu d'un mot.
  if (cut > 0 && cut < text.length && !/\s/.test(text[cut] || '')) {
    const lastSpace = Math.max(text.lastIndexOf(' ', cut), text.lastIndexOf('\n', cut));
    if (lastSpace > cut * 0.5) cut = lastSpace;
  }
  let body = text.slice(0, cut).trimEnd();
  let result = `${body}${notice}`;
  let tokensAfter = estimateTokens(result);

  // Marge de sécurité si l'estimation du préfixe + avis dépasse légèrement.
  let guard = 0;
  while (tokensAfter > maxTokens && body.length > 0 && guard++ < 8) {
    cut = Math.floor(body.length * 0.95);
    if (cut > 0 && cut < body.length && !/\s/.test(body[cut] || '')) {
      const lastSpace = Math.max(body.lastIndexOf(' ', cut), body.lastIndexOf('\n', cut));
      if (lastSpace > cut * 0.5) cut = lastSpace;
    }
    body = body.slice(0, cut).trimEnd();
    result = `${body}${notice}`;
    tokensAfter = estimateTokens(result);
  }

  return { text: result, truncated: true, tokensBefore, tokensAfter };
}

/**
 * Lit le budget de contexte optionnel `SI_DRISS_CONTEXT_TOKEN_BUDGET`.
 * Retourne null si absent/invalide (les limites en caractères existantes restent alors utilisées).
 */
export function getContextTokenBudget(env: NodeJS.ProcessEnv = process.env): number | null {
  const raw = String(env.SI_DRISS_CONTEXT_TOKEN_BUDGET ?? '').trim();
  if (!raw) return null;
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.max(200, Math.min(120_000, n));
}
