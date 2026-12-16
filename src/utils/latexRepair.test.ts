import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import 'katex/contrib/mhchem';
import {
  balanceMissingClosingBraces,
  convertChemArrows,
  generateLatexRepairCandidates,
  removeExtraClosingBraces,
  repairTextModeScripts,
  stripLeftRight,
} from './latexRepair';

const STRICT_KATEX_OPTIONS = { throwOnError: true, strict: false, trust: false } as const;

test('repairTextModeScripts corrige les indices dans \\text{...}', () => {
  assert.equal(repairTextModeScripts('\\text{H_2O}'), '\\text{H}_2\\text{O}');
  assert.equal(repairTextModeScripts('\\text{SO_4^{2-}}'), '\\text{SO}_4^{2-}');
  assert.equal(repairTextModeScripts('\\text{CH_3COOH}'), '\\text{CH}_3\\text{COOH}');
});

test('repairTextModeScripts laisse intactes les écritures valides ou échappées', () => {
  assert.equal(repairTextModeScripts('\\text{H}_2\\text{O}'), '\\text{H}_2\\text{O}');
  assert.equal(repairTextModeScripts('\\text{eau}'), '\\text{eau}');
  assert.equal(repairTextModeScripts('\\text{a\\_b}'), '\\text{a\\_b}');
});

test('convertChemArrows convertit les flèches hors \\ce / \\pu / \\text', () => {
  assert.equal(convertChemArrows('H_2 + O_2 -> H_2O'), 'H_2 + O_2 \\rightarrow H_2O');
  assert.equal(convertChemArrows('A <=> B'), 'A \\rightleftharpoons B');
  assert.equal(convertChemArrows('A <- B'), 'A \\leftarrow B');
  assert.equal(convertChemArrows('\\ce{2H2 + O2 -> 2H2O}'), '\\ce{2H2 + O2 -> 2H2O}');
  assert.equal(convertChemArrows('\\text{a -> b}'), '\\text{a -> b}');
});

test('stripLeftRight retire les délimiteurs déséquilibrés sans casser les flèches', () => {
  assert.equal(stripLeftRight('\\left( x + y'), '( x + y');
  assert.equal(stripLeftRight('x + y \\right)'), 'x + y )');
  assert.equal(stripLeftRight('\\leftarrow + \\rightarrow'), '\\leftarrow + \\rightarrow');
});

test('balanceMissingClosingBraces et removeExtraClosingBraces réparent les accolades', () => {
  assert.equal(balanceMissingClosingBraces('\\frac{1}{2'), '\\frac{1}{2}');
  assert.equal(removeExtraClosingBraces('\\frac{1}{2}}'), '\\frac{1}{2}');
});

test('generateLatexRepairCandidates propose la variante attendue', () => {
  const candidates = generateLatexRepairCandidates('\\text{H_2O}');
  assert.ok(candidates.includes('\\text{H}_2\\text{O}'));
});

test('les candidats réparés compilent avec KaTeX strict', () => {
  // Cas qui échouent réellement en KaTeX strict avant réparation.
  const errors: Array<[string, string]> = [
    ['\\text{H_2O}', repairTextModeScripts('\\text{H_2O}')],
    ['\\left( x + y', stripLeftRight('\\left( x + y')],
    ['\\frac{1}{2', balanceMissingClosingBraces('\\frac{1}{2')],
    ['\\frac{1}{2}}', removeExtraClosingBraces('\\frac{1}{2}}')],
  ];

  for (const [broken, repaired] of errors) {
    assert.throws(() => katex.renderToString(broken, STRICT_KATEX_OPTIONS), `devrait échouer : ${broken}`);
    assert.doesNotThrow(() => katex.renderToString(repaired, STRICT_KATEX_OPTIONS), `devrait compiler : ${repaired}`);
  }

  // Les flèches `->` ne font pas planter KaTeX mais s'affichent mal : la réparation doit compiler.
  const repairedArrow = convertChemArrows('H_2 + O_2 -> H_2O');
  assert.ok(repairedArrow.includes('\\rightarrow'));
  assert.doesNotThrow(() => katex.renderToString(repairedArrow, STRICT_KATEX_OPTIONS));
});

test('mhchem rend les équations et unités chimiques en mode strict', () => {
  for (const code of ['\\ce{2H2 + O2 -> 2H2O}', '\\ce{SO4^{2-}}', '\\pu{mol.L-1}']) {
    assert.doesNotThrow(() => katex.renderToString(code, STRICT_KATEX_OPTIONS), `devrait compiler : ${code}`);
  }
});
