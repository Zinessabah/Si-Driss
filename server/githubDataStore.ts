/**
 * Stockage chiffré de fichiers JSON sur une branche GitHub dédiée.
 *
 * Objectif : conserver les comptes/sessions (et plus tard d'autres données
 * d'exécution) hors de la branche `main`, sans disque persistant.
 *
 * Sécurité :
 * - les fichiers sont chiffrés côté serveur en AES-256-GCM avant tout commit ;
 * - la clé (DATA_ENCRYPTION_KEY) et le jeton GitHub (GITHUB_DATA_TOKEN) restent
 *   uniquement dans les variables d'environnement du serveur ;
 * - la branche de données ne peut pas être `main` (garde-fou explicite).
 */

import crypto from 'crypto';

export type GitHubDataErrorCode =
  | 'CONFIG'
  | 'ENCRYPT'
  | 'DECRYPT'
  | 'NETWORK'
  | 'GITHUB'
  | 'BRANCH'
  | 'CONFLICT';

export class GitHubDataError extends Error {
  code: GitHubDataErrorCode;
  status?: number;

  constructor(code: GitHubDataErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'GitHubDataError';
    this.code = code;
    this.status = status;
  }
}

export interface GitHubDataConfig {
  repo: string;
  branch: string;
  baseBranch: string;
  token: string;
  apiUrl: string;
  encryptionKey: Buffer;
}

export function parseEncryptionKey(raw: string): Buffer {
  const value = String(raw || '').trim().replace(/^["'`]+|["'`]+$/g, '');
  if (!value) {
    throw new GitHubDataError('CONFIG', 'DATA_ENCRYPTION_KEY est vide.');
  }
  let key: Buffer;
  if (/^[0-9a-fA-F]{64}$/.test(value)) {
    key = Buffer.from(value, 'hex');
  } else {
    key = Buffer.from(value, 'base64');
  }
  if (key.length !== 32) {
    throw new GitHubDataError(
      'CONFIG',
      'DATA_ENCRYPTION_KEY doit contenir exactement 32 octets (64 caractères hexadécimaux ou base64).'
    );
  }
  return key;
}

export function resolveGitHubDataConfig(env: NodeJS.ProcessEnv = process.env): GitHubDataConfig | null {
  const token = String(env.GITHUB_DATA_TOKEN || '').trim();
  const keyRaw = String(env.DATA_ENCRYPTION_KEY || '').trim();
  if (!token && !keyRaw) return null;
  if (!token || !keyRaw) {
    throw new GitHubDataError(
      'CONFIG',
      'Stockage GitHub incomplet : définir à la fois GITHUB_DATA_TOKEN et DATA_ENCRYPTION_KEY.'
    );
  }

  const repo = String(env.GITHUB_DATA_REPO || 'Zinessabah/Si-Driss').trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
    throw new GitHubDataError('CONFIG', 'GITHUB_DATA_REPO doit être au format proprietaire/depot.');
  }
  const branch = String(env.GITHUB_DATA_BRANCH || 'runtime-data').trim();
  if (!/^[A-Za-z0-9._/-]+$/.test(branch)) {
    throw new GitHubDataError('CONFIG', 'GITHUB_DATA_BRANCH contient des caractères invalides.');
  }
  const baseBranch = String(env.GITHUB_DATA_BASE_BRANCH || 'main').trim();
  if (!/^[A-Za-z0-9._/-]+$/.test(baseBranch)) {
    throw new GitHubDataError('CONFIG', 'GITHUB_DATA_BASE_BRANCH contient des caractères invalides.');
  }
  if (branch === baseBranch || branch === 'main') {
    throw new GitHubDataError('CONFIG', 'GITHUB_DATA_BRANCH ne doit pas être la branche main.');
  }

  const apiUrl = String(env.GITHUB_API_URL || 'https://api.github.com').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(apiUrl)) {
    throw new GitHubDataError('CONFIG', 'GITHUB_API_URL doit commencer par http:// ou https://.');
  }

  return {
    repo,
    branch,
    baseBranch,
    token,
    apiUrl,
    encryptionKey: parseEncryptionKey(keyRaw),
  };
}

export function encryptJsonString(jsonText: string, key: Buffer): string {
  try {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const ciphertext = Buffer.concat([cipher.update(jsonText, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return JSON.stringify(
      {
        version: 1,
        alg: 'AES-256-GCM',
        iv: iv.toString('base64'),
        tag: tag.toString('base64'),
        data: ciphertext.toString('base64'),
      },
      null,
      2
    );
  } catch {
    throw new GitHubDataError('ENCRYPT', 'Chiffrement des données impossible.');
  }
}

export function decryptJsonString(envelopeText: string, key: Buffer): string {
  try {
    const envelope = JSON.parse(envelopeText);
    if (!envelope || envelope.version !== 1 || envelope.alg !== 'AES-256-GCM') {
      throw new Error('format inconnu');
    }
    const iv = Buffer.from(String(envelope.iv || ''), 'base64');
    const tag = Buffer.from(String(envelope.tag || ''), 'base64');
    const ciphertext = Buffer.from(String(envelope.data || ''), 'base64');
    if (iv.length !== 12 || tag.length !== 16) throw new Error('métadonnées invalides');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return plaintext.toString('utf8');
  } catch {
    throw new GitHubDataError(
      'DECRYPT',
      'Impossible de déchiffrer les données GitHub (clé incorrecte ou fichier corrompu).'
    );
  }
}

interface RemoteFile {
  sha: string | null;
  rawText: string | null;
}

function encodeRepoPath(remotePath: string): string {
  return remotePath
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function encodeBranchPath(branch: string): string {
  return branch
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export class GitHubDataStore {
  private readonly config: GitHubDataConfig;
  private branchReady: Promise<void> | null = null;

  constructor(config: GitHubDataConfig) {
    this.config = config;
  }

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    return {
      Authorization: `Bearer ${this.config.token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'si-driss-server',
      ...extra,
    };
  }

  private async request(path: string, init: RequestInit = {}): Promise<Response> {
    try {
      return await fetch(`${this.config.apiUrl}${path}`, {
        ...init,
        headers: this.headers((init.headers as Record<string, string>) || {}),
        signal: AbortSignal.timeout(15000),
      });
    } catch (err: any) {
      throw new GitHubDataError(
        'NETWORK',
        `Impossible de joindre l'API GitHub : ${err?.message || 'erreur réseau'}`
      );
    }
  }

  private async errorDetails(res: Response): Promise<string> {
    try {
      const body = await res.json();
      const message = body?.message ? String(body.message) : '';
      return message ? ` (${message.slice(0, 160)})` : '';
    } catch {
      return '';
    }
  }

  private assertStatus(res: Response, context: string): void {
    if (res.ok) return;
    if (res.status === 401 || res.status === 403) {
      throw new GitHubDataError(
        'GITHUB',
        `${context} : accès GitHub refusé (${res.status}). Vérifie GITHUB_DATA_TOKEN et ses droits Contents.`,
        res.status
      );
    }
    throw new GitHubDataError('GITHUB', `${context} : réponse GitHub ${res.status}.`, res.status);
  }

  async ensureBranch(): Promise<void> {
    if (!this.branchReady) {
      this.branchReady = this.createBranchIfNeeded().catch((err) => {
        this.branchReady = null;
        throw err;
      });
    }
    return this.branchReady;
  }

  private async createBranchIfNeeded(): Promise<void> {
    const { repo, branch, baseBranch } = this.config;
    const refRes = await this.request(
      `/repos/${repo}/git/ref/heads/${encodeBranchPath(branch)}`
    );
    if (refRes.ok) return;
    if (refRes.status !== 404) {
      const details = await this.errorDetails(refRes);
      throw new GitHubDataError(
        'BRANCH',
        `Lecture de la branche ${branch} impossible (${refRes.status})${details}.`,
        refRes.status
      );
    }

    const baseRes = await this.request(
      `/repos/${repo}/git/ref/heads/${encodeBranchPath(baseBranch)}`
    );
    if (!baseRes.ok) {
      const details = await this.errorDetails(baseRes);
      throw new GitHubDataError(
        'BRANCH',
        `Branche de base ${baseBranch} introuvable (${baseRes.status})${details}.`,
        baseRes.status
      );
    }
    const baseData: any = await baseRes.json();
    const baseSha = baseData?.object?.sha;
    if (typeof baseSha !== 'string' || !baseSha) {
      throw new GitHubDataError('BRANCH', `Impossible de lire le SHA de ${baseBranch}.`);
    }

    const createRes = await this.request(`/repos/${repo}/git/refs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: baseSha }),
    });
    if (createRes.ok) return;
    // Course entre deux instances : la branche peut avoir été créée entre-temps.
    if (createRes.status === 422) {
      const recheck = await this.request(
        `/repos/${repo}/git/ref/heads/${encodeBranchPath(branch)}`
      );
      if (recheck.ok) return;
    }
    const details = await this.errorDetails(createRes);
    throw new GitHubDataError(
      'BRANCH',
      `Création de la branche ${branch} impossible (${createRes.status})${details}.`,
      createRes.status
    );
  }

  private async getFileRaw(remotePath: string): Promise<RemoteFile> {
    const { repo, branch } = this.config;
    const res = await this.request(
      `/repos/${repo}/contents/${encodeRepoPath(remotePath)}?ref=${encodeURIComponent(branch)}`
    );
    if (res.status === 404) return { sha: null, rawText: null };
    this.assertStatus(res, `Lecture de ${remotePath}`);
    const data: any = await res.json();
    if (Array.isArray(data) || typeof data?.content !== 'string') {
      throw new GitHubDataError('GITHUB', `Format de réponse GitHub inattendu pour ${remotePath}.`);
    }
    const rawText = Buffer.from(data.content, 'base64').toString('utf8');
    return { sha: typeof data.sha === 'string' ? data.sha : null, rawText };
  }

  /** Charge un fichier chiffré depuis la branche et retourne le JSON déchiffré (ou null si absent). */
  async loadJsonString(remotePath: string): Promise<string | null> {
    await this.ensureBranch();
    const file = await this.getFileRaw(remotePath);
    if (file.rawText === null) return null;
    return decryptJsonString(file.rawText, this.config.encryptionKey);
  }

  /** Chiffre et commit un JSON sur la branche de données. */
  async saveJsonString(remotePath: string, jsonText: string, message: string): Promise<void> {
    await this.ensureBranch();
    const { repo, branch } = this.config;
    const encrypted = encryptJsonString(jsonText, this.config.encryptionKey);
    const content = Buffer.from(encrypted, 'utf8').toString('base64');

    for (let attempt = 1; attempt <= 3; attempt++) {
      const existing = await this.getFileRaw(remotePath);
      const body: Record<string, unknown> = { message, content, branch };
      if (existing.sha) body.sha = existing.sha;
      const res = await this.request(
        `/repos/${repo}/contents/${encodeRepoPath(remotePath)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      );
      if (res.ok) return;
      if (res.status === 409 || res.status === 422) {
        await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
        continue;
      }
      const details = await this.errorDetails(res);
      this.assertStatus(res, `Écriture de ${remotePath}`);
      throw new GitHubDataError(
        'GITHUB',
        `Écriture de ${remotePath} refusée (${res.status})${details}.`,
        res.status
      );
    }
    throw new GitHubDataError(
      'CONFLICT',
      `Conflit d'écriture persistant sur ${remotePath} après 3 tentatives.`
    );
  }
}
