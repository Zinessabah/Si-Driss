/**
 * Filtre de streaming pour les blocs de raisonnement `<think>…</think>`.
 *
 * Certains modèles (DeepSeek, Qwen, Gemini thinking…) mélangent leur
 * raisonnement au texte de réponse. Ce filtre retire le raisonnement au fil
 * de l'eau, y compris quand une balise est coupée entre deux chunks SSE :
 * - balises `<think>`, `<thinking …>` correctement appariées ;
 * - préambule sans balise ouvrante terminé par `</think>` (ex. un modèle qui
 *   oublie `<think>` au début) — détecté grâce à une petite mémoire tampon
 *   initiale de 400 caractères ;
 * - bloc `<think>` non fermé : tout le raisonnement est abandonné au flush.
 */

export const LEAD_BUFFER_LIMIT = 400;

const OPEN_TAG_RE = /<think(?:ing)?(?:\s[^>]*)?>/i;
const CLOSE_TAG_RE = /<\/think(?:ing)?\s*>/i;

function partialOpenTagLen(lower: string): number {
  const idx = lower.lastIndexOf('<');
  if (idx === -1) return 0;
  const tail = lower.slice(idx);
  if (tail === '<') return tail.length;
  if ('<think'.startsWith(tail) || '<thinking'.startsWith(tail)) return tail.length;
  // Balise ouvrante avec attributs dont le `>` n'est pas encore arrivé.
  if (/^<think(?:ing)?[\s]/.test(tail) && !tail.includes('>')) return tail.length;
  return 0;
}

function partialCloseTagLen(lower: string): number {
  const idx = lower.lastIndexOf('<');
  if (idx === -1) return 0;
  const tail = lower.slice(idx);
  if (tail === '<') return tail.length;
  if ('</think>'.startsWith(tail) || '</thinking>'.startsWith(tail)) return tail.length;
  if (/^<\/think(?:ing)?\s*$/.test(tail)) return tail.length;
  return 0;
}

export class ThinkingFilter {
  private buffer = '';
  private inThink = false;
  private answerStarted = false;
  private leadBufferLimit: number;

  constructor(options: { leadBufferLimit?: number } = {}) {
    this.leadBufferLimit = options.leadBufferLimit ?? LEAD_BUFFER_LIMIT;
  }

  feed(chunk: string): string {
    if (!chunk) return '';
    this.buffer += chunk;
    return this.process(false);
  }

  flush(): string {
    const out = this.process(true);
    this.buffer = '';
    this.inThink = false;
    return out;
  }

  private process(final: boolean): string {
    let out = '';

    while (this.buffer.length > 0) {
      const lower = this.buffer.toLowerCase();

      if (this.inThink) {
        const closeMatch = CLOSE_TAG_RE.exec(this.buffer);
        if (!closeMatch) {
          if (final) {
            this.buffer = '';
            break;
          }
          const keep = partialCloseTagLen(lower);
          this.buffer = keep > 0 ? this.buffer.slice(-keep) : '';
          break;
        }
        this.buffer = this.buffer.slice(closeMatch.index + closeMatch[0].length);
        this.inThink = false;
        this.answerStarted = true;
        continue;
      }

      // Balise ouvrante complète ?
      const openMatch = OPEN_TAG_RE.exec(this.buffer);
      if (openMatch) {
        out += this.buffer.slice(0, openMatch.index);
        this.buffer = this.buffer.slice(openMatch.index + openMatch[0].length);
        this.inThink = true;
        this.answerStarted = true;
        continue;
      }

      // Balise ouvrante coupée à la fin du chunk : on garde le suffixe.
      const partialOpen = !final ? partialOpenTagLen(lower) : 0;
      if (partialOpen > 0) {
        out += this.buffer.slice(0, this.buffer.length - partialOpen);
        this.buffer = this.buffer.slice(this.buffer.length - partialOpen);
        break;
      }

      if (!this.answerStarted) {
        // Préambule sans balise ouvrante : tout ce qui précède </think> est du raisonnement.
        const closeMatch = CLOSE_TAG_RE.exec(this.buffer);
        if (closeMatch) {
          this.buffer = this.buffer.slice(closeMatch.index + closeMatch[0].length);
          this.answerStarted = true;
          continue;
        }
        const partialClose = !final ? partialCloseTagLen(lower) : 0;
        if (!final && this.buffer.length <= this.leadBufferLimit) {
          // On attend d'avoir assez de texte (ou la fin) pour savoir s'il s'agit
          // d'un préambule de raisonnement. On protège un éventuel `</think` partiel.
          if (partialClose > this.buffer.length) {
            this.buffer = '';
            break;
          }
          break;
        }
        if (partialClose > 0) {
          out += this.buffer.slice(0, this.buffer.length - partialClose);
          this.buffer = this.buffer.slice(this.buffer.length - partialClose);
          break;
        }
        this.answerStarted = true;
        out += this.buffer;
        this.buffer = '';
        break;
      }

      // Réponse en cours, aucune balise : on émet tel quel.
      out += this.buffer;
      this.buffer = '';
      break;
    }

    return out;
  }
}

/** Nettoie un texte complet (réponse non streamée) des blocs de raisonnement. */
export function stripThinkingTags(text: string): string {
  if (!text) return '';
  const filter = new ThinkingFilter({ leadBufferLimit: 0 });
  return `${filter.feed(text)}${filter.flush()}`;
}
