import test from 'node:test';
import assert from 'node:assert/strict';
import { generateUnifiedCompletion, streamUnifiedChat } from './ai/completion';
import type { ResolvedAIConfig } from './ai/providers';

const CONFIG: ResolvedAIConfig = {
  provider: 'custom',
  apiKey: '',
  model: 'mock-model',
  baseUrl: 'http://mock.local/v1',
  clientProvidedKey: true,
};

function sseResponse(parts: string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const part of parts) controller.enqueue(encoder.encode(part));
      controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
}

test('streamUnifiedChat : retire un <think> coupé entre chunks SSE (OpenAI-compatible)', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (async () =>
    sseResponse([
      'data: {"choices":[{"delta":{"content":"<thi"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"nk>raisonnement interne"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":" encore du raisonnement</thi"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"nk>Réponse "},"finish_reason":null}]}\n\n',
      'data: {"choices":[{"delta":{"content":"utile."},"finish_reason":"stop"}]}\n\n',
      'data: [DONE]\n\n',
    ])) as typeof fetch;

  try {
    const events: string[] = [];
    const res: any = {
      writableEnded: false,
      destroyed: false,
      write(chunk: string) {
        events.push(chunk);
        return true;
      },
    };
    await streamUnifiedChat(CONFIG, [{ role: 'user', content: 'bonjour' }], 'system', res);

    const payloads = events
      .join('')
      .split('\n\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('data: '))
      .map((line) => JSON.parse(line.slice(6)));
    const text = payloads.filter((p) => typeof p.text === 'string').map((p) => p.text).join('');
    assert.equal(text, 'Réponse utile.');
    assert.equal(text.includes('raisonnement'), false);
  } finally {
    globalThis.fetch = original;
  }
});

test('generateUnifiedCompletion : nettoie les balises <think> d’une réponse non streamée', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        choices: [{ message: { content: '<think>calculs internes</think>La réponse est 4.' }, finish_reason: 'stop' }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )) as typeof fetch;

  try {
    const result = await generateUnifiedCompletion(CONFIG, [{ role: 'user', content: 'combien ?' }], 'system', false);
    assert.equal(result.text, 'La réponse est 4.');
  } finally {
    globalThis.fetch = original;
  }
});
