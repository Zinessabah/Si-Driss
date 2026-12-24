import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isAdaptedChunkInfo,
  isAdaptedDocumentInfo,
  queryRequestsAdaptedExam,
  resolveAdaptedExamFilter,
} from './adaptedExam';

test('queryRequestsAdaptedExam détecte les formulations « adapté / aménagé / santé »', () => {
  assert.equal(queryRequestsAdaptedExam('examen adapté 2021 SN'), true);
  assert.equal(queryRequestsAdaptedExam('sujets aménagés 2022 rattrapage'), true);
  assert.equal(queryRequestsAdaptedExam('épreuve pour élèves avec difficultés de santé'), true);
  assert.equal(queryRequestsAdaptedExam('examen 2021 SN A'), true);
  assert.equal(queryRequestsAdaptedExam('2021_SN_PC_A.pdf'), true);
  assert.equal(queryRequestsAdaptedExam('examen normal 2021 SN'), false);
  assert.equal(queryRequestsAdaptedExam('examen national 2021 session normale'), false);
});

test('resolveAdaptedExamFilter sépare requêtes adaptées, examens standards et questions générales', () => {
  assert.equal(resolveAdaptedExamFilter('examen adapté 2021 SN'), 'only');
  assert.equal(resolveAdaptedExamFilter('corrigé adapté 2022 SR'), 'only');
  assert.equal(resolveAdaptedExamFilter('examen national 2021 SN'), 'exclude');
  assert.equal(resolveAdaptedExamFilter('sujet du bac 2022'), 'exclude');
  assert.equal(resolveAdaptedExamFilter('explique la cinétique chimique'), undefined);
});

test('isAdaptedDocumentInfo reconnaît manifeste, identifiant et nom de corrigé adaptés', () => {
  assert.equal(isAdaptedDocumentInfo({ adapte: true, name: 'examen.pdf' }), true);
  assert.equal(isAdaptedDocumentInfo({ id: '2021_SN_PC_A' }), true);
  assert.equal(
    isAdaptedDocumentInfo({ name: '2021_SN_PC_A_corrige.pdf', relativePath: 'PC/examens/corriges/2021_SN_PC_A_corrige.pdf' }),
    true
  );
  assert.equal(isAdaptedDocumentInfo({ id: '2021_SN_PC', name: '2021_SN_PC.pdf' }), false);
  assert.equal(
    isAdaptedDocumentInfo({ name: '2021_SN_PC_corrige.pdf', relativePath: 'PC/examens/corriges/2021_SN_PC_corrige.pdf' }),
    false
  );
  assert.equal(isAdaptedDocumentInfo({ titre: 'Épreuve adaptée 2PC', name: 'sujet.pdf' }), true);
});

test('isAdaptedChunkInfo utilise la métadonnée ou le nom du document', () => {
  assert.equal(isAdaptedChunkInfo({ adapte: true }), true);
  assert.equal(isAdaptedChunkInfo({ docName: '2021_SN_PC_A.pdf' }), true);
  assert.equal(isAdaptedChunkInfo({ docName: '2021_SN_PC.pdf' }), false);
});
