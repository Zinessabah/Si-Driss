import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  computeSourceHash,
  getFreshInsights,
  getInsightKindsForCategory,
  getInsightsSidecarPath,
  readInsightsFile,
  writeInsight,
} from './insights';
import { discoverProgrammeFiles } from './rag';

test('getInsightKindsForCategory : pièges du barème réservés aux examens et séries', () => {
  assert.deepEqual(getInsightKindsForCategory('cours'), ['resume_dense', 'points_cles']);
  assert.deepEqual(getInsightKindsForCategory('cadres'), ['resume_dense', 'points_cles']);
  assert.deepEqual(getInsightKindsForCategory('examens'), ['resume_dense', 'points_cles', 'pieges_bareme']);
  assert.deepEqual(getInsightKindsForCategory('series'), ['resume_dense', 'points_cles', 'pieges_bareme']);
});

test('writeInsight / getFreshInsights : écriture atomique et invalidation par hash', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-insights-'));
  try {
    const docPath = path.join(dir, 'cours.pdf');
    const hash1 = computeSourceHash('contenu v1');
    writeInsight(docPath, hash1, 'resume_dense', {
      text: 'Résumé dense du cours.',
      generatedAt: '2026-12-21T10:00:00.000Z',
      model: 'gemini-3.8-flash',
      provider: 'gemini',
    });
    writeInsight(docPath, hash1, 'points_cles', {
      text: '- Point clé 1\n- Point clé 2',
      generatedAt: '2026-12-21T10:01:00.000Z',
      model: 'gemini-3.8-flash',
    });

    assert.ok(fs.existsSync(getInsightsSidecarPath(docPath)));
    const fresh = getFreshInsights(docPath, hash1);
    assert.ok(fresh);
    assert.equal(fresh!.resume_dense?.text, 'Résumé dense du cours.');
    assert.equal(fresh!.points_cles?.text, '- Point clé 1\n- Point clé 2');
    assert.equal(fresh!.pieges_bareme, undefined);

    // Hash différent (document modifié) : les insights ne sont plus frais.
    const hash2 = computeSourceHash('contenu v2');
    assert.equal(getFreshInsights(docPath, hash2), null);

    // Nouvel insight avec le nouveau hash : l'ancien contenu est remplacé.
    writeInsight(docPath, hash2, 'resume_dense', {
      text: 'Nouveau résumé v2.',
      generatedAt: '2026-12-21T11:00:00.000Z',
      model: 'gemini-3.8-flash',
    });
    const refreshed = getFreshInsights(docPath, hash2);
    assert.ok(refreshed);
    assert.equal(refreshed!.resume_dense?.text, 'Nouveau résumé v2.');
    assert.equal(refreshed!.points_cles, undefined);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('readInsightsFile : fichier corrompu ou version inconnue → null', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-insights-'));
  try {
    const docPath = path.join(dir, 'cours.pdf');
    fs.writeFileSync(getInsightsSidecarPath(docPath), '{not json');
    assert.equal(readInsightsFile(docPath), null);

    fs.writeFileSync(
      getInsightsSidecarPath(docPath),
      JSON.stringify({ version: 99, sourceHash: 'abc', insights: { resume_dense: { text: 'x' } } })
    );
    assert.equal(readInsightsFile(docPath), null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('writeInsight : texte vide refusé, texte trop long borné', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-insights-'));
  try {
    const docPath = path.join(dir, 'cours.pdf');
    assert.throws(() =>
      writeInsight(docPath, 'h', 'resume_dense', { text: '   ', generatedAt: '', model: '' })
    );
    const huge = 'Phrase de test. '.repeat(5000);
    const file = writeInsight(docPath, 'h', 'resume_dense', { text: huge, generatedAt: '', model: '' });
    const stored = file.insights.resume_dense!.text;
    assert.ok(stored.length < huge.length);
    assert.match(stored, /Texte tronqué/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('discoverProgrammeFiles ignore les sidecars *.insights.json', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-insights-docs-'));
  try {
    const courseDir = path.join(dir, 'PC', 'cours');
    fs.mkdirSync(courseDir, { recursive: true });
    const coursePath = path.join(courseDir, 'cours-test.md');
    fs.writeFileSync(coursePath, 'Contenu du cours.');
    fs.writeFileSync(getInsightsSidecarPath(coursePath), JSON.stringify({ version: 1, sourceHash: 'x', insights: {} }));

    const files = discoverProgrammeFiles(dir);
    assert.equal(files.length, 1);
    assert.equal(files[0].name, 'cours-test.md');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
