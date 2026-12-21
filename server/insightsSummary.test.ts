import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DOCS_DIR } from './config';
import {
  getDocumentInsightText,
  searchLocalDocumentsDetailed,
} from './rag';
import { computeSourceHash, getInsightsSidecarPath, writeInsight } from './insights';

const TEST_DOC_REL = 'PC/cours/Dipole RC.pdf';
const TEST_QUERY = 'cours dipôle RC condensateur';

test('contextLevel=summary : utilise les insights frais, sinon repli complet', async () => {
  const source = await getDocumentInsightText(TEST_DOC_REL);
  assert.ok(source, 'Document de test introuvable dans le corpus');
  const absPath = source!.file.absolutePath;
  const sidecar = getInsightsSidecarPath(absPath);
  const backup = fs.existsSync(sidecar) ? fs.readFileSync(sidecar, 'utf-8') : null;

  try {
    // 1) Sans insight : summary == full (repli transparent).
    if (fs.existsSync(sidecar)) fs.rmSync(sidecar);
    const fullBefore = await searchLocalDocumentsDetailed(TEST_QUERY, 'PC', { contextLevel: 'full' });
    const summaryWithout = await searchLocalDocumentsDetailed(TEST_QUERY, 'PC', { contextLevel: 'summary' });
    assert.equal(summaryWithout.contextText, fullBefore.contextText);
    assert.equal(summaryWithout.officialSource?.relativePath, fullBefore.officialSource?.relativePath);

    // 2) Avec insights frais pour ce document : le contexte est remplacé par les résumés.
    const hash = computeSourceHash(source!.text);
    writeInsight(absPath, hash, 'resume_dense', {
      text: 'RÉSUMÉ TEST : le dipôle RC associe un condensateur et une résistance, tau = RC.',
      generatedAt: '2026-12-21T12:00:00.000Z',
      model: 'mock-model',
    });
    writeInsight(absPath, hash, 'points_cles', {
      text: '- Point clé test 1\n- Point clé test 2',
      generatedAt: '2026-12-21T12:01:00.000Z',
      model: 'mock-model',
    });

    const summary = await searchLocalDocumentsDetailed(TEST_QUERY, 'PC', { contextLevel: 'summary' });
    assert.match(summary.contextText, /RÉSUMÉ TEST/);
    assert.match(summary.contextText, /Résumé dense/);
    assert.match(summary.contextText, /Points clés/);
    assert.match(summary.contextText, /RÉSUMÉS PRÉCALCULÉS/);
    assert.doesNotMatch(summary.contextText, /Point clé test[\s\S]*Pièges du barème/);
    // Référence PDF conservée pour la visionneuse.
    assert.equal(summary.officialSource?.relativePath, fullBefore.officialSource?.relativePath);
    assert.equal(summary.officialSource?.isPdf, true);
    assert.ok((summary.officialSource?.pages?.length || 0) > 0);
    assert.equal(summary.contextText.length < fullBefore.contextText.length, true);

    // 3) Le mode full n'est pas affecté par la présence des insights.
    const fullAfter = await searchLocalDocumentsDetailed(TEST_QUERY, 'PC', { contextLevel: 'full' });
    assert.equal(fullAfter.contextText, fullBefore.contextText);
    assert.doesNotMatch(fullAfter.contextText, /RÉSUMÉ TEST/);

    // 4) Hash périmé (document modifié) : repli complet.
    writeInsight(absPath, 'hash-obsolete', 'resume_dense', {
      text: 'ANCIEN RÉSUMÉ QUI NE DOIT PAS FUITER',
      generatedAt: '2026-12-21T12:02:00.000Z',
      model: 'mock-model',
    });
    const staleSummary = await searchLocalDocumentsDetailed(TEST_QUERY, 'PC', { contextLevel: 'summary' });
    assert.doesNotMatch(staleSummary.contextText, /ANCIEN RÉSUMÉ/);
    assert.equal(staleSummary.contextText, fullBefore.contextText);
  } finally {
    if (backup !== null) fs.writeFileSync(sidecar, backup, 'utf-8');
    else if (fs.existsSync(sidecar)) fs.rmSync(sidecar);
  }
});

test('contextLevel=summary sur un examen structuré : pages et source conservées', async () => {
  const rel = 'SM/examens/2026_SN_SM/2026_SN_SM.pdf';
  const source = await getDocumentInsightText(rel);
  assert.ok(source);
  const absPath = source!.file.absolutePath;
  const sidecar = getInsightsSidecarPath(absPath);
  const backup = fs.existsSync(sidecar) ? fs.readFileSync(sidecar, 'utf-8') : null;
  const query = 'exercice 2 radioactivité potassium 2026 SN SM';

  try {
    if (fs.existsSync(sidecar)) fs.rmSync(sidecar);
    const full = await searchLocalDocumentsDetailed(query, 'SM', { contextLevel: 'full' });
    assert.equal(full.officialSource?.relativePath, rel);

    const hash = computeSourceHash(source!.text);
    writeInsight(absPath, hash, 'resume_dense', {
      text: 'RÉSUMÉ EXAMEN TEST — radioactivité du potassium.',
      generatedAt: '2026-12-21T12:05:00.000Z',
      model: 'mock-model',
    });
    writeInsight(absPath, hash, 'pieges_bareme', {
      text: '- Piège test : unités SI et chiffres significatifs.',
      generatedAt: '2026-12-21T12:06:00.000Z',
      model: 'mock-model',
    });

    const summary = await searchLocalDocumentsDetailed(query, 'SM', { contextLevel: 'summary' });
    assert.match(summary.contextText, /RÉSUMÉ EXAMEN TEST/);
    assert.match(summary.contextText, /Pièges du barème/);
    assert.equal(summary.officialSource?.relativePath, rel);
    assert.equal(summary.officialSource?.category, 'examens');
    assert.equal(summary.officialSource?.branch, 'SM');
    assert.ok((summary.officialSource?.pages?.length || 0) > 0);
  } finally {
    if (backup !== null) fs.writeFileSync(sidecar, backup, 'utf-8');
    else if (fs.existsSync(sidecar)) fs.rmSync(sidecar);
  }
});
