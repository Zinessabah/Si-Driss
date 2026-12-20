import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyProviderError } from './ai/errors';

const GEMINI_AQ_401 =
  '{"error":{"message":"{\\n  \\"error\\": {\\n    \\"code\\": 401,\\n    \\"message\\": \\"API key not valid. Please pass a valid API key.\\",\\n    \\"status\\": \\"UNAUTHENTICATED\\",\\n    \\"details\\": [{\\"@type\\": \\"type.googleapis.com/google.rpc.ErrorInfo\\",\\"reason\\": \\"ACCESS_TOKEN_TYPE_UNSUPPORTED\\"}]\\n  }\\n}"}}';

test('classe une clé Gemini AQ refusée (401 / ACCESS_TOKEN_TYPE_UNSUPPORTED) en erreur d’authentification claire', () => {
  const info = classifyProviderError(new Error(GEMINI_AQ_401), 'gemini');
  assert.equal(info.category, 'AUTH');
  assert.equal(info.isAuthError, true);
  assert.equal(info.retryable, false);
  assert.equal(info.status, 401);
  assert.match(info.userMessage || '', /Clé Gemini refusée/);
  assert.match(info.userMessage || '', /AQ\./);
  assert.match(info.userMessage || '', /aistudio\.google\.com\/api-keys/);
  // Le JSON brut de Google ne doit pas être recopié dans le message utilisateur.
  assert.doesNotMatch(info.userMessage || '', /ACCESS_TOKEN_TYPE_UNSUPPORTED/);
});

test('classe une erreur 401 non-Gemini avec un message générique adapté', () => {
  const info = classifyProviderError(new Error('401 Incorrect API key provided'), 'openai');
  assert.equal(info.category, 'AUTH');
  assert.equal(info.isAuthError, true);
  assert.match(info.userMessage || '', /OpenAI/);
  assert.match(info.userMessage || '', /Choisir Moteur IA/);
});

test('classe un 403 permission refusée comme erreur d’authentification non enregistrable', () => {
  const info = classifyProviderError(
    new Error('{"error":{"code":403,"status":"PERMISSION_DENIED","message":"API not enabled"}}'),
    'gemini'
  );
  assert.equal(info.isAuthError, true);
  assert.equal(info.status, 403);
  assert.match(info.userMessage || '', /restrictions/);
});

test('distingue quota épuisé et limite de débit temporaire', () => {
  const quota = classifyProviderError(new Error('429 insufficient_quota: You exceeded your current quota'), 'openai');
  assert.equal(quota.category, 'QUOTA');
  assert.equal(quota.retryable, false);

  const rate = classifyProviderError(new Error('429 Too Many Requests rate limit reached'), 'groq');
  assert.equal(rate.category, 'RATE_LIMIT');
  assert.equal(rate.retryable, true);
  assert.equal(rate.isAuthError, false);
});

test('classe contexte trop long, réseau et fournisseur indisponible', () => {
  assert.equal(
    classifyProviderError(new Error('maximum context length exceeded: token limit'), 'openai').category,
    'CONTEXT_LENGTH'
  );
  const net = classifyProviderError(new Error('fetch failed ECONNRESET'), 'gemini');
  assert.equal(net.category, 'NETWORK');
  assert.equal(net.retryable, true);
  const upstream = classifyProviderError(new Error('503 Service Unavailable overloaded'), 'gemini');
  assert.equal(upstream.category, 'UPSTREAM');
  assert.equal(upstream.retryable, true);
});

test('erreur inconnue : catégorie UNKNOWN et pas de message imposé', () => {
  const info = classifyProviderError(new Error('quelque chose d’inattendu'), 'mistral');
  assert.equal(info.category, 'UNKNOWN');
  assert.equal(info.isAuthError, false);
  assert.equal(info.userMessage, undefined);
});
