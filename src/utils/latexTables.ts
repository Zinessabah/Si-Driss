/**
 * Détection et analyse des tableaux LaTeX (`array`, `tabular`) produits par les modèles.
 * KaTeX ne supporte pas `\multicolumn` ; ces tableaux sont donc convertis en tableaux HTML
 * (avec colspan, alignements et filets) pour un rendu fiable dans le chat.
 */

export type LatexTableAlign = 'left' | 'center' | 'right';

export interface LatexTableCell {
  content: string;
  colSpan: number;
  align: LatexTableAlign;
}

export interface LatexTableRow {
  cells: LatexTableCell[];
}

export interface LatexTableBlock {
  /** Position de début dans le texte (délimiteurs $$ / \[ / \arraystretch inclus). */
  start: number;
  /** Position de fin dans le texte. */
  end: number;
  env: 'array' | 'tabular';
  columnSpec: string;
  rows: LatexTableRow[];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Trouve l'accolade fermante correspondant à `openIndex` (gère les échappements). */
function findMatchingBrace(input: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < input.length; i++) {
    const ch = input[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function alignFromSpec(spec: string): LatexTableAlign {
  const cleaned = spec
    .replace(/@\{[^}]*\}/g, '')
    .replace(/!\{[^}]*\}/g, '')
    .replace(/\|/g, '')
    .trim();
  const first = cleaned[0];
  if (first === 'l') return 'left';
  if (first === 'r') return 'right';
  return 'center';
}

/** Extrait l'alignement de chaque colonne de la spécification (`|c|l|r|p{...}`). */
export function parseColumnAlignments(spec: string): LatexTableAlign[] {
  const alignments: LatexTableAlign[] = [];
  let i = 0;
  while (i < spec.length) {
    const ch = spec[i];
    if (ch === '|' || /\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '@' || ch === '!' || ch === '>' || ch === '<') {
      i++;
      while (i < spec.length && /\s/.test(spec[i])) i++;
      if (spec[i] === '{') {
        const close = findMatchingBrace(spec, i);
        i = close === -1 ? spec.length : close + 1;
      }
      continue;
    }
    if (ch === 'p' || ch === 'm' || ch === 'b') {
      alignments.push('left');
      i++;
      while (i < spec.length && /\s/.test(spec[i])) i++;
      if (spec[i] === '{') {
        const close = findMatchingBrace(spec, i);
        i = close === -1 ? spec.length : close + 1;
      }
      continue;
    }
    if (ch === 'X') {
      alignments.push('center');
      i++;
      continue;
    }
    if (ch === 'l' || ch === 'c' || ch === 'r') {
      alignments.push(ch === 'l' ? 'left' : ch === 'r' ? 'right' : 'center');
    }
    i++;
  }
  return alignments;
}

function parseCell(raw: string, fallbackAlign: LatexTableAlign): LatexTableCell {
  let content = raw.trim();
  let colSpan = 1;
  let align = fallbackAlign;

  const multicolumnMatch = content.match(/^\\multicolumn\s*/);
  if (multicolumnMatch) {
    let cursor = multicolumnMatch[0].length;
    const readGroup = (): string | null => {
      while (cursor < content.length && /\s/.test(content[cursor])) cursor++;
      if (content[cursor] !== '{') return null;
      const close = findMatchingBrace(content, cursor);
      if (close === -1) return null;
      const value = content.slice(cursor + 1, close);
      cursor = close + 1;
      return value;
    };

    const spanText = readGroup();
    const spec = readGroup();
    const inner = readGroup();
    if (spanText !== null && spec !== null && inner !== null) {
      const span = Number.parseInt(spanText.trim(), 10);
      if (Number.isFinite(span) && span > 0) colSpan = span;
      align = alignFromSpec(spec);
      const trailing = content.slice(cursor).trim();
      content = trailing ? `${inner} ${trailing}` : inner;
    }
  }

  return { content: content.trim(), colSpan, align };
}

function splitTopLevelCells(rowSource: string): string[] {
  const cells: string[] = [];
  let current = '';
  let depth = 0;
  for (let i = 0; i < rowSource.length; i++) {
    const ch = rowSource[i];
    if (ch === '\\' && i + 1 < rowSource.length) {
      current += ch + rowSource[i + 1];
      i++;
      continue;
    }
    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth = Math.max(0, depth - 1);
    }
    if (ch === '&' && depth === 0) {
      cells.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  cells.push(current);
  return cells;
}

/** Analyse le corps d'un array/tabular (lignes séparées par `\\`, cellules par `&`). */
export function parseLatexTableBody(body: string, columnSpec: string): LatexTableRow[] {
  const columnAlignments = parseColumnAlignments(columnSpec);
  const rawRows: string[] = [];
  let currentRow = '';
  let depth = 0;
  let i = 0;

  const ruleLengthAt = (pos: number): number => {
    const rest = body.slice(pos);
    const simple = rest.match(/^\\(?:hline|toprule|midrule|bottomrule|hdashline)(?![a-zA-Z])/);
    if (simple) return simple[0].length;
    const cline = rest.match(/^\\cline\s*\{/);
    if (cline) {
      const braceIndex = pos + cline[0].length - 1;
      const close = findMatchingBrace(body, braceIndex);
      if (close !== -1) return close - pos + 1;
    }
    return 0;
  };

  while (i < body.length) {
    const ch = body[i];
    if (ch === '\\') {
      const skipped = depth === 0 ? ruleLengthAt(i) : 0;
      if (skipped > 0) {
        i += skipped;
        continue;
      }
      if (depth === 0 && body[i + 1] === '\\') {
        rawRows.push(currentRow);
        currentRow = '';
        i += 2;
        // Espacement optionnel après \\ : \\[1.5ex]
        if (body[i] === '[') {
          const closeBracket = body.indexOf(']', i + 1);
          if (closeBracket !== -1) i = closeBracket + 1;
        }
        continue;
      }
      if (i + 1 < body.length) {
        currentRow += ch + body[i + 1];
        i += 2;
        continue;
      }
      currentRow += ch;
      i++;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') depth = Math.max(0, depth - 1);
    currentRow += ch;
    i++;
  }
  if (currentRow.trim() !== '') rawRows.push(currentRow);

  const rows: LatexTableRow[] = [];
  for (const rawRow of rawRows) {
    if (rawRow.trim() === '') continue;
    const rawCells = splitTopLevelCells(rawRow);
    let columnCursor = 0;
    const cells: LatexTableCell[] = rawCells.map((rawCell) => {
      const fallbackAlign = columnAlignments[columnCursor] || 'center';
      const cell = parseCell(rawCell, fallbackAlign);
      columnCursor += cell.colSpan;
      return cell;
    });
    rows.push({ cells });
  }
  return rows;
}

/**
 * Repère tous les tableaux `array`/`tabular` complets dans un texte, y compris
 * lorsqu'ils sont encadrés par `$$...$$`, `$...$`, `\[...\]` ou précédés de
 * `\renewcommand{\arraystretch}{...}`.
 */
export function findLatexTables(input: string): LatexTableBlock[] {
  const blocks: LatexTableBlock[] = [];
  if (!input || !input.includes('\\begin{')) return blocks;

  const beginRegex = /\\begin\{(array|tabular)\}/g;
  let match: RegExpExecArray | null;

  while ((match = beginRegex.exec(input)) !== null) {
    const env = match[1] as 'array' | 'tabular';
    const beginStart = match.index;
    const endToken = `\\end{${env}}`;
    const endIdx = input.indexOf(endToken, beginStart + match[0].length);
    if (endIdx === -1) continue;

    const afterBegin = beginStart + match[0].length;
    let specCursor = afterBegin;
    while (specCursor < input.length && /\s/.test(input[specCursor])) specCursor++;

    let columnSpec = '';
    let bodyStart = afterBegin;
    if (input[specCursor] === '{') {
      const close = findMatchingBrace(input, specCursor);
      if (close !== -1) {
        columnSpec = input.slice(specCursor + 1, close).trim();
        bodyStart = close + 1;
      }
    }

    const rows = parseLatexTableBody(input.slice(bodyStart, endIdx), columnSpec);
    const blockEnd = endIdx + endToken.length;
    if (rows.length === 0) {
      beginRegex.lastIndex = blockEnd;
      continue;
    }

    // Préfixe éventuel \renewcommand{\arraystretch}{...} / \def\arraystretch{...}
    let outerStart = beginStart;
    const beforeBegin = input.slice(0, beginStart);
    const stretchMatch = beforeBegin.match(
      /(?:\\renewcommand\s*\{\\arraystretch\}\s*\{[^}]*\}|\\def\\arraystretch\s*\{[^}]*\})\s*$/
    );
    if (stretchMatch) outerStart = beginStart - stretchMatch[0].length;

    // Délimiteurs englobants éventuels : $$ ... $$, $ ... $, \[ ... \]
    const beforeArray = input.slice(0, outerStart);
    const openDelimMatch = beforeArray.match(/(\$\$|\\\[|\$)\s*$/);
    let closeDelim = '';
    if (openDelimMatch) {
      const openDelim = openDelimMatch[1];
      const expectedClose = openDelim === '$$' ? '$$' : openDelim === '\\[' ? '\\]' : '$';
      const afterBlock = input.slice(blockEnd);
      const closeMatch = afterBlock.match(new RegExp(`^\\s*${escapeRegExp(expectedClose)}`));
      if (closeMatch) {
        outerStart -= openDelimMatch[0].length;
        closeDelim = expectedClose;
      }
    }

    let outerEnd = blockEnd;
    if (closeDelim) {
      const afterBlock = input.slice(blockEnd);
      const closeMatch = afterBlock.match(new RegExp(`^\\s*${escapeRegExp(closeDelim)}`));
      if (closeMatch) outerEnd = blockEnd + closeMatch[0].length;
    }

    blocks.push({ start: outerStart, end: outerEnd, env, columnSpec, rows });
    beginRegex.lastIndex = outerEnd;
  }

  return blocks;
}
