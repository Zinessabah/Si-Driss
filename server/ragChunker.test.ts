import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  MAX_CHUNK_CHARS,
  buildEmbeddingText,
  chunkDocumentFile,
  splitTextIntoChunks,
  splitTextIntoUnits,
} from './ragChunker';
import { discoverProgrammeFiles } from './rag';
import { DOCS_DIR } from './config';
import type { DiscoveredFile } from './rag';

test('splitTextIntoUnits ne coupe pas à l’intérieur d’une formule $...$ ou $$...$$', () => {
  const text = [
    'Avant la formule. $a = b + c$ suite de la phrase.',
    'Un bloc : $$\\sum \\vec{F} = m \\vec{a}$$.',
    'Après.',
  ].join('\n');
  const units = splitTextIntoUnits(text);
  const joined = units.join('');
  assert.ok(joined.includes('$a = b + c$'));
  // Aucune unité ne doit contenir un $ orphelin.
  for (const u of units) {
    const dollars = (u.match(/(?<!\\)\$/g) || []).length;
    assert.equal(dollars % 2, 0, `Délimiteur $ orphelin dans : ${u}`);
  }
});

test('splitTextIntoChunks respecte la taille max et produit un recouvrement', () => {
  const paragraph = 'La propagation d’une onde mécanique progressive le long d’une corde tendue. ';
  const text = Array.from({ length: 80 }, (_, i) => `Paragraphe ${i + 1}. ${paragraph}`).join('\n\n');
  const chunks = splitTextIntoChunks(text, { maxChars: 600, overlapChars: 120 });

  assert.ok(chunks.length > 3);
  for (const c of chunks) {
    assert.ok(c.length <= 600 * 1.05 + 5, `Chunk trop long : ${c.length}`);
  }
  // Un chunk suivant doit partager du texte avec le précédent (recouvrement).
  const secondStart = chunks[1].slice(0, 60);
  assert.ok(chunks[0].includes(secondStart.slice(0, 20)));
});

test('splitTextIntoChunks ne coupe pas une grosse formule isolée au milieu', () => {
  const math = `$$\\begin{aligned} ${Array.from({ length: 40 }, (_, i) => `x_{${i}} &= y_{${i}} + z_{${i}}`).join(' \\\\ ')} \\end{aligned}$$`;
  const chunks = splitTextIntoChunks(`Début.\n\n${math}\n\nFin.`, { maxChars: 500, overlapChars: 100 });
  assert.ok(chunks.length >= 1);
  for (const c of chunks) {
    const dollars = (c.match(/\$\$/g) || []).length;
    // Soit la formule est complète (2 délimiteurs), soit découpée par unité mais pas de coupure arbitraire.
    assert.ok(dollars === 0 || dollars === 2, `Délimiteurs $$ orphelins : ${dollars}`);
  }
});

test('chunkDocumentFile découpe un examen structuré par exercice avec pages et métadonnées', () => {
  const files = discoverProgrammeFiles(DOCS_DIR);
  const doc = files.find((f) => f.relativePath.includes('2026_SN_SM') && f.structured);
  assert.ok(doc, 'Examen structuré 2026_SN_SM introuvable');
  const chunked = chunkDocumentFile(doc!);
  assert.ok(chunked);
  assert.equal(chunked!.chunks.length >= 5, true);
  const ex2 = chunked!.chunks.filter((c) => c.exerciseNumber === 2);
  assert.ok(ex2.length >= 1);
  assert.equal(ex2[0].kind, 'exercise');
  assert.deepEqual(ex2[0].pages, [4, 5]);
  assert.equal(ex2[0].branch, 'SM');
  assert.equal(ex2[0].category, 'examens');
  assert.match(ex2[0].embedText, /Exercice 2/);
});

test('chunkDocumentFile découpe un document texte avec pages et figures', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-chunker-'));
  const filePath = path.join(tmpDir, 'cours-test.md');
  const visionMarker = '=== TRANSCRIPTION VISUELLE DES SCHÉMAS & GRAPHES (IA Si Driss) ===';
  fs.writeFileSync(
    filePath,
    [
      '-- 1 of 2 --',
      'Chapitre 1 : le condensateur. ' + 'Le condensateur stocke une charge électrique. '.repeat(20),
      '-- 2 of 2 --',
      'Chapitre 2 : décharge du condensateur. ' + 'La tension décroît exponentiellement. '.repeat(20),
      visionMarker,
      '--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 Circuit RC] ---',
      'Description du montage : un générateur, une résistance R et un condensateur C en série.',
    ].join('\n'),
    'utf-8'
  );

  const doc: DiscoveredFile = {
    absolutePath: filePath,
    relativePath: 'PC/cours/cours-test.md',
    name: 'cours-test.md',
    branch: 'PC',
    category: 'cours',
    mtime: Date.now(),
  };

  const chunked = chunkDocumentFile(doc)!;
  assert.ok(chunked);
  const textChunks = chunked.chunks.filter((c) => c.kind === 'text');
  const figureChunks = chunked.chunks.filter((c) => c.kind === 'figure');
  assert.ok(textChunks.length >= 2);
  assert.ok(textChunks.some((c) => c.page === 1));
  assert.ok(textChunks.some((c) => c.page === 2));
  assert.ok(figureChunks.length >= 1);
  assert.match(figureChunks[0].text, /Circuit RC/);
  assert.equal(figureChunks[0].title, 'Figure 1 Circuit RC');
  // Chaque chunk reste sous la borne de taille.
  for (const c of chunked.chunks) {
    assert.ok(c.charCount <= MAX_CHUNK_CHARS * 1.3, `Chunk trop long : ${c.charCount}`);
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('buildEmbeddingText inclut le contexte documentaire et la pagination', () => {
  const text = buildEmbeddingText({
    docName: '2026_SN_SM.pdf',
    branch: 'SM',
    category: 'examens',
    text: 'Contenu de l’exercice',
    title: 'La radioactivité du potassium',
    exerciseNumber: 2,
    pages: [4, 5],
  });
  assert.match(text, /2026_SN_SM\.pdf/);
  assert.match(text, /SM/);
  assert.match(text, /Exercice 2/);
  assert.match(text, /page\(s\) 4, 5/);
});

test('chunkDocumentFile marque les sujets adaptés et distingue leur embedText', () => {
  const files = discoverProgrammeFiles(DOCS_DIR);
  const adapted = files.find((f) => f.structured && f.relativePath.includes('2021_SN_PC_A'));
  const normal = files.find((f) => f.structured && f.relativePath.includes('2021_SN_PC/'));
  assert.ok(adapted, 'Examen adapté 2021_SN_PC_A introuvable');
  assert.ok(normal, 'Examen standard 2021_SN_PC introuvable');

  const adaptedChunks = chunkDocumentFile(adapted!)!.chunks;
  const normalChunks = chunkDocumentFile(normal!)!.chunks;
  assert.ok(adaptedChunks.length > 0);
  assert.ok(normalChunks.length > 0);
  assert.equal(adaptedChunks.every((c) => c.adapte === true), true);
  assert.equal(normalChunks.every((c) => c.adapte !== true), true);
  assert.match(adaptedChunks[0].embedText, /ADAPTÉ/i);
  assert.doesNotMatch(normalChunks[0].embedText, /ADAPTÉ/i);
});
