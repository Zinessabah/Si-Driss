import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Download,
  Pencil,
  Plus,
  Save,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { useModalA11y } from '../hooks/useModalA11y';
import { useBranch } from '../hooks/useBranch';
import { MathView } from './MathView';
import { cleanPastedContent, handleRichMathCopy } from '../utils/clipboardMath';
import { CURRICULUM } from '../data/curriculum';
import {
  buildRevisionNoteMarkdown,
  deleteRevisionNote,
  downloadMarkdownFile,
  getChapterTitle,
  listRevisionNotes,
  saveRevisionNote,
  type RevisionNote,
} from '../utils/revisionNotes';

interface RevisionNotesPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NoteDraft {
  id?: string;
  title: string;
  content: string;
  chapterId: string;
  source: RevisionNote['source'];
  branch?: 'PC' | 'SM';
  sources?: RevisionNote['sources'];
}

const EMPTY_DRAFT: NoteDraft = {
  title: '',
  content: '',
  chapterId: '',
  source: 'manual',
};

export const RevisionNotesPanel: React.FC<RevisionNotesPanelProps> = ({ isOpen, onClose }) => {
  const { branch } = useBranch();
  const [notes, setNotes] = useState<RevisionNote[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [draft, setDraft] = useState<NoteDraft | null>(null);
  const [filter, setFilter] = useState<string>('');
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);
  const [editorPreview, setEditorPreview] = useState<boolean>(false);

  const dialogRef = useModalA11y(isOpen, onClose);

  const refresh = useCallback(async () => {
    setLoading(true);
    const list = await listRevisionNotes();
    setNotes(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setDraft(null);
      setMessage(null);
      setFilter('');
      return;
    }
    void refresh();
  }, [isOpen, refresh]);

  const filteredNotes = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        (getChapterTitle(n.chapterId) || '').toLowerCase().includes(q)
    );
  }, [notes, filter]);

  if (!isOpen) return null;

  const openNewNote = () => {
    setMessage(null);
    setEditorPreview(false);
    setDraft({ ...EMPTY_DRAFT, branch });
  };

  const openEdit = (note: RevisionNote) => {
    setMessage(null);
    setEditorPreview(false);
    setDraft({
      id: note.id,
      title: note.title,
      content: note.content,
      chapterId: note.chapterId || '',
      source: note.source,
      branch: note.branch || branch,
      sources: note.sources,
    });
  };

  const handleSave = async () => {
    if (!draft || saving) return;
    if (!draft.content.trim() && !draft.title.trim()) {
      setMessage('Ajoute un titre ou un contenu avant d’enregistrer.');
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await saveRevisionNote({
        id: draft.id,
        title: draft.title,
        content: draft.content,
        source: draft.source || 'manual',
        branch: draft.branch || branch,
        chapterId: draft.chapterId || null,
        sources: draft.sources,
      });
      await refresh();
      setDraft(null);
    } catch {
      setMessage("Impossible d'enregistrer la note (stockage local indisponible).");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (note: RevisionNote) => {
    if (typeof window !== 'undefined' && !window.confirm(`Supprimer la note « ${note.title} » ?`)) return;
    try {
      await deleteRevisionNote(note.id);
      await refresh();
    } catch {
      setMessage('Suppression impossible.');
    }
  };

  const handleExportOne = (note: RevisionNote) => {
    const slug = note.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'note';
    downloadMarkdownFile(`note-revision-${slug}.md`, buildRevisionNoteMarkdown(note));
  };

  const handleExportAll = () => {
    if (notes.length === 0) return;
    const md = notes.map((n) => buildRevisionNoteMarkdown(n)).join('\n\n---\n\n');
    downloadMarkdownFile('notes-revision-si-driss.md', `# Notes de révision — Si Driss\n\n${md}\n`);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Notes de révision"
        tabIndex={-1}
        className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] sm:max-h-[90vh]"
      >
        {/* Header */}
        <div className="shrink-0 bg-gradient-to-r from-purple-500/10 via-purple-500/5 to-slate-900 p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">
              <StickyNote className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">Notes de révision</h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Stockées localement dans ton navigateur · export Markdown
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition shrink-0"
            aria-label="Fermer les notes de révision"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {message && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{message}</span>
            </div>
          )}

          {draft ? (
            /* ---- Éditeur de note ---- */
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Retour aux notes
              </button>

              <div>
                <label htmlFor="note-title" className="block text-xs font-semibold text-slate-300 mb-1">
                  Titre (optionnel — généré depuis la première ligne sinon)
                </label>
                <input
                  id="note-title"
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                  placeholder="Ex. : Dipôle RC — charge du condensateur"
                />
              </div>

              <div>
                <label htmlFor="note-chapter" className="block text-xs font-semibold text-slate-300 mb-1">
                  Chapitre lié (optionnel)
                </label>
                <select
                  id="note-chapter"
                  value={draft.chapterId}
                  onChange={(e) => setDraft({ ...draft, chapterId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                >
                  <option value="">Aucun chapitre</option>
                  {CURRICULUM.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.subject} — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="note-content" className="block text-xs font-semibold text-slate-300">
                    Contenu (Markdown / LaTeX)
                  </label>
                  <div className="inline-flex rounded-lg overflow-hidden border border-slate-700 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setEditorPreview(false)}
                      className={`px-2.5 py-1 font-semibold transition ${
                        !editorPreview ? 'bg-purple-500/20 text-purple-200' : 'text-slate-400 hover:text-slate-200'
                      }`}
                      aria-pressed={!editorPreview}
                    >
                      Écrire
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorPreview(true)}
                      className={`px-2.5 py-1 font-semibold transition ${
                        editorPreview ? 'bg-purple-500/20 text-purple-200' : 'text-slate-400 hover:text-slate-200'
                      }`}
                      aria-pressed={editorPreview}
                    >
                      Aperçu
                    </button>
                  </div>
                </div>
                {editorPreview ? (
                  <div
                    className="w-full min-h-[220px] max-h-[50vh] overflow-y-auto rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3"
                    onCopy={handleRichMathCopy}
                  >
                    {draft.content.trim() ? (
                      <MathView content={draft.content} className="text-sm leading-relaxed" />
                    ) : (
                      <p className="text-xs text-slate-500">Aucun contenu à afficher.</p>
                    )}
                  </div>
                ) : (
                  <textarea
                    id="note-content"
                    value={draft.content}
                    onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                    onPaste={(e) => {
                      const html = e.clipboardData.getData('text/html');
                      const cleaned = cleanPastedContent(html, e.clipboardData.getData('text/plain'));
                      if (cleaned == null) return; // texte brut : collage natif
                      e.preventDefault();
                      const target = e.currentTarget;
                      const start = target.selectionStart ?? draft.content.length;
                      const end = target.selectionEnd ?? start;
                      const next = `${draft.content.slice(0, start)}${cleaned}${draft.content.slice(end)}`;
                      setDraft({ ...draft, content: next });
                      requestAnimationFrame(() => {
                        const pos = start + cleaned.length;
                        target.selectionStart = target.selectionEnd = pos;
                      });
                    }}
                    rows={12}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none resize-y font-mono"
                    placeholder="Écris ta fiche de révision ici…"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 text-xs font-bold transition disabled:opacity-40"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Enregistrement…' : 'Enregistrer la note'}
                </button>
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
                >
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            /* ---- Liste des notes ---- */
            <>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openNewNote}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 text-xs font-bold transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nouvelle note
                </button>
                {notes.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportAll}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Exporter tout (.md)
                  </button>
                )}
                <input
                  type="search"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Filtrer les notes…"
                  className="flex-1 min-w-[140px] bg-slate-950 border border-slate-700 focus:border-purple-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>

              {loading ? (
                <p className="text-xs text-slate-400 text-center py-6">Chargement des notes…</p>
              ) : filteredNotes.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 space-y-1">
                  <BookOpen className="w-6 h-6 mx-auto text-slate-600" />
                  <p>
                    {notes.length === 0
                      ? 'Aucune note pour le moment. Enregistre une réponse depuis le chat ou crée une note ici.'
                      : 'Aucune note ne correspond au filtre.'}
                  </p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {filteredNotes.map((note) => {
                    const chapterTitle = getChapterTitle(note.chapterId);
                    return (
                      <li
                        key={note.id}
                        className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/60 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-white break-words">{note.title}</h3>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              {new Date(note.updatedAt).toLocaleString('fr-FR')}
                              {note.branch ? ` · ${note.branch}` : ''}
                              {chapterTitle ? ` · ${chapterTitle}` : ''}
                              {note.source === 'ask' ? ' · Ask' : note.source === 'chat' ? ' · Chat' : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEdit(note)}
                              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-purple-300 transition"
                              title="Modifier la note"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExportOne(note)}
                              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-300 transition"
                              title="Exporter en Markdown"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(note)}
                              className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-300 transition"
                              title="Supprimer la note"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="max-h-28 overflow-hidden rounded-lg" onCopy={handleRichMathCopy}>
                          <MathView content={note.content} className="text-xs text-slate-400 leading-relaxed" />
                        </div>
                        {note.sources && note.sources.length > 0 && (
                          <p className="text-[10px] text-slate-500">
                            Sources : {note.sources.map((s) => `${s.key ? `[${s.key}] ` : ''}${s.docName}`).join(' · ')}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
