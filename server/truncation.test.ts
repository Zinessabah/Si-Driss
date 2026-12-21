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

async function runStream(parts: string[]): Promise<any[]> {
  const original = globalThis.fetch;
  globalThis.fetch = (async () => sseResponse(parts)) as typeof fetch;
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
    return events
      .join('')
      .split('\n\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('data: '))
      .map((line) => JSON.parse(line.slice(6)));
  } finally {
    globalThis.fetch = original;
  }
}

test('streamUnifiedChat : émet { truncated: true } quand finish_reason = length', async () => {
  const payloads = await runStream([
    'data: {"choices":[{"delta":{"content":"Début de réponse "},"finish_reason":null}]}\n\n',
    'data: {"choices":[{"delta":{"content":"coupée."},"finish_reason":"length"}]}\n\n',
    'data: [DONE]\n\n',
  ]);
  const text = payloads.filter((p) => p.text).map((p) => p.text).join('');
  assert.equal(text, 'Début de réponse coupée.');
  const trunc = payloads.find((p) => p.truncated === true);
  assert.ok(trunc, 'Événement truncated attendu');
  assert.equal(trunc.reason, 'max_tokens');
  // L'événement de troncature arrive après le texte.
  const lastTextIndex = payloads.map((p) => Boolean(p.text)).lastIndexOf(true);
  assert.ok(payloads.indexOf(trunc) > lastTextIndex);
});

test('streamUnifiedChat : aucun { truncated } quand finish_reason = stop', async () => {
  const payloads = await runStream([
    'data: {"choices":[{"delta":{"content":"Réponse complète."},"finish_reason":null}]}\n\n',
    'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\n',
    'data: [DONE]\n\n',
  ]);
  assert.equal(payloads.some((p) => p.truncated), false);
  assert.equal(payloads.filter((p) => p.text).map((p) => p.text).join(''), 'Réponse complète.');
});

test('generateUnifiedCompletion : renvoie truncated selon finish_reason', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: 'Partiel' }, finish_reason: 'length' }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;
    const cut = await generateUnifiedCompletion(CONFIG, [{ role: 'user', content: 'x' }], 'system', false);
    assert.equal(cut.truncated, true);
    assert.equal(cut.text, 'Partiel');

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: 'Complet' }, finish_reason: 'stop' }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;
    const full = await generateUnifiedCompletion(CONFIG, [{ role: 'user', content: 'x' }], 'system', false);
    assert.equal(full.truncated, false);
    assert.equal(full.text, 'Complet');
  } finally {
    globalThis.fetch = original;
  }
});
