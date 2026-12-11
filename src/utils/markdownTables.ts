export type TableAlignment = 'left' | 'center' | 'right';

export interface MarkdownTableBlock {
  start: number;
  end: number;
  startLine: number;
  endLine: number;
  header: string[];
  align: TableAlignment[];
  rows: string[][];
}

export function splitMarkdownTableRow(line: string): string[] {
  let value = line.trim();
  if (value.startsWith('|')) value = value.slice(1);
  if (value.endsWith('|') && !value.endsWith('\\|')) value = value.slice(0, -1);
  return value.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

function parseTableAlignment(separator: string): TableAlignment[] {
  return splitMarkdownTableRow(separator).map((cell) => {
    const value = cell.trim();
    if (value.startsWith(':') && value.endsWith(':')) return 'center';
    if (value.endsWith(':')) return 'right';
    return 'left';
  });
}

function isTableSeparator(line: string): boolean {
  const cells = splitMarkdownTableRow(line);
  return (
    cells.length > 0 &&
    cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim())) &&
    (line.includes('|') || cells.length > 1)
  );
}

/**
 * Repère les tableaux Markdown hors blocs de code.
 * GFM : ligne d'en-tête, ligne de séparation, puis lignes de données.
 */
export function findMarkdownTables(
  input: string
): MarkdownTableBlock[] {
  const lines = input.split('\n');
  const offsets: number[] = [];
  let offset = 0;
  for (const line of lines) {
    offsets.push(offset);
    offset += line.length + 1;
  }

  const tables: MarkdownTableBlock[] = [];
  let inFence = false;

  for (let i = 0; i < lines.length - 1; i++) {
    const current = lines[i];
    if (/^\s*```/.test(current)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (!current.includes('|') || !isTableSeparator(lines[i + 1])) continue;

    const header = splitMarkdownTableRow(current);
    const align = parseTableAlignment(lines[i + 1]);
    if (header.length === 0 || align.length === 0 || header.length !== align.length) continue;

    const rows: string[][] = [];
    let lastLine = i + 1;
    for (let j = i + 2; j < lines.length; j++) {
      const row = lines[j];
      if (!row.trim() || !row.includes('|') || /^\s*```/.test(row)) break;
      const cells = splitMarkdownTableRow(row);
      if (cells.length === 0) break;
      while (cells.length < header.length) cells.push('');
      rows.push(cells.slice(0, header.length));
      lastLine = j;
    }

    const start = offsets[i];
    const end = offsets[lastLine] + lines[lastLine].length;
    tables.push({ start, end, startLine: i, endLine: lastLine, header, align, rows });
    i = lastLine;
  }

  return tables;
}
