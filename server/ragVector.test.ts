import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  getVectorRagReadiness,
  getVectorRagSettings,
  isVectorRagAvailable,
  searchVectorChunks,
} from './ragVector';
import {
  VECTOR_INDEX_VERSION,
  writeIndex,
  type VectorIndexManifest,
} from './vectorStore';
import { RAG_CHUNKER_VERSION } from './ragChunker';
import { searchLocalDocumentsDetailed } from './rag';

const ENV = {
  EMBEDDING_PROVIDER: 'ollama',
  OLLAMA_BASE_URL: 'http://localhost:11434/v1',
  EMBEDDING_MODEL: 'test-embed',
} as NodeJS.ProcessEnv;

function createTestIndex(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-ragvector-'));
  const manifest: VectorIndexManifest = {
    version: VECTOR_INDEX_VERSION,
    chunkerVersion: RAG_CHUNKER_VERSION,
    provider: 'ollama',
    model: 'test-embed',
    dim: 3,
    builtAt: new Date().toISOString(),
    docs: {
      'PC/cours/rc.md': {
        sourceHash: 'h1',
        chunks: [
          {
            id: 'pc-rc-1',
            docRelativePath: 'PC/cours/rc.md',
            docName: 'rc.md',
            branch: 'PC',
            category: 'cours',
            kind: 'text',
            page: 1,
            pages: [1],
            text: 'Le condensateur et la résistance forment le dipôle RC.',
            charCount: 50,
            row: 0,
          },
        ],
      },
      'SM/cours/rlc.md': {
        sourceHash: 'h2',
        chunks: [
          {
            id: 'sm-rlc-1',
            docRelativePath: 'SM/cours/rlc.md',
            docName: 'rlc.md',
            branch: 'SM',
            category: 'cours',
            kind: 'text',
            page: 2,
            pages: [2],
            text: 'Circuit RLC série en régime sinusoïdal forcé, impédance.',
            charCount: 55,
            row: 1,
          },
        ],
      },
      'COMMUN/series/Serie_onde1/Serie_onde1.pdf': {
        sourceHash: 'h3',
        chunks: [
          {
            id: 'all-onde-1',
            docRelativePath: 'COMMUN/series/Serie_onde1/Serie_onde1.pdf',
            docName: 'Serie_onde1.pdf',
            branch: 'ALL',
            category: 'series',
            kind: 'exercise',
            page: 1,
            pages: [1],
            exerciseNumber: 1,
            text: 'Propagation d’une onde mécanique le long d’une corde.',
            charCount: 50,
            row: 2,
          },
        ],
      },
    },
  };
  writeIndex(manifest, new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), dir);
  return dir;
}

test('getVectorRagSettings : valeurs par défaut et variables d’environnement', () => {
  const defaults = getVectorRagSettings({} as NodeJS.ProcessEnv);
  assert.equal(defaults.enabled, true);
  assert.equal(defaults.topK, 5);
  assert.equal(defaults.minScore, 0.35);

  const disabled = getVectorRagSettings({ VECTOR_RAG_ENABLED: 'false' } as NodeJS.ProcessEnv);
  assert.equal(disabled.enabled, false);

  const custom = getVectorRagSettings({
    VECTOR_RAG_TOP_K: '8',
    VECTOR_RAG_MIN_SCORE: '0.5',
    VECTOR_RAG_MAX_CONTEXT_CHARS: '8000',
  } as NodeJS.ProcessEnv);
  assert.equal(custom.topK, 8);
  assert.equal(custom.candidateK, 24);
  assert.equal(custom.minScore, 0.5);
  assert.equal(custom.maxContextChars, 8000);
});

test('getVectorRagReadiness : configuration + index compatible requis', () => {
  const indexDir = createTestIndex();
  try {
    const ready = getVectorRagReadiness({ env: ENV, indexDir });
    assert.equal(ready.available, true);
    assert.equal(ready.configured, true);
    assert.equal(ready.indexed, true);
    assert.equal(ready.manifest?.dim, 3);

    const noConfig = getVectorRagReadiness({ env: {} as NodeJS.ProcessEnv, indexDir });
    assert.equal(noConfig.available, false);
    assert.equal(noConfig.configured, false);

    const missingIndex = getVectorRagReadiness({
      env: ENV,
      indexDir: path.join(os.tmpdir(), 'sidriss-index-inexistant-' + Date.now()),
    });
    assert.equal(missingIndex.available, false);
    assert.equal(missingIndex.indexed, false);

    const wrongModel = getVectorRagReadiness({
      env: { ...ENV, EMBEDDING_MODEL: 'autre-modele' } as NodeJS.ProcessEnv,
      indexDir,
    });
    assert.equal(wrongModel.available, false);
    assert.equal(wrongModel.compatible, false);
  } finally {
    fs.rmSync(indexDir, { recursive: true, force: true });
  }
});

test('isVectorRagAvailable : respecte le drapeau et la contrainte d’index', () => {
  const indexDir = createTestIndex();
  try {
    assert.equal(isVectorRagAvailable(undefined, { env: ENV, indexDir }), true);
    assert.equal(isVectorRagAvailable(undefined, { env: { ...ENV, VECTOR_RAG_ENABLED: 'false' } as NodeJS.ProcessEnv, indexDir }), false);
    assert.equal(isVectorRagAvailable(false, { env: ENV, indexDir }), false);
    assert.equal(isVectorRagAvailable(true, { env: {} as NodeJS.ProcessEnv, indexDir }), false);
  } finally {
    fs.rmSync(indexDir, { recursive: true, force: true });
  }
});

test('searchVectorChunks : recherche filtrée par filière et zéro fuite', async () => {
  const indexDir = createTestIndex();
  try {
    // Requête orientée SM, élève PC → seuls PC et ALL remontent.
    const result = await searchVectorChunks('impédance résonance RLC', 'PC', {
      env: ENV,
      indexDir,
      embedFn: async () => [0, 1, 0],
      minScore: 0,
      candidateK: 10,
    });
    assert.ok(result);
    assert.ok(result!.hits.length > 0);
    assert.equal(result!.hits.some((h) => h.chunk.branch === 'SM'), false);
    assert.ok(result!.hits.some((h) => h.chunk.branch === 'ALL'));

    // Requête orientée PC, élève SM → aucun chunk PC.
    const smResult = await searchVectorChunks('condensateur résistance', 'SM', {
      env: ENV,
      indexDir,
      embedFn: async () => [1, 0, 0],
      minScore: 0,
      candidateK: 10,
    });
    assert.ok(smResult);
    assert.equal(smResult!.hits.some((h) => h.chunk.branch === 'PC'), false);

    // Seuil élevé → aucun résultat (vecteur orthogonal à tous les chunks de l'index).
    const none = await searchVectorChunks('condensateur', 'PC', {
      env: ENV,
      indexDir,
      embedFn: async () => [1, 1, 1],
      minScore: 0.99,
      candidateK: 10,
    });
    assert.ok(none); // disponible mais 0 hit
    assert.equal(none!.hits.length, 0);
  } finally {
    fs.rmSync(indexDir, { recursive: true, force: true });
  }
});

test('searchVectorChunks : indisponible → null (repli mots-clés)', async () => {
  const indexDir = createTestIndex();
  try {
    assert.equal(
      await searchVectorChunks('condensateur', 'PC', { env: {} as NodeJS.ProcessEnv, indexDir }),
      null
    );
    assert.equal(
      await searchVectorChunks('condensateur', 'PC', {
        env: ENV,
        indexDir,
        useVector: false,
      }),
      null
    );
    assert.equal(
      await searchVectorChunks('condensateur', 'PC', {
        env: { ...ENV, VECTOR_RAG_ENABLED: 'false' } as NodeJS.ProcessEnv,
        indexDir,
        embedFn: async () => [1, 0, 0],
      }),
      null
    );
    // Dimension de requête incompatible → null, pas d'exception.
    const wrongDim = await searchVectorChunks('condensateur', 'PC', {
      env: ENV,
      indexDir,
      embedFn: async () => [1, 0],
    });
    assert.equal(wrongDim, null);
    // Erreur d'embedding → null, pas d'exception.
    const failed = await searchVectorChunks('condensateur', 'PC', {
      env: ENV,
      indexDir,
      embedFn: async () => {
        throw new Error('réseau indisponible');
      },
    });
    assert.equal(failed, null);
  } finally {
    fs.rmSync(indexDir, { recursive: true, force: true });
  }
});

test('searchLocalDocumentsDetailed : repli mots-clés identique sans configuration vectorielle', async () => {
  const saved = {
    EMBEDDING_PROVIDER: process.env.EMBEDDING_PROVIDER,
    EMBEDDING_MODEL: process.env.EMBEDDING_MODEL,
    EMBEDDING_API_KEY: process.env.EMBEDDING_API_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    OLLAMA_BASE_URL: process.env.OLLAMA_BASE_URL,
    AI_API_KEY: process.env.AI_API_KEY,
    VECTOR_RAG_ENABLED: process.env.VECTOR_RAG_ENABLED,
  };
  try {
    delete process.env.EMBEDDING_PROVIDER;
    delete process.env.EMBEDDING_MODEL;
    delete process.env.EMBEDDING_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.OLLAMA_BASE_URL;
    delete process.env.AI_API_KEY;
    delete process.env.VECTOR_RAG_ENABLED;

    const lexical = await searchLocalDocumentsDetailed('constante de temps dipôle RC', 'PC', {
      useVector: false,
    });
    const auto = await searchLocalDocumentsDetailed('constante de temps dipôle RC', 'PC');
    assert.equal(auto.contextText, lexical.contextText);
    assert.equal(auto.officialSource?.relativePath, lexical.officialSource?.relativePath);

    // Route prioritaire examen inchangée même avec useVector=true.
    const exam = await searchLocalDocumentsDetailed('sujet national 2024 SN PC', 'PC', {
      useVector: true,
    });
    assert.equal(exam.officialSource?.relativePath, 'PC/examens/2024_SN_PC/2024_SN_PC.pdf');
    assert.equal(exam.vectorRagUsed, undefined);
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
