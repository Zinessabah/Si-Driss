import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  parseExamQuery,
  extractExamExercise,
  isScannedPdfContent,
  discoverProgrammeFiles,
  resolveDocumentCategory,
  searchLocalDocumentsDetailed,
  parseSlashCommand,
} from './rag';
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

test('parseExamQuery reconnaît un numéro d’exercice au-delà de 5', () => {
  const parsed = parseExamQuery('exercice 12 de la série nucléaire');
  assert.equal(parsed.exerciseNumber, 12);
});

test('parseExamQuery extrait plusieurs numéros d’exercices', () => {
  assert.deepEqual(parseExamQuery('exercices 1, 2 et 3 du sujet 2019').exerciseNumbers, [1, 2, 3]);
  assert.deepEqual(parseExamQuery('exercices II et III 2019').exerciseNumbers, [2, 3]);
  assert.deepEqual(parseExamQuery('exercices 1 à 3 2019').exerciseNumbers, [1, 2, 3]);
  assert.deepEqual(parseExamQuery('exercice 2 de 2015').exerciseNumbers, [2]);
  assert.deepEqual(parseExamQuery('sujet 2019').exerciseNumbers, []);
});

test('la recherche multi-exercices renvoie tous les énoncés demandés', async () => {
  const query = 'résous les exercices 1, 2 et 3 du sujet 2019_SN_PC.pdf';
  const result = await searchLocalDocumentsDetailed(query, 'PC', {
    latestUserText: query,
    explicitOfficialRequested: true,
    explicitExamRequested: true,
  });
  assert.equal(result.officialSource?.name, '2019_SN_PC.pdf');
  assert.match(result.contextText, /--- EXERCICE I ---/);
  assert.match(result.contextText, /--- EXERCICE II ---/);
  assert.match(result.contextText, /--- EXERCICE III ---/);
  assert.deepEqual(result.officialSource?.pages, [2, 3, 4, 5]);
});

test('une demande large du sujet contient le sommaire de tous les exercices', async () => {
  const query = 'sujet 2019_SN_PC.pdf';
  const result = await searchLocalDocumentsDetailed(query, 'PC', {
    latestUserText: query,
    explicitOfficialRequested: true,
    explicitExamRequested: true,
  });
  assert.match(result.contextText, /Sommaire du sujet \(4 exercices\)/);
  assert.match(result.contextText, /--- EXERCICE IV ---/);
});

test('la commande /série est acceptée avec un thème', () => {
  const parsed = parseSlashCommand('/série RC');
  assert.equal(parsed?.command, 'exercice');
  assert.equal(parsed?.arg, 'RC');
  assert.match(parsed?.effectivePrompt || '', /série d'exercices officielle/i);
});

test('resolveDocumentCategory ne classe pas un cours nommé « serie » comme une série', () => {
  const category = resolveDocumentCategory(
    'SM/cours/circuit-rlc-serie-en-regime-sinusoidal-force.pdf',
    'circuit-rlc-serie-en-regime-sinusoidal-force.pdf'
  );
  assert.equal(category, 'cours');
});

test('discoverProgrammeFiles reconnaît un dossier avec serie.json', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'si-driss-series-'));
  try {
    const dir = path.join(root, 'PC', 'series', 'enonces', 'Serie_test');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'Serie_test.pdf'), '%PDF-1.4 test');
    fs.writeFileSync(
      path.join(dir, 'exercice-01.md'),
      '---\ndocument: Serie_test\nexercice: 1\n---\n\nExercice 1 :\nQuestion.\n'
    );
    fs.writeFileSync(
      path.join(dir, 'serie.json'),
      JSON.stringify({
        id: 'Serie_test',
        branche: 'PC',
        categorie: 'series',
        mode: 'segments',
        pdf: 'Serie_test.pdf',
        pages: 1,
        exercices: [{ numero: 1, fichier: 'exercice-01.md', pages: [1] }],
      })
    );

    const docs = discoverProgrammeFiles(root);
    assert.equal(docs.length, 1);
    assert.equal(docs[0].category, 'series');
    assert.equal(docs[0].name, 'Serie_test.pdf');
    assert.equal(docs[0].structured?.id, 'Serie_test');
    assert.match(docs[0].relativePath.replace(/\\/g, '/'), /PC\/series\/enonces\/Serie_test\/Serie_test\.pdf$/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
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

test('parseExamQuery reconnaît une demande d’examen adapté', () => {
  const parsed = parseExamQuery('affiche-moi l’examen adapté 2021 SN');
  assert.equal(parsed.isExamQuery, true);
  assert.equal(parsed.year, 2021);
  assert.equal(parsed.session, 'SN');
});

test('la recherche d’un examen adapté sélectionne le sujet adapté 2PC', async () => {
  const query = 'examen adapté 2021 SN PC';
  const result = await searchLocalDocumentsDetailed(query, 'PC', {
    latestUserText: query,
    explicitOfficialRequested: true,
    explicitExamRequested: true,
  });
  assert.equal(result.officialSource?.name, '2021_SN_PC_A.pdf');
  assert.equal(result.officialSource?.adapte, true);
  assert.match(result.contextText, /SUJET ADAPTÉ/);
  assert.match(result.contextText, /--- EXERCICE I ---/);
});

test('la recherche d’un examen standard n’est pas masquée par le sujet adapté', async () => {
  const query = 'sujet 2021 SN PC';
  const result = await searchLocalDocumentsDetailed(query, 'PC', {
    latestUserText: query,
    explicitOfficialRequested: true,
    explicitExamRequested: true,
  });
  assert.equal(result.officialSource?.name, '2021_SN_PC.pdf');
});

test('la demande de corrigé adapté renvoie le corrigé adapté', async () => {
  const query = 'corrigé de l’examen adapté 2021 SN PC';
  const result = await searchLocalDocumentsDetailed(query, 'PC', {
    latestUserText: query,
    explicitOfficialRequested: true,
    explicitExamRequested: true,
  });
  assert.equal(result.officialSource?.name, '2021_SN_PC_A_corrige.pdf');
  assert.equal(result.officialSource?.adapte, true);
});
