import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import http from 'node:http';
import { AuthStore } from './auth/store';
import { createAuthRouter } from './auth/routes';
import { createRequireAuth } from './auth/middleware';

interface TestServer {
  baseUrl: string;
  close: () => Promise<void>;
  store: AuthStore;
  dir: string;
}

async function startTestServer(): Promise<TestServer> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-authroutes-'));
  const store = new AuthStore(dir);
  const app = express();
  app.use(express.json());
  app.use('/api', createRequireAuth(store));
  app.use('/api', createAuthRouter(store));
  app.get('/api/ai-status', (_req, res) => res.json({ ok: true }));
  app.post('/api/protected', (req, res) => res.json({ user: req.user }));
  // Simule une route admin protégée par jeton (bypass session)
  app.post('/api/admin/probe', (_req, res) => res.json({ admin: true }));

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    store,
    dir,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          fs.rmSync(dir, { recursive: true, force: true });
          resolve();
        });
      }),
  };
}

function sessionCookieFrom(res: Response): string {
  const setCookie = res.headers.get('set-cookie') || '';
  const match = setCookie.match(/sidriss_session=([^;]+)/);
  assert.ok(match, 'cookie sidriss_session attendu');
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  return `sidriss_session=${match[1]}`;
}

const VALID_REGISTER = {
  role: 'student',
  email: 'Eleve.Test@Exemple.ma',
  lycee: 'Lycée Ibn Sina',
  ville: 'Rabat',
  password: 'MotDePasse123',
};

test('register → session cookie → /auth/me et route protégée', async () => {
  const srv = await startTestServer();
  try {
    // Route protégée sans session
    const noAuth = await fetch(`${srv.baseUrl}/api/protected`, { method: 'POST' });
    assert.equal(noAuth.status, 401);
    const noAuthBody = await noAuth.json();
    assert.equal(noAuthBody.error, 'AUTH_REQUIRED');

    // Sonde publique accessible sans session
    const status = await fetch(`${srv.baseUrl}/api/ai-status`);
    assert.equal(status.status, 200);

    // Inscription
    const reg = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(VALID_REGISTER),
    });
    assert.equal(reg.status, 201);
    const regBody = await reg.json();
    assert.equal(regBody.user.email, 'eleve.test@exemple.ma');
    assert.equal(regBody.user.role, 'student');
    assert.equal(regBody.user.lycee, 'Lycée Ibn Sina');
    assert.equal(regBody.user.ville, 'Rabat');
    assert.equal('passwordHash' in regBody.user, false);
    const cookie = sessionCookieFrom(reg);

    // /auth/me avec cookie
    const me = await fetch(`${srv.baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
    assert.equal(me.status, 200);
    assert.equal((await me.json()).user.id, regBody.user.id);

    // /auth/me sans cookie
    const meNoAuth = await fetch(`${srv.baseUrl}/api/auth/me`);
    assert.equal(meNoAuth.status, 401);

    // Route protégée avec cookie
    const protectedRes = await fetch(`${srv.baseUrl}/api/protected`, {
      method: 'POST',
      headers: { Cookie: cookie },
    });
    assert.equal(protectedRes.status, 200);
    assert.equal((await protectedRes.json()).user.id, regBody.user.id);

    // Mot de passe jamais renvoyé ni stocké en clair
    const usersRaw = fs.readFileSync(path.join(srv.dir, 'users.json'), 'utf-8');
    assert.equal(usersRaw.includes('MotDePasse123'), false);
    assert.match(usersRaw, /"passwordHash": "scrypt\$/);
  } finally {
    await srv.close();
  }
});

test('register : validation des champs et email unique (casse ignorée)', async () => {
  const srv = await startTestServer();
  try {
    const invalidPayloads = [
      { ...VALID_REGISTER, role: 'admin' },
      { ...VALID_REGISTER, email: 'pas-un-email' },
      { ...VALID_REGISTER, password: 'court' },
      { ...VALID_REGISTER, lycee: ' ' },
      { ...VALID_REGISTER, ville: '' },
    ];
    for (const payload of invalidPayloads) {
      const res = await fetch(`${srv.baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 400, `payload invalide accepté : ${JSON.stringify(payload)}`);
    }

    const first = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...VALID_REGISTER, role: 'teacher' }),
    });
    assert.equal(first.status, 201);
    assert.equal((await first.json()).user.role, 'teacher');

    const duplicate = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...VALID_REGISTER, email: 'ELEVE.TEST@EXEMPLE.MA' }),
    });
    assert.equal(duplicate.status, 409);
    assert.equal((await duplicate.json()).error, 'EMAIL_TAKEN');
  } finally {
    await srv.close();
  }
});

test('login / logout : erreurs génériques, session révoquée', async () => {
  const srv = await startTestServer();
  try {
    const reg = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(VALID_REGISTER),
    });
    assert.equal(reg.status, 201);

    // Mauvais mot de passe et email inconnu → même 401 générique
    const wrongPass = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: VALID_REGISTER.email, password: 'MauvaisMotDePasse' }),
    });
    assert.equal(wrongPass.status, 401);
    const wrongPassBody = await wrongPass.json();

    const unknown = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'inconnu@exemple.ma', password: 'MotDePasse123' }),
    });
    assert.equal(unknown.status, 401);
    const unknownBody = await unknown.json();
    assert.equal(wrongPassBody.message, unknownBody.message);
    assert.equal(unknownBody.error, 'INVALID_CREDENTIALS');

    // Login valide
    const login = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ELEVE.TEST@exemple.ma', password: VALID_REGISTER.password }),
    });
    assert.equal(login.status, 200);
    const loginBody = await login.json();
    assert.equal(loginBody.user.email, 'eleve.test@exemple.ma');
    const cookie = sessionCookieFrom(login);

    // Logout révoque la session et efface le cookie
    const logout = await fetch(`${srv.baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookie },
    });
    assert.equal(logout.status, 200);
    assert.match(logout.headers.get('set-cookie') || '', /Max-Age=0/);

    const meAfter = await fetch(`${srv.baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
    assert.equal(meAfter.status, 401);
  } finally {
    await srv.close();
  }
});

test('session via en-tête Authorization: Bearer également acceptée', async () => {
  const srv = await startTestServer();
  try {
    const reg = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(VALID_REGISTER),
    });
    const cookie = sessionCookieFrom(reg);
    const token = cookie.slice('sidriss_session='.length);
    const me = await fetch(`${srv.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${decodeURIComponent(token)}` },
    });
    assert.equal(me.status, 200);
  } finally {
    await srv.close();
  }
});
