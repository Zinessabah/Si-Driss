import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { SocraticChat } from './components/SocraticChat';
import { ApiKeyStatusBadge } from './components/ApiKeyStatusBadge';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ApiKeyModal } from './components/ApiKeyModal';
import { AndroidInstallModal } from './components/AndroidInstallModal';
import { CloudUpdateBanner } from './components/CloudUpdateBanner';
import { VersionModal } from './components/VersionModal';
import { ChapterInfo } from './data/curriculum';
import { TrapItem } from './data/pitfalls';
import { useBranch } from './hooks/useBranch';
import { useApiKey, setAccessToken, setAdminToken } from './hooks/useApiKey';
import { useAuth } from './hooks/useAuth';
import { AuthScreen } from './components/AuthScreen';
import { useTheme } from './hooks/useTheme';
import { BranchSelectorModal } from './components/BranchSelectorModal';
import { GeminiSidebar } from './components/GeminiSidebar';
import { SiDrissLogo } from './components/SiDrissLogo';
import { SavedSession } from './types/chat';
import { syncVaultWithServer } from './utils/documentVault';
import { migrateAndClearActiveSessionOnStartup, safeSaveSessions } from './utils/chatStorage';
import {
  Menu,
  Zap,
  Radio,
  Compass,
  FlaskConical,
  ArrowLeft,
  ChevronDown,
  SquarePen,
  Waves,
  Maximize2,
  Palette,
  Activity,
  Sun,
  Moon,
  Timer,
  BatteryCharging,
  Flame,
} from 'lucide-react';

// (H10) Code-splitting : les onglets secondaires, les simulateurs et le générateur
// sont chargés à la demande — le bundle initial n'embarque plus jspdf/docx/KaTeX
// ni les 5 simulateurs ni les données du mémento.
const AuditWorkspace = lazy(() => import('./components/AuditWorkspace').then((m) => ({ default: m.AuditWorkspace })));
const FormulaCheatSheet = lazy(() => import('./components/FormulaCheatSheet').then((m) => ({ default: m.FormulaCheatSheet })));
const PitfallsVault = lazy(() => import('./components/PitfallsVault').then((m) => ({ default: m.PitfallsVault })));
const DocumentManager = lazy(() => import('./components/DocumentManager').then((m) => ({ default: m.DocumentManager })));
const ExerciseGeneratorModal = lazy(() => import('./components/ExerciseGeneratorModal').then((m) => ({ default: m.ExerciseGeneratorModal })));
const WavesSimulator = lazy(() => import('./components/simulators/WavesSimulator').then((m) => ({ default: m.WavesSimulator })));
const DiffractionSimulator = lazy(() => import('./components/simulators/DiffractionSimulator').then((m) => ({ default: m.DiffractionSimulator })));
const DispersionSimulator = lazy(() => import('./components/simulators/DispersionSimulator').then((m) => ({ default: m.DispersionSimulator })));
const RlcSimulator = lazy(() => import('./components/simulators/RlcSimulator').then((m) => ({ default: m.RlcSimulator })));
const RcExaoSimulator = lazy(() => import('./components/simulators/RcExaoSimulator').then((m) => ({ default: m.RcExaoSimulator })));
const AmModulationSimulator = lazy(() => import('./components/simulators/AmModulationSimulator').then((m) => ({ default: m.AmModulationSimulator })));
const MechanicsFallSimulator = lazy(() => import('./components/simulators/MechanicsFallSimulator').then((m) => ({ default: m.MechanicsFallSimulator })));
const TitrationSimulator = lazy(() => import('./components/simulators/TitrationSimulator').then((m) => ({ default: m.TitrationSimulator })));
const KineticsSimulator = lazy(() => import('./components/simulators/KineticsSimulator').then((m) => ({ default: m.KineticsSimulator })));
const ElectrochemistrySimulator = lazy(() => import('./components/simulators/ElectrochemistrySimulator').then((m) => ({ default: m.ElectrochemistrySimulator })));
const EsterificationSimulator = lazy(() => import('./components/simulators/EsterificationSimulator').then((m) => ({ default: m.EsterificationSimulator })));

const TabSuspenseFallback = () => (
  <div className="flex-1 flex items-center justify-center text-xs text-[#8e918f]">
    Chargement de l'outil…
  </div>
);

function AuthenticatedApp() {
  const { branch, hasSelectedBranch, isSM } = useBranch();
  const { hasApiKey } = useApiKey();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<'chat' | 'audit' | 'simulators' | 'formulas' | 'pitfalls' | 'documents'>('chat');
  const [activeSimulator, setActiveSimulator] = useState<
    | 'waves'
    | 'diffraction'
    | 'dispersion'
    | 'rlc'
    | 'rc-exao'
    | 'am'
    | 'mechanics'
    | 'titration'
    | 'kinetics'
    | 'electrochemistry'
    | 'esterification'
  >('waves');
  const [simSubjectFilter, setSimSubjectFilter] = useState<'all' | 'physique' | 'chimie'>('all');
  const [chatInitialPrompt, setChatInitialPrompt] = useState<string>('');
  // (dette) Nonce : garantit que le même prompt poussé deux fois relance bien l'effet
  const [chatPromptNonce, setChatPromptNonce] = useState<number>(0);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState<boolean>(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState<boolean>(false);
  const [isBranchModalOpen, setIsBranchModalOpen] = useState<boolean>(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);
  const [isVersionModalOpen, setIsVersionModalOpen] = useState<boolean>(false);

  // Gemini Sidebar Drawer state (open by default on desktop, closed on mobile)
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1024;
    }
    return true;
  });

  // Saved sessions for the sidebar list — démarrage vierge comme Google Gemini
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>(() => {
    return migrateAndClearActiveSessionOnStartup();
  });
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [externalLoadSession, setExternalLoadSession] = useState<SavedSession | null>(null);
  const [newChatTrigger, setNewChatTrigger] = useState<number>(0);

  /** Pousse un prompt dans le chat et force l'effet même si le texte est identique. */
  const pushChatPrompt = (prompt: string) => {
    setChatInitialPrompt(prompt);
    setChatPromptNonce((n) => n + 1);
    setActiveTab('chat');
  };

  const handleAskProfFromChapter = (chapter: ChapterInfo) => {
    pushChatPrompt(chapter.suggestedPrompt);
  };

  const handleChallengeTrap = (trap: TrapItem) => {
    pushChatPrompt(
      `Si Driss, teste-moi sur ce piège du National : "${trap.title}". Pose-moi une question où les élèves tombent souvent dans ce piège !`
    );
  };

  const handleNewChat = () => {
    setActiveTab('chat');
    setNewChatTrigger((prev) => prev + 1);
  };

  const handleLoadSession = (session: SavedSession) => {
    setExternalLoadSession({ ...session });
    setCurrentSessionId(session.id);
    setActiveTab('chat');
  };

  const handleDeleteSession = (id: string) => {
    const updated = savedSessions.filter((s) => s.id !== id);
    setSavedSessions(updated);
    safeSaveSessions(updated);
    window.dispatchEvent(new CustomEvent('sidriss_sessions_updated', { detail: { deletedId: id } }));
    if (currentSessionId === id) {
      setActiveTab('chat');
    }
  };

  const handleRenameSession = (id: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const updated = savedSessions.map((s) => (s.id === id ? { ...s, title: trimmed } : s));
    setSavedSessions(updated);
    safeSaveSessions(updated);
    window.dispatchEvent(new Event('sidriss_sessions_updated'));
  };

  const handleSessionsUpdated = useCallback((sessions: SavedSession[], activeId: string) => {
    setSavedSessions(sessions);
    setCurrentSessionId(activeId);
  }, []);

  // Prevent iOS / iPadOS Safari window scroll displacement
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY !== 0 || window.scrollX !== 0) {
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Synchronise automatiquement les documents locaux du coffre-fort vers le serveur après mise à jour
  useEffect(() => {
    syncVaultWithServer().catch((err) => {
      console.warn('Synchro auto documents:', err);
    });
  }, []);

  // Capture ?token= (mot de passe de classe) et ?admin= (jeton admin documents) depuis
  // l'URL une seule fois, les stocke localement, puis nettoie l'URL.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token');
      const admin = params.get('admin');
      if (!token && !admin) return;
      if (token) setAccessToken(token);
      if (admin) setAdminToken(admin);
      params.delete('token');
      params.delete('admin');
      const clean = `${window.location.pathname}${params.size ? `?${params.toString()}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', clean);
    } catch {}
  }, []);

  return (
    <div className="flex h-full w-full bg-[#131314] text-[#e3e3e3] overflow-hidden font-sans">
      {/* Accessibilité : lien d'évitement visible uniquement au focus clavier */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#8ab4f8] focus:text-[#0b1220] focus:text-sm focus:font-semibold"
      >
        Aller au contenu principal
      </a>
      {/* GEMINI SIDEBAR */}
      <GeminiSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
        }}
        onNewChat={handleNewChat}
        currentSessionId={currentSessionId}
        onLoadSession={handleLoadSession}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
        savedSessions={savedSessions}
        branch={branch}
        onOpenBranchModal={() => setIsBranchModalOpen(true)}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
        hasApiKey={hasApiKey}
      />

      {/* MAIN VIEW AREA */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
        {/* GEMINI TOP BAR with iOS & iPad Safe Area insets (avoids notch and Dynamic Island) */}
        <header className="ios-safe-header w-full border-b border-[#282a2c] bg-[#131314]/95 backdrop-blur-md shrink-0 z-30">
          <div className="h-14 px-3 sm:px-5 flex items-center justify-between">
            {/* Left: Hamburger menu toggle + Logo + Filière switch */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="p-2.5 rounded-full hover:bg-[#202124] active:bg-[#282a2c] text-[#c4c7c5] hover:text-white transition touch-manipulation cursor-pointer"
                title="Afficher/Masquer le menu latéral"
                aria-label="Menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* App Wordmark with Physics & Chemistry Sigle */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsVersionModalOpen(true)}
                  className="text-left flex items-center gap-2 rounded-lg px-1.5 py-0.5 hover:bg-[#202124] active:bg-[#282a2c] transition cursor-pointer"
                  title="Si Driss — À propos et version de l'application"
                  aria-label="Afficher les informations et la version de l'application Si Driss"
                >
                  <SiDrissLogo size="sm" />
                  <span className="text-base font-semibold tracking-tight text-white">Si Driss</span>
                </button>

                {/* Branch Selector Dropdown Pill (Gemini model selector style) */}
                <button
                  onClick={() => setIsBranchModalOpen(true)}
                  className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1e1f20] hover:bg-[#282a2c] text-xs text-[#c4c7c5] hover:text-white border border-[#282a2c] transition"
                  title="Changer de filière (PC / SM)"
                >
                  <span className="font-medium">2BAC {branch}</span>
                  <ChevronDown className="w-3 h-3 text-[#8e918f]" />
                </button>
              </div>
            </div>

            {/* Center: Contextual Return Button if in another tool */}
            {activeTab !== 'chat' && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('chat')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1e1f20] hover:bg-[#282a2c] text-xs text-[#8ab4f8] hover:text-white transition border border-[#282a2c]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="font-medium">Retour à la discussion</span>
                </button>
              </div>
            )}

            {/* Right: Theme Toggle + PWA + API Key Badge + New Chat Icon */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#1e1f20] hover:bg-[#282a2c] text-[#c4c7c5] hover:text-white border border-[#282a2c] transition touch-manipulation cursor-pointer text-xs font-medium"
                title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
                aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
              >
                {theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-[#8ab4f8]" />
                )}
                <span className="hidden md:inline">
                  {theme === 'dark' ? 'Clair' : 'Sombre'}
                </span>
              </button>

              <PWAInstallButton variant="nav" />

              <ApiKeyStatusBadge compact onOpenModal={() => setIsApiKeyModalOpen(true)} />

              <button
                onClick={handleNewChat}
                className="p-2.5 rounded-full hover:bg-[#202124] active:bg-[#282a2c] text-[#c4c7c5] hover:text-white transition touch-manipulation cursor-pointer"
                title="Nouvelle discussion"
                aria-label="Nouvelle discussion"
              >
                <SquarePen className="w-4 h-4 text-[#8ab4f8]" />
              </button>
            </div>
          </div>
        </header>

        {/* Cloud Update Synchronization Banner */}
        <CloudUpdateBanner />

        {/* CONTENT STAGE */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 flex flex-col overflow-hidden relative focus:outline-none"
        >
          {/* 1. Socratic Chat (Full Canvas) — (M11) reste monté (masqué en CSS) :
              changer d'onglet n'interrompt plus le streaming ni la session en cours. */}
          <div className={activeTab === 'chat' ? 'flex-1 flex flex-col min-h-0' : 'hidden'}>
            <SocraticChat
              initialPrompt={chatInitialPrompt}
              initialPromptNonce={chatPromptNonce}
              externalLoadSession={externalLoadSession}
              externalNewChatTrigger={newChatTrigger}
              onSessionsUpdated={handleSessionsUpdated}
            />
          </div>

          {/* 2. National Exam Audit Workspace */}
          {activeTab === 'audit' && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 no-scrollbar">
              <div className="max-w-4xl mx-auto space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[#282a2c]">
                  <div>
                    <h2 className="text-xl font-bold text-white">Audit de Rédaction</h2>
                    <p className="text-xs text-[#8e918f]">
                      Évaluez votre réponse selon le barème officiel de l'Examen National (BIOF Maroc)
                    </p>
                  </div>
                </div>
                <Suspense fallback={<TabSuspenseFallback />}>
                  <AuditWorkspace />
                </Suspense>
              </div>
            </div>
          )}

          {/* 3. Virtual Labs */}
          {activeTab === 'simulators' && (() => {
            const simulatorTabs = [
              { id: 'waves' as const, label: 'Ondes (Propagation)', subject: 'physique' as const, icon: Waves, color: 'text-sky-400' },
              { id: 'diffraction' as const, label: 'Diffraction (Cuve & Laser)', subject: 'physique' as const, icon: Maximize2, color: 'text-cyan-400' },
              { id: 'dispersion' as const, label: 'Dispersion (Prisme & Eau)', subject: 'physique' as const, icon: Palette, color: 'text-amber-400' },
              { id: 'rlc' as const, label: 'RL · RC · RLC', subject: 'physique' as const, icon: Zap, color: 'text-blue-400' },
              { id: 'rc-exao' as const, label: 'RC ExAO (Charge & Décharge)', subject: 'physique' as const, icon: Activity, color: 'text-rose-400' },
              { id: 'am' as const, label: 'Modulation AM (PC)', subject: 'physique' as const, icon: Radio, color: 'text-emerald-400' },
              { id: 'mechanics' as const, label: 'Chute & Euler', subject: 'physique' as const, icon: Compass, color: 'text-sky-400' },
              { id: 'kinetics' as const, label: 'Cinétique Chimique', subject: 'chimie' as const, icon: Timer, color: 'text-emerald-400' },
              { id: 'titration' as const, label: 'Titrage pH & Virage', subject: 'chimie' as const, icon: FlaskConical, color: 'text-purple-400' },
              { id: 'electrochemistry' as const, label: 'Piles & Électrolyse', subject: 'chimie' as const, icon: BatteryCharging, color: 'text-amber-400' },
              { id: 'esterification' as const, label: 'Estérification & Reflux', subject: 'chimie' as const, icon: Flame, color: 'text-pink-400' },
            ];

            const visibleTabs = simSubjectFilter === 'all'
              ? simulatorTabs
              : simulatorTabs.filter((t) => t.subject === simSubjectFilter);

            return (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 no-scrollbar">
                <div className="max-w-4xl mx-auto space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[#282a2c]">
                    <div>
                      <h2 className="text-xl font-bold text-white">Laboratoires Virtuels</h2>
                      <p className="text-xs text-[#8e918f]">
                        Expérimentez les phénomènes physiques et réactions chimiques du programme 2BAC
                      </p>
                    </div>

                    <div className="flex items-center gap-1 bg-[#1e1f20] p-1 rounded-full border border-[#282a2c] text-xs">
                      {[
                        { id: 'all' as const, label: 'Tous (11)' },
                        { id: 'physique' as const, label: 'Physique (7)' },
                        { id: 'chimie' as const, label: 'Chimie (4)' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          onClick={() => {
                            setSimSubjectFilter(f.id);
                            if (f.id !== 'all') {
                              const firstMatch = simulatorTabs.find((t) => t.subject === f.id);
                              const currentTab = simulatorTabs.find((t) => t.id === activeSimulator);
                              if (firstMatch && currentTab?.subject !== f.id) {
                                setActiveSimulator(firstMatch.id);
                              }
                            }
                          }}
                          className={`px-3 py-1 rounded-full font-medium transition cursor-pointer ${
                            simSubjectFilter === f.id
                              ? 'bg-[#282a2c] text-white shadow-xs'
                              : 'text-[#8e918f] hover:text-white'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Simulator Selector Tabs */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
                    {visibleTabs.map((tab) => {
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setActiveSimulator(tab.id)}
                          className={`px-3.5 py-1.5 rounded-full font-medium flex items-center gap-1.5 transition shrink-0 cursor-pointer ${
                            activeSimulator === tab.id
                              ? 'bg-[#282a2c] text-white border border-[#3c4043]'
                              : 'bg-[#1e1f20] text-[#8e918f] hover:text-white'
                          }`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${tab.color}`} />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Render Selected Simulator (H10 : chargé à la demande) */}
                  <Suspense fallback={<TabSuspenseFallback />}>
                    {activeSimulator === 'waves' && <WavesSimulator />}
                    {activeSimulator === 'diffraction' && <DiffractionSimulator />}
                    {activeSimulator === 'dispersion' && <DispersionSimulator />}
                    {activeSimulator === 'rlc' && <RlcSimulator />}
                    {activeSimulator === 'rc-exao' && <RcExaoSimulator />}
                    {activeSimulator === 'am' && <AmModulationSimulator />}
                    {activeSimulator === 'mechanics' && <MechanicsFallSimulator />}
                    {activeSimulator === 'kinetics' && <KineticsSimulator />}
                    {activeSimulator === 'titration' && <TitrationSimulator />}
                    {activeSimulator === 'electrochemistry' && <ElectrochemistrySimulator />}
                    {activeSimulator === 'esterification' && <EsterificationSimulator />}
                  </Suspense>
                </div>
              </div>
            );
          })()}

          {/* 4. Formula Cheatsheet */}
          {activeTab === 'formulas' && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 no-scrollbar">
              <div className="max-w-4xl mx-auto space-y-4">
                <div className="pb-2 border-b border-[#282a2c]">
                  <h2 className="text-xl font-bold text-white">Mémento des Formules & Cadre</h2>
                  <p className="text-xs text-[#8e918f]">
                    Toutes les formules exigibles au Baccalauréat 2BAC {branch} (BIOF)
                  </p>
                </div>
                <Suspense fallback={<TabSuspenseFallback />}>
                  <FormulaCheatSheet
                    onAskProfAboutChapter={handleAskProfFromChapter}
                    onAskProfCustom={(prompt) => pushChatPrompt(prompt)}
                  />
                </Suspense>
              </div>
            </div>
          )}

          {/* 5. Pitfalls Vault */}
          {activeTab === 'pitfalls' && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 no-scrollbar">
              <div className="max-w-4xl mx-auto space-y-4">
                <div className="pb-2 border-b border-[#282a2c]">
                  <h2 className="text-xl font-bold text-white">Pièges Fatals au National</h2>
                  <p className="text-xs text-[#8e918f]">
                    Les erreurs classiques repérées par les correcteurs du Bac marocain
                  </p>
                </div>
                <Suspense fallback={<TabSuspenseFallback />}>
                  <PitfallsVault onChallengeTrap={handleChallengeTrap} />
                </Suspense>
              </div>
            </div>
          )}

          {/* 6. Document Manager */}
          {activeTab === 'documents' && (
            <div className="flex-1 overflow-y-auto no-scrollbar">
              <Suspense fallback={<TabSuspenseFallback />}>
                <DocumentManager
                  onAskQuestionAboutDoc={(docName, content) =>
                    pushChatPrompt(
                      content
                        ? `Si Driss, voici le document "${docName}" (${isSM ? 'Filière SM' : 'Filière PC'}) :\n\n"""\n${content.slice(0, 12000)}\n"""\n\nPeux-tu m'analyser ce document et m'expliquer ses points clés pour le National ?`
                        : `Si Driss, analyse et explique-moi les notions clés du document "${docName}" (${isSM ? 'Filière SM' : 'Filière PC'}).`
                    )
                  }
                />
              </Suspense>
            </div>
          )}
        </main>
      </div>

      {/* Generator Modal (H10 : chargé à la demande) */}
      <Suspense fallback={null}>
        <ExerciseGeneratorModal
          isOpen={isGeneratorOpen}
          onClose={() => setIsGeneratorOpen(false)}
          onSelectForPractice={() => {
            setIsGeneratorOpen(false);
            setActiveTab('audit');
          }}
        />
      </Suspense>

      {/* Version Modal (clic sur le sigle Si Driss) */}
      <VersionModal isOpen={isVersionModalOpen} onClose={() => setIsVersionModalOpen(false)} />

      {/* API Key Modal */}
      <ApiKeyModal isOpen={isApiKeyModalOpen} onClose={() => setIsApiKeyModalOpen(false)} />

      {/* App Install Modal (iOS / Android) */}
      <AndroidInstallModal isOpen={isInstallModalOpen} onClose={() => setIsInstallModalOpen(false)} />

      {/* Branch Selector Modal */}
      <BranchSelectorModal
        isOpen={isBranchModalOpen || !hasSelectedBranch}
        canClose={hasSelectedBranch}
        onClose={() => setIsBranchModalOpen(false)}
      />
    </div>
  );
}

function AuthLoadingScreen() {
  return (
    <div className="min-h-full w-full bg-[#131314] text-[#e3e3e3] flex items-center justify-center p-6">
      <div className="flex items-center gap-3 text-sm text-[#8e918f]">
        <SiDrissLogo size="md" />
        <span>Chargement de Si Driss…</span>
      </div>
    </div>
  );
}

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <AuthLoadingScreen />;
  if (!user) return <AuthScreen />;
  return <AuthenticatedApp key={user.id} />;
}
