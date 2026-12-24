import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  FileText,
  Key,
  Lightbulb,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { MathView } from './MathView';
import { useApiKey } from '../hooks/useApiKey';
import { useBranch } from '../hooks/useBranch';
import { useModalA11y } from '../hooks/useModalA11y';
import { saveRevisionNote, deriveNoteTitle } from '../utils/revisionNotes';
import { detectChapterTagFromText } from '../utils/studentMemory';
import { handleRichMathCopy } from '../utils/clipboardMath';

interface AskModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuestion?: string;
  onOpenApiKey?: () => void;
}

interface AskSearch {
  term: string;
  instructions: string;
}

interface AskSource {
  key: string;
  id: string;
  docRelativePath: string;
  docName: string;
  branch: string;
  category: string;
  kind: string;
  pages: number[];
  exerciseNumber?: number;
  title?: string;
  adapte?: boolean;
}

interface PartialAnswer {
  term: string;
  instructions: string;
  content: string;
}

/**
 * Mode « Ask » : recherche transversale multi-étapes dans les documents
 * officiels (stratégie → réponses partielles citées → réponse finale).
 */
export const AskModal: React.FC<AskModalProps> = ({
  isOpen,
  onClose,
  initialQuestion = '',
  onOpenApiKey,
}) => {
  const { hasApiKey, getAuthHeaders } = useApiKey();
  const { branch, isSM } = useBranch();

  const [question, setQuestion] = useState<string>(initialQuestion);
  const [streaming, setStreaming] = useState<boolean>(false);
  const [strategy, setStrategy] = useState<{ reasoning: string; searches: AskSearch[] } | null>(null);
  const [partialAnswers, setPartialAnswers] = useState<PartialAnswer[]>([]);
  const [finalAnswer, setFinalAnswer] = useState<string>('');
  const [sources, setSources] = useState<AskSource[]>([]);
  const [modelUsed, setModelUsed] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [noteSaved, setNoteSaved] = useState<boolean>(false);
  const abortRef = useRef<AbortController | null>(null);

  const dialogRef = useModalA11y(isOpen, () => {
    abortRef.current?.abort();
    onClose();
  });

  // Pré-remplit avec le texte déjà saisi dans le chat à l'ouverture.
  useEffect(() => {
    if (isOpen) {
      if (initialQuestion.trim()) setQuestion(initialQuestion.trim());
      setError(null);
      setErrorCode(null);
    } else {
      abortRef.current?.abort();
      abortRef.current = null;
      setStreaming(false);
    }
  }, [isOpen, initialQuestion]);

  if (!isOpen) return null;

  const resetResults = () => {
    setStrategy(null);
    setPartialAnswers([]);
    setFinalAnswer('');
    setSources([]);
    setModelUsed('');
    setError(null);
    setErrorCode(null);
    setNoteSaved(false);
  };

  const handleSaveAskNote = async () => {
    if (!finalAnswer.trim() || noteSaved) return;
    try {
      const chapterId = detectChapterTagFromText(`${question}\n${finalAnswer}`, branch);
      const cleanQuestion = question.trim();
      await saveRevisionNote({
        title: deriveNoteTitle(cleanQuestion || finalAnswer),
        content: cleanQuestion ? `**Question :** ${cleanQuestion}\n\n${finalAnswer}` : finalAnswer,
        source: 'ask',
        branch,
        chapterId: chapterId || null,
        sources: sources.map((s) => ({
          key: s.key,
          docName: s.docName,
          pages: s.pages,
          exerciseNumber: s.exerciseNumber,
          title: s.title,
        })),
      });
      setNoteSaved(true);
    } catch {}
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  };

  const handleAsk = async () => {
    const cleanQuestion = question.trim();
    if (!cleanQuestion || streaming) return;
    if (!hasApiKey) {
      onOpenApiKey?.();
      return;
    }

    resetResults();
    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/ask/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        signal: controller.signal,
        body: JSON.stringify({ question: cleanQuestion, branch }),
      });

      if (!res.ok) {
        let message = 'La recherche transversale a échoué.';
        let code: string | null = null;
        try {
          const data = await res.json();
          if (data?.message) message = String(data.message);
          if (data?.error) code = String(data.error);
        } catch {}
        setError(message);
        setErrorCode(code);
        if (res.status === 401 || code === 'API_KEY_REQUIRED' || code === 'API_KEY_INVALID') {
          setErrorCode('API_KEY_INVALID');
        }
        return;
      }

      if (!res.body) {
        setError('Flux de réponse vide.');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const raw = line.slice(6).trim();
          if (!raw || raw === '[DONE]') continue;
          let parsed: any;
          try {
            parsed = JSON.parse(raw);
          } catch {
            continue;
          }
          if (parsed.type === 'strategy') {
            setStrategy({
              reasoning: String(parsed.reasoning || ''),
              searches: Array.isArray(parsed.searches)
                ? parsed.searches.map((s: any) => ({
                    term: String(s?.term || ''),
                    instructions: String(s?.instructions || ''),
                  }))
                : [],
            });
          } else if (parsed.type === 'answer') {
            setPartialAnswers((prev) => [
              ...prev,
              {
                term: String(parsed.term || ''),
                instructions: String(parsed.instructions || ''),
                content: String(parsed.content || ''),
              },
            ]);
          } else if (parsed.type === 'final_answer') {
            setFinalAnswer(String(parsed.content || ''));
            setSources(Array.isArray(parsed.sources) ? parsed.sources : []);
            setModelUsed(String(parsed.model || ''));
          } else if (parsed.type === 'complete') {
            setStreaming(false);
          } else if (parsed.type === 'error') {
            setError(String(parsed.error || 'Erreur lors de la recherche transversale.'));
            setErrorCode(parsed.errorCode ? String(parsed.errorCode) : null);
            setStreaming(false);
          }
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || controller.signal.aborted) {
        // Arrêt volontaire : on conserve les résultats déjà reçus.
      } else {
        setError(err?.message || 'Erreur de connexion lors de la recherche transversale.');
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStreaming(false);
    }
  };

  const hasResults = Boolean(strategy || partialAnswers.length > 0 || finalAnswer);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Recherche transversale dans les documents officiels"
        tabIndex={-1}
        className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] sm:max-h-[90vh]"
      >
        {/* Header */}
        <div className="shrink-0 bg-gradient-to-r from-sky-500/10 via-sky-500/5 to-slate-900 p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-300 shrink-0">
              <Search className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                Recherche transversale <span className="text-sky-300">(Ask)</span>
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Stratégie → extraits officiels → réponse finale citée · 2BAC {isSM ? 'SM' : 'PC'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              onClose();
            }}
            className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition shrink-0"
            aria-label="Fermer la recherche transversale"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="space-y-2">
            <label htmlFor="ask-question" className="text-xs font-semibold text-slate-300">
              Ta question (peut porter sur plusieurs chapitres, cours, séries ou examens)
            </label>
            <textarea
              id="ask-question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleAsk();
                }
              }}
              rows={2}
              placeholder="Ex. : Quelles sont les méthodes du programme pour déterminer une vitesse de réaction chimique ?"
              className="w-full bg-slate-950 border border-slate-700 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none resize-none"
              disabled={streaming}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Ctrl/⌘ + Entrée pour lancer · utilise l’index vectoriel des documents officiels
              </span>
              <div className="flex items-center gap-2">
                {streaming && (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
                  >
                    Arrêter
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAsk}
                  disabled={streaming || !question.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {streaming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{streaming ? 'Recherche…' : 'Rechercher'}</span>
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="leading-relaxed">{error}</div>
              </div>
              {errorCode === 'API_KEY_INVALID' && onOpenApiKey && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenApiKey();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-500/30 text-xs font-semibold transition"
                >
                  <Key className="w-3.5 h-3.5" />
                  Configurer la clé IA
                </button>
              )}
            </div>
          )}

          {strategy && (
            <details className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5" open={streaming && !finalAnswer}>
              <summary className="cursor-pointer text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" />
                Stratégie de recherche ({strategy.searches.length} recherche{strategy.searches.length > 1 ? 's' : ''})
              </summary>
              <div className="mt-2.5 space-y-2 text-xs text-slate-300">
                {strategy.reasoning && <p className="leading-relaxed">{strategy.reasoning}</p>}
                <ol className="space-y-1.5">
                  {strategy.searches.map((s, i) => (
                    <li key={`${s.term}-${i}`} className="flex items-start gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-mono text-[10px] shrink-0">
                        {i + 1}
                      </span>
                      <div>
                        <span className="font-semibold text-slate-200">{s.term}</span>
                        {s.instructions && <span className="text-slate-400"> — {s.instructions}</span>}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </details>
          )}

          {partialAnswers.length > 0 && (
            <details className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <summary className="cursor-pointer text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                Réponses intermédiaires ({partialAnswers.length})
              </summary>
              <div className="mt-3 space-y-3">
                {partialAnswers.map((a, i) => (
                  <div key={`${a.term}-${i}`} className="p-3 rounded-lg bg-slate-900/70 border border-slate-800">
                    <p className="text-[11px] font-semibold text-slate-400 mb-1.5">
                      Recherche : <span className="text-slate-200">{a.term}</span>
                    </p>
                    <span className="contents" onCopy={handleRichMathCopy}>
                      <MathView content={a.content} className="text-xs leading-relaxed" />
                    </span>
                  </div>
                ))}
              </div>
            </details>
          )}

          {streaming && !finalAnswer && (
            <div className="flex items-center gap-2 text-xs text-sky-300 px-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>
                {!strategy
                  ? 'Étape 1/3 — planification de la recherche…'
                  : partialAnswers.length < strategy.searches.length
                  ? `Étape 2/3 — analyse des extraits (${partialAnswers.length}/${strategy.searches.length})…`
                  : 'Étape 3/3 — rédaction de la réponse finale…'}
              </span>
            </div>
          )}

          {finalAnswer && (
            <div className="rounded-xl border border-sky-500/25 bg-slate-950/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Réponse finale
                </h3>
                <div className="flex items-center gap-2">
                  {modelUsed && <span className="text-[10px] text-slate-500 font-mono">{modelUsed}</span>}
                  <button
                    type="button"
                    onClick={handleSaveAskNote}
                    disabled={noteSaved}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 border border-purple-500/30 text-[11px] font-semibold transition disabled:opacity-70 disabled:cursor-default"
                    title={noteSaved ? 'Note de révision enregistrée' : 'Enregistrer cette réponse comme note de révision'}
                  >
                    {noteSaved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Bookmark className="w-3.5 h-3.5" />}
                    <span>{noteSaved ? 'Note enregistrée' : 'Enregistrer en note'}</span>
                  </button>
                </div>
              </div>
              <span className="contents" onCopy={handleRichMathCopy}>
                <MathView content={finalAnswer} className="text-sm leading-relaxed" />
              </span>

              {sources.length > 0 && (
                <div className="pt-3 border-t border-slate-800 space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Sources officielles
                  </p>
                  <ul className="space-y-1">
                    {sources.map((s) => (
                      <li key={s.key} className="flex items-start gap-2 text-[11px] text-slate-300">
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/25 font-mono text-[10px] shrink-0">
                          {s.key}
                        </span>
                        <span>
                          <span className="font-semibold text-slate-200">{s.docName}</span>
                          {s.adapte && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
                              Sujet adapté (2PC)
                            </span>
                          )}
                          {s.pages.length > 0 && <span className="text-slate-400"> — page(s) {s.pages.join(', ')}</span>}
                          {s.exerciseNumber != null && <span className="text-slate-400"> — exercice {s.exerciseNumber}</span>}
                          {s.title && <span className="text-slate-400"> — {s.title}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {!hasResults && !streaming && !error && (
            <div className="text-center py-6 text-xs text-slate-500">
              Pose une question transversale : Si Driss planifie la recherche, interroge les documents officiels
              et rédige une réponse citée.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
