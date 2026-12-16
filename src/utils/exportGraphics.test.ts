import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCurveChartSvg,
  buildGraphicBlockSvg,
  findGraphicFenceBlocks,
} from './exportGraphics';
import { normalizeMathInMarkdown } from './documentExporter';

const CURVE_BLOCK = '```curve\n' + JSON.stringify({
  type: 'curve',
  title: 'Dégagement gazeux V(CO2) = f(t)',
  subtitle: 'P = 1013 hPa | T = 20 °C | V_final = 60 mL',
  xLabel: 't (s)',
  yLabel: 'V(CO2) (mL)',
  xMin: 0,
  xMax: 60,
  yMin: 0,
  yMax: 70,
  function: '60 * (1 - Math.exp(-x / 15))',
  color: '#2563eb',
  asymptote: { y: 60, label: 'V_final = 60 mL', color: '#d97706' },
  points: [{ x: 11, y: 30, label: 't_1/2 ≈ 11 s', color: '#2563eb' }],
}) + '\n```';

test('findGraphicFenceBlocks détecte un bloc curve et ignore un bloc de code JS', () => {
  const blocks = findGraphicFenceBlocks(CURVE_BLOCK);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].lang, 'curve');
  assert.ok(blocks[0].body.includes('"type":"curve"'));

  const js = '```js\nconst x = 1;\n```';
  assert.equal(findGraphicFenceBlocks(js).length, 0);
});

test('findGraphicFenceBlocks détecte un bloc SVG brut', () => {
  const svgBlock = '```svg\n<svg viewBox="0 0 100 50"><circle cx="50" cy="25" r="10"/></svg>\n```';
  const blocks = findGraphicFenceBlocks(svgBlock);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].lang, 'svg');
});

test('normalizeMathInMarkdown préserve les blocs graphiques intacts', () => {
  const content = `Avant la courbe :\n\n${CURVE_BLOCK}\n\nConclusion.`;
  const normalized = normalizeMathInMarkdown(content);
  assert.ok(normalized.includes('```curve'));
  assert.ok(normalized.includes('"type":"curve"'));
  assert.equal(normalized.includes('@@SIDRISS_GRAPHIC_BLOCK_'), false);

  const blocks = findGraphicFenceBlocks(normalized);
  assert.equal(blocks.length, 1);
});

test('buildCurveChartSvg génère un SVG autonome avec titre, axes et courbe', () => {
  const [block] = findGraphicFenceBlocks(CURVE_BLOCK);
  const svg = buildGraphicBlockSvg(block);
  assert.ok(svg);
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.endsWith('</svg>'));
  assert.ok(svg.includes('xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes('width="760"'));
  assert.ok(svg.includes('viewBox="0 0 760'));
  assert.ok(svg.includes('Dégagement gazeux'));
  assert.ok(svg.includes('<path d="M '));
  assert.ok(svg.includes('t (s) →'));
  assert.ok(svg.includes('V(CO2) (mL)'));
});

test('buildCurveChartSvg échappe les caractères XML des titres', () => {
  const svg = buildCurveChartSvg({
    type: 'curve',
    title: 'A < B & "test"',
    xLabel: 't',
    yLabel: 'f',
    xMin: 0,
    xMax: 1,
    yMin: 0,
    yMax: 1,
    function: 'x',
  });
  assert.ok(svg.includes('A &lt; B &amp; &quot;test&quot;'));
  assert.equal(svg.includes('A < B'), false);
});

test('buildGraphicBlockSvg retourne null pour un bloc illisible', () => {
  const [block] = findGraphicFenceBlocks('```curve\n{ pas du json\n```');
  assert.ok(block);
  assert.equal(buildGraphicBlockSvg(block), null);
});
