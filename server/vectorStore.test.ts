import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  VectorIndexError,
  VECTOR_INDEX_VERSION,
  checkIndexCompatibility,
  flattenIndex,
  getIndexStats,
  loadIndex,
  normalizeVector,
  searchVectorIndex,
  writeIndex,
  type VectorIndexManifest,
} from './vectorStore';
import { RAG_CHUNKER_VERSION } from './ragChunker';

function makeManifest(): { manifest: VectorIndexManifest; vectors: Float32Array } {
  const manifest: VectorIndexManifest = {
    version: VECTOR_INDEX_VERSION,
    chunkerVersion: RAG_CHUNKER_VERSION,
    provider: 'ollama',
    model: 'nomic-embed-text',
    dim: 3,
    builtAt: new Date().toISOString(),
    docs: {
      'PC/cours/rc.pdf': {
        sourceHash: 'h1',
        chunks: [
          {
            id: 'pc-chunk-1',
            docRelativePath: 'PC/cours/rc.pdf',
            docName: 'rc.pdf',
            branch: 'PC',
            category: 'cours',
            kind: 'text',
            page: 1,
            pages: [1],
            text: 'condensateur résistance constante de temps',
            charCount: 40,
            row: 0,
          },
        ],
      },
      'SM/cours/rlc.pdf': {
        sourceHash: 'h2',
        chunks: [
          {
            id: 'sm-chunk-1',
            docRelativePath: 'SM/cours/rlc.pdf',
            docName: 'rlc.pdf',
            branch: 'SM',
            category: 'cours',
            kind: 'text',
            page: 2,
            pages: [2],
            text: 'impédance résonance circuit RLC forcé',
            charCount: 38,
            row: 1,
          },
        ],
      },
      'COMMUN/series/Serie_onde1/Serie_onde1.pdf': {
        sourceHash: 'h3',
        chunks: [
          {
            id: 'all-chunk-1',
            docRelativePath: 'COMMUN/series/Serie_onde1/Serie_onde1.pdf',
            docName: 'Serie_onde1.pdf',
            branch: 'ALL',
            category: 'series',
            kind: 'exercise',
            page: 1,
            pages: [1],
            exerciseNumber: 1,
            text: 'propagation onde corde élastique',
            charCount: 34,
            row: 2,
          },
        ],
      },
    },
  };
  // Vecteurs unitaires : PC ≈ [1,0,0], SM ≈ [0,1,0], ALL ≈ [0,0,1]
  const vectors = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  return { manifest, vectors };
}

test('writeIndex / loadIndex : aller-retour fiable et statistiques', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-vec-'));
  const { manifest, vectors } = makeManifest();
  writeIndex(manifest, vectors, dir);

  const loaded = loadIndex(dir);
  assert.ok(loaded);
  assert.equal(loaded!.rowCount, 3);
  assert.equal(loaded!.manifest.dim, 3);
  assert.deepEqual(Array.from(loaded!.vectors), Array.from(vectors));
  const chunks = flattenIndex(loaded!.manifest, loaded!.vectors);
  assert.deepEqual(chunks.map((c) => c.row), [0, 1, 2]);
  assert.equal(getIndexStats(loaded!.manifest).chunks, 3);

  fs.rmSync(dir, { recursive: true, force: true });
});

test('searchVectorIndex : filtre strict PC/SM avant scoring (zéro fuite)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-vec-'));
  const { manifest, vectors } = makeManifest();
  writeIndex(manifest, vectors, dir);
  const index = loadIndex(dir)!;

  // Requête = vecteur SM [0,1,0], mais élève PC : ne doit jamais voir le doc SM.
  const pcHits = searchVectorIndex(index, [0, 1, 0], { branch: 'PC', topK: 10, minScore: 0 });
  assert.ok(pcHits.every((h) => h.chunk.branch === 'PC' || h.chunk.branch === 'ALL'));
  assert.equal(pcHits.some((h) => h.chunk.docRelativePath.includes('SM/')), false);
  // Le doc partagé ALL reste autorisé.
  assert.ok(pcHits.some((h) => h.chunk.branch === 'ALL'));

  // Requête = vecteur SM, élève SM : le doc SM arrive en tête.
  const smHits = searchVectorIndex(index, [0, 1, 0], { branch: 'SM', topK: 10, minScore: 0 });
  assert.equal(smHits[0].chunk.docRelativePath, 'SM/cours/rlc.pdf');
  assert.ok(smHits.every((h) => h.chunk.branch !== 'PC'));

  fs.rmSync(dir, { recursive: true, force: true });
});

test('searchVectorIndex : topK, seuil et filtres de catégorie', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-vec-'));
  const { manifest, vectors } = makeManifest();
  writeIndex(manifest, vectors, dir);
  const index = loadIndex(dir)!;

  const allForPc = searchVectorIndex(index, [1, 0, 0], { branch: 'PC', topK: 10, minScore: 0 });
  assert.equal(allForPc[0].chunk.id, 'pc-chunk-1');
  assert.ok(Math.abs(allForPc[0].score - 1) < 1e-6);

  const filtered = searchVectorIndex(index, [0, 0, 1], {
    branch: 'PC',
    topK: 10,
    minScore: 0,
    categories: ['series'],
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].chunk.id, 'all-chunk-1');

  const none = searchVectorIndex(index, [0, 0, 1], {
    branch: 'PC',
    topK: 10,
    minScore: 0.99,
  });
  assert.equal(none.some((h) => h.chunk.branch === 'PC'), false);

  const top1 = searchVectorIndex(index, [1, 0, 0], { branch: 'PC', topK: 1, minScore: 0 });
  assert.equal(top1.length, 1);

  fs.rmSync(dir, { recursive: true, force: true });
});

test('searchVectorIndex : dimension de requête incompatible → erreur explicite', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-vec-'));
  const { manifest, vectors } = makeManifest();
  writeIndex(manifest, vectors, dir);
  const index = loadIndex(dir)!;
  assert.throws(
    () => searchVectorIndex(index, [1, 2], { branch: 'PC' }),
    (err: any) => err instanceof VectorIndexError && err.code === 'DIMENSION_MISMATCH'
  );
  fs.rmSync(dir, { recursive: true, force: true });
});

test('loadIndex : fichier binaire tronqué ou manifeste corrompu → null', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-vec-'));
  const { manifest, vectors } = makeManifest();
  writeIndex(manifest, vectors, dir);
  fs.writeFileSync(path.join(dir, 'vectors.bin'), Buffer.alloc(5));
  assert.equal(loadIndex(dir), null);

  fs.writeFileSync(path.join(dir, 'manifest.json'), '{not json');
  assert.equal(loadIndex(dir), null);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('checkIndexCompatibility : fournisseur, modèle, chunker et dimension', () => {
  const { manifest } = makeManifest();
  assert.equal(checkIndexCompatibility(manifest, { provider: 'ollama', model: 'nomic-embed-text' }).compatible, true);
  assert.equal(checkIndexCompatibility(manifest, { provider: 'gemini', model: 'gemini-embedding-001' }).compatible, false);
  assert.equal(
    checkIndexCompatibility(manifest, { provider: 'ollama', model: 'nomic-embed-text' }, 1024).compatible,
    false
  );
  const stale = { ...manifest, chunkerVersion: RAG_CHUNKER_VERSION + 1 };
  assert.equal(checkIndexCompatibility(stale, { provider: 'ollama', model: 'nomic-embed-text' }).compatible, false);
});

test('normalizeVector produit bien un vecteur unitaire', () => {
  const v = normalizeVector([3, 4]);
  assert.ok(Math.abs(v[0] - 0.6) < 1e-6);
  assert.ok(Math.abs(v[1] - 0.8) < 1e-6);
});

test('searchVectorIndex : adapteFilter sépare sujets standards et adaptés', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-vec-adapted-'));
  const manifest: VectorIndexManifest = {
    version: VECTOR_INDEX_VERSION,
    chunkerVersion: RAG_CHUNKER_VERSION,
    provider: 'ollama',
    model: 'nomic-embed-text',
    dim: 2,
    builtAt: new Date().toISOString(),
    docs: {
      'PC/examens/2021_SN_PC/2021_SN_PC.pdf': {
        sourceHash: 'normal',
        chunks: [
          {
            id: 'normal-1',
            docRelativePath: 'PC/examens/2021_SN_PC/2021_SN_PC.pdf',
            docName: '2021_SN_PC.pdf',
            branch: 'PC',
            category: 'examens',
            kind: 'exercise',
            page: 1,
            pages: [1],
            exerciseNumber: 1,
            text: 'sujet officiel standard 2021 SN',
            charCount: 30,
            row: 0,
          },
        ],
      },
      'PC/examens/2021_SN_PC_A/2021_SN_PC_A.pdf': {
        sourceHash: 'adapted',
        chunks: [
          {
            id: 'adapted-1',
            docRelativePath: 'PC/examens/2021_SN_PC_A/2021_SN_PC_A.pdf',
            docName: '2021_SN_PC_A.pdf',
            branch: 'PC',
            category: 'examens',
            kind: 'exercise',
            page: 1,
            pages: [1],
            exerciseNumber: 1,
            adapte: true,
            text: 'sujet adapté 2021 SN',
            charCount: 25,
            row: 1,
          },
        ],
      },
    },
  };
  const vectors = new Float32Array([1, 0, 1, 0]);
  writeIndex(manifest, vectors, dir);
  const index = loadIndex(dir)!;

  const all = searchVectorIndex(index, [1, 0], { branch: 'PC', topK: 10, minScore: 0 });
  assert.deepEqual(all.map((h) => h.chunk.id).sort(), ['adapted-1', 'normal-1']);

  const onlyAdapted = searchVectorIndex(index, [1, 0], {
    branch: 'PC',
    topK: 10,
    minScore: 0,
    adapteFilter: 'only',
  });
  assert.deepEqual(onlyAdapted.map((h) => h.chunk.id), ['adapted-1']);

  const excludeAdapted = searchVectorIndex(index, [1, 0], {
    branch: 'PC',
    topK: 10,
    minScore: 0,
    adapteFilter: 'exclude',
  });
  assert.deepEqual(excludeAdapted.map((h) => h.chunk.id), ['normal-1']);

  fs.rmSync(dir, { recursive: true, force: true });
});
