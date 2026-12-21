import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  InsightsError,
  generateInsightsForDocs,
  getInsightsStatus,
} from './insightsRunner';
import { readInsightsFile } from './insights';

const ENV = {
  AI_PROVIDER: 'custom',
  AI_BASE_URL: 'http://mock.local/v1',
  AI_MODEL: 'mock-model',
} as NodeJS.ProcessEnv;

function createCorpus() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-insights-corpus-'));
  const docsDir = path.join(root, 'docs');

  const coursDir = path.join(docsDir, 'PC', 'cours');
  fs.mkdirSync(coursDir, { recursive: true });
  fs.writeFileSync(
    path.join(coursDir, 'cours-rc.md'),
    'Chapitre RC : le condensateur se charge à travers une résistance. La constante de temps vaut tau = RC et la tension évolue selon uC(t) = E(1 - exp(-t/tau)).'
  );

  const examDir = path.join(docsDir, 'PC', 'examens', '2025_SN_PC');
  fs.mkdirSync(examDir, { recursive: true });
  fs.writeFileSync(
    path.join(examDir, 'sujet-2025_SN_PC.md'),
    'Exercice 1 : dipôle RC, déterminer la constante de temps à partir de la courbe. Exercice 2 : propagation d’une onde mécanique le long d’une corde.'
  );

  return { root, docsDir, coursPath: path.join(coursDir, 'cours-rc.md'), examPath: path.join(examDir, 'sujet-2025_SN_PC.md') };
}

function installMockFetch() {
  const original = globalThis.fetch;
  const kinds: string[] = [];
  const docNames: string[] = [];
  const mock = (async (_url: any, init: any) => {
    const body = JSON.parse(init.body);
    const all = (body.messages || [])
      .map((m: any) => (typeof m.content === 'string' ? m.content : ''))
      .join('\n');
    let kind = 'resume_dense';
    if (all.includes('MISSION : extrais les points clés')) kind = 'points_cles';
    else if (all.includes('MISSION : pour ce sujet')) kind = 'pieges_bareme';
    kinds.push(kind);
    const docMatch = all.match(/- Nom : ([^\n]+)/);
    docNames.push(docMatch ? docMatch[1].trim() : '');
    const content = `Contenu ${kind} fidèle au document officiel. `.repeat(3);
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;
  globalThis.fetch = mock;
  return {
    kinds,
    docNames,
    restore: () => {
      globalThis.fetch = original;
    },
  };
}

test('generateInsightsForDocs : génère, ignore les documents à jour, et invalide par hash', async () => {
  const { root, docsDir, coursPath } = createCorpus();
  const mock = installMockFetch();
  try {
    const first = await generateInsightsForDocs({ docsDir, env: ENV, delayMs: 0 });
    assert.equal(first.totalDocs, 2);
    assert.equal(first.generatedCount, 5); // cours: 2, examen: 3 (dont pièges)
    assert.equal(first.failedDocs, 0);
    assert.equal(mock.kinds.filter((k) => k === 'pieges_bareme').length, 1);
    assert.equal(mock.kinds.filter((k) => k === 'resume_dense').length, 2);
    assert.equal(mock.kinds.filter((k) => k === 'points_cles').length, 2);

    const coursSidecar = readInsightsFile(coursPath);
    assert.ok(coursSidecar);
    assert.equal(coursSidecar!.insights.pieges_bareme, undefined);
    assert.match(coursSidecar!.insights.resume_dense!.text, /Contenu resume_dense/);

    const status = getInsightsStatus({ env: ENV, docsDir });
    assert.equal(status.configured, true);
    assert.equal(status.docsWithInsights, 2);
    assert.equal(status.insightsByKind.resume_dense, 2);
    assert.equal(status.insightsByKind.points_cles, 2);
    assert.equal(status.insightsByKind.pieges_bareme, 1);

    // 2e passage : rien à régénérer, aucun appel réseau.
    const callsBefore = mock.kinds.length;
    const second = await generateInsightsForDocs({ docsDir, env: ENV, delayMs: 0 });
    assert.equal(second.generatedCount, 0);
    assert.equal(second.skippedDocs, 2);
    assert.equal(mock.kinds.length, callsBefore);

    // Modification du cours → seuls ses 2 insights sont régénérés.
    fs.appendFileSync(coursPath, '\nAjout : la décharge suit uC(t) = E exp(-t/tau).');
    const third = await generateInsightsForDocs({ docsDir, env: ENV, delayMs: 0 });
    assert.equal(third.generatedCount, 2);
    assert.equal(third.skippedDocs, 1);
    assert.equal(mock.kinds.length, callsBefore + 2);
    assert.equal(mock.kinds.slice(callsBefore).sort().join(','), 'points_cles,resume_dense');
  } finally {
    mock.restore();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('generateInsightsForDocs : ciblage --doc avec force n’altère pas les autres documents', async () => {
  const { root, docsDir, coursPath, examPath } = createCorpus();
  const mock = installMockFetch();
  try {
    await generateInsightsForDocs({ docsDir, env: ENV, delayMs: 0 });
    const coursBefore = fs.readFileSync(`${coursPath}.insights.json`, 'utf-8');
    const examBefore = readInsightsFile(examPath)!;

    const res = await generateInsightsForDocs({
      docsDir,
      env: ENV,
      delayMs: 0,
      relativePath: 'PC/examens/2025_SN_PC/sujet-2025_SN_PC.md',
      force: true,
    });
    assert.equal(res.generatedCount, 3);
    assert.equal(fs.readFileSync(`${coursPath}.insights.json`, 'utf-8'), coursBefore);
    const examAfter = readInsightsFile(examPath)!;
    assert.equal(examAfter.sourceHash, examBefore.sourceHash);
    assert.ok(examAfter.insights.resume_dense);
  } finally {
    mock.restore();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('generateInsightsForDocs : priorityCategories traite les cours/cadres avant le reste', async () => {
  const { root, docsDir } = createCorpus();
  const mock = installMockFetch();
  try {
    const res = await generateInsightsForDocs({
      docsDir,
      env: ENV,
      delayMs: 0,
      priorityCategories: ['cours', 'cadres'],
    });
    assert.equal(res.generatedCount, 5);
    // Les 2 insights du cours sont générés avant ceux de l'examen (3).
    assert.deepEqual(mock.docNames.slice(0, 2), ['cours-rc.md', 'cours-rc.md']);
    assert.deepEqual(mock.docNames.slice(2), ['sujet-2025_SN_PC.md', 'sujet-2025_SN_PC.md', 'sujet-2025_SN_PC.md']);
  } finally {
    mock.restore();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('generateInsightsForDocs : sans configuration IA → erreur explicite', async () => {
  const { root, docsDir } = createCorpus();
  try {
    await assert.rejects(
      generateInsightsForDocs({ docsDir, env: {} as NodeJS.ProcessEnv, delayMs: 0 }),
      (err: any) => err instanceof InsightsError && err.code === 'NO_AI_CONFIG'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('generateInsightsForDocs : clé refusée (401) → arrêt avec message clair', async () => {
  const { root, docsDir } = createCorpus();
  const original = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({ error: { code: 401, message: 'API key not valid. Please pass a valid API key.', status: 'UNAUTHENTICATED' } }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    )) as typeof fetch;
  try {
    await assert.rejects(
      generateInsightsForDocs({ docsDir, env: ENV, delayMs: 0 }),
      (err: any) => err instanceof InsightsError && err.code === 'GENERATION_FAILED' && /refusée/.test(err.message)
    );
  } finally {
    globalThis.fetch = original;
    fs.rmSync(root, { recursive: true, force: true });
  }
});
