import test from 'node:test';
import assert from 'node:assert/strict';
import { splitPageCitations } from './pageCitations';

function citations(text: string) {
  return splitPageCitations(text).filter((s) => s.type === 'citation') as { type: 'citation'; page: number; raw: string }[];
}

test('splitPageCitations reconnaît les marqueurs [p.N] en prose', () => {
  const segs = splitPageCitations('La loi d’Ohm est rappelée ici [p.12]. Voir aussi [p. 4] et [P.7].');
  const found = segs.filter((s) => s.type === 'citation') as any[];
  assert.deepEqual(found.map((s) => s.page), [12, 4, 7]);
  // Le texte hors citation est conservé intact.
  const rebuilt = segs.map((s) => (s.type === 'text' ? s.text : s.raw)).join('');
  assert.equal(rebuilt, 'La loi d’Ohm est rappelée ici [p.12]. Voir aussi [p. 4] et [P.7].');
});

test('splitPageCitations ignore les marqueurs dans les mathématiques', () => {
  assert.equal(citations('$[p.3]$').length, 0);
  assert.equal(citations('$$\\text{[p.4]} + x$$').length, 0);
  assert.equal(citations('\\([p.5]\\)').length, 0);
  assert.equal(citations('\\[[p.6]\\]').length, 0);
  assert.equal(citations('\\begin{align} [p.7] \\end{align}').length, 0);
});

test('splitPageCitations ignore les marqueurs dans le code', () => {
  assert.equal(citations('`[p.8]`').length, 0);
  assert.equal(citations('```\nconst x = "[p.9]";\n```').length, 0);
});

test('splitPageCitations mélange prose, maths et citations correctement', () => {
  const segs = splitPageCitations('On a $u_C(t) = E(1-e^{-t/\\tau})$ [p.2], donc $x$ [p.3].');
  const found = segs.filter((s) => s.type === 'citation') as any[];
  assert.deepEqual(found.map((s) => s.page), [2, 3]);
  const textOnly = segs.filter((s) => s.type === 'text').map((s: any) => s.text).join('');
  assert.match(textOnly, /\$u_C\(t\) = E\(1-e\^\{-t\/\\tau\}\)\$/);
});

test('splitPageCitations laisse tel quel un marqueur malformé', () => {
  const segs = splitPageCitations('Ceci [p.] et [page 4] restent du texte.');
  assert.equal(segs.filter((s) => s.type === 'citation').length, 0);
  assert.equal(segs.map((s: any) => s.text || s.raw).join(''), 'Ceci [p.] et [page 4] restent du texte.');
});
