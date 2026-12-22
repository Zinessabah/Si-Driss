import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AuthStore, AuthStoreError, normalizeEmail } from './auth/store';

function makeStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sidriss-auth-'));
  return { dir, store: new AuthStore(dir) };
}

test('normalizeEmail : trim + minuscules', () => {
  assert.equal(normalizeEmail('  Eleve@Exemple.COM '), 'eleve@exemple.com');
});

test('AuthStore : crée un utilisateur, email unique, persistance sur disque', async () => {
  const { dir, store } = makeStore();
  try {
    const user = await store.createUser({
      email: '  Karim@Exemple.MA ',
      passwordHash: 'scrypt$hash',
      role: 'student',
      lycee: 'Lycée Ibn Sina',
      ville: 'Rabat',
    });
    assert.equal(user.email, 'karim@exemple.ma');
    assert.equal(user.role, 'student');
    assert.equal(user.lycee, 'Lycée Ibn Sina');
    assert.equal(user.ville, 'Rabat');
    assert.equal('passwordHash' in user, false);
    assert.ok(user.id);

    const found = await store.findUserByEmail('KARIM@exemple.ma');
    assert.equal(found?.id, user.id);
    assert.equal(found?.passwordHash, 'scrypt$hash');

    // Un autre email est accepté
    const teacher = await store.createUser({
      email: 'prof@exemple.ma',
      passwordHash: 'scrypt$hash2',
      role: 'teacher',
      lycee: 'Lycée Al Massira',
      ville: 'Casablanca',
    });
    assert.equal(teacher.role, 'teacher');

    // Doublon refusé (casse ignorée)
    await assert.rejects(
      () =>
        store.createUser({
          email: 'KARIM@exemple.ma',
          passwordHash: 'x',
          role: 'student',
          lycee: 'Autre',
          ville: 'Autre',
        }),
      (err: any) => err instanceof AuthStoreError && err.code === 'EMAIL_TAKEN'
    );

    // Persistance : un nouveau store relit les mêmes fichiers
    const store2 = new AuthStore(dir);
    const persisted = await store2.findUserById(user.id);
    assert.equal(persisted?.email, 'karim@exemple.ma');
    assert.equal((await store2.findUserByEmail('prof@exemple.ma'))?.lycee, 'Lycée Al Massira');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AuthStore : créations concurrentes du même email → une seule réussit', async () => {
  const { dir, store } = makeStore();
  try {
    const attempts = await Promise.allSettled(
      Array.from({ length: 5 }, (_, i) =>
        store.createUser({
          email: 'concurrent@exemple.ma',
          passwordHash: `hash-${i}`,
          role: 'student',
          lycee: 'Lycée Test',
          ville: 'Fès',
        })
      )
    );
    const fulfilled = attempts.filter((r) => r.status === 'fulfilled');
    const rejected = attempts.filter((r) => r.status === 'rejected');
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 4);
    assert.equal(
      rejected.every((r: any) => r.reason instanceof AuthStoreError && r.reason.code === 'EMAIL_TAKEN'),
      true
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AuthStore : sessions (création, lecture, révocation, expiration, purge)', async () => {
  const { dir, store } = makeStore();
  try {
    const user = await store.createUser({
      email: 'eleve@exemple.ma',
      passwordHash: 'hash',
      role: 'student',
      lycee: 'Lycée A',
      ville: 'Tanger',
    });

    const { token, expiresAt } = await store.createSession(user.id);
    assert.ok(token.length >= 30);
    assert.ok(Date.parse(expiresAt) > Date.now());
    assert.deepEqual(await store.getUserBySessionToken(token), await store.getPublicUser(user.id));
    assert.equal(await store.getUserBySessionToken('jeton-invalide'), null);
    assert.equal(await store.getUserBySessionToken(''), null);

    // Le jeton brut n'est jamais stocké sur disque
    const sessionsRaw = fs.readFileSync(path.join(dir, 'sessions.json'), 'utf-8');
    assert.equal(sessionsRaw.includes(token), false);
    assert.equal(sessionsRaw.includes('tokenHash'), true);

    // Révocation
    await store.revokeSession(token);
    assert.equal(await store.getUserBySessionToken(token), null);

    // Expiration
    const expired = await store.createSession(user.id, -1);
    assert.equal(await store.getUserBySessionToken(expired.token), null);

    // Session expirée → purge la supprime ; une session valide reste utilisable
    const purged = await store.purgeExpiredSessions();
    assert.equal(purged >= 1, true);
    const valid = await store.createSession(user.id, 2);
    assert.ok(await store.getUserBySessionToken(valid.token));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AuthStore : agrégats d’inscriptions par rôle, lycée et ville (sans données sensibles)', async () => {
  const { dir, store } = makeStore();
  try {
    await store.createUser({
      email: 'e1@exemple.ma',
      passwordHash: 'h',
      role: 'student',
      lycee: 'Lycée Ibn Sina',
      ville: 'Rabat',
    });
    await store.createUser({
      email: 'e2@exemple.ma',
      passwordHash: 'h',
      role: 'student',
      lycee: 'Lycée Ibn Sina',
      ville: 'Salé',
    });
    await store.createUser({
      email: 'p1@exemple.ma',
      passwordHash: 'h',
      role: 'teacher',
      lycee: 'Lycée Al Massira',
      ville: 'Casablanca',
    });

    const summary = await store.getRegistrationSummary();
    assert.equal(summary.total, 3);
    assert.equal(summary.students, 2);
    assert.equal(summary.teachers, 1);
    assert.deepEqual(summary.byLycee, [
      { name: 'Lycée Ibn Sina', count: 2 },
      { name: 'Lycée Al Massira', count: 1 },
    ]);
    assert.deepEqual(summary.byVille, [
      { name: 'Casablanca', count: 1 },
      { name: 'Rabat', count: 1 },
      { name: 'Salé', count: 1 },
    ]);
    assert.equal(JSON.stringify(summary).includes('exemple.ma'), false);

    const users = await store.listPublicUsers();
    assert.equal(users.length, 3);
    assert.equal(users.every((u) => !('passwordHash' in u)), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AuthStore : résumé des sessions actives (rôle, lycée, ville, sans email)', async () => {
  const { dir, store } = makeStore();
  try {
    const student = await store.createUser({
      email: 'e1@exemple.ma',
      passwordHash: 'h',
      role: 'student',
      lycee: 'Lycée Ibn Sina',
      ville: 'Rabat',
    });
    const teacher = await store.createUser({
      email: 'p1@exemple.ma',
      passwordHash: 'h',
      role: 'teacher',
      lycee: 'Lycée Al Massira',
      ville: 'Casablanca',
    });
    const studentSession = await store.createSession(student.id);
    const teacherSession = await store.createSession(teacher.id);
    await store.createSession(student.id, -1); // session expirée

    const summary = await store.getActiveSessionSummary();
    assert.equal(summary.activeSessions, 2);
    assert.equal(summary.activeUsers, 2);
    assert.deepEqual(summary.byRole, { student: 1, teacher: 1 });
    assert.deepEqual(summary.byLycee, [
      { name: 'Lycée Al Massira', count: 1 },
      { name: 'Lycée Ibn Sina', count: 1 },
    ]);
    assert.deepEqual(summary.byVille, [
      { name: 'Casablanca', count: 1 },
      { name: 'Rabat', count: 1 },
    ]);
    assert.equal(summary.recent.length, 2);
    assert.equal(summary.recent.some((r) => r.role === 'teacher'), true);
    assert.equal(JSON.stringify(summary).includes('exemple.ma'), false);

    // Après révocation, la session n'est plus comptée
    await store.revokeSession(teacherSession.token);
    const afterRevoke = await store.getActiveSessionSummary();
    assert.equal(afterRevoke.activeSessions, 1);
    assert.equal(afterRevoke.activeUsers, 1);
    assert.equal(afterRevoke.byRole.teacher, 0);
    assert.ok(studentSession.token);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AuthStore : données invalides refusées', async () => {
  const { dir, store } = makeStore();
  try {
    await assert.rejects(
      () => store.createUser({ email: '', passwordHash: 'x', role: 'student', lycee: 'L', ville: 'V' }),
      (err: any) => err instanceof AuthStoreError && err.code === 'INVALID_DATA'
    );
    await assert.rejects(
      () => store.createUser({ email: 'a@b.ma', passwordHash: 'x', role: 'admin' as any, lycee: 'L', ville: 'V' }),
      (err: any) => err instanceof AuthStoreError && err.code === 'INVALID_DATA'
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
