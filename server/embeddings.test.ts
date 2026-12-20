import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearEmbeddingQueryCache,
  EmbeddingError,
  embedQuery,
  embedTexts,
  resolveEmbeddingConfig,
} from './embeddings';

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('resolveEmbeddingConfig : auto-détection Gemini depuis GEMINI_API_KEY', () => {
  const cfg = resolveEmbeddingConfig({ GEMINI_API_KEY: 'AIza-test' } as NodeJS.ProcessEnv);
  assert.ok(cfg);
  assert.equal(cfg!.provider, 'gemini');
  assert.equal(cfg!.model, 'gemini-embedding-001');
  assert.equal(cfg!.apiKey, 'AIza-test');
});

test('resolveEmbeddingConfig : Ollama local sans clé', () => {
  const cfg = resolveEmbeddingConfig({
    EMBEDDING_PROVIDER: 'ollama',
    OLLAMA_BASE_URL: 'http://localhost:11434/v1',
    EMBEDDING_MODEL: 'nomic-embed-text',
  } as NodeJS.ProcessEnv);
  assert.ok(cfg);
  assert.equal(cfg!.provider, 'ollama');
  assert.equal(cfg!.baseUrl, 'http://localhost:11434/v1');
  assert.equal(cfg!.apiKey, '');
});

test('resolveEmbeddingConfig : aucun fournisseur configuré → null', () => {
  assert.equal(resolveEmbeddingConfig({} as NodeJS.ProcessEnv), null);
});

test('resolveEmbeddingConfig : fournisseur explicite sans modèle ni clé cloud → erreur', () => {
  assert.throws(() => resolveEmbeddingConfig({ EMBEDDING_PROVIDER: 'openai' } as NodeJS.ProcessEnv), EmbeddingError);
  assert.throws(
    () => resolveEmbeddingConfig({ EMBEDDING_PROVIDER: 'custom', EMBEDDING_API_KEY: 'x' } as NodeJS.ProcessEnv),
    EmbeddingError
  );
});

test('embedTexts : endpoint OpenAI-compatible, découpage par lots et ordre respecté', async () => {
  const calls: any[] = [];
  const fetchImpl = (async (url: any, init: any) => {
    const body = JSON.parse(init.body);
    calls.push({ url: String(url), body, headers: init.headers });
    // Renvoie volontairement les entrées dans l'ordre inverse avec index.
    const data = body.input
      .map((_: string, i: number) => ({ index: i, embedding: [i + 1, i + 2] }))
      .reverse();
    return jsonResponse({ data });
  }) as typeof fetch;

  const config = {
    provider: 'ollama' as const,
    model: 'nomic-embed-text',
    apiKey: '',
    baseUrl: 'http://localhost:11434/v1',
    batchSize: 2,
  };
  const vectors = await embedTexts(config, ['a', 'b', 'c'], { fetchImpl });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, 'http://localhost:11434/v1/embeddings');
  assert.deepEqual(calls[0].body.input, ['a', 'b']);
  assert.deepEqual(calls[1].body.input, ['c']);
  assert.deepEqual(vectors, [
    [1, 2],
    [2, 3],
    [1, 2],
  ]);
});

test('embedTexts : format Gemini batchEmbedContents', async () => {
  let captured: any = null;
  const fetchImpl = (async (url: any, init: any) => {
    captured = { url: String(url), headers: init.headers, body: JSON.parse(init.body) };
    return jsonResponse({ embeddings: [{ values: [0.1, 0.2] }, { values: [0.3, 0.4] }] });
  }) as typeof fetch;

  const config = {
    provider: 'gemini' as const,
    model: 'gemini-embedding-001',
    apiKey: 'AIza-test',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    batchSize: 32,
  };
  const vectors = await embedTexts(config, ['x', 'y'], { fetchImpl });
  assert.match(captured.url, /models\/gemini-embedding-001:batchEmbedContents$/);
  assert.equal(captured.headers['x-goog-api-key'], 'AIza-test');
  assert.equal(captured.body.requests.length, 2);
  assert.deepEqual(vectors, [
    [0.1, 0.2],
    [0.3, 0.4],
  ]);
});

test('embedTexts : réessaie une erreur 429 puis réussit', async () => {
  let attempts = 0;
  const fetchImpl = (async () => {
    attempts++;
    if (attempts === 1) return jsonResponse({ error: 'rate limited' }, 429);
    return jsonResponse({ data: [{ index: 0, embedding: [1, 0] }] });
  }) as typeof fetch;

  const vectors = await embedTexts(
    { provider: 'openai', model: 'text-embedding-3-small', apiKey: 'sk-test', baseUrl: 'https://api.openai.com/v1', batchSize: 32 },
    ['bonjour'],
    { fetchImpl, retryDelayMs: 1 }
  );
  assert.equal(attempts, 2);
  assert.deepEqual(vectors, [[1, 0]]);
});

test('embedTexts : erreur 401 non réessayée', async () => {
  let attempts = 0;
  const fetchImpl = (async () => {
    attempts++;
    return jsonResponse({ error: 'invalid key' }, 401);
  }) as typeof fetch;

  await assert.rejects(
    embedTexts(
      { provider: 'openai', model: 'text-embedding-3-small', apiKey: 'bad', baseUrl: 'https://api.openai.com/v1', batchSize: 32 },
      ['bonjour'],
      { fetchImpl, retryDelayMs: 1 }
    ),
    (err: any) => err instanceof EmbeddingError && err.status === 401
  );
  assert.equal(attempts, 1);
});

test('embedTexts : rejette les dimensions incohérentes', async () => {
  const fetchImpl = (async () =>
    jsonResponse({ data: [{ index: 0, embedding: [1, 2] }, { index: 1, embedding: [1, 2, 3] }] })) as typeof fetch;
  await assert.rejects(
    embedTexts(
      { provider: 'openai', model: 'm', apiKey: 'k', baseUrl: 'http://x/v1', batchSize: 32 },
      ['a', 'b'],
      { fetchImpl }
    ),
    EmbeddingError
  );
});

test('embedQuery : met en cache les embeddings de requête', async () => {
  clearEmbeddingQueryCache();
  let calls = 0;
  const fetchImpl = (async () => {
    calls++;
    return jsonResponse({ data: [{ index: 0, embedding: [0.5, 0.5] }] });
  }) as typeof fetch;
  const config = { provider: 'ollama' as const, model: 'm', apiKey: '', baseUrl: 'http://localhost:11434/v1', batchSize: 32 };
  const first = await embedQuery(config, 'onde mécanique', { fetchImpl });
  const second = await embedQuery(config, 'onde mécanique', { fetchImpl });
  assert.deepEqual(first, [0.5, 0.5]);
  assert.deepEqual(second, [0.5, 0.5]);
  assert.equal(calls, 1);
});
