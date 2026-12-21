/**
 * Notes de révision de l'élève — stockage local persistant via IndexedDB.
 *
 * Une note peut être créée manuellement dans le panneau « Notes », ou
 * enregistrée depuis une réponse du chat ou une réponse finale du mode Ask.
 * Les notes restent 100 % locales au navigateur (aucune donnée envoyée au serveur).
 */

import { CURRICULUM } from '../data/curriculum';

const DB_NAME = 'sidriss_revision_notes_db';
const STORE_NAME = 'notes';
const DB_VERSION = 1;
const MAX_NOTE_CHARS = 60_000;

export interface RevisionNoteSource {
  key?: string;
  docName: string;
  pages?: number[];
  exerciseNumber?: number;
  title?: string;
}

export interface RevisionNote {
  id: string;
  title: string;
  content: string;
  source: 'chat' | 'ask' | 'manual';
  branch?: 'PC' | 'SM';
  chapterId?: string | null;
  sources?: RevisionNoteSource[];
  createdAt: number;
  updatedAt: number;
}

export interface RevisionNoteInput {
  id?: string;
  title?: string;
  content: string;
  source: RevisionNote['source'];
  branch?: 'PC' | 'SM';
  chapterId?: string | null;
  sources?: RevisionNoteSource[];
}

export function deriveNoteTitle(content: string, fallbackDate: Date = new Date()): string {
  const lines = String(content || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const rawLine of lines) {
    let line = rawLine
      .replace(/^#{1,6}\s*/, '')
      .replace(/^>\s*/, '')
      .replace(/\*\*/g, '')
      .replace(/[*`]/g, '')
      .replace(/^_+|_+$/g, '')
      .trim();
    // Ignore les lignes qui ne sont que des formules/délimiteurs.
    if (!line || /^\$+$/.test(line) || /^---+$/.test(line)) continue;
    if (line.length > 70) line = `${line.slice(0, 67).trimEnd()}…`;
    return line;
  }
  return `Note du ${fallbackDate.toLocaleDateString('fr-FR')}`;
}

export function getChapterTitle(chapterId?: string | null): string | null {
  if (!chapterId) return null;
  return CURRICULUM.find((c) => c.id === chapterId)?.title || null;
}

export function buildRevisionNoteMarkdown(note: Pick<
  RevisionNote,
  'title' | 'content' | 'source' | 'branch' | 'chapterId' | 'sources' | 'updatedAt'
>): string {
  const lines: string[] = [];
  lines.push(`# ${note.title}`);
  const meta: string[] = [];
  meta.push(`Enregistrée le ${new Date(note.updatedAt).toLocaleString('fr-FR')}`);
  if (note.branch) meta.push(`Filière ${note.branch}`);
  if (note.sources?.length) meta.push('Sources officielles');

  lines.push(`_${meta.join(' · ')}_`);
  lines.push('');
  if (note.chapterId) {
    const chapterTitle = getChapterTitle(note.chapterId);
    if (chapterTitle) lines.push(`**Chapitre :** ${chapterTitle}`);
  }
  lines.push(String(note.content || '').trim());
  if (note.sources && note.sources.length > 0) {
    lines.push('');
    lines.push('## Sources officielles');
    for (const s of note.sources) {
      const details: string[] = [];
      if (s.pages && s.pages.length > 0) details.push(`page(s) ${s.pages.join(', ')}`);
      if (s.exerciseNumber != null) details.push(`exercice ${s.exerciseNumber}`);
      if (s.title) details.push(s.title);
      lines.push(`- ${s.key ? `[${s.key}] ` : ''}${s.docName}${details.length ? ` — ${details.join(' | ')}` : ''}`);
    }
  }
  return lines.join('\n');
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB non supporté'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Échec IndexedDB'));
  });
}

function withStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, mode);
        const store = tx.objectStore(STORE_NAME);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('Erreur IndexedDB'));
        tx.oncomplete = () => db.close();
        tx.onerror = () => reject(tx.error || new Error('Erreur transaction IndexedDB'));
      })
  );
}

export async function listRevisionNotes(): Promise<RevisionNote[]> {
  try {
    const notes = await withStore<RevisionNote[]>('readonly', (store) => store.getAll());
    return (notes || []).sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function getRevisionNote(id: string): Promise<RevisionNote | null> {
  try {
    const note = await withStore<RevisionNote | undefined>('readonly', (store) => store.get(id));
    return note || null;
  } catch {
    return null;
  }
}

export async function saveRevisionNote(input: RevisionNoteInput): Promise<RevisionNote> {
  const now = Date.now();
  const existing = input.id ? await getRevisionNote(input.id) : null;
  const content = String(input.content || '').trim().slice(0, MAX_NOTE_CHARS);
  const title = (input.title || '').trim() || deriveNoteTitle(content);
  const note: RevisionNote = {
    id: input.id || `note_${now}_${Math.random().toString(36).slice(2, 8)}`,
    title,
    content,
    source: input.source || 'manual',
    ...(input.branch ? { branch: input.branch } : {}),
    ...(input.chapterId !== undefined ? { chapterId: input.chapterId } : existing?.chapterId !== undefined ? { chapterId: existing.chapterId } : {}),
    ...(input.sources ? { sources: input.sources } : existing?.sources ? { sources: existing.sources } : {}),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  await withStore<IDBValidKey>('readwrite', (store) => store.put(note));
  return note;
}

export async function deleteRevisionNote(id: string): Promise<void> {
  await withStore<undefined>('readwrite', (store) => store.delete(id));
}

/** Déclenche le téléchargement d'un fichier Markdown dans le navigateur. */
export function downloadMarkdownFile(filename: string, markdown: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
