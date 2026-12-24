/**
 * Utilitaires partagés pour distinguer les examens nationaux standards des
 * sujets adaptés (2PC — élèves avec difficultés de santé / aménagements).
 * Utilisés par le RAG mots-clés (rag.ts), le chunker, l'index vectoriel et
 * le pipeline Ask.
 */

export function normalizeIntentText(value: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const ADAPTED_WORDS_RE =
  /\b(?:adapte|adaptes|adaptee|adaptees|amenage|amenages|amenagee|amenagees|amenagements?|tiers[ -]?temps|difficulte|difficultes|sante|handicap)\b/;

/** Vrai si la requête demande explicitement un sujet adapté (aménagements santé, 2PC…). */
export function queryRequestsAdaptedExam(query: string): boolean {
  const q = normalizeIntentText(query);
  return (
    ADAPTED_WORDS_RE.test(q) ||
    /\b(?:sn|sr)\s+a\b/.test(q) ||
    /_a(?:[_\s.]|$)/.test(q)
  );
}

/**
 * Filtre d'examens adaptés à appliquer à une requête :
 * - 'only'    : requête explicitement « adapté / aménagé / santé » ;
 * - 'exclude' : requête d'examen/sujet standard (sans mention « adapté ») ;
 * - undefined : question thématique générale (les deux corpus restent consultables).
 */
export function resolveAdaptedExamFilter(query: string): 'only' | 'exclude' | undefined {
  if (queryRequestsAdaptedExam(query)) return 'only';
  const q = normalizeIntentText(query);
  if (
    /\b(?:examen|examen national|sujet|epreuve|annale|annales|bac|sn|sr)\b/.test(q) ||
    /\b20\d{2}\b/.test(q)
  ) {
    return 'exclude';
  }
  return undefined;
}

/** Détecte si un document/identifiant désigne un sujet ou corrigé adapté. */
export function isAdaptedDocumentInfo(info: {
  name?: string;
  relativePath?: string;
  id?: string;
  titre?: string;
  adapte?: boolean;
}): boolean {
  if (info.adapte === true) return true;
  const id = String(info.id || '').toLowerCase();
  if (/(?:^|[_\s-])a(?:$|[_\s.-])/.test(id)) return true;
  const stem = String(info.name || '')
    .replace(/\.[^.]+$/, '')
    .toLowerCase();
  if (/(?:^|[_\s-])a(?:$|[_\s.-])/.test(stem)) return true;
  const hay = `${info.id || ''} ${info.titre || ''} ${info.relativePath || ''} ${info.name || ''}`;
  return ADAPTED_WORDS_RE.test(normalizeIntentText(hay));
}

/** Vérifie si un chunk (ou ses métadonnées) appartient à un document adapté. */
export function isAdaptedChunkInfo(chunk: {
  adapte?: boolean;
  docName?: string;
  docRelativePath?: string;
}): boolean {
  if (chunk.adapte === true) return true;
  return isAdaptedDocumentInfo({
    name: chunk.docName,
    relativePath: chunk.docRelativePath,
  });
}
