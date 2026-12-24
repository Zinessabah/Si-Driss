import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { PDFParse } from 'pdf-parse';
import { splitPdfIntoPages as splitPdfIntoPagesCore, reorderVisionTrailingPages , pickBestPages } from './pdfPaging';
import { DOCS_DIR } from './config';
import {
  searchVectorChunks,
  type VectorRagSearchResult,
} from './ragVector';
import type { StoredChunk } from './vectorStore';
import {
  isAdaptedDocumentInfo,
  normalizeIntentText,
  queryRequestsAdaptedExam,
  resolveAdaptedExamFilter,
} from './adaptedExam';
import {
  computeSourceHash,
  getFreshInsights,
  type InsightKind,
} from './insights';
import {
  estimateTokens,
  getContextTokenBudget,
  truncateToTokenBudget,
} from './tokenBudget';
import {
  SCIENTIFIC_VISION_MARKER,
  extractScannedPdfFullContent,
  extractVisualDataFromPdfDetailed,
  isLikelyGeminiKey,
  type VisionExtractionOutcome,
} from './visionExtractor';

/**
 * Bornes de contexte RAG. Elles sont volontairement plus larges que les
 * anciennes valeurs (3500/2500) pour qu'un exercice long et ses figures ne
 * soient pas coupés, sans aspirer l'exercice suivant (les en-têtes de section
 * restent prioritaires).
 */
const MAX_EXAM_SECTION_CHARS = 6000;
const MAX_VISION_TEXT_CHARS = 4500;
const MAX_GENERIC_BODY_CHARS = 12000;

/**
 * Applique le budget de contexte optionnel `SI_DRISS_CONTEXT_TOKEN_BUDGET`.
 * Si la variable est absente/invalide, conserve à l'identique l'ancienne
 * coupure en caractères (aucun changement de comportement par défaut).
 */
export function clampContextText(text: string, maxChars: number): string {
  const budgetTokens = getContextTokenBudget();
  if (budgetTokens) {
    return truncateToTokenBudget(text, budgetTokens).text;
  }
  return text.slice(0, maxChars);
}

function isContextTextTruncated(text: string, maxChars: number): boolean {
  const budgetTokens = getContextTokenBudget();
  if (budgetTokens) {
    return estimateTokens(text) > budgetTokens;
  }
  return text.length > maxChars;
}

interface CachedDocSection {
  raw: string;
  lower: string;
  arabicNorm: string;
}

export type DocumentBranch = 'PC' | 'SM' | 'ALL';

export type DocumentCategory = 'examens' | 'series' | 'corriges' | 'cours' | 'cadres' | 'autre';

export interface StructuredExercise {
  numero: number;
  fichier: string;
  titre?: string;
  pages?: number[];
  points?: number;
  figures?: number;
  content?: string;
}

export interface StructuredExamManifest {
  id: string;
  branche?: 'PC' | 'SM' | 'ALL';
  categorie?: DocumentCategory;
  mode?: 'segments' | 'single';
  annee?: number;
  session?: 'SN' | 'SR' | null;
  titre?: string;
  /** Sujet adapté (ex. élèves 2PC avec difficultés de santé / aménagements). */
  adapte?: boolean;
  pdf: string;
  pages: number;
  exercices: StructuredExercise[];
}

interface CachedDoc {
  name: string;
  relativePath: string;
  absolutePath: string;
  branch: DocumentBranch;
  category: DocumentCategory;
  mtime: number;
  sections: CachedDocSection[];
  structured?: {
    manifest: StructuredExamManifest;
    exercises: (StructuredExercise & { content: string })[];
  };
}

export interface OfficialSyncStatus {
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

export interface DiscoveredFile {
  absolutePath: string;
  relativePath: string;
  name: string;
  branch: DocumentBranch;
  category: DocumentCategory;
  mtime: number;
  structuredManifestPath?: string;
  structured?: StructuredExamManifest;
}

let documentsCache: CachedDoc[] = [];
let lastCacheRefreshTime = 0;
let inflightRefresh: Promise<ReturnType<typeof getLocalRagStatus>> | null = null;

/**
 * Normalise le texte arabe (NFKC, suppression tashkeel, tatweel, unification des variantes d'alef, yeh et kaf).
 * Essentiel pour les PDF d'examens nationaux marocains extraits avec des formes de présentation arabes.
 */
export function normalizeArabic(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670]/g, '') // suppression des voyelles brèves / harakat
    .replace(/\u0640/g, '') // suppression du tatweel
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627') // variantes d'alef -> alef simple
    .replace(/[\u0649\u06CC]/g, '\u064A') // alef maksura & farsi yeh -> yeh
    .replace(/\u06A9/g, '\u0643') // farsi keheh -> kaf arabe
    .replace(/\u0629/g, '\u0647'); // teh marbuta -> heh
}

/**
 * Normalisation pour la recherche de pages : contrairement à `normalizeCourseText`
 * (qui supprime tout caractère non latin), elle CONSERVE l'arabe afin que les
 * requêtes arabes puissent scorer les pages arabes.
 */
export function normalizeSearchText(text: string): string {
  return normalizeArabic(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ')
    .trim();
}

/**
 * Normalise un texte tout en conservant une table d'indices vers la chaîne brute,
 * afin d'éviter tout décalage de découpage causé par la suppression des harakat/tatweel
 * ou l'expansion NFKC des ligatures arabes.
 */
function normalizeArabicWithIndexMap(raw: string): { normalized: string; toRawIndex: number[] } {
  let normalized = '';
  const toRawIndex: number[] = [];
  const clusterRegex = /\P{M}\p{M}*|\p{M}+/gu;
  let m: RegExpExecArray | null;
  while ((m = clusterRegex.exec(raw)) !== null) {
    const rawPos = m.index;
    const normCluster = normalizeArabic(m[0]);
    for (let k = 0; k < normCluster.length; k++) {
      normalized += normCluster[k];
      toRawIndex.push(rawPos);
    }
  }
  toRawIndex.push(raw.length);
  return { normalized, toRawIndex };
}

export type ExamTopic = 'ondes' | 'nucleaire' | 'electricite' | 'mecanique' | 'chimie';

export interface ParsedExamQuery {
  isExamQuery: boolean;
  year: number | null;
  session: 'SN' | 'SR' | null;
  topic: ExamTopic | null;
  exerciseNumber: number | null;
  exerciseNumbers: number[];
}

const ROMAN_TO_NUMBER: Record<string, number> = {
  i: 1, ii: 2, iii: 3, iv: 4, v: 5,
  vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12,
};

/**
 * Extrait tous les numéros d'exercices demandés :
 * « exercices 1, 2 et 3 », « exercices II et III », « exercices 1 à 3 ».
 */
function parseRequestedExerciseNumbers(q: string): number[] {
  const numbers: number[] = [];
  const add = (value: number) => {
    if (value >= 1 && value <= 20 && !numbers.includes(value)) numbers.push(value);
  };
  const tokenValue = (token: string): number => {
    const lower = token.toLowerCase();
    return /^\d+$/.test(lower) ? Number(lower) : ROMAN_TO_NUMBER[lower] || 0;
  };

  const tokenSource = String.raw`\d{1,2}|xii|xi|ix|viii|vii|vi|iv|iii|ii|i|v|x`;
  const listRe = new RegExp(
    String.raw`^\s*(?:n[°o]\s*)?((?:${tokenSource})(?:\s*(?:,|et|ou|&|au|a|-|–|—)\s*(?:${tokenSource}))*)`,
    'i'
  );
  const rangeRe = new RegExp(String.raw`\b(${tokenSource})\s*(?:au|a|-|–|—)\s*(${tokenSource})\b`, 'gi');
  const singleRe = new RegExp(String.raw`\b(${tokenSource})\b`, 'gi');

  for (const match of q.matchAll(/\b(?:exercices?|exercise?s?|ex)\b([\s\S]{0,60})/gi)) {
    const tail = (match[1] || '').trim();
    // On ne garde que la liste contiguë après « exercice(s) » : cela évite de
    // confondre « exercice 2 (3 points) » ou « exercice 2 : 3 questions »
    // avec une demande des exercices 2 et 3.
    const listMatch = tail.match(listRe);
    if (!listMatch) continue;
    let list = listMatch[1];

    // Plage « 1 à 3 » / « 1-3 » (les accents ont été retirés de q).
    list = list.replace(rangeRe, (_full, from: string, to: string) => {
      const start = tokenValue(from);
      const end = tokenValue(to);
      if (start && end && end >= start && end - start <= 20) {
        for (let n = start; n <= end; n++) add(n);
      }
      return ' ';
    });

    for (const token of list.matchAll(singleRe)) {
      add(tokenValue(token[1]));
    }
  }
  return numbers;
}

/**
 * Analyse la requête utilisateur pour identifier les demandes d'examens nationaux (année, session, thème, numéro d'exercice).
 */
export function parseExamQuery(query: string): ParsedExamQuery {
  // Les noms de fichiers officiels utilisent des underscores et des points
  // (\u00ab 2017_SN_PC.pdf \u00bb). Dans une regex JS, `_` est un caract\u00e8re de mot :
  // sans cette normalisation, `\b(20\d\d)\b` et `\bsn\b` ne matchent pas.
  const q = query
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[_.\\/]+/g, ' ');

  // 1. Détection de l'année (2000 - 2029, incluant 2008-2009)
  const yearMatch = q.match(/\b(20[012]\d)\b/);
  const year = yearMatch ? parseInt(yearMatch[1], 10) : null;

  // 2. Détection de la session (Normale vs Rattrapage)
  let session: 'SN' | 'SR' | null = null;
  if (/\b(normale|session\s*normale|principale|sn)\b/i.test(q)) {
    session = 'SN';
  } else if (/\b(rattrapage|session\s*de\s*rattrapage|sr)\b/i.test(q)) {
    session = 'SR';
  }

  // 3. Détection du thème disciplinaire (sans accents grâce au NFD ci-dessus)
  let topic: ExamTopic | null = null;
  if (/\b(onde|ondes|ultrason|lumineus|sonor|optique|laser|diffraction|propagation|fibre)\b/i.test(q)) {
    topic = 'ondes';
  } else if (/\b(nucleaire|nucleaires|radioactiv|decroissance|astate|polonium|uranium|radium|noyau)\b/i.test(q)) {
    topic = 'nucleaire';
  } else if (/\b(electr|electricite|rlc|circuit|condensateur|bobine|dipole|modulation)\b/i.test(q)) {
    topic = 'electricite';
  } else if (/\b(mecan|mecanique|newton|chute|projectile|satellite|planete|oscillat|pendule)\b/i.test(q)) {
    topic = 'mecanique';
  } else if (/\b(chimie|acide|base|titrage|dosage|ester|pile|electrolyse)\b/i.test(q)) {
    topic = 'chimie';
  }

  // 4. Détection des numéros d'exercices (ex: « exercice 2 », « exercices II et III »)
  const exerciseNumbers = parseRequestedExerciseNumbers(q);
  const exerciseNumber = exerciseNumbers[0] ?? null;

  // 5. Détection de requêtes de cours, définitions, formules, pièges ou cadre de référence
  const isTheoryOrDefinitionOrTrap = /\b(definition|definir|cadre\s*(?:de)?\s*reference|cours|formule|resume|piege|pieges|c'est\s*quoi|qu'est[- ]ce\s*que|que\s*signifie|sens\s*physique|enonce\s*(?:de\s*la)?\s*loi)\b/i.test(q);

  // Demande explicite d'ouverture d'un sujet, d'une annale ou d'un exercice d'examen officiel du National
  // IMPORTANT : Les termes génériques isolés ("sujet", "epreuve", "exercice") seuls NE DOIVENT PAS suffire,
  // car l'élève les emploie couramment pour son propre devoir ou un exercice uploadé.
  const hasNationalOrExamQualifier = /\b(national|nationaux|officiel|officielle|annale|annales|du\s*bac|d'examen)\b/i.test(q);
  const isAdaptedExamRequest =
    /\b(?:adapte|adaptes|adaptee|adaptees|amenage|amenages|amenagee|amenagees)\b/i.test(q) &&
    /\b(?:examen|examen\s+national|sujet|epreuve|annale|bac)\b/i.test(q);
  const isExplicitExamPaperRequest =
    (/\b(?:sujet|epreuve|annale|examen)\s+(?:du\s*national|d'examen|du\s*bac|officiel)\b/i.test(q) ||
     /\b(?:exercice\s+(?:du\s*national|du\s*bac|d'examen\s*national))\b/i.test(q) ||
     /\b(?:examen\s+national|bac\s+national|annale\s+du\s+bac)\b/i.test(q) ||
     (/\b(?:affiche|ouvre|montre|consulter|voir|resoudre)\s+(?:le|l'|un)?\s*(?:sujet|epreuve|examen|annale)\b/i.test(q) && hasNationalOrExamQualifier) ||
     isAdaptedExamRequest);

  // Une requête est qualifiée d'examen (recherche d'un PDF d'annale officiel) uniquement si :
  // - Elle n'est PAS une requête de définition / théorie / piège / cadre sans année explicite,
  // - ET qu'elle contient SOIT une année d'examen explicite accompagnée d'une qualification d'examen (ex: "National 2015", "SN 2023", "Bac 2026"),
  //   SOIT une demande explicite d'épreuve/sujet/annale nationale (ex: "affiche un exercice des ondes du national").
  const hasExplicitExamYear = Boolean(year && (hasNationalOrExamQualifier || session || /\b(bac|session)\b/i.test(q)));
  const isExamQuery = !isTheoryOrDefinitionOrTrap && (hasExplicitExamYear || isExplicitExamPaperRequest);

  return { isExamQuery, year, session, topic, exerciseNumber, exerciseNumbers };
}

const EXERCISE_HEADING_RE =
  /^\s*(?:EXERCICE|EXERCISE)\s*(?:[1-5]|[I]{1,3}|IV|V)\b|^\s*التمرين\s*(?:الاول|الأول|الثاني|الثالث|الرابع|الخامس|[1-5])/im;

const NEXT_SECTION_FOR_TOPIC: Record<ExamTopic, RegExp[]> = {
  chimie: [/^\s*التمرين\s*(?:الثاني|2)/im, /^\s*الموج/im, /^\s*EXERCICE\s*(?:2|II)\b/im, /^\s*EXERCISE\s*(?:2|II|1)\b/im, /^\s*Physics\s*\(/im, /^\s*Physique\s*\(/im, EXERCISE_HEADING_RE],
  ondes: [/^\s*النوو/im, /^\s*التمرين\s*(?:الثالث|3)/im, /^\s*الكهرب/im, /^\s*EXERCICE\s*(?:3|III)\b/im, /^\s*EXERCISE\s*(?:2|3|II|III)\b/im, /^\s*Nucl[eé]aire/im, /^\s*Nuclear/im, /^\s*[EÉ]lectricit[eé]/im, /^\s*Electricity/im, EXERCISE_HEADING_RE],
  nucleaire: [/^\s*التمرين\s*(?:الثالث|3|الرابع|4)/im, /^\s*الكهرب/im, /^\s*EXERCICE\s*(?:3|4|III|IV)\b/im, /^\s*EXERCISE\s*(?:3|4|III|IV)\b/im, /^\s*[EÉ]lectricit[eé]/im, /^\s*Electricity/im, EXERCISE_HEADING_RE],
  electricite: [/^\s*التمرين\s*(?:الرابع|4|الخامس|5)/im, /^\s*الميكانيك/im, /^\s*EXERCICE\s*(?:4|5|IV|V)\b/im, /^\s*EXERCISE\s*(?:3|4|5|III|IV|V)\b/im, /^\s*M[eé]canique/im, /^\s*Mechanics/im, EXERCISE_HEADING_RE],
  mecanique: [/===+\s*TRANSCRIPTION\s*VISUELLE/i, /^\s*FIN\s*(?:DE\s*L['’]ÉPREUVE|DU\s*SUJET)?\s*$/im, EXERCISE_HEADING_RE],
};

/**
 * Vrai si la ligne contenant l'index est un en-tête administratif de page.
 * Cela évite qu'un motif de thème (« الكيمياء », « Physique-Chimie ») capture
 * l'en-tête répété au lieu de l'exercice.
 */
function isAdministrativeHeaderAt(text: string, index: number): boolean {
  const lineStart = text.lastIndexOf('\n', Math.max(0, index - 1)) + 1;
  const rawLineEnd = text.indexOf('\n', index);
  const line = text.slice(lineStart, rawLineEnd === -1 ? text.length : rawLineEnd);
  return /الصفحة|الامتحان\s*الوطني|الفيزياء\s*(?:و|et)\s*الكيمياء|مادة\s*:|Physique\s*[-–]\s*Chimie|Mati[eè]re\s*:|Dur[eé]e\s*:|Coefficient\s*:/i.test(line);
}

const TOPIC_VISION_PATTERNS: Record<ExamTopic, RegExp[]> = {
  // Motifs bilingues : certains sujets officiels sont intégralement en anglais
  // (« EXERCISE II — Propagation of a mechanical wave », 2017 SN PC).
  ondes: [/\bonde/i, /lumineus/i, /fibre/i, /diffraction/i, /laser/i, /\bwave/i, /\blight\b/i, /optical/i, /fiber/i],
  nucleaire: [/nucl[eé]aire/i, /radioactiv/i, /d[eé]croissance/i, /d[eé]sint[eé]gration/i, /astate/i, /noyau/i, /nuclear/i, /\bdecay\b/i, /half[- ]life/i, /nucleus/i],
  chimie: [/chimie/i, /chimiq/i, /acide/i, /\bester\b/i, /titrage/i, /\bpile\b/i, /[eé]lectrolyse/i, /chemistr/i, /\bacid\b/i, /titration/i, /kinetic/i, /electrochem/i, /electrolysis/i],
  // Attention : /rc/i et /rl/i matchaient « Exercice » (rc) et « RL » dans
  // n'importe quel bloc ; les bornes de mot évitent ces faux positifs.
  electricite: [/\brc\b/i, /\brl\b/i, /\brlc\b/i, /[eé]lectricit[eé]/i, /[eé]lectri/i, /modulation/i, /condensateur/i, /bobine/i, /electric/i, /circuit/i, /resistor/i, /capacitor/i, /inductor/i, /\bcoil\b/i],
  mecanique: [/m[eé]canique/i, /mouvement/i, /golf/i, /satellite/i, /oscillateur/i, /chute/i, /pendule/i, /mechanic/i, /\bmotion\b/i, /skier/i, /projectile/i, /pendulum/i, /oscillat/i, /newton/i],
};

/**
 * Conserve la numérotation officielle du document : « Exercice IV » reste IV,
 * même si le manifeste utilise l'entier 4 pour l'indexation.
 */
function officialExerciseLabel(exercise: {
  numero: number;
  titre?: string;
  content?: string;
}): string {
  const sample = `${(exercise.content || '').slice(0, 240)}\n${exercise.titre || ''}`;
  const match = sample.match(/\b(?:exercice|exercise)\s*(?:n[°o]\s*)?([IVXLCDM]+|\d{1,2})\b/i);
  if (match) {
    const token = match[1];
    return `Exercice ${/^\d+$/.test(token) ? token : token.toUpperCase()}`;
  }
  return `Exercice ${exercise.numero}`;
}

/** Retire « Exercice IV — » du titre pour éviter « Exercice IV — Exercice IV… ». */
function exerciseDisplayTitle(exercise: { titre?: string }): string {
  return (exercise.titre || '')
    .replace(/^(?:exercice|exercise)\s*(?:n[°o]\s*)?(?:[IVXLCDM]+|\d{1,2})\s*(?:[—–-]|:)\s*/i, '')
    .trim();
}

export interface OfficialSourceRef {
  name: string;
  relativePath: string;
  branch: DocumentBranch;
  category?: DocumentCategory;
  year?: number | null;
  session?: 'SN' | 'SR' | null;
  topic?: ExamTopic | null;
  pages: number[];
  totalPages: number;
  isPdf: boolean;
  /** Sujet/corrigé adapté (2PC — aménagements santé). */
  adapte?: boolean;
}

interface PageMarker {
  page: number;
  total: number;
  index: number;
}

function extractPageMarkers(bodyContent: string): PageMarker[] {
  const markers: PageMarker[] = [];
  const re = /^--\s*(\d+)\s+of\s+(\d+)\s*--$/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(bodyContent)) !== null) {
    const page = parseInt(m[1], 10);
    const total = parseInt(m[2], 10);
    if (Number.isFinite(page) && page >= 1) {
      markers.push({ page, total: Number.isFinite(total) ? total : page, index: m.index });
    }
  }
  return markers;
}

function offsetToPage(offset: number, markers: PageMarker[], bodyContent = ''): number {
  if (markers.length === 0) return 1;

  // Deux conventions coexistent dans les sidecars :
  // - marqueur en fin de page (texte puis « -- N of M -- ») : le contenu
  //   appartient à la page du marqueur SUIVANT ;
  // - marqueur en début de page (« -- N of M -- » puis texte) : le contenu
  //   appartient à la page du marqueur PRÉCÉDENT.
  // On détecte la convention par la présence de texte avant le premier marqueur.
  const pageStartsAtMarker = bodyContent.slice(0, markers[0].index).trim().length === 0;
  if (pageStartsAtMarker) {
    let page = markers[0].page;
    for (const marker of markers) {
      if (offset < marker.index) break;
      page = marker.page;
    }
    return page;
  }

  for (const marker of markers) {
    if (offset <= marker.index) return marker.page;
  }
  return markers[markers.length - 1].page;
}

export function computeExamPageRange(
  bodyContent: string,
  rawStart: number,
  rawEnd: number,
  matchedSection: boolean,
  topic: ExamTopic | null,
  userQuery = ''
): { pages: number[]; totalPages: number } {
  const markers = extractPageMarkers(bodyContent);
  if (markers.length === 0) {
    return { pages: [1], totalPages: 1 };
  }

  const totalPages = Math.max(markers.length, ...markers.map((m) => m.total));

  // Requête générique (« sujet national 2017 ») : afficher la couverture + le
  // sommaire, et non des pages choisies au hasard par correspondance de mots.
  if (!matchedSection && !topic) {
    return { pages: totalPages > 1 ? [1, 2] : [1], totalPages };
  }

  if (!matchedSection) {
    const cleanBodyLen = bodyContent.replace(/^--\s*\d+\s+of\s+\d+\s*--$/gm, '').trim().length;
    if (cleanBodyLen < 150 && topic && totalPages >= 3) {
      const heuristicByTopic: Record<ExamTopic, number> = {
        chimie: 1,
        ondes: Math.min(2, totalPages),
        nucleaire: Math.min(3, totalPages),
        electricite: Math.min(4, totalPages),
        mecanique: Math.max(1, totalPages - 1),
      };
      return { pages: [heuristicByTopic[topic]], totalPages };
    }
    // Aucune section « Exercice N » isolée : on score les pages par mots-clés
    // au lieu de renvoyer systématiquement la page 1 (souvent l'en-tête
    // administratif du sujet, sans intérêt pour l'élève).
    const picked = pickBestPages(
      splitPdfIntoPagesCore(bodyContent, normalizeSearchText).pages,
      userQuery || '',
      normalizeSearchText,
      2
    );
    return { pages: picked, totalPages };

  }

  const startPage = Math.max(1, Math.min(totalPages, offsetToPage(rawStart, markers, bodyContent)));
  const safeEndOffset = Math.max(rawStart, rawEnd - 1);
  const endPage = Math.max(startPage, Math.min(totalPages, offsetToPage(safeEndOffset, markers, bodyContent)));
  const pages: number[] = [];
  for (let p = startPage; p <= Math.min(endPage, startPage + 3); p++) {
    pages.push(p);
  }
  return { pages: pages.length > 0 ? pages : [1], totalPages };
}

/**
 * Détecte la fin du sommaire d'un sujet d'examen.
 *
 * Beaucoup de sujets commencent par un bloc « Exercice 1 / 2 / 3 / 4 » qui
 * résume les thèmes. Ce bloc ne doit pas être confondu avec le vrai début des
 * exercices : sinon une recherche « exercice 2 » ou « mécanique » renvoie le
 * sommaire au lieu de l'énoncé.
 *
 * Stratégie : on repère les en-têtes numérotés. Si un second « Exercice 1 »
 * apparaît après un premier, le premier bloc est un sommaire et la limite est
 * fixée au second « Exercice 1 ». Sinon, la limite est le premier en-tête
 * (on ignore ainsi l'en-tête administratif du sujet).
 */
function computeSummaryBoundary(normBody: string): number {
  const headingRe =
    /^[\s>*#]*(?:EXERCICE|EXERCISE)\s*(1|2|3|4|5|I|II|III|IV|V)\b|^[\s>*#]*التمرين\s*(الاول|الأول|الثاني|الثالث|الرابع|الخامس|1|2|3|4|5)/gim;
  const mapNum = (token: string): number => {
    const t = token.toLowerCase();
    if (/^[1-5]$/.test(t)) return Number(t);
    const roman: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5 };
    if (roman[t]) return roman[t];
    const arabic: Record<string, number> = {
      الاول: 1,
      الأول: 1,
      الثاني: 2,
      الثالث: 3,
      الرابع: 4,
      الخامس: 5,
    };
    return arabic[token] || arabic[t] || 0;
  };

  const headings: { index: number; num: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = headingRe.exec(normBody)) !== null && headings.length < 24) {
    const token = m[1] || m[2] || '';
    headings.push({ index: m.index, num: mapNum(token) });
  }
  if (headings.length === 0) return 0;

  const first = headings[0];
  if (first.num === 1) {
    for (let i = 1; i < headings.length; i++) {
      const h = headings[i];
      if (h.num === 1 && h.index - first.index <= 6000) {
        return h.index;
      }
    }
  }
  return first.index;
}

function findSectionByExerciseNumber(normBody: string, exerciseNumber: number): { start: number; end: number } | null {
  const romanList = ['', 'I', 'II', 'III', 'IV', 'V'];
  const arList = ['', 'الاول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'];
  const roman = romanList[exerciseNumber] || '';
  const arOrd = arList[exerciseNumber] || '';
  const numPattern = roman
    ? `(?:${exerciseNumber}|${roman})`
    : String(exerciseNumber);
  const arPattern = arOrd ? `(?:${arOrd}|${exerciseNumber})` : String(exerciseNumber);

  const targetRe = new RegExp(
    `(?:^[\\s>*#]*(?:BAR[ÈE]ME[ \\t]+)?(?:EXERCICE|EXERCISE)\\s*${numPattern}\\b|^[\\s>*#]*(?:التمرين\\s*${arPattern}|${arPattern}\\s*التمرين)(?:\\s|\\(|$))`,
    'gim'
  );

  const summaryBoundary = computeSummaryBoundary(normBody);
  const arOrdAll = '(?:الاول|الثاني|الثالث|الرابع|الخامس|[1-5])';
  // Le titre peut être préfixé (« **PHYSIQUE** *Exercice 2…* », « Barème Exercice 2 »).
  // On accepte donc ces préfixes connus avant « Exercice N » pour ne pas avaler
  // l'exercice suivant dans la section courante.
  const nextRe = new RegExp(
    `^[\\s>*#|]*(?:(?:BAR[ÈE]ME|PHYSIQUE|CHIMIE|PHYSICS|CHEMISTRY|MATI[EÈ]RE)\\b[\\s>*#|]*)?(?:EXERCICE|EXERCISE)\\s*(?:N[°º]\\s*)?(?:[1-5]|[I]{1,3}|IV|V)\\b|^[\\s>*#|]*(?:التمرين\\s*${arOrdAll}|${arOrdAll}\\s*التمرين)(?:\\s|\\(|$)|===+\\s*TRANSCRIPTION\\s*VISUELLE`,
    'im'
  );

  // Un sommaire (« Exercice 1 / 2 / 3 » en début de sujet) peut précéder les
  // vrais en-têtes. On retient le candidat qui ouvre la section la plus longue,
  // au lieu du premier match du sommaire.
  const candidates: { start: number; end: number }[] = [];
  for (const m of normBody.matchAll(targetRe)) {
    if (m.index === undefined) continue;
    const headingEnd = m.index + m[0].length;
    const after = normBody.slice(headingEnd);
    const nextMatch = after.search(nextRe);
    const end = nextMatch !== -1 ? headingEnd + nextMatch : Math.min(normBody.length, headingEnd + MAX_EXAM_SECTION_CHARS);
    candidates.push({ start: m.index, end });
  }

  // Certains sujets préfixent le vrai en-tête (« **PHYSIQUE** *Exercice 1...* »).
  // Le motif strict ci-dessus ne le voit pas ; on ajoute ces en-têtes de ligne
  // courte contenant un préfixe de matière, après le sommaire.
  const looseRe = new RegExp(`\\b(?:EXERCICE|EXERCISE)\\s*${numPattern}\\b`, 'gi');
  for (const m of normBody.matchAll(looseRe)) {
    if (m.index === undefined) continue;
    const lineStart = normBody.lastIndexOf('\n', m.index) + 1;
    const lineEnd = normBody.indexOf('\n', m.index);
    const line = normBody.slice(lineStart, lineEnd === -1 ? normBody.length : lineEnd);
    // Certains sidecars Markdown mettent l'en-tête dans une ligne de tableau
    // (« | Exercice II (3,5 points)... »), plus longue que 200 caractères.
    // L'en-tête doit être en début de ligne (après « | »), sinon une question
    // qui cite « l'exercice II » serait prise pour le vrai titre.
    const isTableHeading = line.includes('|') && line.length <= 6000 && m.index - lineStart <= 12;
    if (line.length > 200 && !isTableHeading) continue;
    if (!isTableHeading && !/\*\*|physique|chimie|mati[eè]re/i.test(line)) continue;
    if (candidates.some((c) => Math.abs(c.start - m.index) < 5)) continue;
    const headingEnd = m.index + m[0].length;
    const after = normBody.slice(headingEnd);
    const nextMatch = after.search(nextRe);
    const end = nextMatch !== -1 ? headingEnd + nextMatch : Math.min(normBody.length, headingEnd + MAX_EXAM_SECTION_CHARS);
    candidates.push({ start: m.index, end });
  }
  if (candidates.length === 0) return null;

  const afterSummary = candidates.filter((c) => c.start >= summaryBoundary);
  const pool = afterSummary.length > 0 ? afterSummary : candidates;
  // Les vrais en-têtes viennent APRÈS le sommaire. Prendre le dernier candidat
  // évite de confondre « Exercice 3 » du sommaire avec l'en-tête réel (2008 SN).
  pool.sort((a, b) => b.start - a.start);
  return pool[0];
}

/**
 * Extrait précisément l'énoncé d'un exercice et ses données visuelles (graphes/schémas décodés).
 */
export function extractExamExercise(
  rawContent: string,
  topic: ExamTopic | null,
  exerciseNumber: number | null = null
): {
  exerciseText: string;
  visualText: string;
  rawStart: number;
  rawEnd: number;
  matchedSection: boolean;
} {
  let bodyContent = rawContent;
  let visionContent = '';

  const markerIdx = rawContent.indexOf(SCIENTIFIC_VISION_MARKER);
  if (markerIdx !== -1) {
    bodyContent = rawContent.slice(0, markerIdx);
    visionContent = rawContent.slice(markerIdx);
  }

  // 1. Découpage et extraction de la transcription visuelle spécifique au thème
  let visualText = '';
  // Quand un numéro d'exercice est demandé, la sélection par numéro (plus bas)
  // est prioritaire : le filtrage par thème seul pouvait injecter une figure
  // d'un autre exercice (ex. l'oscillogramme de modulation de l'exercice 3
  // dans une demande « exercice 2 ondes »).
  if (visionContent && topic && exerciseNumber === null) {
    const blocks = visionContent.split(/(?=---\s*\[(?:FIGURE\s*\/\s*SCHÉMA\s*DÉCODÉ|TABLEAU\s*\/\s*QCM))/g);
    for (const block of blocks) {
      const matchTopic = TOPIC_VISION_PATTERNS[topic].some((re) => re.test(block));
      if (matchTopic) {
        visualText += block.trim() + '\n\n';
      }
    }
  }
  // Repli uniquement si le bloc vision est du texte libre (aucune figure
  // étiquetée). Sinon, on préfère ne rien injecter plutôt que des figures d'un
  // autre exercice (ex. chimie recevant les figures des ondes).
  if (
    !visualText &&
    visionContent &&
    !/---\s*\[(?:FIGURE\s*\/\s*SCHÉMA\s*DÉCODÉ|TABLEAU\s*\/\s*QCM)/i.test(visionContent)
  ) {
    visualText = visionContent.slice(0, MAX_VISION_TEXT_CHARS);
  }

  // Sélection des figures rattachées explicitement à l'exercice demandé.
  // Les blocs de vision portent un titre du type « Figure 1 (Exercice 2 - Ondes) ».
  // Sans cette sélection, une demande « exercice 2 » sans thème explicite
  // renvoyait l'énoncé mais aucune figure (oscillogramme, courbe ln N, etc.).
  const visionBlocks = visionContent
    ? visionContent.split(/(?=---\s*\[(?:FIGURE\s*\/\s*SCHÉMA\s*DÉCODÉ|TABLEAU\s*\/\s*QCM))/g)
    : [];
  const romanByNumber: Record<number, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' };
  const exerciseHeaderRe =
    exerciseNumber !== null && romanByNumber[exerciseNumber]
      ? new RegExp(
          `\\bexercice\\s*(?:n[°o]\\s*)?(?:0?${exerciseNumber}|${romanByNumber[exerciseNumber]})\\b`,
          'i'
        )
      : null;

  const appendExerciseVisuals = (exerciseText: string) => {
    if (!exerciseHeaderRe || visionBlocks.length === 0) return;

    const selected: string[] = [];
    for (const block of visionBlocks) {
      const trimmed = block.trim();
      if (!trimmed || visualText.includes(trimmed)) continue;
      if (exerciseHeaderRe.test(trimmed.slice(0, 400))) selected.push(trimmed);
    }

    // Repli : si les titres ne mentionnent pas le numéro, on déduit UN thème
    // principal à partir de l'en-tête de l'exercice, puis on ne garde que les
    // blocs dont la ligne « Contexte de l'exercice » déclare ce thème. Prendre
    // tous les thèmes détectés injectait des figures d'autres exercices
    // (ex. « mechanical wave » ramenait ondes + mécanique).
    if (selected.length === 0) {
      const heading = exerciseText.slice(0, 400);
      const topics = Object.keys(TOPIC_VISION_PATTERNS) as ExamTopic[];
      let primaryTopic: ExamTopic | null = null;
      let bestScore = 0;
      for (const t of topics) {
        let score = 0;
        for (const re of TOPIC_VISION_PATTERNS[t]) {
          const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
          score += (heading.match(g) || []).length;
        }
        if (score > bestScore) {
          bestScore = score;
          primaryTopic = t;
        }
      }
      if (primaryTopic) {
        const blockTopic = (block: string): ExamTopic | null => {
          const m = block.match(/\*\*Contexte de l'exercice\*\*\s*:\s*([^\n]{0,200})/i);
          const ctx = (m?.[1] || block.slice(0, 200)).toLowerCase();
          if (/nucl[eé]aire|nuclear|radioactiv|d[eé]croissance|d[eé]sint[eé]gration/.test(ctx)) return 'nucleaire';
          if (/\bchimie|chimiq|chemistr|acide|\bacid\b|titrage|titration|\bester\b|electrochem|electrolysis/.test(ctx)) return 'chimie';
          if (/\bonde|\bwave|optique|optical|diffraction|laser|fibre|fiber/.test(ctx)) return 'ondes';
          if (/[eé]lectricit|[eé]lectri|electric|circuit|\brlc\b|\brc\b|\brl\b|modulation/.test(ctx)) return 'electricite';
          if (/m[eé]canique|mechanic|mouvement|motion|chute|pendule|skier|projectile|satellite/.test(ctx)) return 'mecanique';
          return null;
        };
        for (const block of visionBlocks) {
          const trimmed = block.trim();
          if (!trimmed || visualText.includes(trimmed)) continue;
          const declared = blockTopic(trimmed);
          if (
            declared === primaryTopic ||
            (declared === null && TOPIC_VISION_PATTERNS[primaryTopic].some((re) => re.test(trimmed)))
          ) {
            selected.push(trimmed);
          }
        }
      }
    }

    if (selected.length > 0) {
      visualText = [visualText.trim(), ...selected].filter(Boolean).join('\n\n');
    }
  };

  const { normalized: normBody, toRawIndex } = normalizeArabicWithIndexMap(bodyContent);
  const summaryBoundary = computeSummaryBoundary(normBody);

  if (!topic && exerciseNumber) {
    const byNum = findSectionByExerciseNumber(normBody, exerciseNumber);
    if (byNum) {
      const rawStart = toRawIndex[Math.min(byNum.start, toRawIndex.length - 1)] ?? 0;
      const rawEnd = toRawIndex[Math.min(byNum.end, toRawIndex.length - 1)] ?? bodyContent.length;
      const exerciseText = bodyContent.slice(rawStart, rawEnd).trim();
      appendExerciseVisuals(exerciseText);
      return {
        exerciseText,
        visualText: visualText.trim(),
        rawStart,
        rawEnd,
        matchedSection: true,
      };
    }
  }

  if (!topic) {
    const fallbackEnd = Math.min(bodyContent.length, MAX_EXAM_SECTION_CHARS);
    const exerciseText = bodyContent.slice(0, fallbackEnd);
    appendExerciseVisuals(exerciseText);
    return {
      exerciseText,
      visualText: visualText.trim(),
      rawStart: 0,
      rawEnd: fallbackEnd,
      matchedSection: false,
    };
  }

  const topicArPats: Record<ExamTopic, RegExp[]> = {
    ondes: [/الموجات/i, /موج/i],
    nucleaire: [/التحولات\s*النووية/i, /النوو/i],
    // Motifs spécifiques d'abord : « الكهربائي » apparaît aussi dans
    // « التحليل الكهربائي » (chimie) et ne doit pas capter la partie électricité.
    electricite: [
      /ثنائي\s*القطب/i,
      /\b(?:RC|RL|RLC)\b/i,
      /تضمين\s*الوسع/i,
      /المكثف/i,
      /الوشيعة/i,
      /الكهرباء/i,
      /الكهرب/i,
    ],
    mecanique: [/الغولف/i, /متذبذب/i, /الميكانيك/i, /نيوتن/i],
    chimie: [/حمض/i, /التحليل\s*الكهربائي/i, /الكيمياء/i],
  };

  const topicFrPats: Record<ExamTopic, RegExp[]> = {
    ondes: [
      /exercic?e\s*(?:[1-5]|[I]{1,3}|IV|V)?[^\n]{0,60}\b(?:ondes?|waves?|ultrason)/i,
      /\bpropagation\s+d['’]une\s+onde/i,
      /\bondes?\s+(?:lumineuses?|sonores?|ultrasonores?|m[eé]caniques?)/i,
      /\bmodulation\s+d['’]amplitude/i,
      /\bd[eé]modulation\b/i,
      /\bonde\s+modul[eé]e/i,
      /\bultrasonic\s+waves?\b/i,
      /\blight\s+waves?\b/i,
    ],
    nucleaire: [
      /exercic?e\s*(?:[1-5]|[I]{1,3}|IV|V)?[^\n]{0,60}\b(?:physique\s+nucl[eé]aire|nucl[eé]aires?|nuclear|radioactiv|d[eé]sint[eé]gration)/i,
      /\bd[eé]croissance\s+radioactive\b/i,
      /\bradioactive\s+decay\b/i,
    ],
    electricite: [
      /exercic?e\s*(?:[1-5]|[I]{1,3}|IV|V)?[^\n]{0,60}\b(?:[eé]lectricit[eé]|electricity|electric\s+system|dip[oô]le|circuit)/i,
      /\br[eé]ponse\s+d['’]un\s+dip/i,
      /\bdischarge\s+of\s+a\s+capacitor\b/i,
    ],
    mecanique: [
      /exercic?e\s*(?:[1-5]|[I]{1,3}|IV|V)?[^\n]{0,60}\b(?:m[eé]canique|mechanics|mouvement)/i,
      /\bmouvement\s+d['’]un\b/i,
      /\bmotion\s+of\s+a\b/i,
    ],
    chimie: [
      /exercic?e\s*(?:[1-5]|[I]{1,3}|IV|V)?[^\n]{0,60}\b(?:chimie|chemistry)/i,
      /\b[eé]tude\s+d['’]une\s+solution\b/i,
      /^(?:chimie|chemistry)\s*\(\s*\d/im,
    ],
  };

  const topicBodyKeywords: Record<ExamTopic, RegExp[]> = {
    ondes: [/\bondes?\b/i, /\bwaves?\b/i, /ultrason/i, /diffraction/i, /c[eé]l[eé]rit[eé]/i, /longueur\s+d['’]onde/i, /wavelength/i],
    nucleaire: [/nucl[eé]aire/i, /\bnuclear\b/i, /radioactiv/i, /d[eé]sint[eé]gration/i, /demi-vie/i, /half-life/i, /isotope/i, /fission|fusion/i, /\bnoyau\b/i],
    electricite: [/[eé]lectric/i, /\belectric/i, /condensateur/i, /capacitor/i, /bobine/i, /inductor/i, /dip[oô]le/i, /\brlc\b/i, /modulation/i],
    mecanique: [/m[eé]canique/i, /mechanics/i, /newton/i, /chute/i, /projectile/i, /pendule|pendulum/i, /satellite/i, /ressort|spring/i],
    chimie: [/chimie/i, /chemistry/i, /acide|acid/i, /titrage|titration/i, /est[eé]rif/i, /pile|battery/i, /[eé]lectrolyse|electrolysis/i, /\bpH\b/],
  };

  let bestStart = -1;
  // Recherche en arabe d'abord (sur normBody), en ignorant le sommaire initial.
  for (const re of topicArPats[topic]) {
    for (const m of normBody.matchAll(new RegExp(re, 'gi'))) {
      if (
        m.index !== undefined &&
        m.index >= summaryBoundary &&
        !isAdministrativeHeaderAt(normBody, m.index)
      ) {
        bestStart = m.index;
        break;
      }
    }
    if (bestStart !== -1) break;
  }

  // Si non trouvé en arabe, recherche en français/anglais, en ignorant le sommaire.
  if (bestStart === -1) {
    let frBest = -1;
    for (const re of topicFrPats[topic]) {
      const flags = re.flags.includes('g') ? re.flags : `${re.flags}g`;
      for (const m of normBody.matchAll(new RegExp(re.source, flags))) {
        if (m.index === undefined) continue;
        if (m.index >= summaryBoundary && !isAdministrativeHeaderAt(normBody, m.index)) {
          frBest = m.index;
          break;
        }
      }
      if (frBest !== -1) break;
    }
    if (frBest !== -1) {
      bestStart = frBest;
    }
  }

  // Repli sur le découpage par en-têtes d'exercices (ex: "EXERCICE 2 (2,5 points)" sans sous-titre)
  if (bestStart === -1) {
    const headingRe = /^\s*(?:EXERCICE|EXERCISE)\s*(?:[1-5]|[I]{1,3}|IV|V)\b/gim;
    const headingIndices: number[] = [];
    for (const m of normBody.matchAll(headingRe)) {
      if (m.index !== undefined && m.index >= summaryBoundary) {
        headingIndices.push(m.index);
      }
    }
    let fallbackIdx = -1;
    let fallbackScore = 0;
    for (let i = 0; i < headingIndices.length; i++) {
      const start = headingIndices[i];
      const end = i + 1 < headingIndices.length ? headingIndices[i + 1] : Math.min(normBody.length, start + 2500);
      const slice = normBody.slice(start, Math.min(end, start + 2500));
      let score = 0;
      for (const kw of topicBodyKeywords[topic]) {
        if (kw.test(slice)) score++;
      }
      if (score >= 2) {
        bestStart = start;
        break;
      }
      if (score > fallbackScore) {
        fallbackScore = score;
        fallbackIdx = start;
      }
    }
    // Ne pas retourner un exercice sans réel mot-clé du thème : cela produisait
    // des faux positifs (ex. « nucléaire » renvoyant l'exercice de chimie).
    if (bestStart === -1 && fallbackIdx !== -1 && fallbackScore >= 2) {
      bestStart = fallbackIdx;
    }
  }

  if (bestStart === -1) {
    const fallbackEnd = Math.min(bodyContent.length, MAX_EXAM_SECTION_CHARS);
    const exerciseText = bodyContent.slice(0, fallbackEnd);
    appendExerciseVisuals(exerciseText);
    return {
      exerciseText,
      visualText: visualText.trim(),
      rawStart: 0,
      rawEnd: fallbackEnd,
      matchedSection: false,
    };
  }

  // Reculer pour attraper l'en-tête de l'exercice (ex: "التمرين الثاني", "EXERCICE 2", "Exercise 1").
  // On cherche le DERNIER en-tête numéroté avant le motif, et non le premier :
  // « le mot exercice » apparaît aussi au milieu des phrases.
  const lookbackStart = Math.max(summaryBoundary, bestStart - 3000);
  const lookbackEnd = Math.min(normBody.length, bestStart + 200);
  const lookbackChunk = normBody.slice(lookbackStart, lookbackEnd);
  const headingHeaderRe =
    /(^|\n)[\s>*#]*((?:EXERCICE|EXERCISE)\s*(?:[1-5]|[I]{1,3}|IV|V)\b|التمرين\s*(?:الاول|الأول|الثاني|الثالث|الرابع|الخامس|[1-5]))/gim;
  let headerIdx = -1;
  for (const m of lookbackChunk.matchAll(headingHeaderRe)) {
    if (m.index === undefined) continue;
    const local = m.index + m[0].indexOf(m[2]);
    if (lookbackStart + local <= bestStart + 5) {
      headerIdx = local;
    }
  }
  const normStart = headerIdx !== -1 ? lookbackStart + headerIdx : bestStart;

  // Détection de la fin de l'exercice
  const after = normBody.slice(normStart + 150);
  const stopPatterns = NEXT_SECTION_FOR_TOPIC[topic];
  let stopOffset = -1;
  for (const re of stopPatterns) {
    const m = after.search(re);
    if (m !== -1 && (stopOffset === -1 || m < stopOffset)) {
      stopOffset = m;
    }
  }

  const normEnd = Math.min(
    normBody.length,
    stopOffset !== -1 ? normStart + 150 + stopOffset : normStart + MAX_EXAM_SECTION_CHARS
  );
  const rawStart = toRawIndex[Math.min(normStart, toRawIndex.length - 1)] ?? 0;
  const rawEnd = toRawIndex[Math.min(normEnd, toRawIndex.length - 1)] ?? bodyContent.length;
  const exerciseText = bodyContent.slice(rawStart, rawEnd).trim();
  appendExerciseVisuals(exerciseText);

  return {
    exerciseText,
    visualText: visualText.trim(),
    rawStart,
    rawEnd,
    matchedSection: true,
  };
}

/**
 * Détermine la filière d'un document selon son sous-dossier ou son nom.
 * Étanchéité par défaut : PC vs SM. Seul le dossier explicite COMMUN/ (cours et
 * séries exclusivement) rend un document visible par les deux filières.
 */
function resolveDocumentBranch(relativePath: string, fileName: string): DocumentBranch {
  const normPath = relativePath.replace(/\\/g, '/').toLowerCase();
  const normName = fileName.toLowerCase();

  // 1. Dossier partagé explicite (cours et séries uniquement ; les examens sont
  //    filtrés en amont dans discoverProgrammeFiles).
  if (
    normPath.startsWith('commun/') ||
    normPath.startsWith('shared/') ||
    normPath.startsWith('common/') ||
    normPath.startsWith('partage/') ||
    normPath.startsWith('partages/')
  ) {
    return 'ALL';
  }

  // 2. Sous-dossier prioritaire
  if (normPath.startsWith('pc/') || normPath.startsWith('pc\\')) return 'PC';
  if (normPath.startsWith('sm/') || normPath.startsWith('sm\\')) return 'SM';

  // 3. Préfixe ou motif dans le nom de fichier
  const hasPc = normName.includes('pc_') || normName.includes('_pc') || normName.includes('-pc') || normName.includes('pc.');
  const hasSm = normName.includes('sm_') || normName.includes('_sm') || normName.includes('-sm') || normName.includes('sm.');

  if (hasPc && !hasSm) return 'PC';
  if (hasSm && !hasPc) return 'SM';

  return 'ALL';
}

/**
 * Détecte un nom de fichier d'examen national (année + session, ou mention explicite).
 * Utilisé pour interdire le partage PC/SM des examens, même s'ils sont mal rangés.
 */
export function isExamPaperFileName(fileName: string): boolean {
  const n = (fileName || '').toLowerCase();
  return (
    /(?:20\d\d.*(?:sn|sr)|(?:sn|sr)\d*.*20\d\d)/i.test(n) ||
    /(?:^|[_\-\s.])(?:examen|annale|national)(?:[_\-\s.]|$)/i.test(n)
  );
}

/**
 * Détermine la catégorie d'un document selon son sous-dossier ou son nom.
 * Catégories : 'examens' | 'series' | 'corriges' | 'cours' | 'cadres' | 'autre'
 */
export function resolveDocumentCategory(relativePath: string, fileName: string): DocumentCategory {
  const normPath = relativePath.replace(/\\/g, '/').toLowerCase();
  const normName = fileName.toLowerCase();

  // 1. Corrigés et solutions (dossier corriges/ ou motif corrige/solution)
  if (
    normPath.includes('/corriges/') ||
    normPath.startsWith('corriges/') ||
    /(?:^|[_\-\s])(corrige|solution|reponses)(?:[_\-\s.]|$)/i.test(normName)
  ) {
    return 'corriges';
  }

  // 2. Énoncés de séries d'exercices ou devoirs (dossier enonces/ ou series/)
  const inCourseDir = normPath.includes('/cours/') || normPath.startsWith('cours/');
  if (
    normPath.includes('/enonces/') ||
    normPath.startsWith('enonces/') ||
    normPath.includes('/series/') ||
    normPath.startsWith('series/') ||
    (!inCourseDir && /(?:^|[_\-\s])(serie|enonce|devoir)(?:[_\-\s.]|$)/i.test(normName))
  ) {
    return 'series';
  }

  // 3. Autres sous-dossiers explicites
  if (normPath.includes('/examens/') || normPath.startsWith('examens/')) return 'examens';
  if (normPath.includes('/cours/') || normPath.startsWith('cours/')) return 'cours';
  if (normPath.includes('/cadres/') || normPath.startsWith('cadres/')) return 'cadres';

  // 4. Motifs dans le nom de fichier (fallback)
  if (/cadre[-_ ]?(?:de[-_ ]?)?reference/i.test(normName)) return 'cadres';
  if (/cours/i.test(normName)) return 'cours';
  if (/(?:^|[_\-\s])(20\d\d|sn\d*|sr\d*)/i.test(normName)) return 'examens';

  return 'autre';
}

/**
 * Parcourt récursivement le dossier docs/programme pour découvrir les fichiers des 2 filières.
 */
export function discoverProgrammeFiles(dir: string, baseDir: string = dir): DiscoveredFile[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: DiscoveredFile[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (entry.name.startsWith('.')) continue;

      // Document structuré : un dossier + examen.json/serie.json + un fichier par exercice.
      const examManifestPath = path.join(fullPath, 'examen.json');
      const seriesManifestPath = path.join(fullPath, 'serie.json');
      const manifestPath = fs.existsSync(examManifestPath)
        ? examManifestPath
        : fs.existsSync(seriesManifestPath)
        ? seriesManifestPath
        : null;
      if (manifestPath) {
        try {
          const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as StructuredExamManifest;
          const pdfName = manifest.pdf || 'source.pdf';
          const pdfPath = path.join(fullPath, pdfName);
          if (!fs.existsSync(pdfPath)) {
            throw new Error(`PDF "${pdfName}" introuvable dans ${fullPath}`);
          }
          const relPath = path.relative(baseDir, pdfPath);
          const stat = fs.statSync(pdfPath);
          let mtime = Math.max(stat.mtimeMs, fs.statSync(manifestPath).mtimeMs);
          for (const ex of manifest.exercices || []) {
            const exPath = path.join(fullPath, ex.fichier);
            if (fs.existsSync(exPath)) mtime = Math.max(mtime, fs.statSync(exPath).mtimeMs);
          }
          const name = path.basename(pdfPath);
          const branch = (manifest.branche || resolveDocumentBranch(relPath, name)) as DocumentBranch;
          const category = (manifest.categorie ||
            (manifestPath === seriesManifestPath ? 'series' : 'examens')) as DocumentCategory;
          if (branch === 'ALL' && (category === 'examens' || isExamPaperFileName(manifest.id || name))) {
            console.warn(`[RAG] Examen structuré ignoré car partagé : ${relPath}.`);
            continue;
          }
          results.push({
            absolutePath: pdfPath,
            relativePath: relPath,
            name,
            branch,
            category,
            mtime,
            structuredManifestPath: manifestPath,
            structured: manifest,
          });
        } catch (err: any) {
          console.warn(`[RAG] Document structuré ignoré (${manifestPath}) : ${err?.message || err}`);
        }
        continue;
      }

      results.push(...discoverProgrammeFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      // Ignorer les sidecars d'extraction / d'insights, les fichiers cachés et le README racine
      if (
        entry.name.startsWith('.') ||
        entry.name.endsWith('.extracted.txt') ||
        entry.name.endsWith('.insights.json')
      ) {
        continue;
      }
      if (dir === baseDir && entry.name.toLowerCase() === 'readme.md') {
        continue;
      }

      const ext = path.extname(entry.name).toLowerCase();
      if (!['.pdf', '.md', '.txt', '.json'].includes(ext)) {
        continue;
      }

      const relPath = path.relative(baseDir, fullPath);
      const stat = fs.statSync(fullPath);
      const category = resolveDocumentCategory(relPath, entry.name);
      const branch = resolveDocumentBranch(relPath, entry.name);

      // Règle métier : les examens nationaux ne sont JAMAIS partagés entre PC et SM.
      // Un examen placé par erreur dans COMMUN/ (ou à la racine sans marqueur de
      // filière) est ignoré : il doit être rangé dans PC/ ou SM/.
      if (branch === 'ALL' && (category === 'examens' || isExamPaperFileName(entry.name))) {
        console.warn(
          `[RAG] Examen ignoré car emplacement partagé : ${relPath}. Placez-le dans PC/ ou SM/.`
        );
        continue;
      }

      results.push({
        absolutePath: fullPath,
        relativePath: relPath,
        name: entry.name,
        branch,
        category,
        mtime: stat.mtimeMs,
      });
    }
  }

  return dir === baseDir ? deduplicateDiscoveredFiles(results) : results;
}

const fileHashCache = new Map<string, { mtime: number; size: number; sha256: string }>();

function getFileSha256Cached(filePath: string, size: number, mtime: number): string {
  const cached = fileHashCache.get(filePath);
  if (cached && cached.size === size && cached.mtime === mtime) {
    return cached.sha256;
  }
  const buf = fs.readFileSync(filePath);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  fileHashCache.set(filePath, { mtime, size, sha256 });
  return sha256;
}

function getCanonicalScore(doc: DiscoveredFile): number {
  const normPath = doc.relativePath.replace(/\\/g, '/').toLowerCase();
  // Priorité au dossier partagé COMMUN/ pour un cours ou une série commune.
  const inSharedFolder = /^(commun|shared|common|partages?)\//.test(normPath) ? -5 : 0;
  const inSubfolder = doc.relativePath.includes('/') || doc.relativePath.includes('\\') ? 0 : 10;
  const hasAutoPrefix = /^(pc|sm)_/i.test(doc.name) ? 2 : 0;
  return inSharedFolder + inSubfolder + hasAutoPrefix;
}

/**
 * Déduplique les documents officiels découverts.
 *
 * Partage autorisé uniquement pour les documents NON-examens (cours, séries,
 * cadres, corrigés…). Si un même fichier (SHA-256 identique) existe dans PC et
 * dans SM, une seule copie est conservée et marquée `ALL`.
 *
 * Les examens nationaux ne sont JAMAIS partagés : une copie est conservée par
 * filière (PC et SM), même si les fichiers sont identiques.
 *
 * Ne calcule le hash SHA-256 que lorsqu'au moins deux fichiers partagent la même
 * taille en octets.
 */
function deduplicateDiscoveredFiles(files: DiscoveredFile[]): DiscoveredFile[] {
  const withSizes = files.map((doc) => {
    let size = -1;
    try {
      size = fs.statSync(doc.absolutePath).size;
    } catch {}
    return { doc, size };
  });

  const sizeCounts = new Map<number, number>();
  for (const item of withSizes) {
    if (item.size >= 0) {
      sizeCounts.set(item.size, (sizeCounts.get(item.size) || 0) + 1);
    }
  }

  // Trier par priorité canonique (COMMUN/ avant PC-SM, sous-dossier avant racine,
  // nom original avant préfixe auto)
  withSizes.sort(
    (a, b) =>
      getCanonicalScore(a.doc) - getCanonicalScore(b.doc) ||
      a.doc.name.length - b.doc.name.length ||
      a.doc.relativePath.localeCompare(b.doc.relativePath)
  );

  const seenExamKeys = new Set<string>();
  const branchesByHash = new Map<string, Set<DocumentBranch>>();
  const keptByHash = new Map<string, DiscoveredFile>();
  const kept: DiscoveredFile[] = [];

  for (const { doc, size } of withSizes) {
    let hash: string | null = null;
    if (size >= 0 && (sizeCounts.get(size) || 0) > 1) {
      try {
        hash = getFileSha256Cached(doc.absolutePath, size, doc.mtime);
      } catch {}
    }

    if (hash) {
      if (doc.category === 'examens') {
        // Les examens sont dédupliqués séparément par filière : deux copies
        // identiques PC/SM restent toutes les deux accessibles.
        const key = `${hash}::${doc.branch}`;
        if (seenExamKeys.has(key)) continue;
        seenExamKeys.add(key);
      } else {
        // Cours/séries : un seul exemplaire conservé, filières fusionnées en ALL.
        const branches = branchesByHash.get(hash);
        if (branches) {
          branches.add(doc.branch);
          continue;
        }
        branchesByHash.set(hash, new Set([doc.branch]));
        keptByHash.set(hash, doc);
      }
    }

    kept.push(doc);
  }

  // Un cours/série identique présent dans les deux filières devient partagé.
  // Les examens sont exclus de cette fusion.
  for (const [hash, doc] of keptByHash) {
    const branches = branchesByHash.get(hash);
    if (!branches) continue;
    if (branches.has('ALL') || (branches.has('PC') && branches.has('SM'))) {
      doc.branch = 'ALL';
    }
  }

  return kept;
}

/**
 * Vérifie si le fichier texte extrait (.extracted.txt) contient déjà la transcription visuelle des graphes/schémas.
 */
export function hasVisualMarker(pdfPath: string): boolean {
  const txtPath = `${pdfPath}.extracted.txt`;
  if (fs.existsSync(txtPath)) {
    try {
      const text = fs.readFileSync(txtPath, 'utf-8');
      if (text.includes(SCIENTIFIC_VISION_MARKER)) return true;
    } catch {
      // Sidecar illisible : on tente quand même la vérification via le manifeste structuré.
    }
  }

  // Document structuré : les figures sont dans les fichiers d'exercices.
  // Vérifié aussi quand un sidecar existe mais ne contient pas le marqueur (PDF scanné
  // dont la transcription visuelle a été portée dans exercice-XX.md).
  const examManifestPath = path.join(path.dirname(pdfPath), 'examen.json');
  const seriesManifestPath = path.join(path.dirname(pdfPath), 'serie.json');
  const manifestPath = fs.existsSync(examManifestPath)
    ? examManifestPath
    : fs.existsSync(seriesManifestPath)
    ? seriesManifestPath
    : null;
  if (manifestPath) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as StructuredExamManifest;
      for (const ex of manifest.exercices || []) {
        const exPath = path.join(path.dirname(pdfPath), ex.fichier);
        if (!fs.existsSync(exPath)) continue;
        const text = fs.readFileSync(exPath, 'utf-8');
        if (/---\s*\[FIGURE\s*\/\s*SCHÉMA\s*DÉCODÉ/i.test(text)) return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

function buildCachedDoc(file: DiscoveredFile, content: string): CachedDoc {
  const rawSections = content.split(/\n#{1,3}\s+|\n\n+/).filter((s) => s.trim().length > 20);
  const sections: CachedDocSection[] = rawSections.map((s) => ({
    raw: s.trim().slice(0, 2500),
    lower: s.toLowerCase(),
    arabicNorm: normalizeArabic(s),
  }));

  return {
    name: file.name,
    relativePath: file.relativePath,
    absolutePath: file.absolutePath,
    branch: file.branch,
    category: file.category,
    mtime: file.mtime,
    sections,
  };
}

function buildStructuredCachedDoc(file: DiscoveredFile): CachedDoc {
  const manifest = file.structured!;
  const dir = path.dirname(file.absolutePath);
  const exercises = manifest.exercices.map((ex) => {
    let content = '';
    try {
      content = fs
        .readFileSync(path.join(dir, ex.fichier), 'utf-8')
        .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
        .trim();
    } catch (err) {
      console.warn(`[RAG] Exercice introuvable : ${ex.fichier}`);
    }
    return { ...ex, content };
  });
  const combined = exercises
    .map((ex) => `## Exercice ${ex.numero} — ${ex.titre || ''}\n\n${ex.content}`)
    .join('\n\n');
  const doc = buildCachedDoc(file, combined);
  doc.structured = { manifest, exercises };
  return doc;
}

export function upsertCachedDoc(file: DiscoveredFile, content: string): void {
  if (!content) return;
  const cached = buildCachedDoc(file, content);
  const idx = documentsCache.findIndex((d) => d.relativePath === file.relativePath);
  if (idx >= 0) {
    documentsCache[idx] = cached;
  } else {
    documentsCache.push(cached);
  }
}

function readDocumentFullText(doc: CachedDoc): string {
  if (doc.structured) {
    return doc.structured.exercises
      .map((ex) => `## Exercice ${ex.numero} — ${ex.titre || ''}\n\n${ex.content}`)
      .join('\n\n');
  }
  try {
    const isPdf = doc.name.toLowerCase().endsWith('.pdf');
    const target = isPdf ? `${doc.absolutePath}.extracted.txt` : doc.absolutePath;
    if (fs.existsSync(target)) {
      const raw = fs.readFileSync(target, 'utf-8');
      // Certaines transcriptions placent le bloc visuel avant la fin de l'énoncé :
      // on rétablit l'ordre ici, pour que TOUS les appelants (scoring, découpage,
      // affichage) voient les mêmes pages.
      const markerAt = raw.indexOf(SCIENTIFIC_VISION_MARKER);
      if (markerAt === -1) return raw;
      const fixed = reorderVisionTrailingPages(raw.slice(0, markerAt), raw.slice(markerAt));
      return `${fixed.bodyOnly}\n${fixed.visionContent}`;
    }
  } catch (err) {
    console.warn(`[RAG] Lecture complète impossible pour ${doc.name}:`, err);
  }
  return doc.sections.map((s) => s.raw).join('\n\n');
}

/**
 * Texte intégral d'un document officiel (visuels réordonnancés, exercices structurés
 * concaténés) : c'est la source de vérité pour le hash et la génération des insights.
 */
export async function getInsightTextForDiscoveredFile(file: DiscoveredFile): Promise<string> {
  if (file.structured) {
    return readDocumentFullText(buildStructuredCachedDoc(file));
  }
  const isPdf = file.name.toLowerCase().endsWith('.pdf');
  let content = '';
  if (isPdf) {
    content = await getFreshExtractedPdfText(file.absolutePath, `${file.absolutePath}.extracted.txt`);
  } else {
    content = fs.readFileSync(file.absolutePath, 'utf-8');
  }
  if (!content || !content.trim()) return '';
  return readDocumentFullText(buildCachedDoc(file, content));
}

export async function getDocumentInsightText(
  relativePath: string
): Promise<{ file: DiscoveredFile; text: string } | null> {
  const target = String(relativePath || '').replace(/\\/g, '/').replace(/^docs\/programme\//, '').replace(/^\/+/, '');
  const files = discoverProgrammeFiles(DOCS_DIR);
  const file = files.find((f) => f.relativePath.replace(/\\/g, '/') === target || f.name === relativePath);
  if (!file) return null;
  return { file, text: await getInsightTextForDiscoveredFile(file) };
}

/**
 * Rafraîchit l'index RAG en mémoire à partir du stockage local (docs/programme/PC et docs/programme/SM).
 * Extrait le texte brut des PDFs manquants avec mise en cache .extracted.txt.
 * Note : le décodage visuel Gemini est assuré en tâche de fond cadencée via startBackgroundOfficialSync()
 * afin d'éviter les dépassements de délai HTTP (502/503) et les quotas (429).
 */
export async function refreshDocumentsCache(force: boolean = false, _apiKey?: string) {
  if (inflightRefresh && !force) {
    return inflightRefresh;
  }

  const now = Date.now();
  if (!force && now - lastCacheRefreshTime < 4000 && documentsCache.length > 0) {
    return getLocalRagStatus();
  }

  const runRefresh = async () => {
    try {
      if (!fs.existsSync(DOCS_DIR)) return getLocalRagStatus();

      const discovered = discoverProgrammeFiles(DOCS_DIR);
      const updatedCache: CachedDoc[] = [];

      for (const file of discovered) {
        if (file.structured) {
          const existingStructured = documentsCache.find(
            (d) => d.relativePath === file.relativePath && d.mtime === file.mtime
          );
          updatedCache.push(existingStructured || buildStructuredCachedDoc(file));
          continue;
        }

        const isPdf = file.name.toLowerCase().endsWith('.pdf');

        const existing = documentsCache.find(
          (d) => d.relativePath === file.relativePath && d.mtime === file.mtime
        );

        // Réutiliser le cache mémoire tant que le fichier et son sidecar n'ont pas changé
        const sidecarFresh = isPdf ? isExtractedTextFresh(file.absolutePath, `${file.absolutePath}.extracted.txt`) : true;
        if (existing && (!isPdf || sidecarFresh)) {
          updatedCache.push(existing);
          continue;
        }

        let content = '';
        if (isPdf) {
          const sidecarPath = `${file.absolutePath}.extracted.txt`;
          content = await getFreshExtractedPdfText(file.absolutePath, sidecarPath);
          // Libérer la boucle événementielle entre chaque PDF pour prévenir les timeouts HTTP 502/503
          await sleep(5);
        } else {
          content = fs.readFileSync(file.absolutePath, 'utf-8');
        }

        if (content) {
          updatedCache.push(buildCachedDoc(file, content));
        }
      }

      documentsCache = updatedCache;
      lastCacheRefreshTime = Date.now();
    } catch (err) {
      console.warn('Erreur rafraîchissement cache RAG local:', err);
    }

    return getLocalRagStatus();
  };

  inflightRefresh = runRefresh().finally(() => {
    inflightRefresh = null;
  });
  return inflightRefresh;
}

/**
 * Recherche contextuelle dans les documents officiels avec ÉTANCHÉITÉ TOTALE entre PC et SM.
 * Aucune fuite d'exercice SM vers PC (ex: pas d'oscillations forcées/impédance Z chez PC).
 * Aucune fuite de document PC vers SM (ex: modulation AM n'apparaît pas chez SM).
 */
export async function searchLocalDocuments(query: string, branch: string = 'PC'): Promise<string> {
  const { contextText } = await searchLocalDocumentsDetailed(query, branch);
  return contextText;
}

/**
 * Recherche contextuelle enrichie : retourne le texte RAG ET la référence PDF officielle
 * (nom de fichier + numéros de pages exactes) pour affichage visuel direct dans le chat.
 */
function extractExamMetaFromFilename(fileName: string): { year: number | null; session: 'SN' | 'SR' | null } {
  const lower = fileName.toLowerCase();
  const yMatch = lower.match(/(20[012]\d)/);
  const year = yMatch ? parseInt(yMatch[1], 10) : null;
  let session: 'SN' | 'SR' | null = null;
  if (/(?:^|[_\-\s])sn(?:\d|[_\-\s.]|$)|normale/.test(lower)) session = 'SN';
  else if (/(?:^|[_\-\s])sr(?:\d|[_\-\s.]|$)|rattrapage/.test(lower)) session = 'SR';
  return { year, session };
}

export type SlashCommandType =
  | 'cours'
  | 'examen'
  | 'exercice'
  | 'cadre'
  | 'courbe'
  | 'schema'
  | 'mindmap'
  | 'piege'
  | 'aide';

export interface ParsedSlashCommand {
  command: SlashCommandType;
  arg: string;
  effectivePrompt: string;
}

function stripWrappingQuotes(value: string): string {
  const t = value.trim();
  if (
    (t.startsWith("'") && t.endsWith("'") && t.length >= 2) ||
    (t.startsWith('"') && t.endsWith('"') && t.length >= 2)
  ) {
    return t.slice(1, -1).trim();
  }
  return t;
}

const SLASH_COMMAND_ALIASES: { prefix: string; command: SlashCommandType }[] = [
  { prefix: '/affiche le cours', command: 'cours' },
  { prefix: '/afficher cours', command: 'cours' },
  { prefix: '/affiche cours', command: 'cours' },
  { prefix: '/affiche examen', command: 'examen' },
  { prefix: '/affiche sujet', command: 'examen' },
  { prefix: '/affiche exercice', command: 'exercice' },
  { prefix: '/affiche courbe', command: 'courbe' },
  { prefix: '/affiche schema', command: 'schema' },
  { prefix: '/commandes', command: 'aide' },
  { prefix: '/mindmap', command: 'mindmap' },
  { prefix: '/exercice', command: 'exercice' },
  { prefix: '/reference', command: 'cadre' },
  { prefix: '/examen', command: 'examen' },
  { prefix: '/annale', command: 'examen' },
  { prefix: '/courbe', command: 'courbe' },
  { prefix: '/schema', command: 'schema' },
  { prefix: '/tracer', command: 'courbe' },
  { prefix: '/cours', command: 'cours' },
  { prefix: '/serie', command: 'exercice' },
  { prefix: '/cadre', command: 'cadre' },
  { prefix: '/carte', command: 'mindmap' },
  { prefix: '/piege', command: 'piege' },
  { prefix: '/trap', command: 'piege' },
  { prefix: '/aide', command: 'aide' },
  { prefix: '/help', command: 'aide' },
];

export function hasExplicitSolveIntent(text: string): boolean {
  const q = (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return /\b(resoudre|resous|resouds|solution|corrige|corriger|corriges|correction|reponse|reponses|reponds|repondre|traite|traiter|calculer|calcule|etablir|etablis|deduire|determiner|determine|demontrer|demontre|fais\s+l['’]exercice)\b/i.test(
    q
  );
}

export function parseSlashCommand(rawText: string): ParsedSlashCommand | null {
  const trimmed = (rawText || '').trim();
  if (!trimmed.startsWith('/')) return null;

  const norm = trimmed
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  for (const entry of SLASH_COMMAND_ALIASES) {
    if (norm === entry.prefix || norm.startsWith(`${entry.prefix} `)) {
      const arg = stripWrappingQuotes(trimmed.slice(entry.prefix.length));
      let effectivePrompt = arg || trimmed;
      switch (entry.command) {
        case 'cours':
          effectivePrompt = arg
            ? `Affiche le cours officiel "${arg}" et explique ses notions clés, définitions et formules essentielles.`
            : `Explique les notions clés du cours officiel du programme.`;
          break;
        case 'examen': {
          const wantsSolve = hasExplicitSolveIntent(arg);
          effectivePrompt = arg
            ? wantsSolve
              ? `Affiche et corrige méthodiquement l'exercice ou le sujet d'examen national demandé : ${arg}.`
              : `Affiche le sujet d'examen national officiel : ${arg}. Présente l'énoncé et liste brièvement les exercices disponibles, SANS donner aucune solution, réponse numérique ni correction tant que l'élève ne le demande pas.`
            : `Affiche un sujet officiel de l'Examen National du Baccalauréat sans donner la solution d'emblée.`;
          break;
        }
        case 'exercice': {
          const wantsSolve = hasExplicitSolveIntent(arg);
          effectivePrompt = arg
            ? wantsSolve
              ? `Affiche et résous l'exercice ou la série officielle demandé(e) : ${arg}.`
              : `Affiche la série d'exercices officielle sur : ${arg}. Présente brièvement la série et la liste des exercices qu'elle contient, SANS donner aucune solution ni correction tant que l'élève ne le demande pas.`
            : `Propose une série ou un exercice officiel du programme sans donner la solution d'emblée.`;
          break;
        }
        case 'cadre':
          effectivePrompt = arg
            ? `Quelles sont les exigences exactes du Cadre de Référence officiel concernant : ${arg} ?`
            : `Présente les points clés du Cadre de Référence officiel du programme.`;
          break;
        case 'courbe':
          effectivePrompt = arg
            ? `Trace la courbe interactive (\`\`\`curve) pour : ${arg}, et explique son exploitation le jour du Bac.`
            : `Trace une courbe caractéristique du programme en \`\`\`curve et explique son exploitation.`;
          break;
        case 'schema':
          effectivePrompt = arg
            ? `Dessine un schéma clair (\`\`\`svg) pour : ${arg}, avec ses annotations et explications.`
            : `Dessine un schéma physique du programme en \`\`\`svg.`;
          break;
        case 'mindmap':
          effectivePrompt = arg
            ? `Génère une carte mentale (\`\`\`mindmap) complète pour réviser : ${arg}.`
            : `Génère une carte mentale de révision (\`\`\`mindmap).`;
          break;
        case 'piege':
          effectivePrompt = arg
            ? `Pose-moi un piège classique de l'Examen National sur : ${arg}.`
            : `Pose-moi un piège classique de l'Examen National.`;
          break;
        case 'aide':
          effectivePrompt = 'Liste les commandes rapides disponibles dans Si Driss.';
          break;
      }

      return { command: entry.command, arg, effectivePrompt };
    }
  }

  return null;
}

export interface SearchLocalDocumentsOptions {
  hasUserAttachments?: boolean;
  explicitExamRequested?: boolean;
  explicitOfficialRequested?: boolean;
  latestUserText?: string;
  forcedCommand?: SlashCommandType;
  commandArg?: string;
  /**
   * Force le mode vectoriel pour cet appel : false = mots-clés uniquement,
   * true = tente le vectoriel (si config + index disponibles), undefined = auto.
   */
  useVector?: boolean;
  /**
   * Niveau de contexte pour les documents officiels :
   * - 'full' (défaut) : extraits complets actuels ;
   * - 'summary' : utilise les insights précalculés (résumé dense, points clés,
   *   pièges du barème) quand ils existent et sont frais, sinon repli 'full'.
   */
  contextLevel?: 'full' | 'summary';
}

const COURSE_STOP_WORDS = new Set([
  'le', 'la', 'les', 'l', 'du', 'de', 'des', 'd', 'un', 'une', 'sur', 'en', 'et', 'ou',
  'a', 'au', 'aux', 'pour', 'avec', 'dans', 'par', 'cours', 'officiel', 'officielle',
  'officiels', 'officielles', 'affiche', 'afficher', 'montre', 'montrer', 'moi', 'ouvre',
  'ouvrir', 'voir', 'consulter', 'donne', 'donner', 'explique', 'expliquer', 'analyse',
  'analyser', 'notions', 'cles', 'resume', 'document', 'pdf', 'filiere', 'pc', 'sm',
  'si', 'driss', 'veux', 'voudrais', 'je', 'me', 'te', 'stp', 'svp', 'manuel',
  'polycopie', 'fiche', 'chapitre', 'lecon', 'lecons', 'svt', 'biof', 'www', 'ma',
]);

function normalizeCourseText(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokenMatchesText(token: string, normText: string): boolean {
  if (!token || !normText) return false;
  if (normText.includes(token)) return true;
  if (token.length >= 5 && token.endsWith('s') && normText.includes(token.slice(0, -1))) {
    return true;
  }
  return false;
}

function parseCourseQuery(query: string): {
  isCourseQuery: boolean;
  tokens: string[];
  wantsManuscript: boolean;
  wantsManual: boolean;
  topic: ExamTopic | null;
} {
  const q = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const hasCourseKeyword =
    /\b(cours|lecon|lecons|polycopie|polycop|manuel|fiche\s+de\s+cours|resume\s+du\s+cours)\b/i.test(q);
  const hasNamedCourseIntent =
    /\b(manuscrit|onde\s*[12]|cours\s+de\s+soir|noyaux[\s-]+masse|decroissance\s+radioactive)\b/i.test(q) &&
    /\b(affiche|afficher|montre|montrer|ouvre|ouvrir|voir|consulter|cours|document|analyse|explique|donne|veux)\b/i.test(q);

  const isCourseQuery = hasCourseKeyword || hasNamedCourseIntent;
  const wantsManuscript = /\b(manuscrit|ecrit\s+a\s+la\s+main)\b/i.test(q);
  const wantsManual = /\b(soir|semestre|manuel|complet)\b/i.test(q);
  const topic = parseExamQuery(query).topic;

  const rawTokens = normalizeCourseText(query).split(/\s+/);
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const tok of rawTokens) {
    if (!tok || COURSE_STOP_WORDS.has(tok)) continue;
    if (tok.length < 2 && tok !== '1' && tok !== '2') continue;
    if (!seen.has(tok)) {
      seen.add(tok);
      tokens.push(tok);
    }
  }

  return { isCourseQuery, tokens, wantsManuscript, wantsManual, topic };
}

interface PdfPageSlice {
  page: number;
  text: string;
  normText: string;
  topNormText: string;
}
function splitPdfIntoPages(bodyOnly: string): { pages: PdfPageSlice[]; totalPages: number } {
  return splitPdfIntoPagesCore(bodyOnly, normalizeCourseText);
}

export function isScannedPdfContent(bodyOnly: string, totalPages: number): boolean {
  const cleanText = bodyOnly.replace(/^--\s*\d+\s+of\s+\d+\s*--$/gm, '').trim();
  const cleanTextLen = cleanText.length;
  if (cleanTextLen < 150) return true;
  if (totalPages <= 1) return false;

  const avgCharsPerPage = cleanTextLen / totalPages;
  if (avgCharsPerPage < 50) return true;

  // Un PDF dont la couche texte ne contient presque que des chiffres et des
  // symboles (cas des scans dont la police arabe n'a pas de mapping Unicode)
  // est inexploitable pour le RAG : on le considère comme scanné pour déclencher
  // l'OCR. Seuil très bas (120) car un document textuel normal dépasse largement
  // 600 lettres utiles par page ; sans cela, un scan comme SR2011 (67 lettres/p)
  // passait au travers.
  const letterChars = (cleanText.match(/\p{L}/gu) || []).length;
  const avgLettersPerPage = letterChars / totalPages;
  return avgLettersPerPage < 120;
}

/**
 * Reconstruit le corps effectivement indexé par le RAG.
 *
 * Certaines transcriptions placent des pages complètes à l'intérieur du bloc
 * « TRANSCRIPTION VISUELLE » ; `reorderVisionTrailingPages` les récupère et les
 * remet dans le corps principal. Toute mesure de lisibilité doit porter sur ce
 * contenu reconstruit, sinon un document correctement transcrit (cadre de
 * référence, examen scanné OCRisé) est pris à tort pour un scan vide.
 */
function buildEffectiveBody(rawText: string): string {
  if (!rawText) return '';
  const markerIdx = rawText.indexOf(SCIENTIFIC_VISION_MARKER);
  if (markerIdx === -1) return rawText;
  return reorderVisionTrailingPages(rawText.slice(0, markerIdx), rawText.slice(markerIdx)).bodyOnly;
}

/**
 * Vérifie si un texte extrait de PDF contient un véritable énoncé lisible
 * (et non uniquement des marqueurs de pages vides "-- 1 of N --").
 */
export function hasReadablePdfText(rawText: string): boolean {
  if (!rawText) return false;
  const bodyOnly = buildEffectiveBody(rawText);
  const { totalPages } = splitPdfIntoPages(bodyOnly);
  return !isScannedPdfContent(bodyOnly, totalPages);
}

/**
 * Résout de manière sécurisée le chemin absolu d'un document officiel dans DOCS_DIR.
 */
export function resolveOfficialPdfPath(relativePath: string): string | null {
  if (!relativePath) return null;
  const root = path.resolve(DOCS_DIR);
  const resolved = path.resolve(root, relativePath);
  const rootWithSep = root.endsWith(path.sep) ? root : root + path.sep;
  if (!resolved.startsWith(rootWithSep)) return null;
  if (!fs.existsSync(resolved)) return null;
  return resolved;
}

/**
 * Rend une sélection de pages d'un PDF scanné en images PNG (sans outil externe)
 * pour les modèles multimodaux (OpenAI / Anthropic / OpenRouter) ou en secours.
 */
export async function renderPdfPagesAsPngAttachments(
  pdfSource: string | Buffer,
  pageNumbers?: number[],
  maxPages: number = 6
): Promise<{ name: string; type: 'image'; mimeType: 'image/png'; data: string }[]> {
  let parser: PDFParse | null = null;
  try {
    const buf = typeof pdfSource === 'string' ? fs.readFileSync(pdfSource) : pdfSource;
    const baseName = typeof pdfSource === 'string' ? path.basename(pdfSource) : 'document.pdf';
    parser = new PDFParse({ data: buf });
    const partial =
      pageNumbers && pageNumbers.length > 0
        ? Array.from(new Set(pageNumbers.filter((p) => Number.isInteger(p) && p >= 1))).slice(0, maxPages)
        : undefined;
    const shot = await parser.getScreenshot({
      ...(partial && partial.length > 0 ? { partial } : { first: maxPages }),
      scale: 1.35,
      imageDataUrl: true,
      imageBuffer: false,
    });
    const out: { name: string; type: 'image'; mimeType: 'image/png'; data: string }[] = [];
    for (const p of (shot?.pages || []).slice(0, maxPages)) {
      if (p?.dataUrl) {
        out.push({
          name: `${baseName} (p.${p.pageNumber})`,
          type: 'image',
          mimeType: 'image/png',
          data: p.dataUrl,
        });
      }
    }
    return out;
  } catch (err: any) {
    console.warn('[RAG] Échec rendu PNG des pages PDF:', err?.message || err);
    return [];
  } finally {
    if (parser) {
      try {
        await parser.destroy();
      } catch {}
    }
  }
}

function buildCourseExcerptAndPages(
  fullContent: string,
  docName: string,
  tokens: string[],
  topic: ExamTopic | null
): {
  pages: number[];
  totalPages: number;
  excerpt: string;
  visualText: string;
  isScannedPdf: boolean;
  bodyScore: number;
} {
  const markerIdx = fullContent.indexOf(SCIENTIFIC_VISION_MARKER);
  const rawBodyOnly = markerIdx !== -1 ? fullContent.slice(0, markerIdx) : fullContent;
  const visualPart = markerIdx !== -1 ? fullContent.slice(markerIdx) : '';
  // Le modèle insère parfois le bloc visuel avant la fin de l'énoncé et poursuit
  // les pages suivantes à l'intérieur : on les récupère, sinon 18 % du corpus
  // (les exercices de physique) reste invisible pour l'index.
  const reordered = reorderVisionTrailingPages(rawBodyOnly, visualPart);
  const bodyOnly = reordered.bodyOnly;
  const visionContent = reordered.visionContent;
  const { pages: pdfPages, totalPages } = splitPdfIntoPages(bodyOnly);
  const isScannedPdf = isScannedPdfContent(bodyOnly, totalPages);

  if (isScannedPdf) {
    return {
      pages: [1],
      totalPages,
      excerpt: bodyOnly.slice(0, 1500).trim(),
      visualText: visionContent.slice(0, MAX_VISION_TEXT_CHARS).trim(),
      isScannedPdf: true,
      bodyScore: 0,
    };
  }

  const normFileName = normalizeCourseText(path.basename(docName, path.extname(docName)));
  const subtopicTokens = tokens.filter((t) => !tokenMatchesText(t, normFileName));
  const scoringTokens = subtopicTokens.length > 0 ? subtopicTokens : tokens;

  let bestPage = 1;
  let bestPageScore = 0;

  for (const p of pdfPages) {
    let score = 0;
    for (const tok of scoringTokens) {
      if (tokenMatchesText(tok, p.normText)) {
        score += 10;
      }
      if (tokenMatchesText(tok, p.topNormText)) {
        score += 18;
      }
    }
    if (topic && TOPIC_VISION_PATTERNS[topic]?.some((re) => re.test(p.text))) {
      score += 6;
    }

    // Favoriser les pages de début de cours/résumé par rapport aux pages d'exercices dans les manuels
    if (/\b(niveaux|resume|cours)\b/.test(p.topNormText) && score > 0) {
      score += 15;
    }
    if (/\bexercice\s*\d*/.test(p.topNormText) && score > 0) {
      score -= 12;
    }

    // Réduire fortement le poids des pages de sommaire (dotted lines) sur les gros manuels
    const isTocPage =
      p.page <= 3 && (/\bsommaire\b|table\s+des\s+matieres/i.test(p.normText) || /\.{5,}/.test(p.text));
    if (isTocPage) {
      score = score * 0.05;
    }

    if (score > bestPageScore) {
      bestPageScore = score;
      bestPage = p.page;
    }
  }

  // Pour un cours dédié court (<= 15 pages) demandé globalement sans sous-sujet précis, ouvrir à la page 1
  const startPage =
    totalPages <= 8 || (totalPages <= 15 && subtopicTokens.length === 0)
      ? 1
      : bestPageScore > 0
      ? bestPage
      : 1;

  const targetPages: number[] = [];
  for (let p = startPage; p <= Math.min(totalPages, startPage + 3); p++) {
    targetPages.push(p);
  }

  const selectedSlices = pdfPages
    .filter((p) => p.page >= startPage && p.page <= startPage + 3)
    .map((p) => `[Page ${p.page}/${totalPages}]\n${p.text}`);

  const excerpt = (selectedSlices.length > 0 ? selectedSlices.join('\n\n') : bodyOnly).slice(0, 9000).trim();

  return {
    pages: targetPages.length > 0 ? targetPages : [1],
    totalPages,
    excerpt,
    visualText: visionContent.slice(0, MAX_VISION_TEXT_CHARS).trim(),
    isScannedPdf: false,
    bodyScore: bestPageScore,
  };
}

function buildStructuredSeriesResponse(
  doc: CachedDoc,
  branchUpper: 'PC' | 'SM',
  exerciseNumber: number | null,
  topic: ExamTopic | null,
  exerciseNumbers: number[] = []
): { contextText: string; officialSource: OfficialSourceRef; isScannedPdf: boolean } | null {
  const structured = doc.structured;
  if (!structured || structured.exercises.length === 0) return null;
  const manifest = structured.manifest;
  const totalPages = manifest.pages || 1;

  const requested =
    exerciseNumbers.length > 0 ? exerciseNumbers : exerciseNumber ? [exerciseNumber] : [];
  let selected: typeof structured.exercises = [];

  if (requested.length > 0) {
    selected = requested
      .map((numero) => structured.exercises.find((ex) => ex.numero === numero))
      .filter((ex): ex is (typeof structured.exercises)[number] => Boolean(ex));
  }

  if (selected.length === 0 && structured.exercises.length === 1) {
    selected = [structured.exercises[0]];
  }

  const baseSource: OfficialSourceRef = {
    name: doc.name,
    relativePath: doc.relativePath,
    branch: doc.branch,
    category: 'series',
    topic,
    pages: [1],
    totalPages,
    isPdf: doc.name.toLowerCase().endsWith('.pdf'),
  };

  if (selected.length === 0) {
    const list = structured.exercises
      .map((ex) => `- ${officialExerciseLabel(ex)} : ${exerciseDisplayTitle(ex) || 'sans titre'}`)
      .join('\n');
    const contextText =
      `[Cadre Officiel 2BAC ${branchUpper} - Série d'Exercices Officielle]\n` +
      `Document officiel : ${doc.name} | ${manifest.titre || 'Série'} | ${structured.exercises.length} exercices\n` +
      `\n--- SOMMAIRE DE LA SÉRIE ---\n${list}\n\n` +
      `Demande à l'élève quel exercice il souhaite traiter (ou précise « exercice N »). ` +
      `Ne donne aucune solution ni correction d'emblée.\n`;
    return { contextText, officialSource: baseSource, isScannedPdf: false };
  }

  const pages = [...new Set(selected.flatMap((ex) => ex.pages || []))].sort((a, b) => a - b);
  const source: OfficialSourceRef = { ...baseSource, pages: pages.length ? pages : [1] };
  const labels = selected.map((ex) => officialExerciseLabel(ex));
  const documentWhole = manifest.mode === 'single' || structured.exercises.length === 1;
  const documentLabel = documentWhole
    ? `${exerciseDisplayTitle(selected[0]) || manifest.titre || 'Série'}`
    : labels.length === 1
    ? labels[0]
    : `Exercices ${labels.map((label) => label.replace(/^Exercice\s+/i, '')).join(', ')}`;
  const sectionTitle = documentWhole
    ? '--- CONTENU DE LA SÉRIE ---'
    : labels.length === 1
    ? `--- ${labels[0].toUpperCase()} ---`
    : '--- ÉNONCÉS DES EXERCICES DEMANDÉS ---';
  const body = selected
    .map((ex, index) => {
      const title = exerciseDisplayTitle(ex);
      return (
        `--- ${labels[index].toUpperCase()}${title ? ` — ${title}` : ''} ---\n` +
        clampContextText(ex.content.trim(), MAX_GENERIC_BODY_CHARS)
      );
    })
    .join('\n\n');
  const truncated = selected.some((ex) => isContextTextTruncated(ex.content.trim(), MAX_GENERIC_BODY_CHARS));
  const missing = requested.filter((numero) => !selected.some((ex) => ex.numero === numero));

  const contextText =
    `[Cadre Officiel 2BAC ${branchUpper} - Série d'Exercices Officielle]\n` +
    `Document officiel : ${doc.name} | ${documentLabel} | ` +
    `Page(s) PDF ciblée(s) : ${source.pages.join(', ')}/${totalPages}\n` +
    (topic ? `Discipline / Thème : ${topic.toUpperCase()}\n` : '') +
    (missing.length > 0
      ? `[Attention : exercice(s) ${missing.join(', ')} non trouvé(s). ` +
        `Exercices disponibles : ${structured.exercises.map((ex) => ex.numero).join(', ')}.]\n`
      : '') +
    `\n${sectionTitle}\n${body}\n` +
    (truncated ? `\n[Extrait tronqué — consulter les pages PDF pour la suite.]\n` : '');

  return { contextText, officialSource: source, isScannedPdf: false };
}

function buildCorrigeResponse(
  doc: CachedDoc,
  branchUpper: 'PC' | 'SM',
  topic: ExamTopic | null = null
): { contextText: string; officialSource: OfficialSourceRef; isScannedPdf: boolean } {
  const content = clampContextText(readDocumentFullText(doc).trim(), 24000);
  const officialSource: OfficialSourceRef = {
    name: doc.name,
    relativePath: doc.relativePath,
    branch: doc.branch,
    category: 'corriges',
    topic,
    pages: [1],
    totalPages: 1,
    isPdf: doc.name.toLowerCase().endsWith('.pdf'),
    ...(isAdaptedCorrigeDoc(doc) ? { adapte: true } : {}),
  };
  const contextText =
    `[CORRIGÉ / SOLUTION OFFICIELLE - 2BAC ${branchUpper}]\n` +
    `Document : ${doc.name}\n` +
    (topic ? `Thème : ${topic.toUpperCase()}\n` : '') +
    `\n--- SOLUTION DÉTAILLÉE ---\n${content}\n`;
  return { contextText, officialSource, isScannedPdf: false };
}

function buildOfficialCourseResponse(
  doc: CachedDoc,
  branchUpper: 'PC' | 'SM',
  tokens: string[],
  topic: ExamTopic | null,
  exerciseNumber: number | null = null,
  userQuery = '',
  exerciseNumbers: number[] = []
): { contextText: string; officialSource: OfficialSourceRef; isScannedPdf: boolean } {
  if (doc.structured && doc.category === 'series') {
    const structuredResponse = buildStructuredSeriesResponse(
      doc,
      branchUpper,
      exerciseNumber,
      topic,
      exerciseNumbers
    );
    if (structuredResponse) return structuredResponse;
  }

  const fullContent = readDocumentFullText(doc);
  const markerIdx = fullContent.indexOf(SCIENTIFIC_VISION_MARKER);
  const bodyOnly = markerIdx !== -1 ? fullContent.slice(0, markerIdx) : fullContent;

  // Si un numéro d'exercice précis est demandé sur une série (ex: "résoudre l'exercice 2 de cette série")
  if (doc.category === 'series' && exerciseNumber) {
    const { exerciseText, visualText, rawStart, rawEnd, matchedSection } = extractExamExercise(
      fullContent,
      null,
      exerciseNumber
    );
    if (matchedSection && exerciseText) {
      const { pages, totalPages } = computeExamPageRange(bodyOnly, rawStart, rawEnd, true, null, userQuery);
      const isScannedPdf = isScannedPdfContent(bodyOnly, totalPages);
      const officialSource: OfficialSourceRef = {
        name: doc.name,
        relativePath: doc.relativePath,
        branch: doc.branch,
        category: doc.category,
        topic,
        pages,
        totalPages,
        isPdf: doc.name.toLowerCase().endsWith('.pdf'),
      };
      const contextText =
        `[Cadre Officiel 2BAC ${branchUpper} - Série d'Exercices Officielle]\n` +
        `Document officiel : ${doc.name} | Exercice ${exerciseNumber} | Page(s) PDF ciblée(s) : ${pages.join(', ')}/${totalPages}\n\n` +
        `--- ÉNONCÉ DE L'EXERCICE ${exerciseNumber} ---\n${exerciseText}\n\n` +
        (visualText ? `--- DONNÉES VISUELLES & SCHÉMAS DÉCODÉS ---\n${visualText}\n` : '');
      return { contextText, officialSource, isScannedPdf };
    }
  }

  const { pages, totalPages, excerpt, visualText, isScannedPdf } = buildCourseExcerptAndPages(
    fullContent,
    doc.name,
    tokens,
    topic
  );

  const officialSource: OfficialSourceRef = {
    name: doc.name,
    relativePath: doc.relativePath,
    branch: doc.branch,
    category: doc.category,
    topic,
    pages,
    totalPages,
    isPdf: doc.name.toLowerCase().endsWith('.pdf'),
  };

  const scannedNotice = isScannedPdf
    ? '\n[IMPORTANT — PDF MANUSCRIT / SCANNÉ SANS OCR : Ce document officiel ne contient pas de texte extractible ; ses pages officielles sont directement affichées visuellement à l’élève dans la visionneuse PDF au-dessus de ta réponse. Ne jamais inventer le contenu absent : invite l’élève à consulter les pages affichées (< / > et Zoom) ou à joindre une capture d’écran d’une page précise.]\n'
    : '';

  const docTypeLabel =
    doc.category === 'series'
      ? "Série d'Exercices Officielle"
      : doc.category === 'cadres'
      ? 'Cadre de Référence Officiel'
      : 'Cours Officiel du Programme';

  const sectionTitle =
    doc.category === 'series'
      ? "--- EXTRAIT DE LA SÉRIE D'EXERCICES ---"
      : '--- EXTRAIT DU COURS OFFICIEL ---';

  const courseHeader =
    `[Cadre Officiel 2BAC ${branchUpper} - ${docTypeLabel}]\n` +
    `Document officiel : ${doc.name} | Page(s) PDF ciblée(s) : ${pages.join(', ')}/${totalPages}\n` +
    (topic ? `Thème détecté : ${topic.toUpperCase()}\n` : '');

  const contextText =
    `${courseHeader}${scannedNotice}\n${sectionTitle}\n${excerpt}\n\n` +
    (visualText ? `--- DONNÉES VISUELLES & SCHÉMAS DÉCODÉS ---\n${visualText}\n` : '');

  return { contextText, officialSource, isScannedPdf };
}

function isAdaptedStructuredDoc(doc: CachedDoc): boolean {
  return isAdaptedDocumentInfo({
    name: doc.name,
    relativePath: doc.relativePath,
    id: doc.structured?.manifest.id,
    titre: doc.structured?.manifest.titre,
    adapte: doc.structured?.manifest.adapte,
  });
}

function isAdaptedCorrigeDoc(doc: CachedDoc): boolean {
  if (isAdaptedDocumentInfo({ name: doc.name, relativePath: doc.relativePath })) return true;
  const head = normalizeIntentText(doc.sections[0]?.raw?.slice(0, 400) || '');
  return /\b(?:adapte|adaptes|adaptee|adaptees|amenage|amenages|amenagee|amenagees)\b/.test(head);
}

function findStructuredExam(
  query: string,
  branchUpper: 'PC' | 'SM',
  parsed: ParsedExamQuery
): CachedDoc | null {
  const q = query.toLowerCase();
  const wantsAdapted = queryRequestsAdaptedExam(query);
  let best: CachedDoc | null = null;
  let bestScore = 0;

  for (const doc of documentsCache) {
    if (!doc.structured || doc.category !== 'examens') continue;
    if (doc.branch !== 'ALL' && doc.branch !== branchUpper) continue;
    const manifest = doc.structured.manifest;
    if (parsed.year && manifest.annee && manifest.annee !== parsed.year) continue;
    if (parsed.session && manifest.session && manifest.session !== parsed.session) continue;

    let score = 10;
    if (q.includes(manifest.id.toLowerCase()) || q.includes(doc.name.toLowerCase())) score += 100;
    if (parsed.year && manifest.annee === parsed.year) score += 20;
    if (parsed.session && manifest.session === parsed.session) score += 10;
    const adapted = isAdaptedStructuredDoc(doc);
    if (wantsAdapted) {
      // Requête « adapté » : privilégier fortement les sujets adaptés
      score += adapted ? 60 : -60;
    } else if (adapted) {
      // Requête standard : ne pas laisser un sujet adapté masquer le sujet officiel classique
      score -= 35;
    }
    if (score > bestScore) {
      bestScore = score;
      best = doc;
    }
  }

  return best;
}

function buildStructuredExamResponse(
  doc: CachedDoc,
  branchUpper: 'PC' | 'SM',
  parsed: ParsedExamQuery
): { contextText: string; officialSource: OfficialSourceRef; isScannedPdf: boolean } | null {
  const structured = doc.structured;
  if (!structured || structured.exercises.length === 0) return null;
  const manifest = structured.manifest;

  const requested =
    parsed.exerciseNumbers.length > 0
      ? parsed.exerciseNumbers
      : parsed.exerciseNumber
      ? [parsed.exerciseNumber]
      : [];

  let selected: typeof structured.exercises = [];

  if (requested.length > 0) {
    selected = requested
      .map((numero) => structured.exercises.find((ex) => ex.numero === numero))
      .filter((ex): ex is (typeof structured.exercises)[number] => Boolean(ex));
  } else if (parsed.topic) {
    const scored = structured.exercises
      .map((ex) => {
        const text = `${ex.titre || ''}\n${ex.content}`;
        const score = TOPIC_VISION_PATTERNS[parsed.topic!].filter((re) => re.test(text)).length;
        return { ex, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);
    selected = scored.map((item) => item.ex);
  }

  // Requête large (« le sujet 2019 ») : fournir tout le sujet, pas seulement
  // l'exercice I, afin que le modèle ne conclue pas que les autres manquent.
  if (selected.length === 0) selected = structured.exercises;

  const missing = requested.filter((numero) => !selected.some((ex) => ex.numero === numero));
  const pages = [...new Set(selected.flatMap((ex) => ex.pages || []))].sort((a, b) => a - b);
  const effectivePages = pages.length ? pages : [1];
  const totalPages = manifest.pages || effectivePages[effectivePages.length - 1] || 1;
  const sessionLabel =
    manifest.session === 'SN'
      ? 'Session Normale'
      : manifest.session === 'SR'
      ? 'Session de Rattrapage'
      : 'Épreuve Officielle';

  const officialSource: OfficialSourceRef = {
    name: doc.name,
    relativePath: doc.relativePath,
    branch: doc.branch,
    category: 'examens',
    year: manifest.annee ?? parsed.year,
    session: manifest.session ?? parsed.session,
    topic: parsed.topic,
    pages: effectivePages,
    totalPages,
    isPdf: doc.name.toLowerCase().endsWith('.pdf'),
    ...(isAdaptedStructuredDoc(doc) ? { adapte: true } : {}),
  };

  const overview =
    `Sommaire du sujet (${structured.exercises.length} exercices) :\n` +
    structured.exercises
      .map(
        (ex) =>
          `- ${officialExerciseLabel(ex)}${
            exerciseDisplayTitle(ex) ? ` — ${exerciseDisplayTitle(ex)}` : ''
          }` +
          (ex.pages?.length ? ` (p. ${ex.pages.join(', ')})` : '')
      )
      .join('\n');

  const requestedLabels = selected.map((ex) => officialExerciseLabel(ex));
  const requestedLabel =
    requestedLabels.length === 1
      ? requestedLabels[0]
      : `Exercices ${requestedLabels.map((label) => label.replace(/^Exercice\s+/i, '')).join(', ')}`;
  const body = selected
    .map((ex) => `--- ${officialExerciseLabel(ex).toUpperCase()} ---\n${ex.content}`)
    .join('\n\n');

  const contextText =
    `[Cadre Officiel 2BAC ${branchUpper} - Épreuve Nationale du Baccalauréat marocain]\n` +
    `Document officiel : ${doc.name} | ${sessionLabel} ${manifest.annee || ''} | ` +
    `${requestedLabel} | Page(s) PDF ciblée(s) : ${effectivePages.join(', ')}/${totalPages}` +
    (isAdaptedStructuredDoc(doc)
      ? ' | SUJET ADAPTÉ (2PC — élèves avec difficultés de santé / aménagements)'
      : '') +
    `\n` +
    (parsed.topic ? `Discipline / Thème : ${parsed.topic.toUpperCase()}\n` : '') +
    (missing.length > 0
      ? `[Attention : exercice(s) ${missing.join(', ')} non trouvé(s) dans ce document. ` +
        `Exercices disponibles : ${structured.exercises.map((ex) => ex.numero).join(', ')}.]\n`
      : '') +
    `\n${overview}\n\n--- ÉNONCÉ(S) OFFICIEL(S) EXTRAIT(S) DU SUJET NATIONAL ---\n${body}\n`;

  return { contextText, officialSource, isScannedPdf: false };
}

function findExplicitOfficialPdfByName(
  query: string,
  branchUpper: 'PC' | 'SM',
  forcedCmd?: SlashCommandType
): CachedDoc | null {
  const qLower = query.toLowerCase();
  const qNorm = normalizeCourseText(query);

  let best: CachedDoc | null = null;
  let bestLen = 0;

  for (const doc of documentsCache) {
    if (doc.branch !== 'ALL' && doc.branch !== branchUpper) continue;
    const isPdfDoc = doc.name.toLowerCase().endsWith('.pdf');
    const isTextDoc = /\.md$/i.test(doc.name) && (doc.category === 'cours' || doc.category === 'series');
    if (!isPdfDoc && !isTextDoc) continue;
    // Protéger les corrigés confidentiels en mode socratique
    if (doc.category === 'corriges') continue;
    if (forcedCmd === 'cours' && doc.category !== 'cours') continue;
    if (forcedCmd === 'examen' && doc.category !== 'examens') continue;
    if (forcedCmd === 'exercice' && doc.category !== 'series' && doc.category !== 'examens') continue;
    if (forcedCmd === 'cadre' && doc.category !== 'cadres') continue;

    const nameLower = doc.name.toLowerCase();
    const normFull = normalizeCourseText(doc.name);
    const stemNorm = normalizeCourseText(path.basename(doc.name, path.extname(doc.name)));

    const exactMatch =
      qLower.includes(nameLower) ||
      (normFull.length >= 6 && qNorm.includes(normFull)) ||
      (stemNorm.length >= 4 && qNorm.includes(stemNorm));
    const quotedStemMatch =
      stemNorm.length >= 4 &&
      (qLower.includes(`"${path.basename(doc.name, path.extname(doc.name)).toLowerCase()}"`) ||
        qNorm.includes(`document ${stemNorm}`));

    if (exactMatch || quotedStemMatch) {
      if (doc.name.length > bestLen) {
        best = doc;
        bestLen = doc.name.length;
      }
    }
  }

  return best;
}

/** Corrigé correspondant à une demande explicite de solution. */
function findCorrigeByTheme(query: string, branchUpper: 'PC' | 'SM'): CachedDoc | null {
  const qNorm = normalizeCourseText(query);
  const wantsAdapted = queryRequestsAdaptedExam(query);
  const tokens = qNorm
    .split(/\s+/)
    .filter(
      (t) =>
        t &&
        !COURSE_STOP_WORDS.has(t) &&
        !/^(?:solution|solutions|corrige|corriges|correction|exercice|exercices|question|reponse)$/.test(t)
    );
  if (tokens.length === 0) return null;

  let best: CachedDoc | null = null;
  let bestScore = 0;
  for (const doc of documentsCache) {
    if (doc.branch !== 'ALL' && doc.branch !== branchUpper) continue;
    if (doc.category !== 'corriges') continue;
    const adaptedCorrige = isAdaptedCorrigeDoc(doc);
    if (wantsAdapted && !adaptedCorrige) continue;
    const hay = `${normalizeCourseText(path.basename(doc.name, path.extname(doc.name)))} ${normalizeCourseText(
      doc.sections[0]?.raw?.slice(0, 600) || ''
    )}`;
    let score = 0;
    for (const token of tokens) {
      if (token.length <= 3 ? hay.split(/\s+/).includes(token) : tokenMatchesText(token, hay)) score += 10;
    }
    if (wantsAdapted) {
      score += adaptedCorrige ? 25 : -25;
    } else if (adaptedCorrige) {
      score -= 10;
    }
    if (score > bestScore) {
      best = doc;
      bestScore = score;
    }
  }
  return bestScore >= 20 ? best : null;
}

/** Sélection d'une série par son identifiant ou son titre (« onde1 », « RC », « contrôle ondes »). */
function findSeriesByTheme(theme: string, branchUpper: 'PC' | 'SM'): CachedDoc | null {
  const qNorm = normalizeCourseText(theme);
  if (!qNorm) return null;
  const tokens = qNorm.split(/\s+/).filter((t) => t && !COURSE_STOP_WORDS.has(t));
  let best: CachedDoc | null = null;
  let bestScore = 0;

  for (const doc of documentsCache) {
    if (doc.branch !== 'ALL' && doc.branch !== branchUpper) continue;
    if (doc.category !== 'series') continue;
    const manifestTitle = doc.structured?.manifest.titre || '';
    const hay = `${normalizeCourseText(path.basename(doc.name, path.extname(doc.name)))} ${normalizeCourseText(
      manifestTitle
    )}`;
    let score = 0;
    if (hay.includes(qNorm)) score += 100;
    const words = hay.split(/\s+/);
    for (const token of tokens) {
      // Les jetons courts (« rc ») ne doivent pas matcher « exercices ».
      if (token.length <= 3 ? words.includes(token) : tokenMatchesText(token, hay)) score += 10;
    }
    if (
      score > bestScore ||
      (score === bestScore && score > 0 && best && doc.name.length < best.name.length)
    ) {
      best = doc;
      bestScore = score;
    }
  }
  return bestScore >= 10 ? best : null;
}

function findBestPdfByCategory(
  category: 'cours' | 'series' | 'cadres',
  branchUpper: 'PC' | 'SM',
  tokens: string[],
  topic: ExamTopic | null,
  options?: { wantsManuscript?: boolean; wantsManual?: boolean }
): { doc: CachedDoc; score: number } | null {
  let bestDoc: CachedDoc | null = null;
  let bestScore = 0;

  for (const doc of documentsCache) {
    if (doc.branch !== 'ALL' && doc.branch !== branchUpper) continue;
    if (doc.category !== category) continue;
    const isPdfDoc = doc.name.toLowerCase().endsWith('.pdf');
    const isTextDoc = /\.md$/i.test(doc.name) && (category === 'cours' || category === 'series');
    if (!isPdfDoc && !isTextDoc) continue;

    const normFileName = normalizeCourseText(path.basename(doc.name, path.extname(doc.name)));
    const fileTokens = normFileName
      .split(/\s+/)
      .filter((t) => t && !COURSE_STOP_WORDS.has(t) && (t.length >= 2 || t === '1' || t === '2'));

    let score = 0;
    let fileMatches = 0;
    for (const tok of tokens) {
      if (tokenMatchesText(tok, normFileName)) {
        score += 32;
        fileMatches++;
      }
    }
    if (fileTokens.length > 0 && fileMatches > 0) {
      score += Math.round((fileMatches / fileTokens.length) * 25);
    }

    if (category === 'cours') {
      const isManuscriptDoc = normFileName.includes('manuscrit');
      if (isManuscriptDoc) {
        score += options?.wantsManuscript ? 45 : -15;
      }
    }

    const fullContent = readDocumentFullText(doc);
    const markerIdx = fullContent.indexOf(SCIENTIFIC_VISION_MARKER);
    const bodyOnly = markerIdx !== -1 ? fullContent.slice(0, markerIdx) : fullContent;
    const { totalPages } = splitPdfIntoPages(bodyOnly);
    const isDedicated = totalPages <= 20;
    const isManualDoc = /soir|semestre|pc1/i.test(normFileName);

    if (isDedicated && fileMatches > 0) {
      score += 30;
    }
    if (isManualDoc && options?.wantsManual) {
      score += 35;
    }

    const { bodyScore } = buildCourseExcerptAndPages(fullContent, doc.name, tokens, topic);
    if (bodyScore > 0) {
      score += Math.min(45, bodyScore);
      if (isDedicated) {
        score += 15;
      }
    }

    if (tokens.length === 0 && category === 'cadres') {
      score += 30;
    }

    if (doc.branch === branchUpper) {
      score += 3;
    }

    if (score > bestScore) {
      bestScore = score;
      bestDoc = doc;
    }
  }

  if (!bestDoc || bestScore < 20) return null;
  return { doc: bestDoc, score: bestScore };
}

function buildVectorChunkHeader(chunk: StoredChunk, branchUpper: 'PC' | 'SM'): string {
  let base: string;
  switch (chunk.category) {
    case 'corriges':
      base = `[CORRIGÉ / SOLUTION OFFICIELLE DU PROFESSEUR - DOCUMENT CONFIDENTIEL DE CONTRÔLE 2BAC ${branchUpper} - ${chunk.docName}]`;
      break;
    case 'series':
      base = `[SÉRIE D'EXERCICES OFFICIELLE 2BAC ${branchUpper} - ${chunk.docName}]`;
      break;
    case 'cours':
      base = `[COURS DU PROGRAMME 2BAC ${branchUpper} - ${chunk.docName}]`;
      break;
    case 'cadres':
    case 'examens':
      base = `[Cadre Officiel 2BAC ${branchUpper} - ${chunk.docName}]`;
      break;
    default:
      base = `[Document Officiel 2BAC ${branchUpper} - ${chunk.docName}]`;
  }
  const details: string[] = [];
  if (chunk.adapte) details.push('SUJET ADAPTÉ (2PC — aménagements santé)');
  if (chunk.exerciseNumber != null) {
    details.push(`Exercice ${chunk.exerciseNumber}${chunk.title ? ` : ${chunk.title}` : ''}`);
  }
  if (chunk.pages.length > 0) {
    details.push(`page(s) ${chunk.pages.join(', ')}`);
  } else if (chunk.page != null) {
    details.push(`page ${chunk.page}`);
  }
  if (chunk.kind === 'figure') details.push('schéma/graphe décodé');
  return details.length > 0 ? `${base}\n[${details.join(' | ')}]` : base;
}

function getTotalPagesForDoc(doc: CachedDoc | undefined, chunk: StoredChunk): number {
  if (doc?.structured?.manifest?.pages) {
    return Math.max(1, doc.structured.manifest.pages);
  }
  const name = doc?.name || chunk.docName;
  if (name.toLowerCase().endsWith('.pdf')) {
    try {
      const text = doc ? readDocumentFullText(doc) : '';
      const markerIdx = text.indexOf(SCIENTIFIC_VISION_MARKER);
      const body = markerIdx !== -1 ? text.slice(0, markerIdx) : text;
      const markers = extractPageMarkers(body);
      if (markers.length > 0) {
        return Math.max(1, ...markers.map((m) => Math.max(m.page, m.total)));
      }
    } catch {}
  }
  return Math.max(1, chunk.page || 1, ...chunk.pages);
}

/**
 * Construit le contexte et la référence PDF officielle à partir des chunks
 * vectoriels : classement hybride (similarité + bonus lexical + thème détecté),
 * déduplication, plafond de caractères, en-têtes identiques au RAG mots-clés.
 */
function buildVectorRagResponse(
  vectorResult: VectorRagSearchResult,
  params: {
    branchUpper: 'PC' | 'SM';
    parsed: ParsedExamQuery;
    expandedKeywords: string[];
  }
): { contextText: string; officialSource?: OfficialSourceRef; isScannedPdf: boolean; vectorRagUsed: true } | null {
  const { branchUpper, parsed, expandedKeywords } = params;
  const { hits, settings } = vectorResult;
  if (!hits || hits.length === 0) return null;

  const scored = hits
    .map((hit) => {
      const textLower = hit.chunk.text.toLowerCase();
      const normText = normalizeSearchText(hit.chunk.text);
      let lexical = 0;
      for (const kw of expandedKeywords) {
        const cleanKw = String(kw || '').trim();
        if (cleanKw.length < 3) continue;
        const normKw = normalizeSearchText(cleanKw) || cleanKw.toLowerCase();
        if (normText.includes(normKw) || textLower.includes(cleanKw.toLowerCase())) lexical++;
      }
      let bonus = 0;
      if (parsed.topic && TOPIC_VISION_PATTERNS[parsed.topic]?.some((re) => re.test(textLower))) {
        bonus += 0.08;
      }
      if (hit.chunk.branch === branchUpper) bonus += 0.01;
      return { hit, hybridScore: hit.score + Math.min(lexical, 6) * 0.02 + bonus };
    })
    .sort((a, b) => b.hybridScore - a.hybridScore || b.hit.score - a.hit.score);

  const selected: typeof scored = [];
  const seenIds = new Set<string>();
  const seenExerciseKeys = new Set<string>();
  let totalChars = 0;

  for (const item of scored) {
    const chunk = item.hit.chunk;
    if (seenIds.has(chunk.id)) continue;
    // Évite d'injecter plusieurs sous-chunks du même exercice (redondant, coûteux).
    const exerciseKey = chunk.exerciseNumber != null
      ? `${chunk.docRelativePath}#ex${chunk.exerciseNumber}`
      : null;
    if (exerciseKey && seenExerciseKeys.has(exerciseKey)) continue;

    const header = buildVectorChunkHeader(chunk, branchUpper);
    const block = `${header}\n${chunk.text}`;
    if (selected.length >= settings.topK) break;
    if (selected.length > 0 && totalChars + block.length > settings.maxContextChars) break;

    seenIds.add(chunk.id);
    if (exerciseKey) seenExerciseKeys.add(exerciseKey);
    selected.push(item);
    totalChars += block.length + 7; // séparateur "\n\n---\n\n"
  }

  if (selected.length === 0) return null;

  const contextText = selected
    .map((item) => `${buildVectorChunkHeader(item.hit.chunk, branchUpper)}\n${item.hit.chunk.text}`)
    .join('\n\n---\n\n');

  const topChunk = selected[0].hit.chunk;
  const topDocPath = topChunk.docRelativePath;
  const doc = documentsCache.find((d) => d.relativePath.replace(/\\/g, '/') === topDocPath);
  const chunksOfTopDoc = selected.filter((s) => s.hit.chunk.docRelativePath === topDocPath);
  const pagesSet = new Set<number>();
  for (const s of chunksOfTopDoc) {
    const chunkPages = s.hit.chunk.pages.length > 0
      ? s.hit.chunk.pages
      : s.hit.chunk.page != null
      ? [s.hit.chunk.page]
      : [];
    for (const p of chunkPages) {
      if (typeof p === 'number' && p >= 1) pagesSet.add(p);
    }
  }
  const pages = [...pagesSet].sort((a, b) => a - b).slice(0, 4);
  const totalPages = getTotalPagesForDoc(doc, topChunk);

  const meta = extractExamMetaFromFilename(doc?.name || topChunk.docName);
  let year: number | null = meta.year;
  let session: 'SN' | 'SR' | null = meta.session;
  if (doc?.structured?.manifest) {
    if (doc.structured.manifest.annee != null) year = doc.structured.manifest.annee;
    if (doc.structured.manifest.session !== undefined) session = doc.structured.manifest.session;
  }
  const docName = doc?.name || topChunk.docName;
  const docRelativePath = doc?.relativePath || topChunk.docRelativePath;
  const isAdapted = Boolean(
    topChunk.adapte ||
      isAdaptedDocumentInfo({
        name: docName,
        relativePath: docRelativePath,
        id: doc?.structured?.manifest.id,
        titre: doc?.structured?.manifest.titre,
        adapte: doc?.structured?.manifest.adapte,
      })
  );
  const officialSource: OfficialSourceRef = {
    name: docName,
    relativePath: docRelativePath,
    branch: doc?.branch || topChunk.branch,
    category: doc?.category || topChunk.category,
    year,
    session,
    topic: parsed.topic,
    pages: pages.length > 0 ? pages : topChunk.page ? [topChunk.page] : [1],
    totalPages,
    isPdf: docName.toLowerCase().endsWith('.pdf'),
    ...(isAdapted ? { adapte: true } : {}),
  };

  return { contextText, officialSource, isScannedPdf: false, vectorRagUsed: true };
}

async function searchLocalDocumentsDetailedCore(
  query: string,
  branch: string = 'PC',
  options?: SearchLocalDocumentsOptions
): Promise<{ contextText: string; officialSource?: OfficialSourceRef; isScannedPdf?: boolean; vectorRagUsed?: boolean }> {
  try {
    await refreshDocumentsCache();
    if (!documentsCache.length) return { contextText: '' };

    const branchUpper = (branch || 'PC').toUpperCase() as 'PC' | 'SM';
    const forcedCmd = options?.forcedCommand;
    const cmdArg = (options?.commandArg || '').trim();

    const intentSource = cmdArg || (options?.latestUserText?.trim() ? options.latestUserText : query);
    const parsedFromLatest = parseExamQuery(intentSource);
    const parsed = parsedFromLatest.isExamQuery ? parsedFromLatest : parseExamQuery(query);
    if (forcedCmd === 'examen' || (forcedCmd === 'exercice' && /\b(20[012]\d|sn|sr|national)\b/i.test(intentSource))) {
      parsed.isExamQuery = true;
    }

    const courseFromLatest = parseCourseQuery(intentSource);
    const courseParsed = courseFromLatest.isCourseQuery ? courseFromLatest : parseCourseQuery(query);
    if (forcedCmd === 'cours') {
      courseParsed.isCourseQuery = true;
    }

    const suppressVisualPdf = Boolean(
      forcedCmd && ['courbe', 'schema', 'mindmap', 'piege', 'aide'].includes(forcedCmd)
    );

    // Si l'élève a joint ses propres documents/exercices ou photos et n'a pas explicitement
    // réclamé l'ouverture d'un sujet ou cours officiel, on priorise son énoncé uploadé.
    const shouldSkipOfficialSource =
      suppressVisualPdf ||
      Boolean(
        options?.hasUserAttachments && !options?.explicitExamRequested && !options?.explicitOfficialRequested
      );

    // 0. ROUTE PRIORITAIRE : SOLUTION / CORRIGÉ EXPLICITEMENT DEMANDÉ
    if (
      !shouldSkipOfficialSource &&
      /(?:solutions?|corrig|correction)/i.test(intentSource || query)
    ) {
      const corrige = findCorrigeByTheme(intentSource || query, branchUpper);
      if (corrige) return buildCorrigeResponse(corrige, branchUpper, parsed.topic);
    }

    // 0. ROUTE PRIORITAIRE : EXAMEN STRUCTURÉ (dossier + examen.json + un .md par exercice)
    if (!shouldSkipOfficialSource && parsed.isExamQuery) {
      const structuredDoc = findStructuredExam(intentSource || query, branchUpper, parsed);
      if (structuredDoc) {
        const structuredResponse = buildStructuredExamResponse(structuredDoc, branchUpper, parsed);
        if (structuredResponse) return structuredResponse;
      }
    }

    // 0.5 ROUTE PRIORITAIRE ABSOLUE : NOM DE DOCUMENT OFFICIEL EXPLICITE (ex: bouton "Interroger" ou nom exact .pdf)
    if (!shouldSkipOfficialSource) {
      const explicitDoc =
        findExplicitOfficialPdfByName(intentSource, branchUpper, forcedCmd) ||
        findExplicitOfficialPdfByName(query, branchUpper, forcedCmd);

      if (explicitDoc) {
        const requestedExNums = parsedFromLatest.exerciseNumbers.length
          ? parsedFromLatest.exerciseNumbers
          : parsed.exerciseNumbers;
        const requestedExNum = requestedExNums[0] ?? null;
        if (explicitDoc.category === 'cours' || explicitDoc.category === 'series') {
          return buildOfficialCourseResponse(
            explicitDoc,
            branchUpper,
            courseParsed.tokens,
            courseParsed.topic || parsed.topic,
            requestedExNum,
            options?.latestUserText || '',
            requestedExNums
          );
        }

        if (explicitDoc.category !== 'examens' || !parsed.isExamQuery) {
          const fullContent = readDocumentFullText(explicitDoc);
          const markerIdx = fullContent.indexOf(SCIENTIFIC_VISION_MARKER);
          const bodyOnly = markerIdx !== -1 ? fullContent.slice(0, markerIdx) : fullContent;
          const { totalPages } = splitPdfIntoPages(bodyOnly);
          const isScannedPdf = isScannedPdfContent(bodyOnly, totalPages);
          const meta = extractExamMetaFromFilename(explicitDoc.name);
          const pages: number[] = [];
          for (let p = 1; p <= Math.min(totalPages, 4); p++) pages.push(p);

          const officialSource: OfficialSourceRef = {
            name: explicitDoc.name,
            relativePath: explicitDoc.relativePath,
            branch: explicitDoc.branch,
            category: explicitDoc.category,
            year: meta.year,
            session: meta.session,
            topic: parsed.topic,
            pages,
            totalPages,
            isPdf: explicitDoc.name.toLowerCase().endsWith('.pdf'),
            ...(isAdaptedDocumentInfo({
              name: explicitDoc.name,
              relativePath: explicitDoc.relativePath,
              id: explicitDoc.structured?.manifest.id,
              titre: explicitDoc.structured?.manifest.titre,
              adapte: explicitDoc.structured?.manifest.adapte,
            })
              ? { adapte: true }
              : {}),
          };

          const contextText =
            `[Cadre Officiel 2BAC ${branchUpper} - Document Officiel : ${explicitDoc.name}]\n` +
            `Page(s) PDF ciblée(s) : ${pages.join(', ')}/${totalPages}\n\n` +
            clampContextText(bodyOnly, MAX_GENERIC_BODY_CHARS).trim();

          return { contextText, officialSource, isScannedPdf };
        }
      }
    }

    // 0.5 COMMANDES SLASH CIBLÉES (/cours, /exercice -> série, /cadre)
    if (!shouldSkipOfficialSource && forcedCmd === 'cours') {
      const matched = findBestPdfByCategory('cours', branchUpper, courseParsed.tokens, courseParsed.topic, {
        wantsManuscript: courseParsed.wantsManuscript,
        wantsManual: courseParsed.wantsManual,
      });
      if (matched) {
        return buildOfficialCourseResponse(
          matched.doc,
          branchUpper,
          courseParsed.tokens,
          courseParsed.topic,
          null,
          options?.latestUserText || ''
        );
      }
    }

    if (!shouldSkipOfficialSource && forcedCmd === 'exercice') {
      const requestedExNums = parsedFromLatest.exerciseNumbers.length
        ? parsedFromLatest.exerciseNumbers
        : parsed.exerciseNumbers;
      const requestedExNum = requestedExNums[0] ?? null;
      const seriesTheme = (cmdArg || intentSource)
        .replace(/\b(?:exercices?|exercise|ex)\s*(?:n[°o]?\s*)?(?:\d{1,2}|[ivx]+)\b/gi, ' ')
        .trim();
      const themedSeries = findSeriesByTheme(seriesTheme, branchUpper);
      const matchedSeries = themedSeries
        ? { doc: themedSeries, score: 100 }
        : findBestPdfByCategory(
            'series',
            branchUpper,
            courseParsed.tokens,
            courseParsed.topic || parsed.topic
          );
      if (matchedSeries && matchedSeries.score >= 25) {
        return buildOfficialCourseResponse(
          matchedSeries.doc,
          branchUpper,
          courseParsed.tokens,
          courseParsed.topic || parsed.topic,
          requestedExNum,
          options?.latestUserText || '',
          requestedExNums
        );
      }
      // Repli vers la route des examens si aucune série dédiée ne correspond
      parsed.isExamQuery = true;
    }

    if (!shouldSkipOfficialSource && forcedCmd === 'cadre') {
      const matchedCadre = findBestPdfByCategory(
        'cadres',
        branchUpper,
        courseParsed.tokens,
        courseParsed.topic || parsed.topic
      );
      if (matchedCadre) {
        return buildOfficialCourseResponse(
          matchedCadre.doc,
          branchUpper,
          courseParsed.tokens,
          courseParsed.topic || parsed.topic
        );
      }
    }

    // 1. ROUTE PRIORITAIRE : EXAMEN NATIONAL DU BACCALAURÉAT
    // Si la requête concerne une épreuve nationale (année, session, ou mot-clé examen/national),
    // on identifie le document officiel cible dans la filière de l'élève (PC ou SM)
    if (parsed.isExamQuery && forcedCmd !== 'cours' && !shouldSkipOfficialSource) {
      let bestDoc: CachedDoc | null = null;
      let bestScore = 0;

      for (const doc of documentsCache) {
        // ÉTANCHÉITÉ STRICTE PC vs SM
        if (doc.branch !== 'ALL' && doc.branch !== branchUpper) {
          continue;
        }
        // Les corrigés ne sont jamais servis comme sujets d'examen.
        if (doc.category === 'corriges') {
          continue;
        }

        const normName = doc.name.toLowerCase();
        const isPdf = normName.endsWith('.pdf');
        const isExamDoc =
          doc.category === 'examens' ||
          (doc.category !== 'cadres' &&
            doc.category !== 'cours' &&
            doc.category !== 'series' &&
            !/cadre[-_ ]?(?:de[-_ ]?)?reference|cours/i.test(normName) &&
            /(?:^|[_\-\s])(20\d\d|sn\d*|sr\d*)/i.test(normName));

        if (!isExamDoc) {
          continue;
        }

        if (parsed.year) {
          // CORRESPONDANCE STRICTE SUR L'ANNÉE : le fichier DOIT contenir l'année demandée
          if (!normName.includes(String(parsed.year))) {
            continue;
          }

          const meta = extractExamMetaFromFilename(doc.name);
          const text = readDocumentFullText(doc);
          const cleanLen = text.replace(/^--\s*\d+\s+of\s+\d+\s*--$/gm, '').trim().length;
          let docScore = 60; // Score de base pour l'année exacte trouvée
          if (parsed.session && meta.session === parsed.session) {
            docScore += 40;
          } else if (!parsed.session && meta.session === 'SN') {
            docScore += 5;
          }
          if (cleanLen >= 300) docScore += 15;
          if (text.includes(SCIENTIFIC_VISION_MARKER)) docScore += 10;
          if (normName.includes(branchUpper.toLowerCase())) docScore += 10;
          if (isPdf) docScore += 5;

          if (docScore > bestScore) {
            bestScore = docScore;
            bestDoc = doc;
          }
        } else if (isPdf) {
          // Aucune année précisée (ex: "affiche un exercice des ondes du national") :
          // EXIGE impérativement un thème ou un numéro d'exercice demandé,
          // ET vérifie qu'il existe réellement dans le sujet national cible !
          if (!parsed.topic && !parsed.exerciseNumber) {
            continue;
          }

          const meta = extractExamMetaFromFilename(doc.name);
          const text = readDocumentFullText(doc);
          const cleanLen = text.replace(/^--\s*\d+\s+of\s+\d+\s*--$/gm, '').trim().length;
          let docScore = 0;
          let matched = false;

          if (parsed.topic && extractExamExercise(text, parsed.topic).matchedSection) {
            docScore += 60;
            matched = true;
          } else if (parsed.exerciseNumber && extractExamExercise(text, null, parsed.exerciseNumber).matchedSection) {
            docScore += 50;
            matched = true;
          }

          if (!matched) {
            continue; // Si le thème demandé n'existe pas dans ce sujet, on ignore ce document
          }

          if (cleanLen >= 300) docScore += 15;
          if (text.includes(SCIENTIFIC_VISION_MARKER)) docScore += 10;
          if (parsed.session && meta.session === parsed.session) docScore += 15;
          else if (!parsed.session && meta.session === 'SN') docScore += 5;
          if (meta.year) {
            docScore += Math.max(0, (meta.year - 2008) * 0.25);
          }

          if (docScore > bestScore) {
            bestScore = docScore;
            bestDoc = doc;
          }
        }
      }

      // Si un document officiel national est identifié avec un score de pertinence suffisant (>= 60)
      if (bestDoc && bestScore >= 60) {
        const fullContent = readDocumentFullText(bestDoc);
        const { exerciseText, visualText, rawStart, rawEnd, matchedSection } = extractExamExercise(
          fullContent,
          parsed.topic,
          parsed.exerciseNumber
        );
        const isPdf = bestDoc.name.toLowerCase().endsWith('.pdf');
        const markerIdx = fullContent.indexOf(SCIENTIFIC_VISION_MARKER);
        const bodyOnly = markerIdx !== -1 ? fullContent.slice(0, markerIdx) : fullContent;
        const { pages, totalPages } = isPdf
          ? computeExamPageRange(bodyOnly, rawStart, rawEnd, matchedSection, parsed.topic, options?.latestUserText || '')
          : { pages: [1], totalPages: 1 };

        const meta = extractExamMetaFromFilename(bestDoc.name);
        const resolvedYear = parsed.year ?? meta.year;
        const resolvedSession = parsed.session ?? meta.session;

        const officialSource: OfficialSourceRef = {
          name: bestDoc.name,
          relativePath: bestDoc.relativePath,
          branch: bestDoc.branch,
          category: bestDoc.category,
          year: resolvedYear,
          session: resolvedSession,
          topic: parsed.topic,
          pages,
          totalPages,
          isPdf,
        };

        const isScannedPdf = isPdf && isScannedPdfContent(bodyOnly, totalPages);

        if (exerciseText || visualText || isPdf) {
          const sessionLabel = resolvedSession === 'SN'
            ? 'Session Normale'
            : resolvedSession === 'SR'
            ? 'Session de Rattrapage'
            : 'Épreuve Officielle';

          const scannedNotice = isScannedPdf
            ? '\n[IMPORTANT — PDF SCANNÉ SANS OCR : Ce fichier officiel ne contient pas de texte extractible ; ses pages officielles sont directement affichées visuellement à l’élève dans la visionneuse PDF au-dessus de ta réponse. Ne jamais inventer l’énoncé ni des valeurs numériques, et n’écris aucun code SVG/LaTeX de remplacement : invite l’élève à consulter la page affichée ou à joindre une capture de la question.]\n'
            : '';

          const examHeader = `[Cadre Officiel 2BAC ${branchUpper} - Épreuve Nationale du Baccalauréat marocain]\n` +
            `Document officiel : ${bestDoc.name} | ${sessionLabel} ${resolvedYear || ''} | Page(s) PDF ciblée(s) : ${pages.join(', ')}/${totalPages}\n` +
            (parsed.topic ? `Discipline / Thème : ${parsed.topic.toUpperCase()}\n` : '');

          const contextText = `${examHeader}${scannedNotice}\n--- ÉNONCÉ OFFICIEL EXTRAIT DU SUJET NATIONAL ---\n${exerciseText}\n\n` +
            (visualText ? `--- DONNÉES VISUELLES & SCHÉMAS DÉCODÉS (TRANSCRIPTION OFFICIELLE SI DRISS) ---\n${visualText}\n` : '');

          return { contextText, officialSource, isScannedPdf };
        }
      }
    }

    // 1.5 ROUTE PRIORITAIRE : COURS OFFICIELS DU PROGRAMME (MÊME AFFICHAGE PDF QUE LES EXAMENS)
    if (courseParsed.isCourseQuery && !shouldSkipOfficialSource) {
      const matchedCourse = findBestPdfByCategory(
        'cours',
        branchUpper,
        courseParsed.tokens,
        courseParsed.topic,
        {
          wantsManuscript: courseParsed.wantsManuscript,
          wantsManual: courseParsed.wantsManual,
        }
      );

      if (matchedCourse && matchedCourse.score >= 25) {
        return buildOfficialCourseResponse(
          matchedCourse.doc,
          branchUpper,
          courseParsed.tokens,
          courseParsed.topic
        );
      }
    }

    // 1.8 ROUTE PRIORITAIRE : SÉRIE D'EXERCICES DEMANDÉE EN LANGAGE NATUREL
    // (« exercice 2 de la série RC », « série ondes exercice 3 »).
    if (
      !shouldSkipOfficialSource &&
      !parsed.isExamQuery &&
      parsed.exerciseNumber &&
      /\b(?:s[ée]ries?|contr[oô]les?|devoirs?)\b/i.test(query)
    ) {
      // Nom de série cité explicitement (« série onde1 ») : priorité au nom,
      // sinon les numéros d'exercices (1, 2…) faussent le score des fichiers.
      const explicitSeries = findExplicitOfficialPdfByName(query, branchUpper, 'exercice');
      const matchedSeries =
        explicitSeries?.category === 'series'
          ? { doc: explicitSeries, score: 100 }
          : findBestPdfByCategory(
              'series',
              branchUpper,
              courseParsed.tokens,
              courseParsed.topic || parsed.topic
            );
      if (matchedSeries) {
        return buildOfficialCourseResponse(
          matchedSeries.doc,
          branchUpper,
          courseParsed.tokens,
          courseParsed.topic || parsed.topic,
          parsed.exerciseNumber,
          options?.latestUserText || '',
          parsed.exerciseNumbers
        );
      }
    }

    // 2. ROUTE GÉNÉRALE : RECHERCHE MULTI-SECTIONS CROISÉE FRANÇAIS / ARABE
    const keywords = query
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2);

    // Expansion bilingue des mots-clés physiques (pour chercher dans les épreuves arabes et les cours BIOF)
    const expandedKeywords = [...keywords];
    if (/\b(onde|ondes|fibre|optique)\b/i.test(query)) {
      expandedKeywords.push('الموجات', 'موج');
    }
    if (/\b(nucleaire|nucl[eé]aire|radioactiv)\b/i.test(query)) {
      expandedKeywords.push('النوو', 'النووية', 'اشعاع');
    }
    if (/\b(electr|[eé]lectricit[eé]|rc|rl|rlc|modulation)\b/i.test(query)) {
      expandedKeywords.push('الكهرب', 'مكثف', 'تضمين');
    }
    if (/\b(mecan|m[eé]canique|newton|chute|oscillat)\b/i.test(query)) {
      expandedKeywords.push('الميكانيك', 'نيوتن', 'حركة');
    }
    if (/\b(chimie|acide|base|titrage|dosage|ester)\b/i.test(query)) {
      expandedKeywords.push('الكيمياء', 'حمض', 'استر');
    }

    const matchedSnippets: { score: number; text: string }[] = [];
    const isCadreOrTheory = /\b(definition|definir|cadre|reference|programme|cours|formule|resume|piege|pieges|enonce)\b/i.test(query);

    // 2.a RECHERCHE VECTORIELLE HYBRIDE (si config d'embedding + index compatible)
    // Le vectoriel est tenté uniquement sur la route générale : les routes
    // prioritaires (examen/cours/série/cadre) restent déterministes et autoritaires.
    try {
      const vectorResult = await searchVectorChunks(query, branchUpper, {
        useVector: options?.useVector,
        adapteFilter: resolveAdaptedExamFilter(intentSource || query),
      });
      if (vectorResult && vectorResult.hits.length > 0) {
        const vectorResponse = buildVectorRagResponse(vectorResult, {
          branchUpper,
          parsed,
          expandedKeywords: keywords.length > 0 ? expandedKeywords : query.toLowerCase().split(/\s+/).filter(Boolean),
        });
        if (vectorResponse) {
          if (process.env.RAG_VECTOR_DEBUG === '1') {
            console.log(
              `[RAG Vectoriel] ${branchUpper} « ${query.slice(0, 60)} » → ${vectorResponse.officialSource?.name || '?'} (${vectorResult.hits.length} candidat(s))`
            );
          }
          return vectorResponse;
        }
      }
    } catch (vectorErr: any) {
      console.warn('[RAG Vectoriel] Erreur, repli sur la recherche mots-clés :', vectorErr?.message || vectorErr);
    }

    if (keywords.length === 0) return { contextText: '' };

    for (const doc of documentsCache) {
      // ÉTANCHÉITÉ STRICTE : Si l'élève est en PC, on rejette tout document SM.
      // Si l'élève est en SM, on rejette tout document PC.
      if (doc.branch !== 'ALL' && doc.branch !== branchUpper) {
        continue;
      }

      const isCadreDoc = /cadre[-_ ]?(?:de[-_ ]?)?reference/i.test(doc.name);
      const isVisualQuery = /\b(figure|schema|graphe|courbe|montage|circuit|dispositif)\b/i.test(query);

      for (const sec of doc.sections) {
        let score = 0;
        for (const kw of expandedKeywords) {
          if (sec.lower.includes(kw)) {
            score++;
          }
          if (sec.arabicNorm.includes(kw)) {
            score += 2;
          }
        }

        // Bonus si la section correspond précisément au thème détecté dans la question
        if (parsed.topic && TOPIC_VISION_PATTERNS[parsed.topic]) {
          const matchesTopic = TOPIC_VISION_PATTERNS[parsed.topic].some((p) => p.test(sec.lower));
          if (matchesTopic) {
            score += 10;
          }
        }

        // Si la section contient des données visuelles décodées pertinentes et que la requête porte sur un schéma/graphe
        if (sec.raw.includes('FIGURE / SCHÉMA DÉCODÉ') && score > 0 && isVisualQuery) {
          score += 4;
        }

        if (score > 0) {
          // Bonus de pertinence si spécifiquement affilié à la filière
          if (doc.branch === branchUpper) {
            score += 3;
          }
          // Priorité absolue aux documents du Cadre de Référence officiel
          if (isCadreDoc) {
            score += 25;
            if (isCadreOrTheory) {
              score += 35;
            }
          }
          let header = `[Cadre Officiel 2BAC ${branchUpper} - ${doc.name}]`;
          if (doc.category === 'corriges') {
            header = `[CORRIGÉ / SOLUTION OFFICIELLE DU PROFESSEUR - DOCUMENT CONFIDENTIEL DE CONTRÔLE 2BAC ${branchUpper} - ${doc.name}]`;
          } else if (doc.category === 'series') {
            header = `[SÉRIE D'EXERCICES OFFICIELLE 2BAC ${branchUpper} - ${doc.name}]`;
          } else if (doc.category === 'cours') {
            header = `[COURS DU PROGRAMME 2BAC ${branchUpper} - ${doc.name}]`;
          }

          matchedSnippets.push({
            score,
            text: `${header}\n${sec.raw}`,
          });
        }
      }
    }

    if (matchedSnippets.length > 0) {
      matchedSnippets.sort((a, b) => b.score - a.score);
      // Retourne les 3 meilleurs extraits officiels
      return { contextText: matchedSnippets.slice(0, 3).map((s) => s.text).join('\n\n---\n\n') };
    }
  } catch (err) {
    console.warn('Erreur recherche documents RAG:', err);
  }
  return { contextText: '' };
}

const INSIGHT_SECTION_LABELS: Record<InsightKind, string> = {
  resume_dense: 'Résumé dense',
  points_cles: 'Points clés',
  pieges_bareme: 'Pièges du barème',
};

/**
 * Remplace le contexte complet d'un document officiel par ses insights
 * précalculés frais (s'il y en a). Retourne null pour laisser le repli complet.
 */
function buildSummaryContextFromInsights(
  result: { contextText: string; officialSource?: OfficialSourceRef; isScannedPdf?: boolean; vectorRagUsed?: boolean },
  branchUpper: 'PC' | 'SM'
): { contextText: string; officialSource?: OfficialSourceRef; isScannedPdf?: boolean; vectorRagUsed?: boolean } | null {
  const officialSource = result.officialSource;
  if (!officialSource?.relativePath) return null;
  const rel = officialSource.relativePath.replace(/\\/g, '/');
  const doc = documentsCache.find((d) => d.relativePath.replace(/\\/g, '/') === rel);
  if (!doc) return null;

  let text = '';
  try {
    text = readDocumentFullText(doc);
  } catch {
    return null;
  }
  if (!text.trim()) return null;

  const fresh = getFreshInsights(doc.absolutePath, computeSourceHash(text));
  if (!fresh) return null;

  const kinds: InsightKind[] = ['resume_dense', 'points_cles'];
  if (doc.category === 'examens' || doc.category === 'series') kinds.push('pieges_bareme');
  const sections: string[] = [];
  for (const kind of kinds) {
    const entry = fresh[kind];
    if (entry?.text?.trim()) {
      sections.push(`### ${INSIGHT_SECTION_LABELS[kind]}\n${entry.text.trim()}`);
    }
  }
  if (sections.length === 0) return null;

  let header = `[Cadre Officiel 2BAC ${branchUpper} - ${doc.name}]`;
  if (doc.category === 'corriges') {
    header = `[CORRIGÉ / SOLUTION OFFICIELLE DU PROFESSEUR - DOCUMENT CONFIDENTIEL DE CONTRÔLE 2BAC ${branchUpper} - ${doc.name}]`;
  } else if (doc.category === 'series') {
    header = `[SÉRIE D'EXERCICES OFFICIELLE 2BAC ${branchUpper} - ${doc.name}]`;
  } else if (doc.category === 'cours') {
    header = `[COURS DU PROGRAMME 2BAC ${branchUpper} - ${doc.name}]`;
  }
  const pagesLabel = officialSource.pages?.length
    ? `Page(s) PDF ciblée(s) : ${officialSource.pages.join(', ')}/${officialSource.totalPages}`
    : 'Document complet';

  const contextText =
    `${header}\n` +
    `Document officiel : ${doc.name} | ${pagesLabel}\n` +
    `[RÉSUMÉS PRÉCALCULÉS FIDÈLES DU DOCUMENT OFFICIEL — le texte intégral et les schémas restent consultables dans la visionneuse PDF ci-dessus. Appuie-toi sur ces résumés sans rien inventer au-delà du document.]\n\n` +
    sections.join('\n\n');

  return { ...result, contextText };
}

export async function searchLocalDocumentsDetailed(
  query: string,
  branch: string = 'PC',
  options?: SearchLocalDocumentsOptions
): Promise<{ contextText: string; officialSource?: OfficialSourceRef; isScannedPdf?: boolean; vectorRagUsed?: boolean }> {
  const result = await searchLocalDocumentsDetailedCore(query, branch, options);
  if (options?.contextLevel === 'summary' && result?.contextText && result.officialSource) {
    try {
      const branchUpper = (branch || 'PC').toUpperCase() === 'SM' ? 'SM' : 'PC';
      const summarized = buildSummaryContextFromInsights(result, branchUpper);
      if (summarized) return summarized;
    } catch (err: any) {
      console.warn('[RAG] Résumé précalculé indisponible, repli texte complet :', err?.message || err);
    }
  }
  return result;
}

/**
 * Extrait le texte d'un PDF en mémoire et libère systématiquement le parseur.
 */
export async function extractTextFromPdf(buf: Buffer): Promise<string> {
  let parser: PDFParse | null = null;
  try {
    parser = new PDFParse({ data: buf });
    const result = await parser.getText();
    return result.text || '';
  } catch (err) {
    console.warn('Erreur extraction PDF:', err);
    return '';
  } finally {
    if (parser) {
      try {
        await parser.destroy();
      } catch {}
    }
  }
}

/**
 * Vérifie si le fichier texte extrait (.extracted.txt) est aussi récent que le PDF
 * (avec tolérance de 2 s pour l'ordre de décompression git checkout / Docker).
 */
export function isExtractedTextFresh(pdfPath: string, txtPath: string): boolean {
  try {
    const txtStat = fs.statSync(txtPath);
    if (txtStat.size === 0) return false;
    return txtStat.mtimeMs + 2000 >= fs.statSync(pdfPath).mtimeMs;
  } catch {
    return false;
  }
}

/**
 * Récupère le texte extrait d'un PDF depuis le cache ou extrait + enrichit visuellement si demandé.
 */
export async function getFreshExtractedPdfText(
  pdfPath: string,
  txtPath: string,
  apiKey?: string
): Promise<string> {
  const isFresh = fs.existsSync(txtPath) && isExtractedTextFresh(pdfPath, txtPath);
  const existingContent = isFresh ? fs.readFileSync(txtPath, 'utf-8') : '';

  const alreadyHasVisuals = existingContent.includes(SCIENTIFIC_VISION_MARKER);
  const alreadyHasReadableBody = isFresh ? hasReadablePdfText(existingContent) : false;

  // Si le cache est à jour et possède déjà un texte exploitable + transcription visuelle, ou aucune clé vision valide
  if (isFresh && ((alreadyHasReadableBody && alreadyHasVisuals) || !apiKey || !isLikelyGeminiKey(apiKey))) {
    return existingContent;
  }

  // 1. Extraction texte brut si manquant ou périmé
  let rawText = existingContent;
  if (!isFresh || !rawText) {
    rawText = await extractTextFromPdf(fs.readFileSync(pdfPath));
    try {
      fs.writeFileSync(txtPath, rawText, 'utf-8');
    } catch (err) {
      console.warn('Impossible de mettre en cache le texte extrait:', err);
    }
  }

  // 2. OCR complet (si PDF scanné) ou transcription visuelle IA des schémas/graphes
  const isScanned = !hasReadablePdfText(rawText);
  let fullContent = rawText;
  if (apiKey && isLikelyGeminiKey(apiKey) && (isScanned || !alreadyHasVisuals)) {
    try {
      const outcome = isScanned
        ? await extractScannedPdfFullContent(pdfPath, apiKey)
        : await extractVisualDataFromPdfDetailed(pdfPath, apiKey);
      if (outcome.status === 'ok' && outcome.text.trim().length > 30) {
        fullContent = isScanned
          ? `${outcome.text.trim()}\n`
          : `${rawText}\n\n================================================================================\n${SCIENTIFIC_VISION_MARKER}\n================================================================================\n\n${outcome.text}\n`;
        console.log(
          `[RAG] Document "${path.basename(pdfPath)}" enrichi avec succès (${isScanned ? 'OCR complet + schémas' : 'décodage schémas/graphes'}).`
        );
        try {
          fs.writeFileSync(txtPath, fullContent, 'utf-8');
        } catch (err) {
          console.warn('Impossible de sauvegarder le décodage visuel:', err);
        }
      }
    } catch (visErr) {
      console.warn(`[RAG] Avertissement décodage visuel pour ${path.basename(pdfPath)}:`, visErr);
    }
  }

  return fullContent;
}

const inflightScannedOcr = new Map<string, Promise<boolean>>();

/**
 * Effectue à la demande l'OCR + transcription visuelle d'un PDF officiel scanné,
 * met à jour son cache .extracted.txt et l'index RAG en mémoire.
 */
export async function transcribeScannedOfficialPdf(relativePath: string, apiKey: string): Promise<boolean> {
  if (!relativePath || !isLikelyGeminiKey(apiKey)) return false;

  const existingPromise = inflightScannedOcr.get(relativePath);
  if (existingPromise) return existingPromise;

  const job = (async () => {
    const absPath = resolveOfficialPdfPath(relativePath);
    if (!absPath) return false;
    const txtPath = `${absPath}.extracted.txt`;

    if (fs.existsSync(txtPath) && isExtractedTextFresh(absPath, txtPath)) {
      const cachedTxt = fs.readFileSync(txtPath, 'utf-8');
      if (hasReadablePdfText(cachedTxt)) return true;
    }

    const outcome = await extractScannedPdfFullContent(absPath, apiKey, 50_000);
    if (outcome.status !== 'ok' || !hasReadablePdfText(outcome.text)) {
      return false;
    }

    const finalContent = outcome.text.includes(SCIENTIFIC_VISION_MARKER)
      ? `${outcome.text.trim()}\n`
      : `${outcome.text.trim()}\n\n================================================================================\n${SCIENTIFIC_VISION_MARKER}\n================================================================================\n`;

    try {
      fs.writeFileSync(txtPath, finalContent, 'utf-8');
    } catch (err) {
      console.warn('[RAG] Impossible de sauvegarder le cache OCR scanné:', err);
    }

    const discovered = discoverProgrammeFiles(DOCS_DIR).find(
      (f) => f.relativePath === relativePath || f.absolutePath === absPath
    );
    if (discovered) {
      upsertCachedDoc(discovered, finalContent);
    }
    return true;
  })().finally(() => {
    inflightScannedOcr.delete(relativePath);
  });

  inflightScannedOcr.set(relativePath, job);
  return job;
}

const VISION_PACING_DELAY_MS = 4_500;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let syncJobState: OfficialSyncStatus = {
  running: false,
  phase: 'idle',
  branch: 'PC',
  totalPdfs: 0,
  processedPdfs: 0,
  decodedCount: 0,
  alreadyDecodedCount: 0,
  skippedCount: 0,
  failedCount: 0,
  currentFile: '',
  message: 'Prêt pour la synchronisation.',
};

export function getOfficialSyncStatus(): OfficialSyncStatus {
  return { ...syncJobState };
}

/**
 * Exécute la ré-indexation locale complète en tâche de fond (Extraction texte -> Décodage visuel / OCR cadencé).
 * Évite tout timeout HTTP 502/503 côté proxy et tout pic 429 côté API Vision.
 */
export function startBackgroundOfficialSync(params: {
  branch: 'PC' | 'SM';
  visionApiKey?: string;
  customScannedOcr?: (absPath: string, fileName: string) => Promise<VisionExtractionOutcome>;
  visionProviderLabel?: string;
}): { started: boolean; alreadyRunning: boolean; syncJob: OfficialSyncStatus } {
  if (syncJobState.running) {
    return {
      started: false,
      alreadyRunning: true,
      syncJob: getOfficialSyncStatus(),
    };
  }

  const branch = params.branch === 'SM' ? 'SM' : 'PC';
  const cleanVisionKey = isLikelyGeminiKey(params.visionApiKey) ? String(params.visionApiKey).trim() : '';
  const customScannedOcr = params.customScannedOcr;
  const hasAnyVisionRunner = Boolean(cleanVisionKey || customScannedOcr);
  const visionLabel = params.visionProviderLabel || (cleanVisionKey ? 'Gemini' : 'Vision');

  syncJobState = {
    running: true,
    phase: 'text_indexing',
    branch,
    totalPdfs: 0,
    processedPdfs: 0,
    decodedCount: 0,
    alreadyDecodedCount: 0,
    skippedCount: 0,
    failedCount: 0,
    currentFile: '',
    message: 'Indexation textuelle des documents officiels en cours…',
    lastError: undefined,
    startedAt: new Date().toISOString(),
    finishedAt: undefined,
  };

  void (async () => {
    try {
      // Phase 1 : Indexation textuelle rapide de tous les documents locaux
      syncJobState.phase = 'text_indexing';
      syncJobState.message = 'Extraction textuelle et mise en cache RAG…';
      await refreshDocumentsCache(true);

      const discovered = discoverProgrammeFiles(DOCS_DIR);
      const allPdfs = discovered.filter((f) => f.name.toLowerCase().endsWith('.pdf'));
      const pendingVision = cleanVisionKey
        ? allPdfs.filter((f) => !hasVisualMarker(f.absolutePath))
        : allPdfs.filter((f) => {
            const txtPath = `${f.absolutePath}.extracted.txt`;
            if (!fs.existsSync(txtPath)) return true;
            return !hasReadablePdfText(fs.readFileSync(txtPath, 'utf-8'));
          });
      const alreadyDecoded = allPdfs.length - pendingVision.length;

      syncJobState.alreadyDecodedCount = alreadyDecoded;
      syncJobState.totalPdfs = pendingVision.length;

      // Phase 3 : Décodage visuel cadencé (Gemini complet, ou garde-fou OCR VLM sur les scans manquants)
      if (!hasAnyVisionRunner || pendingVision.length === 0) {
        const rag = getLocalRagStatus();
        syncJobState.running = false;
        syncJobState.phase = 'completed';
        syncJobState.currentFile = '';
        syncJobState.finishedAt = new Date().toISOString();
        syncJobState.message = !hasAnyVisionRunner && pendingVision.length > 0
          ? `Base officielle synchronisée (texte) : ${rag.totalIndexedFiles} document(s) indexé(s) (${rag.pcCount} PC, ${rag.smCount} SM, ${rag.sharedCount} partagé(s) hors examens). Activez un moteur Vision (Gemini, NVIDIA NIM, OpenRouter, OpenAI ou Claude) pour convertir les ${pendingVision.length} PDF scanné(s) restants.`
          : `Base officielle entièrement à jour : ${rag.totalIndexedFiles} document(s) indexé(s) (${rag.pcCount} PC, ${rag.smCount} SM, ${rag.sharedCount} partagé(s) hors examens dont ${rag.visuallyDecodedCount} avec graphes décodés).`;
        return;
      }

      // Prioriser la filière demandée et les examens légers avant les gros polycopiés
      pendingVision.sort((a, b) => {
        const aBranchPriority = a.branch === branch ? 0 : 1;
        const bBranchPriority = b.branch === branch ? 0 : 1;
        if (aBranchPriority !== bBranchPriority) return aBranchPriority - bBranchPriority;
        let aSize = 0;
        let bSize = 0;
        try { aSize = fs.statSync(a.absolutePath).size; } catch {}
        try { bSize = fs.statSync(b.absolutePath).size; } catch {}
        return aSize - bSize;
      });

      syncJobState.phase = 'vision_decoding';
      let usedQuotaPause = false;
      let consecutiveTransientErrors = 0;
      let stoppedEarlyReason = '';
      let stoppedByRateLimit = false;

      for (let idx = 0; idx < pendingVision.length; idx++) {
        const file = pendingVision[idx];
        syncJobState.currentFile = file.name;
        syncJobState.message = `Conversion OCR / Visuelle ${visionLabel} (${idx + 1}/${pendingVision.length}) : ${file.name}…`;

        // Double vérification au cas où le sidecar aurait été enrichi entretemps
        const txtPath = `${file.absolutePath}.extracted.txt`;
        if (cleanVisionKey ? hasVisualMarker(file.absolutePath) : (fs.existsSync(txtPath) && hasReadablePdfText(fs.readFileSync(txtPath, 'utf-8')))) {
          syncJobState.alreadyDecodedCount++;
          syncJobState.processedPdfs++;
          continue;
        }

        let rawText = '';
        try {
          if (fs.existsSync(txtPath)) {
            rawText = fs.readFileSync(txtPath, 'utf-8');
          } else {
            rawText = await extractTextFromPdf(fs.readFileSync(file.absolutePath));
            fs.writeFileSync(txtPath, rawText, 'utf-8');
          }
        } catch (readErr: any) {
          console.warn(`[SyncJob] Erreur lecture PDF ${file.name}:`, readErr?.message || readErr);
          syncJobState.failedCount++;
          syncJobState.processedPdfs++;
          continue;
        }

        const isScanned = !hasReadablePdfText(rawText);
        if (!isScanned && !cleanVisionKey) {
          syncJobState.skippedCount++;
          syncJobState.processedPdfs++;
          continue;
        }

        const runStep = async (): Promise<VisionExtractionOutcome> => {
          if (cleanVisionKey) {
            return isScanned
              ? extractScannedPdfFullContent(file.absolutePath, cleanVisionKey)
              : extractVisualDataFromPdfDetailed(file.absolutePath, cleanVisionKey);
          }
          return customScannedOcr!(file.absolutePath, file.name);
        };

        let outcome = await runStep();

        if (outcome.status === 'rate_limited' && !usedQuotaPause) {
          usedQuotaPause = true;
          const waitMs = Math.min(25_000, outcome.retryAfterMs || 15_000);
          syncJobState.message = `Quota ${visionLabel} atteint (429) — pause automatique de ${Math.round(waitMs / 1000)}s avant reprise…`;
          await sleep(waitMs);
          outcome = await runStep();
        }

        if (outcome.status === 'ok') {
          consecutiveTransientErrors = 0;
          const fullContent = isScanned
            ? (outcome.text.includes(SCIENTIFIC_VISION_MARKER)
                ? `${outcome.text.trim()}\n`
                : `${outcome.text.trim()}\n\n================================================================================\n${SCIENTIFIC_VISION_MARKER}\n================================================================================\n`)
            : `${rawText}\n\n================================================================================\n${SCIENTIFIC_VISION_MARKER}\n================================================================================\n\n${outcome.text}\n`;
          try {
            fs.writeFileSync(txtPath, fullContent, 'utf-8');
          } catch {}
          upsertCachedDoc(file, fullContent);
          syncJobState.decodedCount++;
          syncJobState.processedPdfs++;
        } else if (outcome.status === 'skipped') {
          consecutiveTransientErrors = 0;
          syncJobState.skippedCount++;
          syncJobState.processedPdfs++;
        } else if (outcome.status === 'invalid_key') {
          stoppedEarlyReason = outcome.errorMessage || `Clé ${visionLabel} invalide ou refusée.`;
          syncJobState.lastError = stoppedEarlyReason;
          break;
        } else if (outcome.status === 'rate_limited') {
          stoppedByRateLimit = true;
          stoppedEarlyReason = `Quota API ${visionLabel} temporairement atteint (429). Les documents déjà décodés sont sauvegardés ; relancez plus tard pour continuer les restants.`;
          syncJobState.lastError = stoppedEarlyReason;
          break;
        } else {
          // transient_error (502 / 503)
          syncJobState.failedCount++;
          syncJobState.processedPdfs++;
          consecutiveTransientErrors++;
          syncJobState.lastError = outcome.errorMessage;
          if (consecutiveTransientErrors >= 5) {
            stoppedEarlyReason = 'Indexation texte terminée ; transcription visuelle IA interrompue temporairement (surcharge 502/503). Progression sauvegardée.';
            syncJobState.lastError = stoppedEarlyReason;
            break;
          }
          await sleep(8_000);
        }

        // Cadencement entre deux fichiers pour respecter les limites RPM/TPM Gemini
        if (idx < pendingVision.length - 1) {
          await sleep(VISION_PACING_DELAY_MS);
        }
      }

      const rag = getLocalRagStatus();
      syncJobState.running = false;
      syncJobState.currentFile = '';
      syncJobState.finishedAt = new Date().toISOString();
      syncJobState.phase = (stoppedByRateLimit || stoppedEarlyReason)
        ? 'partial_rate_limit'
        : 'completed';

      if (stoppedEarlyReason) {
        syncJobState.message = `Index texte prêt (${rag.totalIndexedFiles} docs). ${syncJobState.decodedCount} nouveau(x) schéma(s) décodé(s). ${stoppedEarlyReason}`;
      } else {
        syncJobState.message = `Base officielle synchronisée : ${rag.totalIndexedFiles} document(s) indexé(s) (${rag.pcCount} PC, ${rag.smCount} SM, ${rag.sharedCount} partagé(s) hors examens dont ${rag.visuallyDecodedCount} avec graphes décodés).`;
      }
    } catch (err: any) {
      console.error('[SyncJob] Erreur critique tâche de fond:', err);
      syncJobState.running = false;
      syncJobState.phase = 'error';
      syncJobState.currentFile = '';
      syncJobState.finishedAt = new Date().toISOString();
      syncJobState.lastError = err?.message || 'Erreur inattendue.';
      syncJobState.message = `Erreur lors de la synchronisation : ${syncJobState.lastError}`;
    }
  })();

  return {
    started: true,
    alreadyRunning: false,
    syncJob: getOfficialSyncStatus(),
  };
}

/**
 * Résumé de l'état du RAG officiel local (2BAC PC, 2BAC SM et documents partagés hors examens).
 */
export function getLocalRagStatus(): {
  active: boolean;
  pcCount: number;
  smCount: number;
  sharedCount: number;
  totalIndexedFiles: number;
  visuallyDecodedCount: number;
  pcIndexed: boolean;
  smIndexed: boolean;
  message: string;
} {
  const discovered = discoverProgrammeFiles(DOCS_DIR);
  const pcFiles = discovered.filter((f) => f.branch === 'PC');
  const smFiles = discovered.filter((f) => f.branch === 'SM');
  const sharedFiles = discovered.filter((f) => f.branch === 'ALL');

  let visuallyDecodedCount = 0;
  for (const doc of discovered) {
    if (doc.name.toLowerCase().endsWith('.pdf') && hasVisualMarker(doc.absolutePath)) {
      visuallyDecodedCount++;
    }
  }

  const sharedLabel = sharedFiles.length > 0
    ? `, ${sharedFiles.length} partagé(s) hors examens`
    : '';

  return {
    active: true,
    pcCount: pcFiles.length,
    smCount: smFiles.length,
    sharedCount: sharedFiles.length,
    totalIndexedFiles: discovered.length,
    visuallyDecodedCount,
    pcIndexed: pcFiles.length + sharedFiles.length > 0,
    smIndexed: smFiles.length + sharedFiles.length > 0,
    message: visuallyDecodedCount > 0
      ? `Base RAG active (${pcFiles.length} docs PC, ${smFiles.length} docs SM${sharedLabel} dont ${visuallyDecodedCount} avec graphes & schémas décodés).`
      : `Base RAG officielle locale active (${pcFiles.length} docs PC, ${smFiles.length} docs SM${sharedLabel}).`,
  };
}
