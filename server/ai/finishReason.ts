/**
 * Détection des fins de génération tronquées par la limite de sortie du modèle.
 * Couvre les conventions OpenAI (`length`), Anthropic (`max_tokens`) et Gemini
 * (`MAX_TOKENS` / `max_output_tokens`).
 */
export function isTruncatedFinishReason(reason: unknown): boolean {
  if (reason == null) return false;
  const value = String(reason).toLowerCase().trim();
  if (!value) return false;
  if (value === 'length' || value === 'max_tokens' || value === 'max_output_tokens') return true;
  if (value === 'max_tokens_reached' || value === 'max_token') return true;
  return value.includes('max_tokens') || value.includes('max_output_tokens');
}
