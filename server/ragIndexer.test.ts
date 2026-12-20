import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RagIndexError, buildRagIndex } from './ragIndexer';
import { loadIndex, readManifest, searchVectorIndex } from './vectorStore';

const ENV = {
  EMBEDDING_PROVIDER: 'ollama',
  OLLAMA_BASE_URL: 'http://localhost:11434/v1',
  EMBEDDING_MODEL: 'test-embed',
} as NodeJS.ProcessEnv;

function fakeEmbedding(text: string): number[] {
  const lower = text.toLowerCase();
  if (lower.includes('condensateur') || lower.includes('dipôle rc') || lower.includes('résistance')) return [2, 0, 0, 0];
  if (lower.includes('onde')) return [0, 0, 0.5, 0.5];
  if (lower.includes('impédance') || lower.includes('rlc') || lower.includes('résonance')) return [0, 2, 0, 0];
  return [0, 0, 1, 0];
}

function makeFetchMock() {
  const calls: string[][] = [];
  const fetchImpl = (async (_url: any, init: any) => {
    const body = JSON.parse(init.body);
    const inputs: string[] = body.input;
    calls.push(inputs);
    return new Response(
      JSON.stringify({
        data: inputs.map((text, index) => ({ index, embedding: fakeEmbedding(text) })),
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;
  return { fetchImpl, calls };
}

function createCorpus() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-index-'));
  const docsDir = path.join(root, 'docs');
  const indexDir = path.join(root, 'index');

  // Examen structuré PC
  const examDir = path.join(docsDir, 'PC', 'examens', '2025_SN_PC');
  fs.mkdirSync(examDir, { recursive: true });
  fs.writeFileSync(path.join(examDir, '2025_SN_PC.pdf'), '%PDF dummy');
  fs.writeFileSync(
    path.join(examDir, 'examen.json'),
    JSON.stringify({
      id: '2025_SN_PC',
      branche: 'PC',
      categorie: 'examens',
      annee: 2025,
      session: 'SN',
      titre: 'Examen 2025 SN PC',
      pdf: '2025_SN_PC.pdf',
      pages: 4,
      exercices: [
        { numero: 1, fichier: 'exercice-01.md', titre: 'Exercice 1 : condensateur RC', pages: [1, 2], points: 7 },
        { numero: 2, fichier: 'exercice-02.md', titre: 'Exercice 2 : ondes mécaniques', pages: [3], points: 6 },
      ],
    })
  );
  fs.writeFileSync(
    path.join(examDir, 'exercice-01.md'),
    '---\ndocument: 2025_SN_PC\n---\nOn étudie la charge d’un condensateur à travers une résistance.\n'
  );
  fs.writeFileSync(
    path.join(examDir, 'exercice-02.md'),
    '---\ndocument: 2025_SN_PC\n---\nUne onde mécanique progressive se propage le long d’une corde.\n'
  );

  // Cours PC en markdown
  const pcCoursDir = path.join(docsDir, 'PC', 'cours');
  fs.mkdirSync(pcCoursDir, { recursive: true });
  fs.writeFileSync(
    path.join(pcCoursDir, 'cours-rc.md'),
    'Le dipôle RC est constitué d’un condensateur et d’une résistance. La constante de temps vaut tau = RC.'
  );

  // Cours SM
  const smCoursDir = path.join(docsDir, 'SM', 'cours');
  fs.mkdirSync(smCoursDir, { recursive: true });
  fs.writeFileSync(
    path.join(smCoursDir, 'cours-rlc.md'),
    'Circuit RLC série en régime sinusoïdal forcé : impédance, résonance, bande passante.'
  );

  return { root, docsDir, indexDir };
}

test('buildRagIndex : construit l’index, puis ne réindexe que les documents modifiés', async () => {
  const { root, docsDir, indexDir } = createCorpus();
  try {
    const mock1 = makeFetchMock();
    const first = await buildRagIndex({ docsDir, indexDir, env: ENV, fetchImpl: mock1.fetchImpl, delayMs: 0 });
    assert.equal(first.totalDocs, 3);
    assert.equal(first.dim, 4);
    assert.ok(first.totalChunks >= 4);
    assert.equal(first.embeddedChunks, first.totalChunks);
    assert.ok(mock1.calls.length >= 1);

    const manifest = readManifest(indexDir)!;
    assert.ok(manifest.docs['PC/examens/2025_SN_PC/2025_SN_PC.pdf']);
    assert.ok(manifest.docs['SM/cours/cours-rlc.md']);
    const examChunks = manifest.docs['PC/examens/2025_SN_PC/2025_SN_PC.pdf'].chunks;
    assert.equal(examChunks.some((c) => c.exerciseNumber === 1 && c.pages.includes(2)), true);

    // 2e construction : tout est inchangé → aucun appel d'embedding.
    const mock2 = makeFetchMock();
    const second = await buildRagIndex({ docsDir, indexDir, env: ENV, fetchImpl: mock2.fetchImpl, delayMs: 0 });
    assert.equal(second.embeddedChunks, 0);
    assert.equal(second.skippedDocs, 3);
    assert.equal(mock2.calls.length, 0);

    // Modifier le cours PC → seul ce document est ré-embarqué.
    fs.writeFileSync(
      path.join(docsDir, 'PC', 'cours', 'cours-rc.md'),
      'Le dipôle RC : condensateur et résistance, constante de temps tau = RC. Ajout d’une note de révision.'
    );
    const mock3 = makeFetchMock();
    const third = await buildRagIndex({ docsDir, indexDir, env: ENV, fetchImpl: mock3.fetchImpl, delayMs: 0 });
    assert.ok(third.embeddedChunks >= 1);
    assert.equal(third.skippedDocs, 2);
    assert.equal(mock3.calls.length >= 1, true);
    // Aucun texte d'un autre document n'a été renvoyé à l'embedding.
    const embeddedTexts = mock3.calls.flat().join('\n');
    assert.match(embeddedTexts, /note de révision/);
    assert.doesNotMatch(embeddedTexts, /circuit RLC/i);

    // Supprimer le cours SM → il disparaît de l'index.
    fs.rmSync(path.join(docsDir, 'SM', 'cours', 'cours-rlc.md'));
    const mock4 = makeFetchMock();
    const fourth = await buildRagIndex({ docsDir, indexDir, env: ENV, fetchImpl: mock4.fetchImpl, delayMs: 0 });
    assert.equal(fourth.totalDocs, 2);
    assert.equal(readManifest(indexDir)!.docs['SM/cours/cours-rlc.md'], undefined);
    // L'index reste lisible et cohérent.
    const loaded = loadIndex(indexDir);
    assert.ok(loaded);
    assert.equal(loaded!.rowCount, fourth.totalChunks);
    // Une requête "condensateur" côté PC trouve le bon document, jamais de fuite SM (il n'y en a plus).
    const hits = searchVectorIndex(loaded!, [1, 0, 0, 0], { branch: 'PC', topK: 5, minScore: 0 });
    assert.ok(hits.length > 0);
    assert.ok(hits.every((h) => h.chunk.branch !== 'SM'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('buildRagIndex : zéro fuite PC/SM dans l’index construit', async () => {
  const { root, docsDir, indexDir } = createCorpus();
  try {
    const mock = makeFetchMock();
    await buildRagIndex({ docsDir, indexDir, env: ENV, fetchImpl: mock.fetchImpl, delayMs: 0 });
    const loaded = loadIndex(indexDir)!;
    // Requête orientée SM, élève PC → aucun chunk SM.
    const pcHits = searchVectorIndex(loaded, [0, 1, 0, 0], { branch: 'PC', topK: 10, minScore: 0 });
    assert.equal(pcHits.some((h) => h.chunk.branch === 'SM'), false);
    // Requête orientée PC, élève SM → aucun chunk PC.
    const smHits = searchVectorIndex(loaded, [1, 0, 0, 0], { branch: 'SM', topK: 10, minScore: 0 });
    assert.equal(smHits.some((h) => h.chunk.branch === 'PC'), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('buildRagIndex : sans configuration d’embedding → erreur explicite', async () => {
  const { root, docsDir, indexDir } = createCorpus();
  try {
    await assert.rejects(
      buildRagIndex({ docsDir, indexDir, env: {} as NodeJS.ProcessEnv }),
      (err: any) => err instanceof RagIndexError && err.code === 'NO_EMBEDDING_CONFIG'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('buildRagIndex : --doc ciblé n’altère pas les autres documents', async () => {
  const { root, docsDir, indexDir } = createCorpus();
  try {
    const mock = makeFetchMock();
    await buildRagIndex({ docsDir, indexDir, env: ENV, fetchImpl: mock.fetchImpl, delayMs: 0 });
    const before = readManifest(indexDir)!;
    const smRowBefore = before.docs['SM/cours/cours-rlc.md'].chunks.map((c) => c.text);

    const mock2 = makeFetchMock();
    const res = await buildRagIndex({
      docsDir,
      indexDir,
      env: ENV,
      fetchImpl: mock2.fetchImpl,
      delayMs: 0,
      relativePath: 'PC/cours/cours-rc.md',
      force: true,
    });
    assert.equal(res.embeddedChunks >= 1, true);
    const after = readManifest(indexDir)!;
    assert.deepEqual(after.docs['SM/cours/cours-rlc.md'].chunks.map((c) => c.text), smRowBefore);
    assert.ok(after.docs['PC/examens/2025_SN_PC/2025_SN_PC.pdf']);
    assert.ok(after.docs['PC/cours/cours-rc.md']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
