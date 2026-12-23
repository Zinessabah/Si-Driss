/**
 * Stockage des comptes (élèves / professeurs) et des sessions.
 *
 * Fichiers JSON locaux dans AUTH_DATA_DIR (défaut : data/auth/) :
 * - users.json     : comptes (mot de passe haché, jamais exposé)
 * - sessions.json  : sessions (jeton stocké haché SHA-256)
 *
 * Écritures atomiques (fichier temporaire + rename) et sérialisées.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { ROOT_DIR } from '../config';
import type { GitHubDataStore } from '../githubDataStore';

export type UserRole = 'student' | 'teacher';

export interface UserRecord {
  id: string;
  email: string;
  role: UserRole;
  lycee: string;
  ville: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = Omit<UserRecord, 'passwordHash'>;

export interface SessionRecord {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface CreatedSession {
  token: string;
  expiresAt: string;
}

export class AuthStoreError extends Error {
  code: 'EMAIL_TAKEN' | 'INVALID_DATA' | 'USER_NOT_FOUND';

  constructor(code: AuthStoreError['code'], message: string) {
    super(message);
    this.name = 'AuthStoreError';
    this.code = code;
  }
}

export const SESSION_TTL_DAYS = 30;

export function normalizeEmail(raw: string): string {
  return String(raw || '').trim().toLowerCase();
}

export function getDefaultAuthDir(): string {
  const custom = String(process.env.AUTH_DATA_DIR || '').trim();
  return custom ? path.resolve(custom) : path.join(ROOT_DIR, 'data', 'auth');
}

export function toPublicUser(user: UserRecord): PublicUser {
  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

export interface AuthStoreOptions {
  /** Stockage distant chiffré sur une branche GitHub (optionnel). */
  remote?: GitHubDataStore;
}

export class AuthStore {
  private readonly dir: string;
  private readonly remote?: GitHubDataStore;
  private hydrationError: Error | null = null;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(dir: string = getDefaultAuthDir(), options: AuthStoreOptions = {}) {
    this.dir = path.resolve(dir);
    this.remote = options.remote;
    if (this.remote) {
      this.writeChain = this.hydrateFromRemote();
    }
  }

  private writeLocalText(filePath: string, text: string): void {
    this.ensureDir();
    const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    fs.writeFileSync(tmp, text, { encoding: 'utf-8', mode: 0o600 });
    fs.renameSync(tmp, filePath);
  }

  private async hydrateFile(localName: string, remotePath: string, message: string): Promise<void> {
    if (!this.remote) return;
    const localPath = path.join(this.dir, localName);
    const remoteJson = await this.remote.loadJsonString(remotePath);
    if (remoteJson === null) {
      // Première activation : migrer un éventuel fichier local existant vers la branche.
      if (fs.existsSync(localPath)) {
        const localJson = fs.readFileSync(localPath, 'utf-8');
        JSON.parse(localJson);
        await this.remote.saveJsonString(remotePath, localJson, message);
      }
      return;
    }
    JSON.parse(remoteJson);
    this.writeLocalText(localPath, remoteJson);
  }

  private async hydrateFromRemote(): Promise<void> {
    if (!this.remote) return;
    try {
      await this.remote.ensureBranch();
      await this.hydrateFile('users.json', 'auth/users.enc', 'auth: initialisation des comptes');
      await this.hydrateFile('sessions.json', 'auth/sessions.enc', 'auth: initialisation des sessions');
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.hydrationError = error;
      console.error('[Auth] Stockage GitHub indisponible :', error.message);
      throw error;
    }
  }

  private async persistJson(
    localPath: string,
    remotePath: string,
    payload: unknown,
    message: string
  ): Promise<void> {
    const text = JSON.stringify(payload, null, 2);
    if (this.remote) {
      // Écriture distante d'abord : en cas d'échec, l'état local ne diverge pas.
      await this.remote.saveJsonString(remotePath, text, message);
    }
    this.writeLocalText(localPath, text);
  }

  private usersPath(): string {
    return path.join(this.dir, 'users.json');
  }

  private sessionsPath(): string {
    return path.join(this.dir, 'sessions.json');
  }

  private ensureDir(): void {
    fs.mkdirSync(this.dir, { recursive: true, mode: 0o700 });
  }

  private readUsers(): UserRecord[] {
    try {
      if (!fs.existsSync(this.usersPath())) return [];
      const parsed = JSON.parse(fs.readFileSync(this.usersPath(), 'utf-8'));
      const users = Array.isArray(parsed?.users) ? parsed.users : [];
      return users.filter((u: any) => u && typeof u.id === 'string' && typeof u.email === 'string');
    } catch {
      return [];
    }
  }

  private readSessions(): SessionRecord[] {
    try {
      if (!fs.existsSync(this.sessionsPath())) return [];
      const parsed = JSON.parse(fs.readFileSync(this.sessionsPath(), 'utf-8'));
      const sessions = Array.isArray(parsed?.sessions) ? parsed.sessions : [];
      return sessions.filter(
        (s: any) => s && typeof s.tokenHash === 'string' && typeof s.userId === 'string'
      );
    } catch {
      return [];
    }
  }

  private enqueueWrite<T>(task: () => T | Promise<T>): Promise<T> {
    const run = this.writeChain.then(
      () => {
        if (this.hydrationError) throw this.hydrationError;
        return task();
      },
      (err) => {
        throw err;
      }
    );
    this.writeChain = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  private async waitForWrites(): Promise<void> {
    try {
      await this.writeChain;
    } catch {
      // L'erreur d'hydratation est conservée dans hydrationError et relancée ci-dessous.
    }
    if (this.hydrationError) throw this.hydrationError;
  }

  async createUser(input: {
    email: string;
    passwordHash: string;
    role: UserRole;
    lycee: string;
    ville: string;
  }): Promise<PublicUser> {
    const email = normalizeEmail(input.email);
    const lycee = String(input.lycee || '').trim();
    const ville = String(input.ville || '').trim();
    if (!email || !lycee || !ville || !input.passwordHash) {
      throw new AuthStoreError('INVALID_DATA', 'Informations d’inscription incomplètes.');
    }
    if (input.role !== 'student' && input.role !== 'teacher') {
      throw new AuthStoreError('INVALID_DATA', 'Rôle invalide.');
    }

    return this.enqueueWrite(async () => {
      const users = this.readUsers();
      if (users.some((u) => u.email === email)) {
        throw new AuthStoreError('EMAIL_TAKEN', 'Cet email est déjà enregistré.');
      }
      const now = new Date().toISOString();
      const user: UserRecord = {
        id: crypto.randomUUID(),
        email,
        role: input.role,
        lycee,
        ville,
        passwordHash: input.passwordHash,
        createdAt: now,
        updatedAt: now,
      };
      await this.persistJson(
        this.usersPath(),
        'auth/users.enc',
        { version: 1, users: [...users, user] },
        'auth: inscription d’un compte'
      );
      return toPublicUser(user);
    });
  }

  async findUserByEmail(emailRaw: string): Promise<UserRecord | null> {
    await this.waitForWrites();
    const email = normalizeEmail(emailRaw);
    if (!email) return null;
    return this.readUsers().find((u) => u.email === email) || null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    await this.waitForWrites();
    if (!id) return null;
    return this.readUsers().find((u) => u.id === id) || null;
  }

  async getPublicUser(id: string): Promise<PublicUser | null> {
    const user = await this.findUserById(id);
    return user ? toPublicUser(user) : null;
  }

  async listPublicUsers(): Promise<PublicUser[]> {
    await this.waitForWrites();
    return this.readUsers().map(toPublicUser);
  }

  /** Agrégats pour le dashboard analytics externe (jamais d'email ni de hash). */
  async getRegistrationSummary(): Promise<{
    total: number;
    students: number;
    teachers: number;
    byLycee: { name: string; count: number }[];
    byVille: { name: string; count: number }[];
  }> {
    await this.waitForWrites();
    const users = this.readUsers();
    const byLycee: Record<string, number> = {};
    const byVille: Record<string, number> = {};
    let students = 0;
    let teachers = 0;
    for (const user of users) {
      if (user.role === 'teacher') teachers++;
      else students++;
      const lycee = String(user.lycee || '').trim() || 'Non renseigné';
      const ville = String(user.ville || '').trim() || 'Non renseignée';
      byLycee[lycee] = (byLycee[lycee] || 0) + 1;
      byVille[ville] = (byVille[ville] || 0) + 1;
    }
    const toSorted = (record: Record<string, number>) =>
      Object.entries(record)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return {
      total: users.length,
      students,
      teachers,
      byLycee: toSorted(byLycee),
      byVille: toSorted(byVille),
    };
  }

  /**
   * Agrégats des sessions actuellement valides (comptes connectés), sans email
   * ni jeton. Sert au dashboard analytics pour afficher les connexions sans
   * attendre un nouvel événement.
   */
  async getActiveSessionSummary(): Promise<{
    activeSessions: number;
    activeUsers: number;
    byRole: { student: number; teacher: number };
    byLycee: { name: string; count: number }[];
    byVille: { name: string; count: number }[];
    recent: { createdAt: string; role: UserRole; lycee: string; ville: string }[];
  }> {
    await this.waitForWrites();
    const now = Date.now();
    const users = this.readUsers();
    const usersById = new Map(users.map((u) => [u.id, u]));
    const activeSessions = this.readSessions()
      .filter((s) => {
        const exp = Date.parse(s.expiresAt);
        return Number.isFinite(exp) && exp > now && usersById.has(s.userId);
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    const uniqueUserIds = new Set(activeSessions.map((s) => s.userId));
    const byLycee: Record<string, number> = {};
    const byVille: Record<string, number> = {};
    let students = 0;
    let teachers = 0;
    for (const userId of uniqueUserIds) {
      const user = usersById.get(userId)!;
      if (user.role === 'teacher') teachers++;
      else students++;
      const lycee = String(user.lycee || '').trim() || 'Non renseigné';
      const ville = String(user.ville || '').trim() || 'Non renseignée';
      byLycee[lycee] = (byLycee[lycee] || 0) + 1;
      byVille[ville] = (byVille[ville] || 0) + 1;
    }
    const toSorted = (record: Record<string, number>) =>
      Object.entries(record)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    return {
      activeSessions: activeSessions.length,
      activeUsers: uniqueUserIds.size,
      byRole: { student: students, teacher: teachers },
      byLycee: toSorted(byLycee),
      byVille: toSorted(byVille),
      recent: activeSessions.slice(0, 10).map((s) => {
        const user = usersById.get(s.userId)!;
        return {
          createdAt: s.createdAt,
          role: user.role,
          lycee: String(user.lycee || '').trim() || 'Non renseigné',
          ville: String(user.ville || '').trim() || 'Non renseignée',
        };
      }),
    };
  }

  /** Crée une session et retourne le jeton brut (à placer dans le cookie HttpOnly). */
  async createSession(userId: string, ttlDays: number = SESSION_TTL_DAYS): Promise<CreatedSession> {
    const token = crypto.randomBytes(32).toString('base64url');
    const tokenHash = hashSessionToken(token);
    const now = Date.now();
    const expiresAt = new Date(now + ttlDays * 24 * 60 * 60 * 1000).toISOString();

    await this.enqueueWrite(async () => {
      const sessions = this.readSessions().filter((s) => {
        const exp = Date.parse(s.expiresAt);
        return Number.isFinite(exp) && exp > now;
      });
      sessions.push({
        tokenHash,
        userId,
        createdAt: new Date(now).toISOString(),
        expiresAt,
      });
      await this.persistJson(
        this.sessionsPath(),
        'auth/sessions.enc',
        { version: 1, sessions },
        'auth: nouvelle session'
      );
    });

    return { token, expiresAt };
  }

  /** Retourne l'utilisateur associé à un jeton de session valide, sinon null. */
  async getUserBySessionToken(tokenRaw: string): Promise<PublicUser | null> {
    if (!tokenRaw) return null;
    await this.waitForWrites();
    const tokenHash = hashSessionToken(tokenRaw);
    const now = Date.now();
    const sessions = this.readSessions();
    const session = sessions.find((s) => s.tokenHash === tokenHash);
    if (!session) return null;
    const exp = Date.parse(session.expiresAt);
    if (!Number.isFinite(exp) || exp <= now) return null;
    const user = this.readUsers().find((u) => u.id === session.userId);
    return user ? toPublicUser(user) : null;
  }

  async revokeSession(tokenRaw: string): Promise<void> {
    if (!tokenRaw) return;
    const tokenHash = hashSessionToken(tokenRaw);
    await this.enqueueWrite(async () => {
      const sessions = this.readSessions();
      const next = sessions.filter((s) => s.tokenHash !== tokenHash);
      if (next.length === sessions.length) return;
      await this.persistJson(
        this.sessionsPath(),
        'auth/sessions.enc',
        { version: 1, sessions: next },
        'auth: révocation de session'
      );
    });
  }

  /** Supprime les sessions expirées ; retourne le nombre supprimé. */
  async purgeExpiredSessions(): Promise<number> {
    const now = Date.now();
    return this.enqueueWrite(async () => {
      const sessions = this.readSessions();
      const active = sessions.filter((s) => {
        const exp = Date.parse(s.expiresAt);
        return Number.isFinite(exp) && exp > now;
      });
      const removed = sessions.length - active.length;
      if (removed > 0) {
        await this.persistJson(
          this.sessionsPath(),
          'auth/sessions.enc',
          { version: 1, sessions: active },
          'auth: purge des sessions expirées'
        );
      }
      return removed;
    });
  }
}
