import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { AuthStore } from './auth/store';
import {
  GitHubDataError,
  GitHubDataStore,
  decryptJsonString,
  parseEncryptionKey,
  resolveGitHubDataConfig,
  type GitHubDataConfig,
} from './githubDataStore';

interface MockGitHub {
  baseUrl: string;
  branches: Map<string, string>;
  files: Map<string, { content: string; sha: string }>;
  commits: { branch: string; path: string; message: string }[];
  close: () => Promise<void>;
}

async function startMockGitHub(): Promise<MockGitHub> {
  const branches = new Map<string, string>([['main', 'main-sha']]);
  const files = new Map<string, { content: string; sha: string }>();
  const commits: { branch: string; path: string; message: string }[] = [];
  let shaCounter = 0;

  const readBody = (req: http.IncomingMessage): Promise<any> =>
    new Promise((resolve) => {
      let raw = '';
      req.on('data', (chunk) => (raw += chunk));
      req.on('end', () => {
        try {
          resolve(raw ? JSON.parse(raw) : {});
        } catch {
          resolve({});
        }
      });
    });

  const server = http.createServer(async (req, res) => {
    const json = (status: number, payload: unknown) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(payload));
    };
    if (req.headers.authorization !== 'Bearer test-token') {
      json(401, { message: 'Bad credentials' });
      return;
    }
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const segments = url.pathname.split('/').filter(Boolean).map((s) => decodeURIComponent(s));
    if (segments[0] !== 'repos' || segments[1] !== 'test' || segments[2] !== 'si-driss') {
      json(404, { message: 'Not Found' });
      return;
    }

    // GET /repos/test/si-driss/git/ref/heads/:branch
    if (req.method === 'GET' && segments[3] === 'git' && segments[4] === 'ref' && segments[5] === 'heads') {
      const branch = segments.slice(6).join('/');
      const sha = branches.get(branch);
      if (!sha) {
        json(404, { message: 'Not Found' });
        return;
      }
      json(200, { ref: `refs/heads/${branch}`, object: { sha } });
      return;
    }

    // POST /repos/test/si-driss/git/refs
    if (req.method === 'POST' && url.pathname === '/repos/test/si-driss/git/refs') {
      const body = await readBody(req);
      const ref = String(body.ref || '');
      if (!ref.startsWith('refs/heads/') || !body.sha) {
        json(422, { message: 'Invalid ref' });
        return;
      }
      const branch = ref.slice('refs/heads/'.length);
      if (branches.has(branch)) {
        json(422, { message: 'Reference already exists' });
        return;
      }
      branches.set(branch, String(body.sha));
      json(201, { ref, object: { sha: String(body.sha) } });
      return;
    }

    // Contents API
    if (segments[3] === 'contents') {
      const filePath = segments.slice(4).join('/');
      if (req.method === 'GET') {
        const branch = url.searchParams.get('ref') || '';
        const file = files.get(`${branch}:${filePath}`);
        if (!file) {
          json(404, { message: 'Not Found' });
          return;
        }
        json(200, { type: 'file', name: path.basename(filePath), sha: file.sha, encoding: 'base64', content: file.content });
        return;
      }
      if (req.method === 'PUT') {
        const body = await readBody(req);
        const branch = String(body.branch || '');
        if (!branches.has(branch)) {
          json(404, { message: 'Branch not found' });
          return;
        }
        const key = `${branch}:${filePath}`;
        const existing = files.get(key);
        if (existing && !body.sha) {
          json(422, { message: 'sha required' });
          return;
        }
        if (existing && body.sha !== existing.sha) {
          json(409, { message: 'sha mismatch' });
          return;
        }
        const newSha = `sha-${++shaCounter}`;
        files.set(key, { content: String(body.content || ''), sha: newSha });
        commits.push({ branch, path: filePath, message: String(body.message || '') });
        json(200, { content: { sha: newSha, path: filePath } });
        return;
      }
    }

    json(404, { message: 'Not Found' });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    branches,
    files,
    commits,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

function makeConfig(mock: MockGitHub, encryptionKey = crypto.randomBytes(32)): GitHubDataConfig {
  return {
    repo: 'test/si-driss',
    branch: 'runtime-data',
    baseBranch: 'main',
    token: 'test-token',
    apiUrl: mock.baseUrl,
    encryptionKey,
  };
}

test('config GitHub : detection, clés 32 octets et garde-fou main', () => {
  assert.equal(resolveGitHubDataConfig({}), null);

  const keyHex = crypto.randomBytes(32).toString('hex');
  const keyB64 = crypto.randomBytes(32).toString('base64');
  assert.equal(parseEncryptionKey(keyHex).length, 32);
  assert.equal(parseEncryptionKey(keyB64).length, 32);
  assert.throws(
    () => parseEncryptionKey('trop-court'),
    (err: any) => err instanceof GitHubDataError && err.code === 'CONFIG'
  );
  assert.throws(
    () => resolveGitHubDataConfig({ GITHUB_DATA_TOKEN: 'x' }),
    (err: any) => err instanceof GitHubDataError && err.code === 'CONFIG'
  );
  assert.throws(
    () =>
      resolveGitHubDataConfig({
        GITHUB_DATA_TOKEN: 'x',
        DATA_ENCRYPTION_KEY: keyHex,
        GITHUB_DATA_BRANCH: 'main',
      }),
    (err: any) => err instanceof GitHubDataError && err.code === 'CONFIG'
  );

  const config = resolveGitHubDataConfig({
    GITHUB_DATA_TOKEN: 'tok',
    DATA_ENCRYPTION_KEY: keyHex,
    GITHUB_DATA_BRANCH: 'runtime-data',
    GITHUB_DATA_REPO: 'test/si-driss',
  });
  assert.ok(config);
  assert.equal(config.branch, 'runtime-data');
  assert.equal(config.repo, 'test/si-driss');
});

test('AuthStore distant : comptes/sessions chiffrés sur la branche, main jamais modifiée', async () => {
  const mock = await startMockGitHub();
  const dir1 = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-auth-remote1-'));
  const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-auth-remote2-'));
  const dir3 = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-auth-remote3-'));
  try {
    const config = makeConfig(mock);
    const store1 = new AuthStore(dir1, { remote: new GitHubDataStore(config) });
    const user = await store1.createUser({
      email: 'Prof.Remote@Exemple.ma',
      passwordHash: 'scrypt$test$hash',
      role: 'teacher',
      lycee: 'Lycée Al Massira',
      ville: 'Casablanca',
    });
    const session = await store1.createSession(user.id);

    assert.equal(mock.branches.has('runtime-data'), true);
    assert.equal(mock.files.has('main:auth/users.enc'), false);
    assert.equal(mock.files.has('main:auth/sessions.enc'), false);
    assert.deepEqual(
      mock.commits.map((c) => c.branch),
      ['runtime-data', 'runtime-data']
    );

    // Les fichiers distants ne contiennent aucune donnée en clair
    const encryptedUsers = Buffer.from(
      mock.files.get('runtime-data:auth/users.enc')!.content,
      'base64'
    ).toString('utf-8');
    const encryptedSessions = Buffer.from(
      mock.files.get('runtime-data:auth/sessions.enc')!.content,
      'base64'
    ).toString('utf-8');
    for (const needle of ['Prof.Remote@Exemple.ma', 'Lycée Al Massira', 'Casablanca', 'scrypt$test$hash']) {
      assert.equal(encryptedUsers.includes(needle), false, `donnée en clair trouvée : ${needle}`);
    }
    assert.equal(encryptedSessions.includes(session.token), false);
    const decrypted = JSON.parse(decryptJsonString(encryptedUsers, config.encryptionKey));
    assert.equal(decrypted.users[0].email, 'prof.remote@exemple.ma');

    // Un nouveau serveur (répertoire local vide) retrouve le compte et la session
    const store2 = new AuthStore(dir2, { remote: new GitHubDataStore(config) });
    assert.equal((await store2.findUserByEmail('PROF.REMOTE@exemple.ma'))?.id, user.id);
    assert.equal((await store2.getUserBySessionToken(session.token))?.id, user.id);
    const summary = await store2.getRegistrationSummary();
    assert.equal(summary.total, 1);
    assert.equal(summary.teachers, 1);

    // Révocation persistée sur la branche
    await store2.revokeSession(session.token);
    const store3 = new AuthStore(dir3, { remote: new GitHubDataStore(config) });
    assert.equal(await store3.getUserBySessionToken(session.token), null);
    assert.equal((await store3.findUserByEmail('prof.remote@exemple.ma'))?.id, user.id);
    assert.equal(mock.commits.every((c) => c.branch === 'runtime-data'), true);
  } finally {
    await mock.close();
    for (const dir of [dir1, dir2, dir3]) fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AuthStore distant : migration initiale des fichiers locaux vers la branche', async () => {
  const mock = await startMockGitHub();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-auth-migrate-'));
  try {
    const localUser = {
      id: 'u-local',
      email: 'local@exemple.ma',
      role: 'student',
      lycee: 'Lycée Ibn Sina',
      ville: 'Rabat',
      passwordHash: 'scrypt$local$hash',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(
      path.join(dir, 'users.json'),
      JSON.stringify({ version: 1, users: [localUser] }, null, 2),
      'utf-8'
    );

    const config = makeConfig(mock);
    const store = new AuthStore(dir, { remote: new GitHubDataStore(config) });
    const users = await store.listPublicUsers();
    assert.equal(users.length, 1);
    assert.equal(users[0].email, 'local@exemple.ma');
    assert.equal(mock.files.has('runtime-data:auth/users.enc'), true);
    const stored = Buffer.from(
      mock.files.get('runtime-data:auth/users.enc')!.content,
      'base64'
    ).toString('utf-8');
    assert.equal(stored.includes('local@exemple.ma'), false);
  } finally {
    await mock.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AuthStore distant : mauvaise clé ou branche main refusée → échec sans écrasement', async () => {
  const mock = await startMockGitHub();
  const dirOk = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-auth-keyok-'));
  const dirBad = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-auth-keybad-'));
  try {
    const goodConfig = makeConfig(mock);
    const okStore = new AuthStore(dirOk, { remote: new GitHubDataStore(goodConfig) });
    await okStore.createUser({
      email: 'test@exemple.ma',
      passwordHash: 'scrypt$test$hash',
      role: 'student',
      lycee: 'Lycée A',
      ville: 'Rabat',
    });
    const before = mock.files.get('runtime-data:auth/users.enc')!.content;

    const badConfig = makeConfig(mock);
    const badStore = new AuthStore(dirBad, { remote: new GitHubDataStore(badConfig) });
    await assert.rejects(
      () => badStore.findUserByEmail('test@exemple.ma'),
      (err: any) => err instanceof GitHubDataError && err.code === 'DECRYPT'
    );
    await assert.rejects(
      () =>
        badStore.createUser({
          email: 'autre@exemple.ma',
          passwordHash: 'scrypt$other',
          role: 'student',
          lycee: 'Lycée B',
          ville: 'Fès',
        }),
      (err: any) => err instanceof GitHubDataError && err.code === 'DECRYPT'
    );
    assert.equal(mock.files.get('runtime-data:auth/users.enc')!.content, before);
  } finally {
    await mock.close();
    for (const dir of [dirOk, dirBad]) fs.rmSync(dir, { recursive: true, force: true });
  }
});
