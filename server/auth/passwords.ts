/**
 * Hachage et vérification des mots de passe (scrypt, node:crypto).
 * Format stocké : scrypt$N$r$p$saltHex$hashHex
 */

import crypto from 'crypto';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SALT_BYTES = 16;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
const SCRYPT_MAXMEM = 64 * 1024 * 1024;

export interface PasswordValidation {
  ok: boolean;
  error?: string;
}

export function validatePassword(password: unknown): PasswordValidation {
  if (typeof password !== 'string') {
    return { ok: false, error: 'Mot de passe invalide.' };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.` };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return { ok: false, error: `Le mot de passe ne doit pas dépasser ${MAX_PASSWORD_LENGTH} caractères.` };
  }
  if (!/\S/.test(password)) {
    return { ok: false, error: 'Le mot de passe ne peut pas être composé uniquement d’espaces.' };
  }
  return { ok: true };
}

function deriveKey(
  password: string,
  salt: Buffer,
  keyLength: number,
  N: number,
  r: number,
  p: number
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      keyLength,
      { N, r, p, maxmem: SCRYPT_MAXMEM },
      (err, derivedKey) => {
        if (err) reject(err);
        else resolve(derivedKey);
      }
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const validation = validatePassword(password);
  if (!validation.ok) {
    throw new Error(validation.error || 'Mot de passe invalide.');
  }
  const salt = crypto.randomBytes(SALT_BYTES);
  const key = await deriveKey(password, salt, KEY_LENGTH, SCRYPT_N, SCRYPT_R, SCRYPT_P);
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  try {
    if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
    const parts = storedHash.split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
    const N = parseInt(parts[1], 10);
    const r = parseInt(parts[2], 10);
    const p = parseInt(parts[3], 10);
    const saltHex = parts[4];
    const hashHex = parts[5];
    if (
      !Number.isFinite(N) ||
      !Number.isFinite(r) ||
      !Number.isFinite(p) ||
      N <= 1 ||
      r <= 0 ||
      p <= 0 ||
      N > 1 << 20 ||
      r > 32 ||
      p > 16 ||
      !/^[0-9a-f]+$/i.test(saltHex) ||
      saltHex.length % 2 !== 0 ||
      !/^[0-9a-f]+$/i.test(hashHex) ||
      hashHex.length % 2 !== 0
    ) {
      return false;
    }
    const expected = Buffer.from(hashHex, 'hex');
    if (expected.length === 0) return false;
    const actual = await deriveKey(password, Buffer.from(saltHex, 'hex'), expected.length, N, r, p);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
