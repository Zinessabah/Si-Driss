import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, validatePassword, verifyPassword } from './auth/passwords';

test('validatePassword : longueur et type', () => {
  assert.equal(validatePassword('').ok, false);
  assert.equal(validatePassword('court').ok, false);
  assert.equal(validatePassword('12345678').ok, true);
  assert.equal(validatePassword('        ').ok, false);
  assert.equal(validatePassword('x'.repeat(129)).ok, false);
  assert.equal(validatePassword(null).ok, false);
});

test('hashPassword / verifyPassword : bcrypt-like scrypt, sel aléatoire, vérification', async () => {
  const hash1 = await hashPassword('MotDePasse123');
  assert.match(hash1, /^scrypt\$16384\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(await verifyPassword('MotDePasse123', hash1), true);
  assert.equal(await verifyPassword('MotDePasse124', hash1), false);

  const hash2 = await hashPassword('MotDePasse123');
  assert.notEqual(hash1, hash2, 'deux hachages du même mot de passe doivent différer (sel)');
  assert.equal(await verifyPassword('MotDePasse123', hash2), true);
});

test('verifyPassword : hachage absent ou malformé → false sans lever', async () => {
  assert.equal(await verifyPassword('motdepasse', ''), false);
  assert.equal(await verifyPassword('motdepasse', 'pas-un-hash'), false);
  assert.equal(await verifyPassword('motdepasse', 'scrypt$1$2$3$zz$yy'), false);
  assert.equal(await verifyPassword('motdepasse', 'scrypt$16384$8$1$abcd$'), false);
});

test('hashPassword refuse un mot de passe invalide', async () => {
  await assert.rejects(() => hashPassword('123'));
});
