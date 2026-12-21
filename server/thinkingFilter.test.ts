import test from 'node:test';
import assert from 'node:assert/strict';
import { ThinkingFilter, stripThinkingTags } from './ai/thinkingFilter';
import { isTruncatedFinishReason } from './ai/finishReason';

function runChunks(chunks: string[]): string {
  const filter = new ThinkingFilter({ leadBufferLimit: 200 });
  let out = '';
  for (const c of chunks) out += filter.feed(c);
  out += filter.flush();
  return out;
}

test('ThinkingFilter : texte normal sans balise traverse les chunks', () => {
  const text = 'La tension aux bornes du condensateur évolue exponentiellement pendant la charge. ' + 'Suite de la réponse. '.repeat(20);
  const chunks = text.match(/.{1,37}/g) || [text];
  assert.equal(runChunks(chunks), text);
});

test('ThinkingFilter : retire un bloc <think> coupé entre plusieurs chunks', () => {
  const out = runChunks(['<thi', 'nk>raisonnement interne', ' très long', '</th', 'ink>Réponse ', 'utile.']);
  assert.equal(out, 'Réponse utile.');
});

test('ThinkingFilter : retire un préambule sans balise ouvrante terminé par </think>', () => {
  const out = runChunks(['Je réfléchis ', 'à la question…', '</think>', 'Voici la réponse.']);
  assert.equal(out, 'Voici la réponse.');
});

test('ThinkingFilter : bloc <think> non fermé → raisonnement abandonné au flush', () => {
  assert.equal(runChunks(['<think>raisonnement jamais terminé', ' encore du raisonnement']), '');
});

test('ThinkingFilter : le mot « thinking » dans une réponse normale n’est pas avalé', () => {
  const prefix = 'Analyse détaillée du phénomène. '.repeat(12); // dépasse la mémoire tampon initiale
  const out = runChunks([prefix, 'Le thinking critique est une méthode de résolution.']);
  assert.equal(out, `${prefix}Le thinking critique est une méthode de résolution.`);
});

test('ThinkingFilter : balise ouvrante avec attributs et casse mixte', () => {
  const out = runChunks(['<THINK mode="deep">', 'brouillon', '</think>', 'OK']);
  assert.equal(out, 'OK');
});

test('stripThinkingTags : nettoie un texte complet', () => {
  assert.equal(stripThinkingTags('<think>calculs</think>La réponse est 4.'), 'La réponse est 4.');
  assert.equal(stripThinkingTags('raisonnement</think>Réponse.'), 'Réponse.');
  assert.equal(stripThinkingTags('Texte normal.'), 'Texte normal.');
  assert.equal(stripThinkingTags(''), '');
});

test('isTruncatedFinishReason : reconnaît length, max_tokens et MAX_TOKENS', () => {
  assert.equal(isTruncatedFinishReason('length'), true);
  assert.equal(isTruncatedFinishReason('max_tokens'), true);
  assert.equal(isTruncatedFinishReason('MAX_TOKENS'), true);
  assert.equal(isTruncatedFinishReason('max_output_tokens'), true);
  assert.equal(isTruncatedFinishReason('stop'), false);
  assert.equal(isTruncatedFinishReason('end_turn'), false);
  assert.equal(isTruncatedFinishReason(null), false);
  assert.equal(isTruncatedFinishReason(undefined), false);
  assert.equal(isTruncatedFinishReason(''), false);
});
