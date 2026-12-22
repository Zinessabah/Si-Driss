import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { Request } from 'express';
import { ROOT_DIR } from './config';

export interface MetricEvent {
  id: string;
  timestamp: string;
  branch: 'PC' | 'SM' | 'AUTH';
  region: string;
  module: string;
  detail: string;
  ai: string;
  rag: string;
  /** Nature de l'événement (utile au dashboard pour distinguer les connexions). */
  kind?: 'chat' | 'simulation' | 'auth';
  /** Profil inscrit à l'origine de l'événement (si authentifié). */
  userId?: string;
  userRole?: 'student' | 'teacher' | 'unknown';
  lycee?: string;
  ville?: string;
}

export interface RequestProfile {
  userId?: string;
  role: 'student' | 'teacher' | 'unknown';
  lycee?: string;
  ville?: string;
}

/** Extrait le profil inscrit rattaché à la requête (req.user posé par requireAuth). */
export function getRequestProfile(req: Request): RequestProfile {
  const user = (req as any)?.user;
  const role = user?.role === 'student' || user?.role === 'teacher' ? user.role : 'unknown';
  return {
    ...(typeof user?.id === 'string' && user.id ? { userId: user.id } : {}),
    role,
    ...(typeof user?.lycee === 'string' && user.lycee.trim() ? { lycee: user.lycee.trim() } : {}),
    ...(typeof user?.ville === 'string' && user.ville.trim() ? { ville: user.ville.trim() } : {}),
  };
}

export interface MetricsState {
  schemaVersion?: number;
  totalQuestions: number;
  totalSimulations: number;
  uniqueDailyVisitors: Record<string, string[]>; // date -> set of hashed visitor IDs
  branchCounts: {
    PC: number;
    SM: number;
  };
  chapters: Record<string, number>;
  aiProviders: Record<string, number>;
  regions: Record<string, number>;
  isps: Record<string, number>;
  /** Activité rattachée aux profils inscrits (rôle, lycée, ville). */
  userActivityByRole: { student: number; teacher: number; unknown: number };
  userActivityByLycee: Record<string, number>;
  userActivityByVille: Record<string, number>;
  /** Connexions réussies (événements de login, pas les inscriptions). */
  connections: {
    total: number;
    byRole: { student: number; teacher: number; unknown: number };
    byLycee: Record<string, number>;
    byVille: Record<string, number>;
    byDay: Record<string, number>;
  };
  recentEvents: MetricEvent[];
  startedAt: string;
  lastUpdatedAt: string;
}

const DATA_DIR = process.env.SI_DRISS_METRICS_DIR
  ? path.resolve(process.env.SI_DRISS_METRICS_DIR)
  : path.resolve(ROOT_DIR, 'data');
const METRICS_FILE = path.resolve(DATA_DIR, 'metrics.json');

/**
 * Version du format des métriques. Le passage en v2 marque l'abandon des
 * compteurs de démonstration fictifs qui étaient injectés dans l'état initial.
 */
const METRICS_SCHEMA_VERSION = 2;

export const MOROCCAN_REGIONS_DEF = [
  { name: "Casablanca-Settat", cities: "Casablanca, Mohammédia, El Jadida, Settat", color: "bg-blue-500" },
  { name: "Rabat-Salé-Kénitra", cities: "Rabat, Salé, Kénitra, Témara", color: "bg-sky-500" },
  { name: "Fès-Meknès", cities: "Fès, Meknès, Taza, Sefrou", color: "bg-amber-500" },
  { name: "Marrakech-Safi", cities: "Marrakech, Safi, Essaouira", color: "bg-rose-500" },
  { name: "Tanger-Tétouan-Al Hoceïma", cities: "Tanger, Tétouan, Larache, Al Hoceïma", color: "bg-emerald-500" },
  { name: "Souss-Massa", cities: "Agadir, Inezgane, Taroudant", color: "bg-purple-500" },
  { name: "Béni Mellal-Khénifra", cities: "Béni Mellal, Khouribga, Khénifra", color: "bg-cyan-500" },
  { name: "L'Oriental", cities: "Oujda, Nador, Berkane", color: "bg-teal-500" },
  { name: "Drâa-Tafilalet", cities: "Errachidia, Ouarzazate, Tinghir", color: "bg-orange-500" },
  { name: "Guelmim-Oued Noun", cities: "Guelmim, Tan-Tan, Sidi Ifni", color: "bg-indigo-500" },
  { name: "Laâyoune-Sakia El Hamra", cities: "Laâyoune, Boujdour, Tarfaya", color: "bg-yellow-500" },
  { name: "Dakhla-Oued Ed-Dahab", cities: "Dakhla, Aousserd", color: "bg-lime-500" }
];

function createEmptyState(): MetricsState {
  const now = new Date().toISOString();
  return {
    schemaVersion: METRICS_SCHEMA_VERSION,
    totalQuestions: 0,
    totalSimulations: 0,
    uniqueDailyVisitors: {},
    branchCounts: { PC: 0, SM: 0 },
    chapters: {},
    aiProviders: {},
    regions: {},
    isps: {},
    userActivityByRole: { student: 0, teacher: 0, unknown: 0 },
    userActivityByLycee: {},
    userActivityByVille: {},
    connections: {
      total: 0,
      byRole: { student: 0, teacher: 0, unknown: 0 },
      byLycee: {},
      byVille: {},
      byDay: {},
    },
    recentEvents: [],
    startedAt: now,
    lastUpdatedAt: now,
  };
}

/**
 * Jeu de données de démonstration, utilisé UNIQUEMENT sur demande explicite
 * via POST /api/admin/metrics/reset { seedDemo: true }. Jamais chargé par défaut.
 */
function createDemoState(): MetricsState {
  return {
    schemaVersion: METRICS_SCHEMA_VERSION,
    totalQuestions: 92450,
    totalSimulations: 38210,
    uniqueDailyVisitors: {},
    branchCounts: {
      PC: 62866,
      SM: 29584,
    },
    chapters: {
      "Ondes mécaniques & Diffraction": 28420,
      "Dipôle RC & Oscillateur RLC": 24150,
      "Titrage pH-métrique & Acide-Base": 18900,
      "Lois de Newton & Méthode d'Euler": 12400,
      "Décroissance radioactive & Noyau": 9100,
      "Modulation d'amplitude (AM)": 4500,
      "Cinétique chimique & Équilibre": 3800,
    },
    aiProviders: {
      "Google Gemini": 44376,
      "Groq Cloud": 28659,
      "Ollama (Local)": 11094,
      "DeepSeek": 5547,
      "OpenAI / Claude": 2774,
    },
    regions: {
      "Casablanca-Settat": 5068,
      "Rabat-Salé-Kénitra": 3186,
      "Fès-Meknès": 2193,
      "Marrakech-Safi": 1675,
      "Tanger-Tétouan-Al Hoceïma": 1348,
      "Souss-Massa": 697,
      "Béni Mellal-Khénifra": 311,
      "L'Oriental": 222,
      "Drâa-Tafilalet": 45,
      "Guelmim-Oued Noun": 30,
      "Laâyoune-Sakia El Hamra": 30,
      "Dakhla-Oued Ed-Dahab": 15,
    },
    isps: {
      "Maroc Telecom (IAM)": 51,
      "Inwi": 27,
      "Orange Maroc": 18,
      "Réseau Établissement": 4,
    },
    userActivityByRole: { student: 0, teacher: 0, unknown: 0 },
    userActivityByLycee: {},
    userActivityByVille: {},
    connections: {
      total: 0,
      byRole: { student: 0, teacher: 0, unknown: 0 },
      byLycee: {},
      byVille: {},
      byDay: {},
    },
    recentEvents: [],
    startedAt: new Date().toISOString(),
    lastUpdatedAt: new Date().toISOString(),
  };
}

let inMemoryState: MetricsState = loadMetrics();
let saveTimeout: NodeJS.Timeout | null = null;

function loadMetrics(): MetricsState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(METRICS_FILE)) {
      const raw = fs.readFileSync(METRICS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed?.schemaVersion !== METRICS_SCHEMA_VERSION) {
        console.warn('[Metrics] Ancien metrics.json (compteurs de démo) ignoré : repart à zéro.');
        return createEmptyState();
      }
      return {
        ...createEmptyState(),
        ...parsed,
        branchCounts: { PC: 0, SM: 0, ...(parsed.branchCounts || {}) },
        chapters: { ...(parsed.chapters || {}) },
        aiProviders: { ...(parsed.aiProviders || {}) },
        regions: { ...(parsed.regions || {}) },
        isps: { ...(parsed.isps || {}) },
        userActivityByRole: { student: 0, teacher: 0, unknown: 0, ...(parsed.userActivityByRole || {}) },
        userActivityByLycee: { ...(parsed.userActivityByLycee || {}) },
        userActivityByVille: { ...(parsed.userActivityByVille || {}) },
        connections: {
          total: Number(parsed.connections?.total) || 0,
          byRole: { student: 0, teacher: 0, unknown: 0, ...(parsed.connections?.byRole || {}) },
          byLycee: { ...(parsed.connections?.byLycee || {}) },
          byVille: { ...(parsed.connections?.byVille || {}) },
          byDay: { ...(parsed.connections?.byDay || {}) },
        },
      };
    }
  } catch (err) {
    console.warn('[Metrics] Impossible de charger metrics.json, utilisation des valeurs initiales:', err);
  }
  return createEmptyState();
}

function scheduleSave(): void {
  if (saveTimeout) return;
  saveTimeout = setTimeout(() => {
    saveTimeout = null;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(METRICS_FILE, JSON.stringify(inMemoryState, null, 2), 'utf-8');
    } catch (err) {
      console.error('[Metrics] Erreur lors de la sauvegarde de metrics.json:', err);
    }
  }, 2000);
}

export function detectChapterFromText(text: string): { name: string; subject: string; color: string } {
  const lower = (text || '').toLowerCase();
  if (/\b(onde|ondes|c[eé]l[eé]rit[eé]|diffraction|longueur d'onde|retard|\blambda\b|cuve)\b/.test(lower)) {
    return { name: "Ondes mécaniques & Diffraction", subject: "Physique", color: "bg-sky-400" };
  }
  if (/\b(rc|rl|rlc|condensateur|bobine|charge|d[eé]charge|\btau\b|amortis)\b/.test(lower)) {
    return { name: "Dipôle RC & Oscillateur RLC", subject: "Physique", color: "bg-amber-400" };
  }
  if (/\b(titrage|ph|acide|base|pka|\bka\b|[eé]quivalence|dosage|tampon)\b/.test(lower)) {
    return { name: "Titrage pH-métrique & Acide-Base", subject: "Chimie", color: "bg-purple-400" };
  }
  if (/\b(newton|chute|euler|frottement|vitesse limite|acc[eé]l[eé]ration|rfd)\b/.test(lower)) {
    return { name: "Lois de Newton & Méthode d'Euler", subject: "Physique", color: "bg-emerald-400" };
  }
  if (/\b(radioacti|noyau|[eé]nergie de liaison|demi-vie|astate|carbone 14|d[eé]croissance)\b/.test(lower)) {
    return { name: "Décroissance radioactive & Noyau", subject: "Physique", color: "bg-rose-400" };
  }
  if (/\b(modulation|porteuse|trap[eè]ze|d[eé]modulation|\bam\b)\b/.test(lower)) {
    return { name: "Modulation d'amplitude (AM)", subject: "Physique", color: "bg-cyan-400" };
  }
  if (/\b(cin[eé]tique|vitesse de r[eé]action|catalyseur|temps de demi-r[eé]action)\b/.test(lower)) {
    return { name: "Cinétique chimique & Équilibre", subject: "Chimie", color: "bg-teal-400" };
  }
  return { name: "Révision Générale & Annales", subject: "Physique-Chimie", color: "bg-slate-400" };
}

function detectRegionFromReq(req: Request): string {
  // 1. Cloudflare GeoIP
  const cfRegion = String(req.headers['cf-region'] || req.headers['cf-region-code'] || '').toUpperCase();
  const cfMap: Record<string, string> = {
    '06': 'Casablanca-Settat',
    '04': 'Rabat-Salé-Kénitra',
    '03': 'Fès-Meknès',
    '07': 'Marrakech-Safi',
    '01': 'Tanger-Tétouan-Al Hoceïma',
    '09': 'Souss-Massa',
    '05': 'Béni Mellal-Khénifra',
    '02': "L'Oriental",
    '08': 'Drâa-Tafilalet',
    '10': 'Guelmim-Oued Noun',
    '11': 'Laâyoune-Sakia El Hamra',
    '12': 'Dakhla-Oued Ed-Dahab',
  };
  if (cfMap[cfRegion]) return cfMap[cfRegion];

  // 2. En-tête explicite si proxy personnalisé
  const customRegion = String(req.headers['x-client-region'] || '');
  if (customRegion) return customRegion;

  // 3. Aucune géolocalisation disponible : on ne fabrique pas de région.
  return 'Non renseignée';
}

function normalizeProviderName(provider: string): string {
  const p = (provider || '').toLowerCase();
  if (p.includes('gemini') || p.includes('google')) return 'Google Gemini';
  if (p.includes('groq')) return 'Groq Cloud';
  if (p.includes('ollama') || p.includes('local')) return 'Ollama (Local)';
  if (p.includes('deepseek')) return 'DeepSeek';
  if (p.includes('nvidia') || p.includes('nvapi')) return 'NVIDIA NIM';
  if (p.includes('claude') || p.includes('openai') || p.includes('anthropic')) return 'OpenAI / Claude';
  return 'Google Gemini';
}

/**
 * Enregistre un événement de chat IA (Socratique / Complétion).
 */
export function recordChatEvent(
  req: Request,
  options: {
    branch: 'PC' | 'SM';
    provider: string;
    model: string;
    userText: string;
    mode?: string;
    ragStatus?: string;
  }
): void {
  const branch = options.branch === 'SM' ? 'SM' : 'PC';
  const region = detectRegionFromReq(req);
  const provider = normalizeProviderName(options.provider);
  const chapter = detectChapterFromText(options.userText);
  const profile = getRequestProfile(req);

  // Incrémentation des compteurs
  inMemoryState.totalQuestions += 1;
  inMemoryState.branchCounts[branch] = (inMemoryState.branchCounts[branch] || 0) + 1;
  inMemoryState.chapters[chapter.name] = (inMemoryState.chapters[chapter.name] || 0) + 1;
  inMemoryState.aiProviders[provider] = (inMemoryState.aiProviders[provider] || 0) + 1;
  inMemoryState.regions[region] = (inMemoryState.regions[region] || 0) + 1;
  inMemoryState.userActivityByRole[profile.role] = (inMemoryState.userActivityByRole[profile.role] || 0) + 1;
  if (profile.lycee) {
    inMemoryState.userActivityByLycee[profile.lycee] =
      (inMemoryState.userActivityByLycee[profile.lycee] || 0) + 1;
  }
  if (profile.ville) {
    inMemoryState.userActivityByVille[profile.ville] =
      (inMemoryState.userActivityByVille[profile.ville] || 0) + 1;
  }

  // Visiteur quotidien anonyme (SHA-256 sans stockage d'IP)
  const today = new Date().toISOString().slice(0, 10);
  const ip = String(req.headers['x-forwarded-for'] || req.ip || req.socket.remoteAddress || '127.0.0.1')
    .split(',')[0].trim();
  const hash = crypto.createHash('sha256').update(`${today}-${ip}`).digest('hex').slice(0, 12);
  if (!inMemoryState.uniqueDailyVisitors[today]) {
    inMemoryState.uniqueDailyVisitors[today] = [];
  }
  if (!inMemoryState.uniqueDailyVisitors[today].includes(hash)) {
    inMemoryState.uniqueDailyVisitors[today].push(hash);
  }

  // Journal d'événement en temps réel (garder les 20 plus récents)
  const newEvent: MetricEvent = {
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleTimeString('fr-FR'),
    branch,
    region,
    module: options.mode ? `Mode ${options.mode}` : 'Chat Socratique',
    kind: 'chat',
    detail: (options.userText || '').slice(0, 75).trim() || chapter.name,
    ai: options.provider || 'Gemini',
    rag: options.ragStatus || 'Vérifié RAG',
    ...(profile.userId ? { userId: profile.userId } : {}),
    userRole: profile.role,
    ...(profile.lycee ? { lycee: profile.lycee } : {}),
    ...(profile.ville ? { ville: profile.ville } : {}),
  };

  inMemoryState.recentEvents.unshift(newEvent);
  if (inMemoryState.recentEvents.length > 20) {
    inMemoryState.recentEvents.pop();
  }

  inMemoryState.lastUpdatedAt = new Date().toISOString();
  scheduleSave();
}

/**
 * Enregistre un événement de simulation ExAO ou de laboratoire virtuel.
 */
export function recordSimulationEvent(
  req: Request,
  options: {
    branch?: 'PC' | 'SM';
    simulatorName: string;
    detail?: string;
  }
): void {
  const branch = options.branch === 'SM' ? 'SM' : 'PC';
  const region = detectRegionFromReq(req);
  const profile = getRequestProfile(req);

  inMemoryState.totalSimulations += 1;
  inMemoryState.regions[region] = (inMemoryState.regions[region] || 0) + 1;
  inMemoryState.userActivityByRole[profile.role] = (inMemoryState.userActivityByRole[profile.role] || 0) + 1;
  if (profile.lycee) {
    inMemoryState.userActivityByLycee[profile.lycee] =
      (inMemoryState.userActivityByLycee[profile.lycee] || 0) + 1;
  }
  if (profile.ville) {
    inMemoryState.userActivityByVille[profile.ville] =
      (inMemoryState.userActivityByVille[profile.ville] || 0) + 1;
  }

  const newEvent: MetricEvent = {
    id: `ev-sim-${Date.now()}`,
    timestamp: new Date().toLocaleTimeString('fr-FR'),
    branch,
    region,
    module: 'Laboratoire Virtuel',
    kind: 'simulation',
    detail: options.detail || options.simulatorName,
    ai: 'Simulateur ExAO',
    rag: 'Pasco / ExAO',
    ...(profile.userId ? { userId: profile.userId } : {}),
    userRole: profile.role,
    ...(profile.lycee ? { lycee: profile.lycee } : {}),
    ...(profile.ville ? { ville: profile.ville } : {}),
  };

  inMemoryState.recentEvents.unshift(newEvent);
  if (inMemoryState.recentEvents.length > 20) {
    inMemoryState.recentEvents.pop();
  }

  inMemoryState.lastUpdatedAt = new Date().toISOString();
  scheduleSave();
}

export interface AuthEventPayload {
  action: 'login' | 'register';
  user: {
    id: string;
    role: 'student' | 'teacher';
    lycee: string;
    ville: string;
  };
}

/**
 * Enregistre une inscription ou une connexion réussie dans les métriques.
 * - Les connexions alimentent les compteurs dédiés (`connections`).
 * - Les inscriptions et connexions apparaissent dans le flux récent.
 * Aucun email ni mot de passe n'est enregistré ici.
 */
export function recordAuthEvent(req: Request, payload: AuthEventPayload): void {
  const role: 'student' | 'teacher' | 'unknown' =
    payload.user.role === 'teacher' || payload.user.role === 'student' ? payload.user.role : 'unknown';
  const lycee = String(payload.user.lycee || '').trim();
  const ville = String(payload.user.ville || '').trim();
  const region = detectRegionFromReq(req);
  const today = new Date().toISOString().slice(0, 10);

  if (payload.action === 'login') {
    inMemoryState.connections.total += 1;
    inMemoryState.connections.byRole[role] = (inMemoryState.connections.byRole[role] || 0) + 1;
    if (lycee) {
      inMemoryState.connections.byLycee[lycee] = (inMemoryState.connections.byLycee[lycee] || 0) + 1;
    }
    if (ville) {
      inMemoryState.connections.byVille[ville] = (inMemoryState.connections.byVille[ville] || 0) + 1;
    }
    inMemoryState.connections.byDay[today] = (inMemoryState.connections.byDay[today] || 0) + 1;
  }

  const roleLabel = role === 'teacher' ? 'Professeur' : role === 'student' ? 'Élève' : 'Utilisateur';
  const detail = [roleLabel, lycee, ville].filter(Boolean).join(' · ');

  const newEvent: MetricEvent = {
    id: `ev-auth-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleTimeString('fr-FR'),
    branch: 'AUTH',
    region,
    module: payload.action === 'login' ? 'Connexion' : 'Inscription',
    kind: 'auth',
    detail,
    ai: 'Compte',
    rag: 'Session',
    ...(payload.user.id ? { userId: payload.user.id } : {}),
    userRole: role,
    ...(lycee ? { lycee } : {}),
    ...(ville ? { ville } : {}),
  };

  inMemoryState.recentEvents.unshift(newEvent);
  if (inMemoryState.recentEvents.length > 20) {
    inMemoryState.recentEvents.pop();
  }

  inMemoryState.lastUpdatedAt = new Date().toISOString();
  scheduleSave();
}

/**
 * Réinitialise tous les compteurs et l'état à zéro (pour la production réelle).
 */
export function resetMetrics(toZero = true): MetricsState {
  if (saveTimeout) {
    clearTimeout(saveTimeout);
    saveTimeout = null;
  }

  inMemoryState = createEmptyState();

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(METRICS_FILE, JSON.stringify(inMemoryState, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Metrics] Erreur lors de la réinitialisation de metrics.json:', err);
  }

  return inMemoryState;
}

/**
 * Restaure les statistiques de démonstration si besoin.
 */
export function seedDemoMetrics(): MetricsState {
  if (saveTimeout) {
    clearTimeout(saveTimeout);
    saveTimeout = null;
  }

  inMemoryState = createDemoState();

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(METRICS_FILE, JSON.stringify(inMemoryState, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Metrics] Erreur lors de la sauvegarde demo de metrics.json:', err);
  }

  return inMemoryState;
}

/**
 * Génère le résumé complet des métriques formaté pour le Dashboard d'administration.
 */
export function getAggregatedMetrics(filterBranch?: string, period?: string) {
  const totalQ = inMemoryState.totalQuestions;
  const totalSims = inMemoryState.totalSimulations;
  const pcCount = inMemoryState.branchCounts.PC || 0;
  const smCount = inMemoryState.branchCounts.SM || 0;
  const totalBranch = pcCount + smCount;
  const pcRatio = totalBranch > 0 ? Math.round((pcCount / totalBranch) * 100) : 0;
  const smRatio = totalBranch > 0 ? 100 - pcRatio : 0;

  // Calcul des régions
  const totalRegionHits = Object.values(inMemoryState.regions).reduce((a, b) => a + b, 0);
  const regionsSummary = MOROCCAN_REGIONS_DEF.map((def) => {
    const hits = inMemoryState.regions[def.name] || 0;
    const pct = totalRegionHits > 0 ? parseFloat(((hits / totalRegionHits) * 100).toFixed(1)) : 0;
    return {
      name: def.name,
      pct,
      students: hits,
      cities: def.cities,
      color: def.color,
    };
  }).sort((a, b) => b.students - a.students);

  // Chapitres
  const totalChapterHits = Object.values(inMemoryState.chapters).reduce((a, b) => a + b, 0);
  const chaptersSummary = Object.entries(inMemoryState.chapters).map(([name, count]) => {
    const pct = totalChapterHits > 0 ? Math.round((count / totalChapterHits) * 100) : 0;
    return {
      name,
      subject: name.includes('Titrage') || name.includes('Cinétique') ? 'Chimie' : 'Physique',
      count,
      pct,
      color: name.includes('Ondes') ? 'bg-sky-400' : name.includes('RC') ? 'bg-amber-400' : 'bg-purple-400',
    };
  }).sort((a, b) => b.count - a.count);

  // Moteurs IA
  const totalAi = Object.values(inMemoryState.aiProviders).reduce((a, b) => a + b, 0);
  const aiSummary = Object.entries(inMemoryState.aiProviders).map(([name, count]) => {
    const share = totalAi > 0 ? `${Math.round((count / totalAi) * 100)}%` : '0%';
    let tag = 'Standard';
    if (name.includes('Gemini')) tag = 'Vision & Multimodal';
    else if (name.includes('Groq')) tag = 'Ultra-rapide (300 t/s)';
    else if (name.includes('Ollama')) tag = '100% Hors-ligne';
    else if (name.includes('DeepSeek')) tag = 'Raisonnement R1';
    else if (name.includes('Claude') || name.includes('OpenAI')) tag = 'Audit Rédaction';

    return {
      name,
      share,
      count: `${count.toLocaleString('fr-FR')} req`,
      tag,
    };
  }).sort((a, b) => parseInt(b.share, 10) - parseInt(a.share, 10));

  // FAI : calculés sur les compteurs réels uniquement (vide s'ils ne sont pas instrumentés)
  const totalIspHits = Object.values(inMemoryState.isps).reduce((a, b) => a + b, 0);
  const ispSummary = Object.entries(inMemoryState.isps)
    .filter(([, count]) => count > 0)
    .map(([name, count]) => ({
      name,
      pct: totalIspHits > 0 ? Math.round((count / totalIspHits) * 100) : 0,
    }))
    .sort((a, b) => b.pct - a.pct);

  // Nombre d'élèves uniques (somme des jours ou base active)
  const today = new Date().toISOString().slice(0, 10);
  const todayUnique = (inMemoryState.uniqueDailyVisitors[today] || []).length;
  const estimatedTotalUnique = Object.values(inMemoryState.uniqueDailyVisitors).reduce((acc, v) => acc + v.length, 0);

  // Activité rattachée aux profils inscrits (rôle, lycée, ville)
  const serializeActivity = (record: Record<string, number>) =>
    Object.entries(record)
      .filter(([, count]) => count > 0)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    kpis: {
      uniqueStudents: estimatedTotalUnique,
      todayUnique,
      totalQuestions: totalQ,
      totalSimulations: totalSims,
      // Durée de session non instrumentée : 0 plutôt qu'une moyenne inventée.
      avgDurationMin: 0,
      pcRatio,
      smRatio,
    },
    regions: regionsSummary,
    isps: ispSummary,
    chapters: chaptersSummary,
    aiProviders: aiSummary,
    userActivity: {
      byRole: { ...inMemoryState.userActivityByRole },
      byLycee: serializeActivity(inMemoryState.userActivityByLycee),
      byVille: serializeActivity(inMemoryState.userActivityByVille),
    },
    connections: {
      total: inMemoryState.connections.total,
      today: inMemoryState.connections.byDay[today] || 0,
      byRole: { ...inMemoryState.connections.byRole },
      byLycee: serializeActivity(inMemoryState.connections.byLycee),
      byVille: serializeActivity(inMemoryState.connections.byVille),
    },
    recentEvents: inMemoryState.recentEvents,
    server: {
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      nodeEnv: process.env.NODE_ENV || 'development',
    },
  };
}

