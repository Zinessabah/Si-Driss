import test from 'node:test';
import assert from 'node:assert/strict';
import { clampContextText, searchLocalDocumentsDetailed } from './rag';
import { estimateTokens } from './tokenBudget';

function withBudget<T>(value: string | undefined, fn: () => Promise<T>): Promise<T> {
  const previous = process.env.SI_DRISS_CONTEXT_TOKEN_BUDGET;
  if (value === undefined) delete process.env.SI_DRISS_CONTEXT_TOKEN_BUDGET;
  else process.env.SI_DRISS_CONTEXT_TOKEN_BUDGET = value;
  return fn().finally(() => {
    if (previous === undefined) delete process.env.SI_DRISS_CONTEXT_TOKEN_BUDGET;
    else process.env.SI_DRISS_CONTEXT_TOKEN_BUDGET = previous;
  });
}

test('clampContextText : sans variable d’environnement, coupure en caractères inchangée', () => {
  return withBudget(undefined, async () => {
    const text = 'abcdefghij'.repeat(30); // 300 chars
    assert.equal(clampContextText(text, 100).length, 100);
    assert.equal(clampContextText(text, 100), text.slice(0, 100));
    assert.equal(clampContextText('court', 100), 'court');
  });
});

test('clampContextText : avec SI_DRISS_CONTEXT_TOKEN_BUDGET, tronque au budget de tokens', () => {
  return withBudget('300', async () => {
    const text = 'La tension aux bornes du condensateur évolue exponentiellement. '.repeat(80);
    const clamped = clampContextText(text, 100_000);
    assert.ok(clamped.length < text.length);
    assert.match(clamped, /\[Texte tronqué pour respecter le budget de contexte \(300 tokens\)\.\]$/);
    assert.ok(estimateTokens(clamped) <= 300, `budget dépassé : ${estimateTokens(clamped)}`);
  });
});

test('searchLocalDocumentsDetailed : le budget de tokens s’applique au contexte officiel sans casser officialSource', () => {
  return withBudget('200', async () => {
    const query = 'série RC exercice 2';
    const budgeted = await searchLocalDocumentsDetailed(query, 'PC', { contextLevel: 'full' });
    assert.equal(budgeted.officialSource?.relativePath, 'PC/series/enonces/Serie_RC/Serie_RC.pdf');
    assert.match(budgeted.contextText, /Texte tronqué pour respecter le budget de contexte \(200 tokens\)\./);

    const previous = process.env.SI_DRISS_CONTEXT_TOKEN_BUDGET;
    delete process.env.SI_DRISS_CONTEXT_TOKEN_BUDGET;
    try {
      const full = await searchLocalDocumentsDetailed(query, 'PC', { contextLevel: 'full' });
      assert.doesNotMatch(full.contextText, /Texte tronqué pour respecter le budget/);
      assert.ok(full.contextText.length > budgeted.contextText.length);
      assert.equal(full.officialSource?.relativePath, budgeted.officialSource?.relativePath);
    } finally {
      if (previous !== undefined) process.env.SI_DRISS_CONTEXT_TOKEN_BUDGET = previous;
    }
  });
});
