import test from 'node:test';
import assert from 'node:assert/strict';
import {
  estimateTokens,
  getContextTokenBudget,
  truncateToTokenBudget,
} from './tokenBudget';

test('estimateTokens : vide, court, long et conservateur', () => {
  assert.equal(estimateTokens(''), 0);
  assert.equal(estimateTokens('   '), 0);
  assert.ok(estimateTokens('bonjour') >= 1);
  const long = 'La propagation d’une onde mécanique progressive le long d’une corde tendue. '.repeat(50);
  const est = estimateTokens(long);
  assert.ok(est > long.length / 5 && est < long.length / 2, `estimation inattendue : ${est} pour ${long.length} chars`);
});

test('truncateToTokenBudget : texte sous le budget inchangé', () => {
  const text = 'Un texte court qui tient largement dans le budget.';
  const res = truncateToTokenBudget(text, 500);
  assert.equal(res.truncated, false);
  assert.equal(res.text, text);
  assert.equal(res.tokensAfter, res.tokensBefore);
});

test('truncateToTokenBudget : texte long tronqué avec avis inclus dans le budget', () => {
  const paragraph = 'La tension aux bornes du condensateur évolue exponentiellement pendant la charge. ';
  const text = Array.from({ length: 120 }, (_, i) => `Phrase ${i + 1}. ${paragraph}`).join('\n');
  const maxTokens = 300;
  const res = truncateToTokenBudget(text, maxTokens);

  assert.equal(res.truncated, true);
  assert.ok(res.tokensBefore > maxTokens);
  assert.ok(res.tokensAfter <= maxTokens, `tokensAfter=${res.tokensAfter} > ${maxTokens}`);
  assert.match(res.text, /\[Texte tronqué pour respecter le budget de contexte \(300 tokens\)\.\]$/);
  assert.ok(res.text.length < text.length);
  // Coupe propre : pas de demi-mot avant l'avis (le dernier char du corps est une ponctuation/lettre complète).
  const body = res.text.replace(/\n\n\[Texte tronqué[\s\S]*$/, '');
  assert.ok(body.length > 0);
  assert.ok(!/\s$/.test(body));
});

test('truncateToTokenBudget : budget minuscule → avis seul', () => {
  const res = truncateToTokenBudget('Un texte quelconque assez long pour dépasser.', 5);
  assert.equal(res.truncated, true);
  assert.match(res.text, /budget de contexte/);
});

test('truncateToTokenBudget : budget nul → texte vide marqué tronqué', () => {
  const res = truncateToTokenBudget('Un texte', 0);
  assert.equal(res.truncated, true);
  assert.equal(res.text, '');
  assert.equal(res.tokensAfter, 0);
});

test('getContextTokenBudget : lecture et validation de SI_DRISS_CONTEXT_TOKEN_BUDGET', () => {
  assert.equal(getContextTokenBudget({} as NodeJS.ProcessEnv), null);
  assert.equal(getContextTokenBudget({ SI_DRISS_CONTEXT_TOKEN_BUDGET: 'abc' } as NodeJS.ProcessEnv), null);
  assert.equal(getContextTokenBudget({ SI_DRISS_CONTEXT_TOKEN_BUDGET: '-5' } as NodeJS.ProcessEnv), null);
  assert.equal(getContextTokenBudget({ SI_DRISS_CONTEXT_TOKEN_BUDGET: '3000' } as NodeJS.ProcessEnv), 3000);
  assert.equal(getContextTokenBudget({ SI_DRISS_CONTEXT_TOKEN_BUDGET: '10' } as NodeJS.ProcessEnv), 200);
});
