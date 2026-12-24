import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Send,
  BookOpen,
  RefreshCw,
  Volume2,
  VolumeX,
  Lightbulb,
  MessageSquare,
  Zap,
  Bookmark,
  Plus,
  Paperclip,
  Image as ImageIcon,
  FileText,
  Camera,
  X,
  GraduationCap,
  Eye,
  CheckCircle,
  HelpCircle,
  Key,
  Copy,
  Check,
  Sigma,
  AlertTriangle,
  TrendingUp,
  Brain,
  Search,
} from 'lucide-react';
import { MathView } from './MathView';
import { SiDrissLogo } from './SiDrissLogo';
import { OfficialExamPageViewer } from './OfficialExamPageViewer';
import { SavedSession, ChatMessage, ChatAttachment, OfficialSourceRef } from '../types/chat';
import { compressImageFile, safeSaveSessions, safeLoadSessions } from '../utils/chatStorage';
import { extractClientPdfText, hasMeaningfulPdfText } from '../utils/pdfClientExtractor';
import { useModalA11y } from '../hooks/useModalA11y';
import { ExercisePickerModal } from './ExercisePickerModal';
import { AskModal } from './AskModal';
import { RevisionNotesPanel } from './RevisionNotesPanel';
import { saveRevisionNote, deriveNoteTitle } from '../utils/revisionNotes';
import { handleRichMathCopy } from '../utils/clipboardMath';
import { GraphicsGalleryModal } from './GraphicsGalleryModal';
import { ExportResponseButtons } from './ExportResponseButtons';
import { useApiKey } from '../hooks/useApiKey';
import { useBranch } from '../hooks/useBranch';
import { ApiKeyModal } from './ApiKeyModal';
import {
  SLASH_COMMANDS,
  parseClientSlashCommand,
  formatSlashHelpMarkdown,
  type SlashCommandDef,
} from '../utils/slashCommands';
import { fetchOfficialDocuments, type OfficialDoc } from '../utils/officialDocuments';
import { StudentProfileModal } from './StudentProfileModal';
import {
  loadStudentProfile,
  loadStudentMemory,
  detectChapterTagFromText,
  setChapterProgressStatus,
} from '../utils/studentMemory';

interface SocraticChatProps {
  initialPrompt?: string;
  /** Change à chaque nouveau prompt poussé : force l'effet même pour un texte identique. */
  initialPromptNonce?: number;
  currentContext?: string;
  externalLoadSession?: SavedSession | null;
  externalNewChatTrigger?: number;
  onSessionsUpdated?: (sessions: SavedSession[], activeId: string) => void;
}

const QUICK_FORMULAS_PC = [
  { label: 'Constante tau (RC)', formula: '\\tau = RC' },
  { label: 'Constante tau (RL)', formula: '\\tau = \\frac{L}{R_T}' },
  { label: 'Période propre (LC)', formula: 'T_0 = 2\\pi\\sqrt{LC}' },
  { label: '2ème Loi de Newton', formula: '\\sum \\vec{F}_{ext} = m \\vec{a}_G' },
  { label: 'Vitesse limite (Chute)', formula: 'v_{lim} = \\frac{A}{B}' },
  { label: 'Taux mod. AM', formula: 'm = \\frac{U_{max}-U_{min}}{U_{max}+U_{min}}' },
  { label: 'Diffraction', formula: '\\theta = \\frac{\\lambda}{a}' },
  { label: 'Demi-vie radioactive', formula: 't_{1/2} = \\frac{\\ln 2}{\\lambda}' },
  { label: 'pH acido-basique', formula: 'pH = pK_A + \\log\\frac{[A^-]}{[AH]}' },
  { label: 'Électrolyse (Faraday)', formula: 'Q = I \\cdot \\Delta t = n(e^-) \\cdot F' },
];

const QUICK_FORMULAS_SM = [
  { label: 'RFD en rotation', formula: '\\sum M_\\Delta = J_\\Delta \\ddot{\\theta}' },
  { label: 'Énergie cinétique rot.', formula: 'E_c = \\frac{1}{2}J_\\Delta \\dot{\\theta}^2' },
  { label: 'Impédance RLC forcé', formula: 'Z = \\sqrt{R_t^2 + \\left(L\\omega - \\frac{1}{C\\omega}\\right)^2}' },
  { label: 'Facteur de qualité Q', formula: 'Q = \\frac{L\\omega_0}{R_t}' },
  { label: 'Bande passante', formula: '\\Delta N = \\frac{N_0}{Q}' },
  { label: 'Surtension condensateur', formula: 'U_{C,max} = Q \\cdot U_m' },
  { label: 'Constante tau (RC)', formula: '\\tau = RC' },
  { label: 'Période propre (LC)', formula: 'T_0 = 2\\pi\\sqrt{LC}' },
  { label: '2ème Loi de Newton', formula: '\\sum \\vec{F}_{ext} = m \\vec{a}_G' },
  { label: 'pH acido-basique', formula: 'pH = pK_A + \\log\\frac{[A^-]}{[AH]}' },
];

// (H9) Limites anti-saturation mémoire : 3 pièces jointes max par message, 5 Mo par fichier.
const MAX_ATTACHMENTS_PER_MESSAGE = 3;
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

const TRUNCATED_RESPONSE_NOTE =
  '\n\n⚠️ *Réponse tronquée par la limite de sortie du modèle — demande « continue » pour obtenir la suite.*';

function getWelcomeMessage(branch: 'PC' | 'SM' = 'PC'): ChatMessage {
  const isSM = branch === 'SM';
  const branchTitle = isSM ? '2ème Bac Sciences Mathématiques (SM)' : '2ème Bac Sciences Physiques (PC)';
  const syllabusHighlights = isSM
    ? `• **Spécificités SM** : Rotation solide (RFD : $\\sum M_\\Delta = J_\\Delta \\ddot{\\theta}$), RLC forcé ($Z$, bande passante à $-3\\text{ dB}$, facteur $Q$).`
    : `• **Spécificités PC** : Modulation AM ($m < 1$, trapèze), chute verticale avec frottement et méthode d'Euler.`;

  return {
    id: 'welcome',
    role: 'assistant',
    content: `Salam aleykoum ! Bienvenue mon cher élève de **${branchTitle}**. Je suis **Si Driss**, ton professeur de Physique-Chimie.

${syllabusHighlights}

Tu peux me poser une question de cours, me demander une démonstration, ou joindre un énoncé d'exercice avec le bouton **+** ci-dessous.`,
    timestamp: 'Maintenant',
  };
}

export const SocraticChat: React.FC<SocraticChatProps> = ({
  initialPrompt,
  initialPromptNonce,
  currentContext,
  externalLoadSession,
  externalNewChatTrigger,
  onSessionsUpdated,
}) => {
  // Socratic mode disabled by default at startup as requested
  const [socraticEnabled, setSocraticEnabled] = useState<boolean>(false);
  const [coachingMode, setCoachingMode] = useState<'socratic' | 'direct' | 'review' | 'trap'>('direct');

  // Session identification — Démarrage propre à chaque lancement (style Google Gemini)
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => `session_${Date.now()}`);
  const [currentSessionTitle, setCurrentSessionTitle] = useState<string>('Nouvelle discussion');
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  // Sauts de page demandés par les citations [p.N] de chaque message (clé = id du message).
  const [viewerJumps, setViewerJumps] = useState<Record<string, { page: number; nonce: number }>>({});
  const [isAskOpen, setIsAskOpen] = useState<boolean>(false);
  const [isNotesOpen, setIsNotesOpen] = useState<boolean>(false);
  const [noteSavedIds, setNoteSavedIds] = useState<Record<string, boolean>>({});
  // Niveau de contexte des documents officiels : texte intégral (full) ou résumés précalculés (summary).
  const [contextLevel, setContextLevel] = useState<'full' | 'summary'>(() => {
    try {
      return localStorage.getItem('sidriss_context_level_v1') === 'summary' ? 'summary' : 'full';
    } catch {
      return 'full';
    }
  });
  const toggleContextLevel = () => {
    setContextLevel((prev) => {
      const next = prev === 'full' ? 'summary' : 'full';
      try {
        localStorage.setItem('sidriss_context_level_v1', next);
      } catch {}
      return next;
    });
  };

  // API Key management
  const { apiKey, hasApiKey, getAuthHeaders } = useApiKey();
  const { branch, isSM } = useBranch();
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState<boolean>(false);

  // Attachments & modals state
  const [isAddMenuOpen, setIsAddMenuOpen] = useState<boolean>(false);
  const [isFormulaMenuOpen, setIsFormulaMenuOpen] = useState<boolean>(false);
  const [isExercisePickerOpen, setIsExercisePickerOpen] = useState<boolean>(false);
  const [isGraphicsModalOpen, setIsGraphicsModalOpen] = useState<boolean>(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [profileModalTab, setProfileModalTab] = useState<'profile' | 'memory'>('profile');
  const [memorizedChapterToast, setMemorizedChapterToast] = useState<string | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<ChatAttachment[]>([]);
  const [previewImageModal, setPreviewImageModal] = useState<{ url: string; name: string } | null>(null);
  const [lightboxImageZoom, setLightboxImageZoom] = useState<number>(1);

  // (M14) Accessibilité de la visionneuse d'image
  const lightboxRef = useModalA11y(Boolean(previewImageModal), () => {
    setPreviewImageModal(null);
    setLightboxImageZoom(1);
  });

  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const addMenuRef = useRef<HTMLDivElement | null>(null);
  const formulaMenuRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  // (M11) Contrôleur du flux SSE en cours, pour l'abandonner au démontage
  const activeStreamControllerRef = useRef<AbortController | null>(null);

  // Saved sessions list
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>(() => safeLoadSessions());
  const savedSessionsRef = useRef<SavedSession[]>(savedSessions);
  savedSessionsRef.current = savedSessions;

  // Messages du canvas de chat — Démarre toujours libre et accueillant comme Google Gemini
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const currentStoredBranch = (localStorage.getItem('sidriss_student_branch_v1') as 'PC' | 'SM') || 'PC';
      return [getWelcomeMessage(currentStoredBranch)];
    } catch {
      return [getWelcomeMessage('PC')];
    }
  });

  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [slashMenuDismissed, setSlashMenuDismissed] = useState<boolean>(false);
  const [slashActiveIndex, setSlashActiveIndex] = useState<number>(0);
  const [officialCatalog, setOfficialCatalog] = useState<OfficialDoc[]>([]);
  const [officialCatalogBranch, setOfficialCatalogBranch] = useState<string>('');
  const slashMenuRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatScrollContainerRef = useRef<HTMLDivElement | null>(null);
  // (H3) Flags pour le scroll intelligent : évite de scroller à chaque frame rAF
  // pendant le streaming si l'élève est en train de relire les messages précédents.
  const isStreamingRef = useRef<boolean>(false);
  const scrollRafRef = useRef<number | null>(null);

  // Inform parent of sessions list
  useEffect(() => {
    onSessionsUpdated?.(savedSessions, currentSessionId);
  }, [savedSessions, currentSessionId, onSessionsUpdated]);

  // Handle external new chat trigger from sidebar
  const lastNewChatTriggerRef = useRef<number | undefined>(externalNewChatTrigger);
  useEffect(() => {
    if (externalNewChatTrigger !== undefined && externalNewChatTrigger !== lastNewChatTriggerRef.current) {
      lastNewChatTriggerRef.current = externalNewChatTrigger;
      handleNewSession();
    }
  }, [externalNewChatTrigger]);

  // Handle external session load from sidebar
  const lastLoadedSessionIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (externalLoadSession) {
      if (externalLoadSession.id !== currentSessionId || externalLoadSession.id !== lastLoadedSessionIdRef.current) {
        lastLoadedSessionIdRef.current = externalLoadSession.id;
        handleLoadSession(externalLoadSession);
      }
    }
  }, [externalLoadSession]);

  const deriveSessionTitle = (msgs: ChatMessage[], existingTitle: string) => {
    if (existingTitle && existingTitle !== 'Nouvelle discussion') return existingTitle;
    const firstUser = msgs.find((m) => m.role === 'user');
    return firstUser?.content.slice(0, 42).replace(/\n/g, ' ').trim() || "Session d'exercices";
  };

  const commitSessionSnapshot = useCallback((snapshot: SavedSession) => {
    const current = savedSessionsRef.current;
    const idx = current.findIndex((s) => s.id === snapshot.id);
    let nextSessions: SavedSession[];
    if (idx >= 0) {
      nextSessions = [...current];
      nextSessions[idx] = {
        ...current[idx],
        ...snapshot,
        createdAt: current[idx].createdAt,
      };
    } else {
      nextSessions = [snapshot, ...current];
    }
    savedSessionsRef.current = nextSessions;
    setSavedSessions(nextSessions);
    safeSaveSessions(nextSessions);
  }, []);

  const resetToFreshSession = useCallback(() => {
    activeStreamControllerRef.current?.abort();
    setLoading(false);
    setCurrentSessionId(`session_${Date.now()}`);
    setCurrentSessionTitle('Nouvelle discussion');
    setMessages([getWelcomeMessage(branch)]);
    setPendingAttachments([]);
    try {
      localStorage.removeItem('sidriss_active_session_v1');
    } catch {}
  }, [branch]);

  // Synchronize when a session is renamed or deleted from sidebar
  useEffect(() => {
    const handleStorageChange = (event: Event) => {
      try {
        const parsed = safeLoadSessions();
        savedSessionsRef.current = parsed;
        setSavedSessions(parsed);
        const deletedId = (event as CustomEvent<{ deletedId?: string }> | undefined)?.detail?.deletedId;
        if (deletedId && deletedId === currentSessionId) {
          resetToFreshSession();
          return;
        }
        const current = parsed.find((s: SavedSession) => s.id === currentSessionId);
        if (current && current.title) {
          setCurrentSessionTitle(current.title);
        }
      } catch {}
    };
    window.addEventListener('sidriss_sessions_updated', handleStorageChange);
    return () => window.removeEventListener('sidriss_sessions_updated', handleStorageChange);
  }, [currentSessionId, resetToFreshSession]);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(event.target as Node)) {
        setIsAddMenuOpen(false);
      }
      if (formulaMenuRef.current && !formulaMenuRef.current.contains(event.target as Node)) {
        setIsFormulaMenuOpen(false);
      }
      if (slashMenuRef.current && !slashMenuRef.current.contains(event.target as Node)) {
        setSlashMenuDismissed(true);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [input]);

  // Auto-save active session to savedSessions history avec sécurité anti-saturation
  useEffect(() => {
    const userMessages = messages.filter((m) => m.role === 'user');
    if (userMessages.length === 0) return;

    const t = setTimeout(() => {
      const now = new Date().toISOString();

      try {
        const title = deriveSessionTitle(messages, currentSessionTitle);
        if (title !== currentSessionTitle) {
          setCurrentSessionTitle(title);
        }

        commitSessionSnapshot({
          id: currentSessionId,
          title,
          messages,
          socraticEnabled,
          coachingMode,
          createdAt: now,
          updatedAt: now,
        });
      } catch (e) {
        console.warn('Auto-save active session:', e);
      }
    }, 600);
    return () => clearTimeout(t);
  }, [messages, socraticEnabled, coachingMode, currentSessionId, currentSessionTitle, commitSessionSnapshot]);

  // Auto-dismiss du toast d'échec de sauvegarde (M15)
  useEffect(() => {
    if (!saveToast) return;
    const t = setTimeout(() => setSaveToast(null), 8000);
    return () => clearTimeout(t);
  }, [saveToast]);

  // Synchronize welcome message when student switches branch
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [getWelcomeMessage(branch)];
      }
      return prev;
    });
  }, [branch]);

  useEffect(() => {
    if (initialPromptNonce === undefined) return;
    if (initialPrompt) {
      setInput(initialPrompt);
      if (textareaRef.current) {
        textareaRef.current.focus({ preventScroll: true });
      }
    }
    // (dette) Le nonce remplace initialPrompt dans les dépendances : pousser deux
    // fois le même prompt (même document, même chapitre) fonctionne à nouveau.
  }, [initialPromptNonce]);

  // (M11) Au démontage réel du composant : coupe le flux SSE en cours et la
  // synthèse vocale (plus de tokens brûlés en silence ni de voix fantôme).
  // (H3) Annule aussi le rAF de scroll en attente.
  useEffect(() => {
    return () => {
      activeStreamControllerRef.current?.abort();
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // (H3) Scroll intelligent :
  // - Nouveau message envoyé / fin de stream → scroll forcé jusqu'en bas
  // - Pendant le streaming → scroll throttlé via rAF, uniquement si l'utilisateur
  //   est déjà proche du bas (< 200 px) pour ne pas perturber la lecture
  const scrollToBottomForced = useCallback(() => {
    const el = chatScrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, []);

  const scheduleScrollIfNearBottom = useCallback(() => {
    if (scrollRafRef.current !== null) return; // déjà planifié, on ne surcharge pas
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const el = chatScrollContainerRef.current;
      if (!el) return;
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      if (distanceFromBottom < 200) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'instant' });
      }
    });
  }, []);

  // Scroll forcé uniquement quand loading change (envoi ou fin de stream)
  useEffect(() => {
    scrollToBottomForced();
  }, [loading, scrollToBottomForced]);

  const toggleSocratic = (enabled: boolean) => {
    setSocraticEnabled(enabled);
    if (!enabled && coachingMode === 'socratic') {
      setCoachingMode('direct');
    } else if (enabled && coachingMode === 'direct') {
      setCoachingMode('socratic');
    }
  };

  const handleNewSession = () => {
    const userMessages = messages.filter((m) => m.role === 'user');
    if (userMessages.length > 0) {
      const now = new Date().toISOString();
      commitSessionSnapshot({
        id: currentSessionId,
        title: deriveSessionTitle(messages, currentSessionTitle),
        createdAt: now,
        updatedAt: now,
        messages,
        socraticEnabled,
        coachingMode,
      });
    }

    resetToFreshSession();
  };

  const handleLoadSession = (session: SavedSession) => {
    // If leaving a session that has user messages, flush it first
    if (currentSessionId && currentSessionId !== session.id) {
      const userMessages = messages.filter((m) => m.role === 'user');
      if (userMessages.length > 0) {
        const now = new Date().toISOString();
        commitSessionSnapshot({
          id: currentSessionId,
          title: deriveSessionTitle(messages, currentSessionTitle),
          createdAt: now,
          updatedAt: now,
          messages,
          socraticEnabled,
          coachingMode,
        });
      }
    }

    setCurrentSessionId(session.id);
    setCurrentSessionTitle(session.title || 'Discussion');
    setMessages(session.messages && session.messages.length > 0 ? session.messages : [getWelcomeMessage(branch)]);
    setSocraticEnabled(session.socraticEnabled ?? true);
    setCoachingMode(session.coachingMode || 'socratic');
    setPendingAttachments([]);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // (H9) Limites anti-saturation mémoire : 3 pièces jointes max par message,
    // 5 Mo max par fichier — au-delà, l'élève est informé explicitement.
    const room = MAX_ATTACHMENTS_PER_MESSAGE - pendingAttachments.length;
    if (room <= 0) {
      setSaveToast(
        `Maximum ${MAX_ATTACHMENTS_PER_MESSAGE} pièces jointes par message. Envoie d'abord celles-ci !`
      );
      setIsAddMenuOpen(false);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
      if (photoInputRef.current) photoInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      return;
    }

    const candidates = Array.from(files);
    const accepted = candidates.slice(0, room);
    if (accepted.length < candidates.length) {
      setSaveToast(
        `Seuls les ${accepted.length} premier(s) fichier(s) ont été ajoutés (maximum ${MAX_ATTACHMENTS_PER_MESSAGE} pièces jointes par message).`
      );
    }

    accepted.forEach((file) => {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setSaveToast(
          `"${file.name}" dépasse 5 Mo et n'a pas été joint : réduis sa taille ou photographie seulement l'énoncé.`
        );
        return;
      }

      const isImg = file.type.startsWith('image/');
      const lowerName = file.name.toLowerCase();
      const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
      const isSupportedText =
        file.type.startsWith('text/') ||
        lowerName.endsWith('.txt') ||
        lowerName.endsWith('.md') ||
        lowerName.endsWith('.csv') ||
        lowerName.endsWith('.tex');

      if (!isImg && !isPdf && !isSupportedText) {
        setSaveToast(
          `Format non supporté pour "${file.name}" : importe un fichier PDF, TXT, Markdown ou une image (PNG/JPG).`
        );
        return;
      }

      if (isImg) {
        compressImageFile(file)
          .then(({ dataUrl, size }) => {
            const newAtt: ChatAttachment = {
              id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              name: file.name,
              type: 'image',
              mimeType: 'image/jpeg',
              data: dataUrl,
              previewUrl: dataUrl,
              size,
            };
            setPendingAttachments((prev) => [...prev, newAtt]);
          })
          .catch(() => {
            const reader = new FileReader();
            reader.onload = (event) => {
              const dataUrl = event.target?.result as string;
              const newAtt: ChatAttachment = {
                id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                name: file.name,
                type: 'image',
                mimeType: file.type || 'image/png',
                data: dataUrl,
                previewUrl: dataUrl,
                size: file.size,
              };
              setPendingAttachments((prev) => [...prev, newAtt]);
            };
            reader.readAsDataURL(file);
          });
      } else if (isPdf) {
        const reader = new FileReader();
        reader.onload = async (event) => {
          const dataUrl = event.target?.result as string;
          const extractedText = await extractClientPdfText(file);
          const newAtt: ChatAttachment = {
            id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            name: file.name,
            type: 'pdf',
            mimeType: 'application/pdf',
            data: dataUrl,
            ...(extractedText ? { text: extractedText } : {}),
            size: file.size,
          };
          setPendingAttachments((prev) => [...prev, newAtt]);
        };
        reader.readAsDataURL(file);
      } else {
        const reader = new FileReader();
        reader.onload = (event) => {
          const textContent = event.target?.result as string;
          const newAtt: ChatAttachment = {
            id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            name: file.name,
            type: 'text',
            mimeType: 'text/plain',
            text: textContent,
            size: file.size,
          };
          setPendingAttachments((prev) => [...prev, newAtt]);
        };
        reader.readAsText(file);
      }
    });

    setIsAddMenuOpen(false);
    if (pdfInputRef.current) {
      pdfInputRef.current.value = '';
    }
    if (photoInputRef.current) {
      photoInputRef.current.value = '';
    }
    if (cameraInputRef.current) {
      cameraInputRef.current.value = '';
    }
  };

  const handleSelectExercise = (attachment: ChatAttachment, defaultPrompt?: string) => {
    if (defaultPrompt) {
      handleSend(defaultPrompt, [attachment]);
    } else {
      setPendingAttachments((prev) => [...prev, attachment]);
      if (!input.trim()) {
        setInput(`Si Driss, voici l'exercice "${attachment.name}". Peux-tu m'aider à le résoudre méthodiquement ?`);
      }
    }
    setIsAddMenuOpen(false);
  };

  const handleRemoveAttachment = (id: string) => {
    setPendingAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  interface SlashSuggestionItem {
    key: string;
    kind: 'command' | 'doc' | 'topic';
    title: string;
    subtitle: string;
    badge?: string;
    badgeColor?: string;
    insertValue: string;
    submitOnSelect: boolean;
  }

  // Charger le catalogue officiel (cours, examens, séries) à la demande dès que l'élève tape `/`
  useEffect(() => {
    if (!input.trimStart().startsWith('/')) return;
    if (officialCatalogBranch === branch && officialCatalog.length > 0) return;
    let cancelled = false;
    fetchOfficialDocuments(branch).then((docs) => {
      if (!cancelled) {
        setOfficialCatalog(docs);
        setOfficialCatalogBranch(branch);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [input, branch, officialCatalogBranch, officialCatalog.length]);

  const slashAutocomplete = useMemo<{
    open: boolean;
    mode: 'command' | 'arg';
    activeDef?: SlashCommandDef;
    items: SlashSuggestionItem[];
  }>(() => {
    const trimmedStart = input.trimStart();
    if (!trimmedStart.startsWith('/') || slashMenuDismissed || input.includes('\n')) {
      return { open: false, mode: 'command', items: [] };
    }

    const norm = (s: string) =>
      (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    const parsed = parseClientSlashCommand(trimmedStart);
    const hasTrailingSpaceOrArg =
      parsed !== null && trimmedStart.length > parsed.matchedPrefix.length;

    // Niveau 2 : autocomplétion des cours, examens, séries ou thèmes après la commande (`/cours ...`)
    if (parsed && hasTrailingSpaceOrArg) {
      const argNorm = norm(parsed.arg);
      const items: SlashSuggestionItem[] = [];

      if (parsed.def.docCategories && parsed.def.docCategories.length > 0) {
        const wantsAdaptedArg = /\b(?:adapte|adaptes|amenage|amenages)\b/.test(argNorm);
        const argTokens = argNorm
          .replace(/\b(?:adapte|adaptes|amenage|amenages|sujet|examen|epreuve|annale|anales)\b/g, ' ')
          .split(/\s+/)
          .filter(Boolean);

        const matchingDocs = officialCatalog
          .filter(
            (doc) =>
              doc.mimeType === 'application/pdf' &&
              parsed.def.docCategories!.includes((doc.category || 'autre') as any)
          )
          .filter((doc) => {
            if (!argNorm) return true;
            if (wantsAdaptedArg) {
              if (!doc.adapte) return false;
              if (argTokens.length === 0) return true;
              const hay = norm(doc.name);
              return argTokens.every((t) => hay.includes(t) || (t === '2pc' && doc.adapte));
            }
            return norm(doc.name).includes(argNorm);
          })
          .slice(0, 8);

        for (const doc of matchingDocs) {
          const catLabel = doc.adapte
            ? 'ADAPTÉ 2PC'
            : doc.category === 'cours'
            ? 'COURS PDF'
            : doc.category === 'examens'
            ? 'EXAMEN'
            : doc.category === 'series'
            ? 'SÉRIE'
            : 'CADRE';
          items.push({
            key: `doc-${doc.id}`,
            kind: 'doc',
            title: doc.name,
            subtitle: `Document officiel 2BAC ${doc.branch}${doc.adapte ? ' · Sujet adapté (2PC)' : ''}`,
            badge: catLabel,
            badgeColor: doc.adapte
              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              : parsed.def.badgeColor,
            insertValue: `${parsed.matchedPrefix} ${doc.name}`,
            submitOnSelect: true,
          });
        }
      }

      if (parsed.def.topicSuggestions) {
        const matchingTopics = parsed.def.topicSuggestions
          .filter((t) => (!t.smOnly || isSM) && (!t.pcOnly || !isSM))
          .filter((t) => !argNorm || norm(t.label).includes(argNorm) || norm(t.value).includes(argNorm))
          .slice(0, 6);

        for (const t of matchingTopics) {
          items.push({
            key: `topic-${t.value}`,
            kind: 'topic',
            title: t.label,
            subtitle: `${parsed.matchedPrefix} ${t.value}`,
            badge: 'THÈME',
            badgeColor: parsed.def.badgeColor,
            insertValue: `${parsed.matchedPrefix} ${t.value}`,
            submitOnSelect: true,
          });
        }
      }

      return {
        open: items.length > 0,
        mode: 'arg',
        activeDef: parsed.def,
        items,
      };
    }

    // Niveau 1 : autocomplétion des commandes `/`
    const queryNorm = norm(trimmedStart);
    const matchingCommands = SLASH_COMMANDS.filter(
      (cmd) =>
        norm(cmd.command).includes(queryNorm) ||
        cmd.aliases.some((al) => norm(al).includes(queryNorm)) ||
        norm(cmd.description).includes(queryNorm.slice(1))
    );

    const items: SlashSuggestionItem[] = matchingCommands.map((cmd) => ({
      key: `cmd-${cmd.id}`,
      kind: 'command',
      title: cmd.command,
      subtitle: cmd.description,
      badge: cmd.usage,
      badgeColor: cmd.badgeColor,
      insertValue: cmd.immediate ? cmd.command : `${cmd.command} `,
      submitOnSelect: Boolean(cmd.immediate),
    }));

    return {
      open: items.length > 0,
      mode: 'command',
      items,
    };
  }, [input, slashMenuDismissed, officialCatalog, isSM]);

  useEffect(() => {
    setSlashActiveIndex(0);
  }, [input, slashAutocomplete.items.length]);

  const handleSend = async (textToSend?: string, customAttachments?: ChatAttachment[]) => {
    const text = textToSend !== undefined ? textToSend : input;
    const attsToSend = customAttachments || pendingAttachments;

    if ((!text.trim() && attsToSend.length === 0) || loading) return;

    const localSlash = parseClientSlashCommand(text);

    // Commande /aide traitée instantanément en local sans appel réseau ni clé API
    if (localSlash?.def.id === 'aide') {
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const helpUserMsg: ChatMessage = {
        id: String(Date.now()),
        role: 'user',
        content: text.trim(),
        mode: !socraticEnabled ? 'direct' : coachingMode,
        timestamp: nowTime,
      };
      const helpAssistantMsg: ChatMessage = {
        id: String(Date.now() + 1),
        role: 'assistant',
        content: formatSlashHelpMarkdown(branch),
        mode: 'direct',
        timestamp: nowTime,
      };
      setMessages((prev) => [...prev, helpUserMsg, helpAssistantMsg]);
      setInput('');
      setSlashMenuDismissed(false);
      setIsAddMenuOpen(false);
      setIsFormulaMenuOpen(false);
      return;
    }

    // Commandes locales /profil et /memoire -> ouvrent la modale dédiée sans appel réseau
    if (localSlash?.def.id === 'profil' || localSlash?.def.id === 'memoire') {
      setProfileModalTab(localSlash.def.id === 'memoire' ? 'memory' : 'profile');
      setIsProfileModalOpen(true);
      setInput('');
      setSlashMenuDismissed(false);
      setIsAddMenuOpen(false);
      setIsFormulaMenuOpen(false);
      return;
    }

    if (!hasApiKey) {
      // Si l'élève demande un document officiel (/cours, /examen, /exercice, /cadre) sans clé API,
      // on affiche directement la visionneuse PDF officielle sans exiger d'IA.
      const wantsOfficialDoc =
        (localSlash && ['cours', 'examen', 'exercice', 'cadre'].includes(localSlash.def.id)) ||
        /\.pdf\b/i.test(text) ||
        /\b(affiche|afficher|montre|montrer|ouvre|ouvrir|voir)\b[\s\S]{0,40}\b(cours|examen|sujet|annale|serie|cadre)\b/i.test(text);

      if (wantsOfficialDoc) {
        try {
          const resolveRes = await fetch('/api/documents/official/resolve', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
            body: JSON.stringify({ query: text.trim(), branch }),
          });
          if (resolveRes.ok) {
            const resolved = await resolveRes.json();
            if (resolved?.officialSource?.isPdf) {
              const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const userDocMsg: ChatMessage = {
                id: String(Date.now()),
                role: 'user',
                content: text.trim(),
                mode: 'direct',
                timestamp: nowTime,
              };
              const docAssistantMsg: ChatMessage = {
                id: String(Date.now() + 1),
                role: 'assistant',
                content: `Voici le document officiel **${resolved.officialSource.name}** (2BAC ${branch}). Tu peux feuilleter les pages ci-dessus sans clé IA. *(Configure une clé API à tout moment si tu souhaites poser des questions à Si Driss sur ce document.)*`,
                mode: 'direct',
                timestamp: nowTime,
                officialSource: resolved.officialSource,
              };
              setMessages((prev) => [...prev, userDocMsg, docAssistantMsg]);
              setInput('');
              setSlashMenuDismissed(false);
              setIsAddMenuOpen(false);
              setIsFormulaMenuOpen(false);
              return;
            }
          }
        } catch {}
      }

      setIsApiKeyModalOpen(true);
      return;
    }

    const currentMode =
      localSlash?.def.id === 'piege'
        ? 'trap'
        : !socraticEnabled
        ? 'direct'
        : coachingMode;

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      role: 'user',
      content: text.trim() || (attsToSend.length > 0 ? "Voici l'exercice ou le document joint que je souhaite étudier avec toi :" : ''),
      mode: currentMode,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      attachments: attsToSend.length > 0 ? [...attsToSend] : undefined,
    };

    // Auto-update session title on first user message
    if (messages.filter((m) => m.role === 'user').length === 0) {
      const generatedTitle = text.slice(0, 38).trim() || 'Session d\'exercices';
      setCurrentSessionTitle(generatedTitle);
    }

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setPendingAttachments([]);
    setIsAddMenuOpen(false);
    setIsFormulaMenuOpen(false);
    setLoading(true);

    // (M13) Préservation continue du contexte documentaire et multimodal :
    // On conserve les pièces jointes (documents PDF, énoncés, images d'exercices) pour TOUS les messages
    // de la session afin que le modèle IA garde l'énoncé complet dans sa fenêtre de contexte
    // au fil de toutes les questions successives de l'élève (au lieu de les perdre dès la 2ème question).
    const lastUserMsgIndex = newMessages.length - 1;
    const messagesForApi = newMessages.map((m, idx) => {
      if (!m.attachments || m.attachments.length === 0) {
        return { role: m.role, content: m.content };
      }

      const isCurrentTurn = idx === lastUserMsgIndex;
      const cleanAttachments = m.attachments.map((att) => {
        // Pour les PDF dont un véritable texte extrait est disponible, transmettre le texte extrait
        // sur les anciens tours allège les requêtes ; sinon on conserve le binaire pour les PDF scannés.
        if (!isCurrentTurn && hasMeaningfulPdfText(att.text) && att.mimeType === 'application/pdf') {
          return {
            name: att.name,
            type: att.type,
            mimeType: att.mimeType,
            text: att.text,
            size: att.size,
          };
        }
        return att;
      });

      return {
        role: m.role,
        content: m.content,
        attachments: cleanAttachments,
      };
    });

    const assistantMsgId = String(Date.now() + 1);
    const controller = new AbortController();
    activeStreamControllerRef.current = controller;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const resetInactivityTimeout = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        controller.abort('TIMEOUT');
      }, 120000);
    };

    resetInactivityTimeout();
    let accumulated = '';
    let truncatedReceived = false;
    let receivedOfficialSource: OfficialSourceRef | undefined = undefined;
    const studentProfile = loadStudentProfile();
    const studentMemory = loadStudentMemory(branch);

    try {
      const streamRes = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        signal: controller.signal,
        body: JSON.stringify({
          messages: messagesForApi,
          context: currentContext,
          mode: currentMode,
          socraticEnabled,
          branch,
          studentProfile,
          studentMemory,
          contextLevel,
        }),
      });

      if (streamRes.status === 401) {
        if (timeoutId) clearTimeout(timeoutId);
        setIsApiKeyModalOpen(true);
        setMessages((prev) => [
          ...prev,
          {
            id: assistantMsgId,
            role: 'assistant',
            content: '⚠️ **Configuration IA requise** : Renseigne ta clé API (Google Gemini, Groq, OpenAI, Claude, DeepSeek, Mistral...) ou connecte Ollama en local pour discuter avec Si Driss.',
            mode: currentMode,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        setLoading(false);
        return;
      }

      if (streamRes.ok && streamRes.body) {
        setMessages((prev) => [
          ...prev,
          {
            id: assistantMsgId,
            role: 'assistant',
            content: '',
            mode: currentMode,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);

        const reader = streamRes.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        // (H3+H8) Flush throttlé (requestAnimationFrame) : un seul re-render du message
        // en cours par frame au lieu d'un setState par chunk SSE reçu.
        // Le scroll pendant le streaming est aussi planifié ici (si l'utilisateur est
        // déjà en bas) pour ne pas déclencher un useEffect sur chaque setMessages.
        isStreamingRef.current = true;
        let flushScheduled = false;
        const flushStreamedContent = () => {
          if (flushScheduled) return;
          flushScheduled = true;
          requestAnimationFrame(() => {
            flushScheduled = false;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantMsgId ? { ...m, content: accumulated } : m))
            );
            // Scroll discret : uniquement si l'élève est déjà proche du bas
            scheduleScrollIfNearBottom();
          });
        };

        while (true) {
          resetInactivityTimeout();
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.slice(6).trim();
              if (dataStr === '[DONE]') break;
              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.officialSource) {
                  receivedOfficialSource = parsed.officialSource;
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantMsgId ? { ...m, officialSource: parsed.officialSource } : m
                    )
                  );
                } else if (parsed.text) {
                  accumulated += parsed.text;
                  flushStreamedContent();
                } else if (parsed.error) {
                  let friendlyErr = String(parsed.error);
                  if (parsed.errorCode === 'API_KEY_INVALID') {
                    // Clé refusée par le fournisseur : message clair déjà fourni par le serveur
                    // + réouverture immédiate de la modale de configuration.
                    setIsApiKeyModalOpen(true);
                  } else if (friendlyErr.includes('503') || friendlyErr.includes('UNAVAILABLE') || friendlyErr.includes('high demand')) {
                    friendlyErr = "Les serveurs de l'IA connaissent une forte affluence temporaire (Erreur 503). Veuillez patienter quelques secondes puis relancer votre question, lah yerdi 3lik !";
                  } else if (friendlyErr.includes('429') || friendlyErr.includes('RESOURCE_EXHAUSTED')) {
                    friendlyErr = "Limite de requêtes atteinte temporairement (Erreur 429). Patientez une minute avant de poser votre prochaine question.";
                  }
                  accumulated = `⚠️ *Note du professeur* : ${friendlyErr}`;
                  flushStreamedContent();
                } else if (parsed.truncated) {
                  // Réponse coupée par la limite de sortie du modèle : signalé en fin de flux.
                  truncatedReceived = true;
                }
              } catch {}
            }
          }
        }

        // Flush final : garantit que le message contient l'intégralité du texte reçu et sa source PDF
        const finalStreamContent = truncatedReceived
          ? `${accumulated}${TRUNCATED_RESPONSE_NOTE}`
          : accumulated;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: finalStreamContent,
                  officialSource: receivedOfficialSource || m.officialSource,
                }
              : m
          )
        );

        if (!accumulated.trim()) {
          resetInactivityTimeout();
          const res = await fetch('/api/chat', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
            signal: controller.signal,
            body: JSON.stringify({
              messages: messagesForApi,
              context: currentContext,
              mode: currentMode,
              socraticEnabled,
              branch,
              studentProfile,
              studentMemory,
              contextLevel,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content:
                        (data.reply || 'Je suis à ton écoute mon élève !') +
                        (data.truncated ? TRUNCATED_RESPONSE_NOTE : ''),
                      officialSource: data.officialSource || receivedOfficialSource || m.officialSource,
                    }
                  : m
              )
            );
          }
        }
      } else {
        resetInactivityTimeout();
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          signal: controller.signal,
          body: JSON.stringify({
            messages: messagesForApi,
            context: currentContext,
            mode: currentMode,
            socraticEnabled,
            branch,
            studentProfile,
            studentMemory,
            contextLevel,
          }),
        });

        if (!res.ok) throw new Error('Erreur de réponse du serveur');
        const data = await res.json();
        setMessages((prev) => [
          ...prev,
          {
            id: assistantMsgId,
            role: 'assistant',
            content:
              (data.reply || 'Je suis à ton écoute !') +
              (data.truncated ? TRUNCATED_RESPONSE_NOTE : ''),
            mode: currentMode,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            officialSource: data.officialSource,
          },
        ]);
      }
    } catch (err: any) {
      // Si du texte a déjà été reçu en streaming, on le conserve sans afficher d'erreur bloquante
      if (accumulated.trim().length > 0) {
        return;
      }
      const isTimeout = err === 'TIMEOUT' || err?.name === 'AbortError' || String(err).includes('aborted');
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== assistantMsgId || m.content.trim() !== ''),
        {
          id: String(Date.now() + 1),
          role: 'assistant',
          content: isTimeout
            ? "⏱️ **Temps d'attente dépassé** : La réponse a pris un peu trop de temps. Clique sur le bouton d'envoi pour réessayer, ou reformule brièvement ta question, lah yerdi 3lik !"
            : "Désolé mon élève, une brève coupure de connexion. Peux-tu renvoyer ton message, lah yerdi 3lik ?",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      // (H3) Fin du streaming : annuler le rAF scroll en attente et remettre le flag
      isStreamingRef.current = false;
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
      setLoading(false);
    }
  };

  const applySlashSuggestion = (item: SlashSuggestionItem, allowSubmit: boolean) => {
    setSlashMenuDismissed(false);
    if (allowSubmit && item.submitOnSelect) {
      handleSend(item.insertValue);
    } else {
      setInput(item.insertValue);
      requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }));
    }
  };

  const insertFormula = (formula: string) => {
    setInput((prev) => (prev ? `${prev} $${formula}$ ` : `$${formula}$ `));
    setIsFormulaMenuOpen(false);
    if (textareaRef.current) {
      textareaRef.current.focus({ preventScroll: true });
    }
  };

  const handleSaveAnswerAsNote = async (msg: ChatMessage) => {
    if (!msg.content?.trim() || noteSavedIds[msg.id]) return;
    try {
      const chapterId = detectChapterTagFromText(msg.content, branch);
      await saveRevisionNote({
        title: deriveNoteTitle(msg.content),
        content: msg.content,
        source: 'chat',
        branch,
        chapterId: chapterId || null,
        sources: msg.officialSource
          ? [
              {
                docName: msg.officialSource.name,
                pages: msg.officialSource.pages,
                title: msg.officialSource.topic || undefined,
              },
            ]
          : undefined,
      });
      setNoteSavedIds((prev) => ({ ...prev, [msg.id]: true }));
    } catch {}
  };

  const copyToClipboard = (text: string, id: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  };

  const speakText = (text: string, messageId: string) => {
    if (!('speechSynthesis' in window)) return;

    // Deuxième clic sur le même message = arrêt immédiat (bouton muet).
    if (speakingMessageId === messageId) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const clean = text
      .replace(/\$+/g, '')
      .replace(/\*+/g, '')
      .replace(/#/g, '')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 sur $2')
      .replace(/\\tau/g, 'tau')
      .replace(/\\lambda/g, 'lambda');

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'fr-FR';
    utterance.rate = 1.0;
    utterance.onend = () => setSpeakingMessageId((current) => (current === messageId ? null : current));
    utterance.onerror = () => setSpeakingMessageId((current) => (current === messageId ? null : current));
    setSpeakingMessageId(messageId);
    window.speechSynthesis.speak(utterance);
  };

  const hasUserMessages = messages.some((m) => m.role === 'user');

  return (
    <div className="flex-1 flex flex-col h-full bg-[#131314] relative text-[#e3e3e3] overflow-hidden">
      {/* (M15) Toast d'échec de sauvegarde — jamais de silence sur une perte de données */}
      {saveToast && (
        <div
          role="status"
          aria-live="polite"
          className="absolute top-3 left-1/2 -translate-x-1/2 z-40 w-[min(92%,28rem)] px-4 py-2.5 rounded-xl bg-rose-950/95 border border-rose-500/40 text-rose-200 text-xs shadow-2xl flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* Hidden File Inputs: Document, Album, and Appareil photo */}
      <input
        type="file"
        ref={pdfInputRef}
        onChange={handleFileUpload}
        accept="application/pdf,.pdf,.txt,.md,.csv,.tex"
        multiple
        className="hidden"
      />
      <input
        type="file"
        ref={photoInputRef}
        onChange={handleFileUpload}
        accept="image/png,image/jpeg,image/webp,image/jpg"
        multiple
        className="hidden"
      />
      <input
        type="file"
        ref={cameraInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        capture="environment"
        className="hidden"
      />

      {/* Main Chat Canvas Area */}
      <div
        ref={chatScrollContainerRef}
        className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 no-scrollbar"
      >
        <div className="max-w-3xl mx-auto space-y-6">
          {/* GEMINI EMPTY STATE: Shown when no question has been asked yet */}
          {!hasUserMessages && (
            <div className="py-8 sm:py-16 space-y-8 animate-in fade-in duration-300">
              {/* Gemini Greeting Title */}
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <SiDrissLogo size="md" className="shadow-md" />
                  <span className="text-xl sm:text-2xl font-medium text-[#c4c7c5]">
                    Salam mon élève,
                  </span>
                </div>
                <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-tight">
                  <span className="bg-gradient-to-r from-[#4285f4] via-[#9b72cb] to-[#f59e0b] bg-clip-text text-transparent">
                    Que veux-tu réviser aujourd'hui ?
                  </span>
                </h2>
                <p className="text-sm text-[#8e918f] pt-1">
                  Je suis <strong>Si Driss</strong>, ton professeur de Physique-Chimie pour le{' '}
                  <span className="text-[#e3e3e3] font-medium">
                    2ème Bac {branch === 'SM' ? 'Sciences Mathématiques' : 'Sciences Physiques'}
                  </span>
                  .
                </p>
              </div>

              {/* 4 Gemini Suggestion Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    handleSend(
                      isSM
                        ? "Si Driss, guide-moi pas à pas pour établir la relation fondamentale de la dynamique en rotation autour d'un axe fixe."
                        : "Si Driss, guide-moi pas à pas pour établir l'équation différentielle de la tension u_C(t) lors de la charge d'un condensateur RC."
                    )
                  }
                  className="p-4 rounded-2xl bg-[#1e1f20] hover:bg-[#282a2c] border border-[#282a2c] hover:border-[#3c4043] transition-all text-left flex flex-col justify-between group shadow-sm"
                >
                  <div className="flex items-center justify-between pb-3">
                    <span className="text-xs font-semibold text-[#e3e3e3]">
                      Équations différentielles
                    </span>
                    <div className="w-7 h-7 rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Lightbulb className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <p className="text-xs text-[#8e918f] line-clamp-2">
                    {isSM
                      ? "Établir la relation fondamentale en rotation ou l'impédance RLC."
                      : "Établir l'équation différentielle en RC ou RL avec justifications."}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleSend(
                      "Donne-moi la définition exacte d'une onde mécanique progressive selon le Cadre de Référence officiel."
                    )
                  }
                  className="p-4 rounded-2xl bg-[#1e1f20] hover:bg-[#282a2c] border border-[#282a2c] hover:border-[#3c4043] transition-all text-left flex flex-col justify-between group shadow-sm"
                >
                  <div className="flex items-center justify-between pb-3">
                    <span className="text-xs font-semibold text-[#e3e3e3]">
                      Définition officielle
                    </span>
                    <div className="w-7 h-7 rounded-full bg-sky-500/10 text-sky-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Zap className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <p className="text-xs text-[#8e918f] line-clamp-2">
                    Rappels stricts des définitions exigées par le Cadre de Référence officiel.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleSend(
                      "Si Driss, pose-moi un piège classique posé récemment à l'Examen National en électricité ou mécanique !"
                    )
                  }
                  className="p-4 rounded-2xl bg-[#1e1f20] hover:bg-[#282a2c] border border-[#282a2c] hover:border-[#3c4043] transition-all text-left flex flex-col justify-between group shadow-sm"
                >
                  <div className="flex items-center justify-between pb-3">
                    <span className="text-xs font-semibold text-[#e3e3e3]">
                      Pièges du National
                    </span>
                    <div className="w-7 h-7 rounded-full bg-rose-500/10 text-rose-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <BookOpen className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <p className="text-xs text-[#8e918f] line-clamp-2">
                    Testez vos réflexes sur les erreurs fatales qui font perdre des points.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setIsExercisePickerOpen(true)}
                  className="p-4 rounded-2xl bg-[#1e1f20] hover:bg-[#282a2c] border border-[#282a2c] hover:border-[#3c4043] transition-all text-left flex flex-col justify-between group shadow-sm"
                >
                  <div className="flex items-center justify-between pb-3">
                    <span className="text-xs font-semibold text-[#e3e3e3]">
                      Résoudre un sujet type
                    </span>
                    <div className="w-7 h-7 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <GraduationCap className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <p className="text-xs text-[#8e918f] line-clamp-2">
                    Choisir un exercice type du Bac (RC, RLC, Mécanique, Titrage) ou téléverser le vôtre.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Messages Stream */}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col space-y-1.5 ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              {/* Message Header */}
              {msg.role === 'assistant' && (
                <div className="flex items-center gap-2 mb-1 pl-1">
                  <SiDrissLogo size="sm" />
                  <span className="text-xs font-semibold text-[#e3e3e3]">Si Driss</span>
                  <span className="text-[10px] text-[#8e918f]">· {msg.timestamp}</span>
                </div>
              )}

              {/* Message Bubble */}
              <div
                className={`${
                  msg.role === 'user'
                    ? 'bg-[#282a2c] text-[#e3e3e3] rounded-3xl rounded-tr-md px-5 py-3 max-w-[85%] shadow-sm'
                    : 'w-full text-[#e3e3e3] pl-2 sm:pl-8 pr-2 space-y-2'
                }`}
              >
                {/* Render Attachments inside user message */}
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="space-y-1.5 pb-2">
                    <div className="flex flex-wrap gap-2">
                      {msg.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="p-2 rounded-xl flex items-center gap-2 text-xs bg-[#1e1f20] border border-[#3c4043] text-[#e3e3e3]"
                        >
                          {att.type === 'image' && att.previewUrl ? (
                            <div
                              onClick={() => setPreviewImageModal({ url: att.previewUrl!, name: att.name })}
                              className="relative cursor-pointer group flex items-center gap-2"
                            >
                              <img
                                src={att.previewUrl}
                                alt={att.name}
                                className="w-10 h-10 object-cover rounded-lg border border-white/10"
                              />
                              <span className="font-medium text-xs truncate max-w-[120px]">{att.name}</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-[#8ab4f8]" />
                              <span className="font-medium text-xs truncate max-w-[140px]">{att.name}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Extrait officiel PDF de l'Examen National (Option 1) */}
                {msg.role === 'assistant' && msg.officialSource?.isPdf && (
                  <OfficialExamPageViewer
                    source={msg.officialSource}
                    jumpToPage={viewerJumps[msg.id]}
                    onPreviewImage={(preview) => setPreviewImageModal(preview)}
                  />
                )}

                {/* Markdown and KaTeX content (with slash command badge on user command messages) */}
                {(() => {
                  const userSlash = msg.role === 'user' ? parseClientSlashCommand(msg.content) : null;
                  if (userSlash) {
                    return (
                      <div className="flex flex-wrap items-baseline gap-2 text-sm leading-relaxed">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-lg border font-mono text-xs font-semibold shrink-0 ${userSlash.def.badgeColor}`}
                        >
                          {userSlash.matchedPrefix}
                        </span>
                        {userSlash.arg && <span>{userSlash.arg}</span>}
                      </div>
                    );
                  }
                  return (
                    <span className="contents" onCopy={handleRichMathCopy}>
                      <MathView
                        content={msg.content}
                        className="text-sm leading-relaxed"
                        onPageCitationClick={
                          msg.role === 'assistant' && msg.officialSource?.isPdf
                            ? (page) =>
                                setViewerJumps((prev) => ({
                                  ...prev,
                                  [msg.id]: { page, nonce: Date.now() },
                                }))
                            : undefined
                        }
                        maxCitationPage={msg.officialSource?.totalPages}
                      />
                    </span>
                  );
                })()}

                {/* Assistant Action Toolbar (Copy, TTS) */}
                {msg.role === 'assistant' && msg.id !== 'welcome' && (
                  <div className="flex items-center gap-2 pt-2 text-[#8e918f]">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(msg.content, msg.id)}
                      className="p-1.5 rounded-lg hover:bg-[#1e1f20] hover:text-[#e3e3e3] transition flex items-center gap-1 text-[11px]"
                      title="Copier la réponse"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copié</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copier</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => speakText(msg.content, msg.id)}
                      aria-pressed={speakingMessageId === msg.id}
                      className={`p-1.5 rounded-lg transition flex items-center gap-1 text-[11px] ${
                        speakingMessageId === msg.id
                          ? 'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                          : 'hover:bg-[#1e1f20] hover:text-[#e3e3e3]'
                      }`}
                      title={
                        speakingMessageId === msg.id
                          ? 'Couper la lecture vocale'
                          : "Écouter l'explication (lecture vocale)"
                      }
                    >
                      {speakingMessageId === msg.id ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>{speakingMessageId === msg.id ? 'Couper' : 'Écouter'}</span>
                    </button>

                    {/* Enregistrer la réponse comme note de révision locale */}
                    <button
                      type="button"
                      onClick={() => handleSaveAnswerAsNote(msg)}
                      disabled={Boolean(noteSavedIds[msg.id])}
                      className="p-1.5 rounded-lg hover:bg-[#1e1f20] hover:text-[#e3e3e3] transition flex items-center gap-1 text-[11px] disabled:opacity-70 disabled:cursor-default"
                      title={
                        noteSavedIds[msg.id]
                          ? 'Note de révision enregistrée'
                          : 'Enregistrer cette réponse comme note de révision'
                      }
                    >
                      {noteSavedIds[msg.id] ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Note enregistrée</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5" />
                          <span>Note</span>
                        </>
                      )}
                    </button>

                    <div className="h-3 w-px bg-[#3c4043] mx-1" />

                    {/* Exporter en PDF et Docx */}
                    <ExportResponseButtons
                      content={msg.content}
                      title={currentSessionTitle}
                      branch={branch}
                    />

                    {/* Enrichissement local MEMORY.md (tag chapitre prédéfini) */}
                    {(() => {
                      const detectedChId = detectChapterTagFromText(msg.content, branch);
                      if (!detectedChId) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setChapterProgressStatus(detectedChId, 'en_cours');
                            setMemorizedChapterToast(msg.id);
                            setTimeout(() => setMemorizedChapterToast((cur) => (cur === msg.id ? null : cur)), 2500);
                          }}
                          className="ml-auto p-1.5 rounded-lg hover:bg-[#1e1f20] text-[#8e918f] hover:text-purple-300 transition flex items-center gap-1 text-[11px]"
                          title="Ajouter ce chapitre à votre mémoire de révision locale (MEMORY.md)"
                        >
                          <Brain className="w-3.5 h-3.5 text-purple-400" />
                          <span>
                            {memorizedChapterToast === msg.id ? 'Mémorisé ✓' : 'Suivre ce chapitre'}
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Loading Indicator */}
          {loading && (
            <div className="flex items-start gap-3 pl-1 animate-in fade-in">
              <SiDrissLogo size="sm" />
              <div className="flex items-center gap-2 text-xs text-[#c4c7c5] pt-1">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#8ab4f8]" />
                <span>Si Driss formule sa réponse selon le Cadre de Référence...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* FLOATING GEMINI PROMPT INPUT BAR */}
      <div className="sticky bottom-0 z-20 w-full px-3 sm:px-4 pb-[max(0.75rem,calc(env(safe-area-inset-bottom,0px)+0.25rem))] pt-2 bg-gradient-to-t from-[#131314] via-[#131314]/95 to-transparent">
        <div className="max-w-3xl mx-auto">
          {/* Pending Attachments Pill Tray */}
          {pendingAttachments.length > 0 && (
            <div className="mb-2 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {pendingAttachments.map((att) => (
                <div
                  key={att.id}
                  className="px-2.5 py-1 rounded-full bg-[#1e1f20] border border-[#3c4043] text-xs text-[#e3e3e3] flex items-center gap-2 shrink-0 shadow-sm"
                >
                  <Paperclip className="w-3 h-3 text-[#8ab4f8]" />
                  <span className="truncate max-w-[140px] text-[11px] font-medium">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAttachment(att.id)}
                    className="text-[#8e918f] hover:text-rose-400 transition"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Live Mathematical Preview if user wrote/inserted LaTeX */}
          {(input.includes('$') || input.includes('\\')) && (
            <div className="mb-2.5 px-2 py-2.5 text-sm flex flex-wrap items-center gap-3 text-[#f8fafc] font-bold">
              <span className="text-xs font-bold text-[#8ab4f8] shrink-0">Aperçu formule :</span>
              <div className="text-sm font-bold py-1.5 leading-relaxed">
                <MathView content={input} className="font-bold text-white" />
              </div>
            </div>
          )}

          {/* Gemini Input Box */}
          <div className="relative bg-[#1e1f20] border border-[#3c4043]/80 focus-within:border-[#8ab4f8] focus-within:bg-[#202124] rounded-3xl p-3 shadow-xl transition-all">
            {/* Slash Command Autocomplete Menu */}
            {slashAutocomplete.open && (
              <div
                ref={slashMenuRef}
                className="absolute bottom-full left-0 right-0 mb-2 bg-[#1e1f20]/95 border border-[#3c4043] rounded-2xl shadow-2xl p-2 z-50 backdrop-blur-md animate-in fade-in slide-in-from-bottom-2"
              >
                <div className="flex items-center justify-between px-2.5 pb-1.5 mb-1 border-b border-[#282a2c]">
                  <span className="text-[11px] font-semibold text-[#c4c7c5] flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono text-[10px] border border-sky-500/30">
                      /
                    </span>
                    {slashAutocomplete.mode === 'arg' && slashAutocomplete.activeDef
                      ? `Suggestions pour ${slashAutocomplete.activeDef.command} (2BAC ${branch})`
                      : 'Commandes rapides Si Driss'}
                  </span>
                  <span className="hidden sm:inline text-[10px] text-[#8e918f]">
                    ↑↓ naviguer · Tab compléter · Entrée valider · Échap
                  </span>
                </div>

                <div className="max-h-64 overflow-y-auto no-scrollbar space-y-0.5">
                  {slashAutocomplete.items.map((item, idx) => {
                    const isActive = idx === Math.min(slashActiveIndex, slashAutocomplete.items.length - 1);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onMouseEnter={() => setSlashActiveIndex(idx)}
                        onClick={() => applySlashSuggestion(item, true)}
                        className={`w-full text-left px-2.5 py-2 rounded-xl transition flex items-center justify-between gap-3 ${
                          isActive
                            ? 'bg-[#282a2c] ring-1 ring-[#8ab4f8]/50'
                            : 'hover:bg-[#282a2c]/70'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs font-semibold truncate ${
                                item.kind === 'command' ? 'font-mono text-white' : 'text-white'
                              }`}
                            >
                              {item.title}
                            </span>
                            {item.badge && (
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-md border shrink-0 font-mono ${
                                  item.badgeColor || 'bg-[#282a2c] text-[#8ab4f8] border-[#3c4043]'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#8e918f] truncate mt-0.5">{item.subtitle}</p>
                        </div>
                        <span className="text-[10px] text-[#8e918f] shrink-0">
                          {item.submitOnSelect ? 'Envoyer ↵' : 'Compléter ⇥'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Auto-expanding Textarea */}
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setSlashMenuDismissed(false);
              }}
              onKeyDown={(e) => {
                if (slashAutocomplete.open && slashAutocomplete.items.length > 0) {
                  const len = slashAutocomplete.items.length;
                  const safeIdx = Math.min(slashActiveIndex, len - 1);
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSlashActiveIndex((prev) => (prev + 1) % len);
                    return;
                  }
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSlashActiveIndex((prev) => (prev - 1 + len) % len);
                    return;
                  }
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    setSlashMenuDismissed(true);
                    return;
                  }
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    applySlashSuggestion(slashAutocomplete.items[safeIdx], false);
                    return;
                  }
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    applySlashSuggestion(slashAutocomplete.items[safeIdx], true);
                    return;
                  }
                }
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={
                pendingAttachments.length > 0
                  ? "Pose une question sur la pièce jointe..."
                  : socraticEnabled
                  ? "Demander à Si Driss ou taper / (/cours, /examen, /courbe)..."
                  : "Demander à Si Driss ou taper / (/cours, /examen, /courbe)..."
              }
              className="w-full bg-transparent text-sm text-[#e3e3e3] placeholder:text-[#8e918f] resize-none outline-none max-h-36 py-1 px-1 no-scrollbar"
            />

            {/* Bottom Controls Row inside input box */}
            <div className="flex items-center justify-between pt-2 border-t border-[#282a2c]/60">
              {/* Left Action Buttons (+, fx) */}
              <div className="flex items-center gap-1">
                {/* THE (+) ATTACHMENT BUTTON */}
                <div className="relative" ref={addMenuRef}>
                  <button
                    type="button"
                    onClick={() => setIsAddMenuOpen(!isAddMenuOpen)}
                    className="p-1.5 rounded-full hover:bg-[#282a2c] text-[#c4c7c5] hover:text-white transition flex items-center justify-center"
                    title="Ajouter un document, une photo ou un exercice"
                  >
                    <Plus className="w-4 h-4" />
                  </button>

                  {/* Add Popover Menu */}
                  {isAddMenuOpen && (
                    <div className="absolute bottom-full left-0 mb-2 w-64 bg-[#1e1f20] border border-[#3c4043] rounded-2xl shadow-2xl p-1.5 z-50 space-y-0.5 backdrop-blur-md animate-in fade-in slide-in-from-bottom-2">
                      {/* Option 1: Document */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddMenuOpen(false);
                          pdfInputRef.current?.click();
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-[#282a2c] text-[#e3e3e3] transition flex items-center gap-2.5 group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-rose-500/15 flex items-center justify-center text-rose-400 group-hover:scale-105 transition-transform shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="text-xs">
                          <div className="font-medium text-white flex items-center gap-1.5">
                            Document
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold tracking-wide">PDF / TEXTE</span>
                          </div>
                          <div className="text-[10px] text-[#8e918f]">Sujet d'examen, devoir ou résumé</div>
                        </div>
                      </button>

                      {/* Option 2: Album */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddMenuOpen(false);
                          photoInputRef.current?.click();
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-[#282a2c] text-[#e3e3e3] transition flex items-center gap-2.5 group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#8ab4f8]/15 flex items-center justify-center text-[#8ab4f8] group-hover:scale-105 transition-transform shrink-0">
                          <ImageIcon className="w-4 h-4" />
                        </div>
                        <div className="text-xs">
                          <div className="font-medium text-white flex items-center gap-1.5">
                            Album
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#8ab4f8]/20 text-[#8ab4f8] font-semibold tracking-wide">GALERIE</span>
                          </div>
                          <div className="text-[10px] text-[#8e918f]">Photos et images de la galerie</div>
                        </div>
                      </button>

                      {/* Option 3: Appareil photo */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddMenuOpen(false);
                          cameraInputRef.current?.click();
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-[#282a2c] text-[#e3e3e3] transition flex items-center gap-2.5 group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform shrink-0">
                          <Camera className="w-4 h-4" />
                        </div>
                        <div className="text-xs">
                          <div className="font-medium text-white flex items-center gap-1.5">
                            Appareil photo
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold tracking-wide">PHOTO</span>
                          </div>
                          <div className="text-[10px] text-[#8e918f]">Prendre une photo de l'énoncé</div>
                        </div>
                      </button>

                      {/* Option 4: Exercices du Bac */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddMenuOpen(false);
                          setIsExercisePickerOpen(true);
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-[#282a2c] text-[#e3e3e3] transition flex items-center gap-2.5 group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                          <GraduationCap className="w-4 h-4" />
                        </div>
                        <div className="text-xs">
                          <div className="font-medium text-white flex items-center gap-1.5">
                            Exercices du Bac
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold tracking-wide">ANNALES</span>
                          </div>
                          <div className="text-[10px] text-[#8e918f]">Banque d'exercices officiels types</div>
                        </div>
                      </button>
                    </div>
                  )}
                </div>

                {/* THE (📈 Courbes) GRAPHICS BUTTON */}
                <button
                  type="button"
                  onClick={() => setIsGraphicsModalOpen(true)}
                  className="px-2 py-1 rounded-full hover:bg-[#282a2c] text-[#8e918f] hover:text-sky-400 transition flex items-center gap-1 text-xs font-semibold"
                  title="Tracer ou explorer des courbes graphiques du Bac (RC, RL, RLC, Titrage, etc.)"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
                  <span className="hidden sm:inline">Courbes</span>
                </button>

                {/* THE (fx) QUICK FORMULA SHORTCUT BUTTON */}
                <div className="relative" ref={formulaMenuRef}>
                  <button
                    type="button"
                    onClick={() => setIsFormulaMenuOpen(!isFormulaMenuOpen)}
                    className={`px-2 py-1 rounded-full hover:bg-[#282a2c] transition flex items-center justify-center font-serif italic text-xs font-bold ${
                      isFormulaMenuOpen ? 'bg-[#282a2c] text-[#8ab4f8]' : 'text-[#8e918f] hover:text-[#e3e3e3]'
                    }`}
                    title="Insérer une formule mathématique du Bac"
                  >
                    ƒ(x)
                  </button>

                  {/* Formula Popover with Real MathView Rendering */}
                  {isFormulaMenuOpen && (
                    <div className="absolute bottom-full left-0 mb-2 w-80 sm:w-96 bg-[#1e1f20] border border-[#3c4043] rounded-2xl shadow-2xl p-3 z-50 space-y-2 backdrop-blur-md animate-in fade-in slide-in-from-bottom-2">
                      <div className="flex items-center justify-between border-b border-[#282a2c] pb-1.5 px-1">
                        <span className="text-[11px] font-semibold text-[#c4c7c5] uppercase tracking-wider">
                          Formules du Bac 2BAC {branch}
                        </span>
                        <span className="text-[10px] text-[#8e918f]">
                          Cliquer pour insérer
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto no-scrollbar pr-0.5">
                        {(isSM ? QUICK_FORMULAS_SM : QUICK_FORMULAS_PC).map((item, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => insertFormula(item.formula)}
                            className="p-2 rounded-xl bg-[#282a2c] hover:bg-[#323538] border border-[#3c4043]/60 hover:border-[#8ab4f8] text-left transition flex flex-col gap-1 group shadow-xs"
                            title={`Insérer : ${item.label}`}
                          >
                            <span className="text-[10px] font-semibold text-amber-300 truncate">
                              {item.label}
                            </span>
                            <div className="text-white text-xs py-0.5 overflow-x-auto no-scrollbar group-hover:text-[#8ab4f8] transition-colors">
                              <MathView content={`$${item.formula}$`} />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* THE (/) SLASH COMMANDS BUTTON */}
                <button
                  type="button"
                  onClick={() => {
                    setSlashMenuDismissed(false);
                    setInput((prev) => (prev.trimStart().startsWith('/') ? prev : '/'));
                    requestAnimationFrame(() => textareaRef.current?.focus());
                  }}
                  className={`px-2 py-1 rounded-full hover:bg-[#282a2c] transition flex items-center gap-1 font-mono text-xs font-bold ${
                    slashAutocomplete.open
                      ? 'bg-[#282a2c] text-sky-300'
                      : 'text-[#8e918f] hover:text-sky-300'
                  }`}
                  title="Commandes rapides (/cours, /examen, /série, /courbe...)"
                >
                  <span>/</span>
                  <span className="hidden sm:inline font-sans font-semibold">Commandes</span>
                </button>

                {/* RECHERCHE TRANSVERSALE (ASK) BUTTON */}
                <button
                  type="button"
                  onClick={() => setIsAskOpen(true)}
                  className="px-2 py-1 rounded-full hover:bg-[#282a2c] text-[#8e918f] hover:text-sky-300 transition flex items-center gap-1 text-xs font-semibold"
                  title="Recherche transversale dans tous les documents officiels (Ask)"
                >
                  <Search className="w-3.5 h-3.5 text-sky-400" />
                  <span className="hidden md:inline">Recherche</span>
                </button>

                {/* NOTES DE RÉVISION BUTTON */}
                <button
                  type="button"
                  onClick={() => setIsNotesOpen(true)}
                  className="px-2 py-1 rounded-full hover:bg-[#282a2c] text-[#8e918f] hover:text-purple-300 transition flex items-center gap-1 text-xs font-semibold"
                  title="Notes de révision (stockage local du navigateur)"
                >
                  <Bookmark className="w-3.5 h-3.5 text-purple-400" />
                  <span className="hidden md:inline">Notes</span>
                </button>

                {/* USER.md / MEMORY.md PROFILE & MEMORY BUTTON */}
                <button
                  type="button"
                  onClick={() => {
                    setProfileModalTab('profile');
                    setIsProfileModalOpen(true);
                  }}
                  className="px-2 py-1 rounded-full hover:bg-[#282a2c] text-[#8e918f] hover:text-purple-300 transition flex items-center gap-1 text-xs font-semibold"
                  title="Profil élève (USER.md) & Mémoire de révision locale (MEMORY.md)"
                >
                  <Brain className="w-3.5 h-3.5 text-purple-400" />
                  <span className="hidden md:inline">Profil</span>
                </button>
              </div>

              {/* Right Action Buttons (Context level, Socratic toggle, Send) */}
              <div className="flex items-center gap-2">
                {/* Context level toggle: full official text vs precomputed insights */}
                <button
                  type="button"
                  onClick={toggleContextLevel}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition border ${
                    contextLevel === 'summary'
                      ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                      : 'bg-[#282a2c] text-[#8e918f] hover:text-[#e3e3e3] border-transparent'
                  }`}
                  title={
                    contextLevel === 'summary'
                      ? "Contexte docs : Résumé — utilise les résumés précalculés des documents officiels quand ils existent (plus rapide, moins coûteux), sinon le texte complet."
                      : "Contexte docs : Complet — envoie le texte intégral des documents officiels (bascule vers Résumé pour utiliser les résumés précalculés)."
                  }
                  aria-pressed={contextLevel === 'summary'}
                >
                  <FileText className="w-3 h-3" />
                  <span className="text-[11px]">{contextLevel === 'summary' ? 'Résumé' : 'Complet'}</span>
                </button>

                {/* Socratic Mode Toggle Pill */}
                <button
                  type="button"
                  onClick={() => toggleSocratic(!socraticEnabled)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition ${
                    socraticEnabled
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      : 'bg-[#282a2c] text-[#8e918f] hover:text-[#e3e3e3]'
                  }`}
                  title={
                    socraticEnabled
                      ? 'Mode Socratique : Si Driss pose des questions intermédiaires'
                      : 'Mode Direct : Réponse brute immédiate et formules'
                  }
                >
                  <Lightbulb className="w-3 h-3" />
                  <span className="text-[11px]">{socraticEnabled ? 'Socratique' : 'Direct'}</span>
                </button>

                {/* Send Button */}
                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={(!input.trim() && pendingAttachments.length === 0) || loading}
                  className="w-8 h-8 rounded-full bg-white hover:bg-slate-200 text-slate-950 flex items-center justify-center font-bold transition disabled:opacity-30 disabled:cursor-not-allowed shadow-sm shrink-0"
                  title="Envoyer la question"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Quiet Cadre de référence disclaimer */}
          <p className="text-[11px] text-[#8e918f] text-center pt-2 select-none">
            Si Driss applique le Cadre de Référence officiel du Maroc (BIOF). Vérifie toujours tes résultats.
          </p>
        </div>
      </div>

      {/* Modals */}
      <AskModal
        isOpen={isAskOpen}
        onClose={() => setIsAskOpen(false)}
        initialQuestion={input.trim()}
        onOpenApiKey={() => {
          setIsAskOpen(false);
          setIsApiKeyModalOpen(true);
        }}
      />
      <RevisionNotesPanel isOpen={isNotesOpen} onClose={() => setIsNotesOpen(false)} />
      <ExercisePickerModal
        isOpen={isExercisePickerOpen}
        onClose={() => setIsExercisePickerOpen(false)}
        onSelectExercise={handleSelectExercise}
      />

      <GraphicsGalleryModal
        isOpen={isGraphicsModalOpen}
        onClose={() => setIsGraphicsModalOpen(false)}
        userBranch={branch}
        onSelectCurveForPrompt={(promptText) => {
          setInput(promptText);
          textareaRef.current?.focus();
        }}
      />

      {/* Lightbox Image Preview Modal */}
      {previewImageModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-sm animate-in fade-in"
          onClick={() => {
            setPreviewImageModal(null);
            setLightboxImageZoom(1);
          }}
        >
          <div
            ref={lightboxRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Aperçu de l'image ${previewImageModal.name}`}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[96vw] h-[94vh] flex flex-col bg-[#18191b] border border-[#282a2c] rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#1e1f20] border-b border-[#282a2c] shrink-0">
              <span className="text-xs sm:text-sm text-white font-medium truncate max-w-[50vw]">
                {previewImageModal.name}
              </span>
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-0.5 bg-[#111214] border border-[#3c4043] rounded-lg p-0.5">
                  <button
                    type="button"
                    disabled={lightboxImageZoom <= 1}
                    onClick={() => setLightboxImageZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
                    className="px-2 py-1 rounded text-xs text-white disabled:opacity-35 hover:bg-[#282a2c] transition"
                    title="Réduire"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxImageZoom(1)}
                    className="px-2 py-1 rounded text-xs font-mono text-[#c4c7c5] hover:text-white hover:bg-[#282a2c] transition min-w-[48px]"
                    title="Réinitialiser le zoom"
                  >
                    {Math.round(lightboxImageZoom * 100)}%
                  </button>
                  <button
                    type="button"
                    disabled={lightboxImageZoom >= 4}
                    onClick={() => setLightboxImageZoom((z) => Math.min(4, Number((z + 0.5).toFixed(2))))}
                    className="px-2 py-1 rounded text-xs text-white disabled:opacity-35 hover:bg-[#282a2c] transition"
                    title="Agrandir (jusqu'à 400 %)"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewImageModal(null);
                    setLightboxImageZoom(1);
                  }}
                  className="p-1.5 rounded-lg bg-[#282a2c] text-white hover:bg-[#3c4043] transition"
                  title="Fermer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-[#0e0f10]">
              <div className="w-max min-w-full min-h-full flex items-center justify-center">
                <img
                  src={previewImageModal.url}
                  alt={previewImageModal.name}
                  style={
                    lightboxImageZoom > 1
                      ? { width: `${lightboxImageZoom * 80}vw`, height: 'auto', maxWidth: 'none', maxHeight: 'none' }
                      : undefined
                  }
                  onClick={() => setLightboxImageZoom((z) => (z === 1 ? 2 : 1))}
                  className={
                    lightboxImageZoom === 1
                      ? 'max-w-full max-h-[82vh] object-contain rounded-lg cursor-zoom-in'
                      : 'rounded-lg cursor-zoom-out shadow-2xl shrink-0'
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Student API Key Configuration Modal */}
      <ApiKeyModal isOpen={isApiKeyModalOpen} onClose={() => setIsApiKeyModalOpen(false)} />

      {/* Student Local Profile (USER.md) & Memory (MEMORY.md) Modal */}
      <StudentProfileModal
        isOpen={isProfileModalOpen}
        initialTab={profileModalTab}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </div>
  );
};
