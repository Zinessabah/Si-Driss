import type { Response } from 'express';

export function sseWrite(res: Response, payload: object): void {
  if (res.writableEnded || res.destroyed) return;
  try {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  } catch {}
}

/**
 * Parser SSE partagé (Anthropic + fournisseurs OpenAI-compatibles).
 * Gère le buffering de lignes, les fins CRLF (\r\n), le préfixe `data:` avec ou sans espace,
 * le vidage final du buffer à la fermeture du flux, la sentinelle [DONE], et l'arrêt propre.
 */
export async function pipeSseEvents(
  body: ReadableStream<Uint8Array>,
  handlers: {
    onEvent: (payload: any) => void;
    /** Quand vrai, le flux est annulé et la lecture s'arrête (client déconnecté). */
    shouldStop?: () => boolean;
  }
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const processLine = (rawLine: string): boolean => {
    const line = rawLine.replace(/\r$/, '');
    if (!line.startsWith('data:')) return false;
    const rawData = line.slice(5).trim();
    if (!rawData) return false;
    if (rawData === '[DONE]') return true;
    try {
      handlers.onEvent(JSON.parse(rawData));
    } catch {
      /* fragment non JSON : ignoré */
    }
    return false;
  };

  try {
    while (true) {
      if (handlers.shouldStop?.()) {
        await reader.cancel().catch(() => {});
        return;
      }
      const { done, value } = await reader.read();
      if (done) {
        buffer += decoder.decode();
        if (buffer.trim()) {
          for (const trailingLine of buffer.split('\n')) {
            if (processLine(trailingLine)) return;
          }
        }
        return;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (processLine(line)) return;
      }
    }
  } finally {
    reader.releaseLock?.();
  }
}
