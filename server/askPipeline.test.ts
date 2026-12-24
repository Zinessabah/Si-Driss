import test from 'node:test';
import assert from 'node:assert/strict';
import { AskError, runAskPipeline, type AskEvent, type AskSource } from './askPipeline';
import type { ResolvedAIConfig } from './ai/providers';
import type { VectorSearchHit } from './vectorStore';

const CONFIG: ResolvedAIConfig = {
  provider: 'custom',
  apiKey: '',
  model: 'mock-model',
  baseUrl: 'http://mock.local/v1',
  clientProvidedKey: true,
};

function makeHit(
  id: string,
  docName: string,
  text: string,
  pages: number[] = [1],
  exerciseNumber?: number
): VectorSearchHit {
  return {
    chunk: {
      id,
      docRelativePath: `PC/cours/${docName}`,
      docName,
      branch: 'PC',
      category: 'cours',
      kind: 'text',
      page: pages[0] ?? null,
      pages,
      ...(exerciseNumber != null ? { exerciseNumber } : {}),
      text,
      charCount: text.length,
      row: 0,
    },
    score: 0.8,
  };
}

function installMockAI(strategyJson: string) {
  const original = globalThis.fetch;
  const calls: string[] = [];
  const fetchMock = (async (_url: any, init: any) => {
    const body = JSON.parse(init.body);
    const prompt = (body.messages || []).map((m: any) => (typeof m.content === 'string' ? m.content : '')).join('\n');
    let content: string;
    if (prompt.includes('préparer une recherche documentaire')) {
      calls.push('strategy');
      content = strategyJson;
    } else if (prompt.includes('EXTRAITS OFFICIELS')) {
      calls.push('partial');
      const keys = [...prompt.matchAll(/\[(S\d+)\]/g)].map((m) => m[1]);
      content = `Réponse partielle citée ${[...new Set(keys)].join(' ')}. `.repeat(2);
    } else {
      calls.push('final');
      content = 'Réponse finale synthétique citée [S1] et [S2]. '.repeat(2);
    }
    return new Response(
      JSON.stringify({ choices: [{ message: { content }, finish_reason: 'stop' }] }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;
  globalThis.fetch = fetchMock;
  return {
    calls,
    restore: () => {
      globalThis.fetch = original;
    },
  };
}

const TWO_SEARCHES = JSON.stringify({
  reasoning: 'Rechercher le dipôle RC sous deux formulations.',
  searches: [
    { term: 'dipôle RC', instructions: 'Expliquer la constante de temps' },
    { term: 'circuit RC', instructions: 'Donner la formule de tau' },
  ],
});

test('runAskPipeline : stratégie → réponses partielles citées → réponse finale avec sources dédupliquées', async () => {
  const mock = installMockAI(TWO_SEARCHES);
  try {
    const hitA = makeHit('a', 'Dipole RC.pdf', 'Le condensateur et la résistance forment le dipôle RC.', [2]);
    const hitB = makeHit('b', 'Serie_RC.pdf', 'Exercice sur la charge du condensateur.', [1], 1);
    const hitC = makeHit('c', 'cours-rc.pdf', 'Constante de temps tau = RC.', [3]);

    const retrieveCalls: { term: string; branch: string }[] = [];
    const events: AskEvent[] = [];

    const result = await runAskPipeline({
      question: 'Comment calculer la constante de temps du dipôle RC ?',
      branch: 'PC',
      aiConfig: CONFIG,
      retrieve: async (term, branch) => {
        retrieveCalls.push({ term, branch });
        if (term === 'dipôle RC') return { hits: [hitA, hitB] };
        return { hits: [hitA, hitC] }; // hitA dupliqué entre les deux recherches
      },
      onEvent: (e) => events.push(e),
    });

    assert.deepEqual(retrieveCalls, [
      { term: 'dipôle RC', branch: 'PC' },
      { term: 'circuit RC', branch: 'PC' },
    ]);
    assert.deepEqual(mock.calls, ['strategy', 'partial', 'partial', 'final']);

    assert.deepEqual(events.map((e) => e.type), ['strategy', 'answer', 'answer', 'final_answer', 'complete']);
    const strategyEvent = events[0] as Extract<AskEvent, { type: 'strategy' }>;
    assert.equal(strategyEvent.searches.length, 2);
    assert.equal(strategyEvent.searches[0].term, 'dipôle RC');

    // Sources dédupliquées : S1=a, S2=b, S3=c.
    assert.deepEqual(result.sources.map((s: AskSource) => [s.key, s.id]), [['S1', 'a'], ['S2', 'b'], ['S3', 'c']]);
    assert.deepEqual(result.sources[0].pages, [2]);

    // Réponses partielles présentes et citées.
    assert.equal(result.partialAnswers.length, 2);
    assert.match(result.partialAnswers[0].content, /S1/);
    assert.match(result.partialAnswers[1].content, /S3/);

    const finalEvent = events.find((e) => e.type === 'final_answer') as Extract<AskEvent, { type: 'final_answer' }>;
    assert.match(finalEvent.content, /\[S1\]/);
    assert.equal(finalEvent.sources.length, 3);
    assert.equal(result.finalAnswer, finalEvent.content);
  } finally {
    mock.restore();
  }
});

test('runAskPipeline : stratégie sans terme de recherche → AskError NO_SEARCH_TERMS', async () => {
  const mock = installMockAI(JSON.stringify({ reasoning: 'rien', searches: [] }));
  try {
    await assert.rejects(
      runAskPipeline({
        question: 'question',
        branch: 'PC',
        aiConfig: CONFIG,
        retrieve: async () => ({ hits: [] }),
      }),
      (err: any) => err instanceof AskError && err.code === 'NO_SEARCH_TERMS'
    );
    assert.deepEqual(mock.calls, ['strategy']);
  } finally {
    mock.restore();
  }
});

test('runAskPipeline : index/embedding indisponible → AskError VECTOR_UNAVAILABLE', async () => {
  const mock = installMockAI(TWO_SEARCHES);
  try {
    await assert.rejects(
      runAskPipeline({
        question: 'question',
        branch: 'PC',
        aiConfig: CONFIG,
        retrieve: async () => null,
      }),
      (err: any) => err instanceof AskError && err.code === 'VECTOR_UNAVAILABLE'
    );
    assert.deepEqual(mock.calls, ['strategy']);
  } finally {
    mock.restore();
  }
});

test('runAskPipeline : aucun extrait trouvé → réponse honnête sans appel IA supplémentaire', async () => {
  const mock = installMockAI(TWO_SEARCHES);
  try {
    const events: AskEvent[] = [];
    const result = await runAskPipeline({
      question: 'question sans rapport',
      branch: 'PC',
      aiConfig: CONFIG,
      retrieve: async () => ({ hits: [] }),
      onEvent: (e) => events.push(e),
    });
    assert.deepEqual(mock.calls, ['strategy']);
    assert.match(result.finalAnswer, /Aucun extrait/);
    assert.equal(result.sources.length, 0);
    assert.equal(events.some((e) => e.type === 'final_answer'), true);
    assert.equal(events[events.length - 1].type, 'complete');
  } finally {
    mock.restore();
  }
});

test('runAskPipeline : une question « examen adapté » filtre la recherche sur les sujets adaptés', async () => {
  const mock = installMockAI(
    JSON.stringify({
      reasoning: 'Rechercher le sujet adapté 2021.',
      searches: [{ term: 'examen national 2021 SN', instructions: 'Sujet adapté' }],
    })
  );
  try {
    const adaptedHit = makeHit('a', '2021_SN_PC_A.pdf', 'Énoncé du sujet adapté 2021 SN.', [1], 1);
    adaptedHit.chunk.adapte = true;
    const filters: Array<'only' | 'exclude' | undefined> = [];
    const result = await runAskPipeline({
      question: 'Donne-moi l’examen adapté 2021 SN PC',
      branch: 'PC',
      aiConfig: CONFIG,
      retrieve: async (_term, _branch, options) => {
        filters.push(options?.adapteFilter);
        return { hits: [adaptedHit] };
      },
    });
    assert.deepEqual(filters, ['only']);
    assert.equal(result.sources[0].adapte, true);
  } finally {
    mock.restore();
  }
});
