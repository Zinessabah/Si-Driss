import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import 'katex/contrib/mhchem';
import { findLatexTables, parseLatexTableBody } from './latexTables';

const TABLEAU_AVANCEMENT = String.raw`Dressons le tableau d'avancement de la transformation :

\begin{array}{|c|c|c|c|c|c|c|}
\hline
\text{Équation chimique} & \multicolumn{6}{c|}{\text{CaCO}_{3(s)} + 2\text{H}_3\text{O}^+_{(aq)} \longrightarrow \text{Ca}^{2+}_{(aq)} + \text{CO}_{2(g)} + 3\text{H}_2\text{O}_{(l)}} \\
\hline
\text{État du système} & \text{Avancement} & \multicolumn{5}{c|}{\text{Quantités de matière (mol)}} \\
\hline
\text{État initial} & x = 0 & n_i(\text{CaCO}_3) = 2{,}0 \times 10^{-2} & n_i(\text{H}_3\text{O}^+) = 1{,}0 \times 10^{-2} & 0 & 0 & \text{En grand excès} \\
\hline
\text{En cours} & x(t) & 2{,}0 \times 10^{-2} - x(t) & 1{,}0 \times 10^{-2} - 2x(t) & x(t) & x(t) & \text{En grand excès} \\
\hline
\text{État maximal} & x_{\max} & 2{,}0 \times 10^{-2} - x_{\max} & 1{,}0 \times 10^{-2} - 2x_{\max} & x_{\max} & x_{\max} & \text{En grand excès} \\
\hline
\end{array}`;

test('findLatexTables détecte le tableau d\'avancement et ses lignes', () => {
  const tables = findLatexTables(TABLEAU_AVANCEMENT);
  assert.equal(tables.length, 1);
  const table = tables[0];
  assert.equal(table.env, 'array');
  assert.equal(table.columnSpec, '|c|c|c|c|c|c|c|');
  assert.equal(table.rows.length, 5);

  // Ligne 1 : libellé + ligne d'équation en \multicolumn{6}
  assert.equal(table.rows[0].cells.length, 2);
  assert.equal(table.rows[0].cells[0].content, '\\text{Équation chimique}');
  assert.equal(table.rows[0].cells[0].colSpan, 1);
  assert.equal(table.rows[0].cells[1].colSpan, 6);
  assert.equal(table.rows[0].cells[1].align, 'center');
  assert.ok(table.rows[0].cells[1].content.includes('CaCO'));
  assert.ok(table.rows[0].cells[1].content.includes('\\longrightarrow'));

  // Ligne 2 : libellé + Avancement + \multicolumn{5}
  assert.equal(table.rows[1].cells.length, 3);
  assert.equal(table.rows[1].cells[2].colSpan, 5);

  // Lignes de données : 7 cellules
  for (const rowIndex of [2, 3, 4]) {
    assert.equal(table.rows[rowIndex].cells.length, 7);
  }
  assert.equal(table.rows[4].cells[0].content, '\\text{État maximal}');
});

test('les cellules du tableau d\'avancement compilent avec KaTeX strict', () => {
  const [table] = findLatexTables(TABLEAU_AVANCEMENT);
  for (const row of table.rows) {
    for (const cell of row.cells) {
      assert.doesNotThrow(
        () =>
          katex.renderToString(cell.content, {
            throwOnError: true,
            strict: false,
            trust: false,
          }),
        `cellule non compilable : ${cell.content}`
      );
    }
  }
});

test('findLatexTables consomme les délimiteurs $$...$$ autour du tableau', () => {
  const input = 'Avant\n$$\n\\begin{array}{c|c}\na & b \\\\\nc & d\n\\end{array}\n$$\nAprès';
  const [table] = findLatexTables(input);
  assert.ok(table);
  assert.ok(input.slice(table.start, table.end).startsWith('$$'));
  assert.ok(input.slice(table.start, table.end).endsWith('$$'));
  assert.equal(input.slice(table.start, table.end).includes('Après'), false);
  assert.equal(table.rows.length, 2);
  assert.equal(table.rows[0].cells[0].content, 'a');
  assert.equal(table.rows[0].cells[1].content, 'b');
});

test('findLatexTables gère \\arraystretch et les délimiteurs \\[...\\]', () => {
  const input =
    'Texte \\[\\renewcommand{\\arraystretch}{1.5}\\begin{tabular}{l|r} A & B \\\\ \\hline C & D \\end{tabular}\\] suite';
  const [table] = findLatexTables(input);
  assert.ok(table);
  assert.equal(table.env, 'tabular');
  const blockText = input.slice(table.start, table.end);
  assert.ok(blockText.startsWith('\\['));
  assert.ok(blockText.endsWith('\\]'));
  assert.equal(table.rows[0].cells[0].align, 'left');
  assert.equal(table.rows[0].cells[1].align, 'right');
});

test('parseLatexTableBody ne coupe pas sur les & protégés dans les accolades', () => {
  const rows = parseLatexTableBody(
    '\\text{Acide & Base} & \\text{OK} \\\\ \\hline a & b',
    '|l|c|'
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[0].cells.length, 2);
  assert.equal(rows[0].cells[0].content, '\\text{Acide & Base}');
  assert.equal(rows[0].cells[1].content, '\\text{OK}');
});

test('findLatexTables ignore les formules mathématiques ordinaires', () => {
  assert.deepEqual(findLatexTables('$a^2 + b^2 = c^2$'), []);
  assert.deepEqual(findLatexTables('\\begin{aligned} a &= b \\end{aligned}'), []);
});
