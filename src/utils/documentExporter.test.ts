import test from 'node:test';
import assert from 'node:assert/strict';
import { Document, Packer, Table } from 'docx';
import {
  buildDocxLatexTable,
  latexToReadableMath,
  normalizeMathInMarkdown,
} from './documentExporter';
import { findLatexTables } from './latexTables';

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

test('normalizeMathInMarkdown préserve le tableau LaTeX au lieu de l\'aplatir', () => {
  const normalized = normalizeMathInMarkdown(TABLEAU_AVANCEMENT);
  assert.ok(normalized.includes('\\begin{array}{|c|c|c|c|c|c|c|}'));
  assert.ok(normalized.includes('\\multicolumn{6}{c|}'));
  assert.ok(normalized.includes('\\hline'));
  assert.ok(normalized.includes('\\end{array}'));
  assert.equal(normalized.includes('@@SIDRISS_LATEX_TABLE_'), false);

  const tables = findLatexTables(normalized);
  assert.equal(tables.length, 1);
  assert.equal(tables[0].rows.length, 5);
});

test('normalizeMathInMarkdown préserve un tableau entouré de $$...$$', () => {
  const raw = `Introduction\n$$\n${TABLEAU_AVANCEMENT.split('\n').slice(2).join('\n')}\n$$\nConclusion`;
  const normalized = normalizeMathInMarkdown(raw);
  const tables = findLatexTables(normalized);
  assert.equal(tables.length, 1);
  assert.equal(tables[0].rows.length, 5);
  assert.ok(normalized.includes('Introduction'));
  assert.ok(normalized.includes('Conclusion'));
  // Le tableau ne doit pas être transformé en suite d'équations $$...$$ par ligne
  assert.equal((normalized.match(/\\multicolumn/g) || []).length, 2);
});

test('normalizeMathInMarkdown continue de normaliser les blocs alignés', () => {
  const raw = '$$\\begin{aligned} a &= b \\\\ c &= d \\end{aligned}$$';
  const normalized = normalizeMathInMarkdown(raw);
  assert.match(normalized, /\$\$a\s+=\s*b\$\$/);
  assert.match(normalized, /\$\$c\s+=\s*d\$\$/);
});

test('buildDocxLatexTable produit un tableau Word sérialisable avec colspan', async () => {
  const [block] = findLatexTables(TABLEAU_AVANCEMENT);
  assert.ok(block);
  const table = buildDocxLatexTable(block);
  assert.ok(table instanceof Table);

  const doc = new Document({ sections: [{ children: [table] }] });
  const buffer = await Packer.toBuffer(doc);
  assert.ok(buffer.length > 500, 'le document .docx doit contenir le tableau');
});

test('latexToReadableMath convertit correctement les cellules chimiques du tableau', () => {
  const equationCell =
    '\\text{CaCO}_{3(s)} + 2\\text{H}_3\\text{O}^+_{(aq)} \\longrightarrow \\text{Ca}^{2+}_{(aq)} + \\text{CO}_{2(g)} + 3\\text{H}_2\\text{O}_{(l)}';
  const readable = latexToReadableMath(equationCell);
  assert.ok(readable.includes('CaCO₃'));
  assert.ok(readable.includes('H₃O'));
  assert.ok(readable.includes('⟶'));
});

test('latexToReadableMath gère \\ce, \\pu et les indices dans \\text', () => {
  assert.equal(latexToReadableMath('\\ce{2H2 + O2 -> 2H2O}'), '2H₂ + O₂ → 2H₂O');
  assert.equal(latexToReadableMath('\\text{H_2O}'), 'H₂O');
  assert.equal(latexToReadableMath('\\ce{SO4^{2-}}'), 'SO₄²⁻');
});
