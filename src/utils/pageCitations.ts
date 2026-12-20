/**
 * Découpage des citations de pages `[p.N]` dans une réponse assistant.
 *
 * Les marqueurs sont reconnus uniquement en prose : ils sont ignorés à
 * l'intérieur des formules mathématiques (`$...$`, `$$...$$`, `\(...\)`,
 * `\[...\]`, environnements `\begin{...}`) et des blocs de code (```...```
 * ou `...`), où ils pourraient appartenir au contenu lui-même.
 */

export type PageCitationSegment =
  | { type: 'text'; text: string }
  | { type: 'citation'; page: number; raw: string };

const CITATION_AT = /^\[p\.?\s*(\d{1,4})\]/i;

export function splitPageCitations(text: string): PageCitationSegment[] {
  const src = String(text || '');
  if (!src) return [];

  const segments: PageCitationSegment[] = [];
  let textStart = 0;
  let i = 0;
  let inCodeFence = false;
  let inInlineCode = false;
  let inInlineDollar = false;
  let inDisplayDollar = false;
  let inParenMath = false;
  let inBracketMath = false;
  let envDepth = 0;

  const pushText = (end: number) => {
    if (end > textStart) segments.push({ type: 'text', text: src.slice(textStart, end) });
  };

  while (i < src.length) {
    const ch = src[i];
    const next = src[i + 1];

    // Bloc de code ```...```
    if (ch === '`' && next === '`' && src[i + 2] === '`') {
      inCodeFence = !inCodeFence;
      i += 3;
      continue;
    }
    if (inCodeFence) {
      i++;
      continue;
    }

    // Code inline `...`
    if (ch === '`' && !inInlineDollar && !inDisplayDollar && !inParenMath && !inBracketMath) {
      inInlineCode = !inInlineCode;
      i++;
      continue;
    }
    if (inInlineCode) {
      i++;
      continue;
    }

    const inMath =
      inInlineDollar || inDisplayDollar || inParenMath || inBracketMath || envDepth > 0;

    if (ch === '\\') {
      if (!inMath) {
        if (next === '(') {
          inParenMath = true;
          i += 2;
          continue;
        }
        if (next === '[') {
          inBracketMath = true;
          i += 2;
          continue;
        }
      } else {
        if (next === ')' && inParenMath) {
          inParenMath = false;
          i += 2;
          continue;
        }
        if (next === ']' && inBracketMath) {
          inBracketMath = false;
          i += 2;
          continue;
        }
      }
      if (src.startsWith('\\begin{', i)) envDepth++;
      else if (src.startsWith('\\end{', i)) envDepth = Math.max(0, envDepth - 1);
      i += 2; // saute le caractère échappé (ex. \$)
      continue;
    }

    if (ch === '$') {
      if (next === '$') {
        inDisplayDollar = !inDisplayDollar;
        i += 2;
      } else {
        inInlineDollar = !inInlineDollar;
        i++;
      }
      continue;
    }

    if (!inMath && ch === '[') {
      const match = CITATION_AT.exec(src.slice(i, i + 16));
      if (match) {
        const page = parseInt(match[1], 10);
        const raw = match[0];
        if (Number.isFinite(page)) {
          pushText(i);
          segments.push({ type: 'citation', page, raw });
          i += raw.length;
          textStart = i;
          continue;
        }
      }
    }

    i++;
  }

  pushText(src.length);
  return segments;
}
