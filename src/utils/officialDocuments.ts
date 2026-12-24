import { getAccessToken } from '../hooks/useApiKey';

/**
 * Client pour les documents officiels du programme indexés localement dans le RAG
 * (/docs/programme/PC/, /SM/ et /COMMUN/).
 */

export interface OfficialDoc {
  id: string;
  name: string;
  mimeType: string;
  size?: number;
  modifiedTime?: string;
  downloadUrl?: string;
  branch: 'PC' | 'SM' | 'ALL';
  relativePath?: string;
  category?: 'examens' | 'series' | 'corriges' | 'cours' | 'cadres' | 'autre';
  preview?: string;
  hasVisuals?: boolean;
  /** Sujet/corrigé adapté (2PC — aménagements santé). */
  adapte?: boolean;
}

export interface OfficialSyncJobStatus {
  running: boolean;
  phase: 'idle' | 'text_indexing' | 'vision_decoding' | 'completed' | 'partial_rate_limit' | 'error';
  branch: 'PC' | 'SM';
  totalPdfs: number;
  processedPdfs: number;
  decodedCount: number;
  alreadyDecodedCount: number;
  skippedCount: number;
  failedCount: number;
  currentFile: string;
  message: string;
  lastError?: string;
  startedAt?: string;
  finishedAt?: string;
}

const VISION_SYNC_PROVIDERS = new Set(['gemini', 'nvidia', 'openai', 'anthropic', 'openrouter']);

function buildApiHeaders(adminToken?: string, extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) };
  const accessToken = getAccessToken();
  if (accessToken) headers['x-access-token'] = accessToken;
  if (adminToken) headers['x-admin-token'] = adminToken;
  return headers;
}

function formatSyncHttpError(status: number, serverError?: string): string {
  if (status === 429) {
    return (
      serverError ||
      'Limite de requêtes atteinte (429). Patientez quelques instants avant de relancer la synchronisation.'
    );
  }
  if (status === 502 || status === 503 || status === 504) {
    return (
      serverError ||
      `Serveur temporairement occupé ou délai dépassé (${status}). Veuillez réessayer dans un instant.`
    );
  }
  return serverError || `Erreur de synchronisation (${status})`;
}

/**
 * Récupère le statut public du RAG local (accessible aux élèves).
 */
export async function fetchRagStatus(): Promise<{
  active: boolean;
  pcIndexed: boolean;
  smIndexed: boolean;
  totalIndexedFiles: number;
  pcCount?: number;
  smCount?: number;
  sharedCount?: number;
  visuallyDecodedCount?: number;
  message: string;
}> {
  try {
    const res = await fetch('/api/rag/status', { headers: buildApiHeaders() });
    if (res.ok) {
      return await res.json();
    }
  } catch {}
  return {
    active: true,
    pcIndexed: false,
    smIndexed: false,
    totalIndexedFiles: 0,
    message: 'Base de connaissances Si Driss prête.',
  };
}

/**
 * Récupère la liste des documents officiels indexés dans le RAG (élèves et enseignants).
 */
export async function fetchOfficialDocuments(branch?: 'PC' | 'SM'): Promise<OfficialDoc[]> {
  try {
    const res = await fetch('/api/documents/official', { headers: buildApiHeaders() });
    if (!res.ok) return [];

    const data = await res.json();
    const files = data.files || [];
    const branchUpper = (branch || 'PC').toUpperCase();

    return files
      .filter((f: any) => {
        if (f.branch === 'ALL') return true;
        if (f.branch) {
          return f.branch === branchUpper;
        }
        const nameLower = (f.name || '').toLowerCase();
        const isSm = nameLower.includes('_sm') || nameLower.includes('-sm') || nameLower.includes('sm.');
        const isPc = nameLower.includes('_pc') || nameLower.includes('-pc') || nameLower.includes('pc.');
        if (branchUpper === 'PC' && isSm && !isPc) return false;
        if (branchUpper === 'SM' && isPc && !isSm) return false;
        return true;
      })
      .map((f: any) => ({
        id: f.relativePath || f.name,
        name: f.name,
        relativePath: f.relativePath,
        category: f.category,
        mimeType: f.isPdf ? 'application/pdf' : 'text/plain',
        size: f.size,
        branch: (f.branch === 'SM' || f.branch === 'ALL' ? f.branch : 'PC') as 'PC' | 'SM' | 'ALL',
        hasVisuals: Boolean(f.hasVisuals),
        adapte: Boolean(f.adapte),
        downloadUrl: `/api/documents/download?name=${encodeURIComponent(f.relativePath || f.name)}`,
      }));
  } catch (err) {
    console.warn('[OfficialDocs] Erreur chargement documents officiels:', err);
    return [];
  }
}

/**
 * Déclenche la ré-indexation et le décodage OCR/visuel des documents officiels locaux en tâche de fond.
 * Transmet la clé client lorsque le fournisseur actif supporte la Vision.
 */
export async function syncOfficialDocuments(
  branch: 'PC' | 'SM',
  adminToken?: string,
  apiKey?: string,
  provider?: string
): Promise<{
  success: boolean;
  started?: boolean;
  alreadyRunning?: boolean;
  syncJob?: OfficialSyncJobStatus;
  totalIndexedFiles: number;
  pcCount: number;
  smCount: number;
  sharedCount?: number;
  visuallyDecodedCount?: number;
  hasVisionKey?: boolean;
  message: string;
}> {
  const normalizedProvider = provider ? provider.toLowerCase().trim() : '';
  const shouldSendVisionKey = Boolean(
    apiKey && (!normalizedProvider || VISION_SYNC_PROVIDERS.has(normalizedProvider))
  );

  const extraHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (normalizedProvider) {
    extraHeaders['x-ai-provider'] = normalizedProvider;
  }
  if (shouldSendVisionKey && apiKey) {
    extraHeaders['x-ai-api-key'] = apiKey;
  }

  const res = await fetch('/api/documents/sync', {
    method: 'POST',
    headers: buildApiHeaders(adminToken, extraHeaders),
    body: JSON.stringify({
      branch,
      provider: normalizedProvider || undefined,
      apiKey: shouldSendVisionKey ? apiKey : undefined,
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(formatSyncHttpError(res.status, errData.error));
  }

  return await res.json();
}

/**
 * Récupère l'avancement en direct de la tâche d'indexation / OCR officielle en arrière-plan.
 */
export async function fetchOfficialSyncStatus(): Promise<{
  syncJob: OfficialSyncJobStatus;
  [k: string]: any;
}> {
  const res = await fetch('/api/documents/sync/status', { headers: buildApiHeaders() });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(formatSyncHttpError(res.status, errData.error));
  }
  return await res.json();
}

