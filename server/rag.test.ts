import test from 'node:test';
import assert from 'node:assert/strict';
import { parseExamQuery, extractExamExercise, isScannedPdfContent } from './rag';
import { reorderVisionTrailingPages } from './pdfPaging';
import { assertSafeRemoteBaseUrl } from './ai/providers';

const VISION_MARKER = '=== TRANSCRIPTION VISUELLE DES SCHÉMAS & GRAPHES (IA Si Driss) ===';

test('parseExamQuery reconnaît un nom de fichier avec underscores', () => {
  const parsed = parseExamQuery('2017_SN_PC.pdf');
  assert.equal(parsed.isExamQuery, true);
  assert.equal(parsed.year, 2017);
  assert.equal(parsed.session, 'SN');
});

test('parseExamQuery reconnaît espaces et minuscules', () => {
  const parsed = parseExamQuery('résoudre exercice 2 de 2015 sn pc');
  assert.equal(parsed.isExamQuery, true);
  assert.equal(parsed.year, 2015);
  assert.equal(parsed.exerciseNumber, 2);
});

test('parseExamQuery ne classe pas une demande de cours comme examen', () => {
  const parsed = parseExamQuery('cours dipôle RC et condensateur');
  assert.equal(parsed.isExamQuery, false);
});

test('extractExamExercise isole l’exercice 2 et ses figures', () => {
  const raw = [
    '-- 1 of 3 --',
    'Exercice 1 : Chimie',
    'Question de chimie',
    '-- 2 of 3 --',
    'Exercice 2 : Ondes',
    'Propagation d’une onde mécanique',
    '-- 3 of 3 --',
    'Exercice 3 : Electricite',
    'Circuit RLC',
    '',
    VISION_MARKER,
    '',
    '--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Exercice 2 - Ondes)] ---',
    '- **Contexte de l\'exercice** : Ondes',
    '- **Description du dispositif ou montage** : cuve à ondes',
    '--------------------------------------------------------------------------------',
    '',
    '--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Exercice 3 - Electricite)] ---',
    '- **Contexte de l\'exercice** : Électricité',
    '- **Description du dispositif ou montage** : circuit RLC',
    '--------------------------------------------------------------------------------',
  ].join('\n');

  const result = extractExamExercise(raw, null, 2);
  assert.equal(result.matchedSection, true);
  assert.match(result.exerciseText, /Exercice 2/);
  assert.match(result.exerciseText, /Propagation d’une onde/);
  assert.doesNotMatch(result.exerciseText, /Circuit RLC/);
  assert.match(result.visualText, /Figure 1 \(Exercice 2/);
  assert.doesNotMatch(result.visualText, /Figure 3 \(Exercice 3/);
});

test('reorderVisionTrailingPages récupère une page orpheline une seule fois', () => {
  const body = '-- 1 of 3 --\npage 1\n-- 2 of 3 --\npage 2';
  const vision = [
    VISION_MARKER,
    '-- 3 of 3 --',
    'page 3 récupérée',
    '-- 3 of 3 --',
    'doublon de la page 3',
    '--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1] ---',
    '- description',
  ].join('\n');

  const out = reorderVisionTrailingPages(body, vision);
  assert.match(out.bodyOnly, /page 3 récupérée/);
  assert.equal((out.bodyOnly.match(/-- 3 of 3 --/g) || []).length, 1);
});

test('isScannedPdfContent détecte un scan quasi vide', () => {
  assert.equal(isScannedPdfContent('-- 1 of 2 --\n', 2), true);
  assert.equal(
    isScannedPdfContent(`-- 1 of 2 --\n${'Texte officiel lisible. '.repeat(80)}`, 2),
    false
  );
});

test('extractExamExercise gère un en-tête enfermé dans une ligne de tableau', () => {
  const raw = [
    '| Exercice II (3,5 points)Partie 1 - Propagation onde N=20 Hz |  |  |',
    '| 1. Question de l’exercice II |  |  |',
    '| Exercice III (4,5 points) Électricité |  |  |',
    '| 1. Question de l’exercice III |  |  |',
  ].join('\n');

  const result = extractExamExercise(raw, null, 2);
  assert.equal(result.matchedSection, true);
  assert.match(result.exerciseText, /N=20 Hz/);
  assert.doesNotMatch(result.exerciseText, /exercice III/);
});

test('extractExamExercise gère un barème sur la même ligne que l’en-tête', () => {
  const raw = [
    'Exercice 1 : Chimie',
    'Question de chimie',
    'Barème Exercice 2 : (03 points)',
    'Question de l’exercice 2',
    'Exercice 3 : Mécanique',
    'Question de mécanique',
  ].join('\n');

  const result = extractExamExercise(raw, null, 2);
  assert.equal(result.matchedSection, true);
  assert.match(result.exerciseText, /Question de l’exercice 2/);
  assert.doesNotMatch(result.exerciseText, /Question de mécanique/);
});

test('extractExamExercise démarre à l’en-tête, pas au mot Barème isolé', () => {
  const raw = [
    'Barème',
    '',
    'EXERCICE I (7 points)',
    'Question de l’exercice I',
    'EXERCICE II (3 points)',
    'Question de l’exercice II',
  ].join('\n');

  const result = extractExamExercise(raw, null, 1);
  assert.equal(result.matchedSection, true);
  assert.match(result.exerciseText, /^EXERCICE I/);
  assert.doesNotMatch(result.exerciseText, /Barème/);
  assert.doesNotMatch(result.exerciseText, /exercice II/);
});

test('assertSafeRemoteBaseUrl refuse loopback, privé, link-local et HTTP', async () => {
  const refused = [
    'http://example.com/v1',
    'https://127.0.0.1/v1',
    'https://10.0.0.1/v1',
    'https://192.168.1.10/v1',
    'https://169.254.169.254/latest',
    'https://localhost/v1',
  ];
  for (const url of refused) {
    await assert.rejects(() => assertSafeRemoteBaseUrl(url), { name: 'Error' }, url);
  }
  await assert.doesNotReject(() => assertSafeRemoteBaseUrl('https://8.8.8.8/v1'));
});
