/**
 * Découpage des transcriptions PDF en pages.
 *
 * Les fichiers `.extracted.txt` proviennent de pdf-parse, qui insère des marqueurs
 * `-- N of M --`. Ce module isole la logique de découpage pour qu'elle soit testable
 * et corrigeable indépendamment du moteur de recherche documentaire.
 *
 * Le corpus mélange DEUX conventions de transcription :
 *  a) « marqueur en queue » : le contenu de la page PRÉCÈDE `-- N of M --`
 *     (ex. cours/onde1.pdf), éventuellement après un préambule hors pagination ;
 *  b) « marqueur en tête » : le contenu de la page SUIT `-- N of M --`
 *     (ex. examens/2008_SN_PC.pdf), avec parfois quelques lignes après le dernier.
 *
 * Une seule règle couvre les deux : le bloc compris entre deux marqueurs appartient
 * à la page du marqueur qui le suit ; si ce bloc est vide, on prend celui qui suit
 * le marqueur courant. Un reliquat final non vide devient une page supplémentaire.
 */

export interface PdfPageSlice {
  page: number;
  text: string;
  normText: string;
  topNormText: string;
}

export interface SplitResult {
  pages: PdfPageSlice[];
  totalPages: number;
}

/** Seuil en deçà duquel un reliquat final est considéré comme du bruit. */
const MIN_TAIL_LENGTH = 50;

/**
 * Certaines transcriptions générées par le modèle insèrent le bloc
 * « TRANSCRIPTION VISUELLE » AVANT la fin de l'énoncé, et poursuivent la
 * transcription des pages suivantes À L'INTÉRIEUR de ce bloc (le prompt demande
 * les figures après la dernière page, mais le modèle ne respecte pas toujours
 * cet ordre).
 *
 * Conséquence : les pages postérieures au marqueur sont invisibles pour l'index,
 * alors qu'elles contiennent l'essentiel du sujet (exercices de physique).
 *
 * Cette fonction rétablit l'ordre attendu : elle restitue le texte comme si le
 * marqueur se trouvait après la dernière page.
 *
 * @param bodyOnly      Contenu situé avant le marqueur de transcription visuelle.
 * @param visionContent Contenu situé après ce marqueur.
 */
export function reorderVisionTrailingPages(
  bodyOnly: string,
  visionContent: string
): { bodyOnly: string; visionContent: string } {
  if (!visionContent) return { bodyOnly, visionContent };

  const pageMarker = /^--\s*(\d+)\s+of\s+(\d+)\s*--$/gm;

  // Pages déjà présentes dans le corps principal.
  const bodyPages = new Set<number>();
  let scan: RegExpExecArray | null;
  pageMarker.lastIndex = 0;
  while ((scan = pageMarker.exec(bodyOnly)) !== null) {
    bodyPages.add(parseInt(scan[1], 10));
  }

  // Repérer les marqueurs de page dans la zone vision. Les sidecars enrichis
  // page par page peuvent répéter le même marqueur (un bloc vision par page) :
  // sans déduplication, la page était récupérée plusieurs fois et `totalPages`
  // devenait faux (ex. cadre de 31 pages annoncé à 59).
  const visionMarks: { index: number; end: number; page: number }[] = [];
  const seenVisionPages = new Set<number>();
  pageMarker.lastIndex = 0;
  while ((scan = pageMarker.exec(visionContent)) !== null) {
    const page = parseInt(scan[1], 10);
    if (!bodyPages.has(page) && !seenVisionPages.has(page)) {
      seenVisionPages.add(page);
      visionMarks.push({ index: scan.index, end: scan.index + scan[0].length, page });
    }
  }

  if (visionMarks.length === 0) return { bodyOnly, visionContent };

  // Extraire chaque page orpheline : de la fin de son marqueur jusqu'au marqueur suivant.
  const recovered: string[] = [];
  for (let i = 0; i < visionMarks.length; i++) {
    const start = visionMarks[i].end;
    const stop = i + 1 < visionMarks.length ? visionMarks[i + 1].index : visionContent.length;
    let chunk = visionContent.slice(start, stop);
    // Le chunk peut contenir les marqueurs dupliqués qui ont servi à dédupliquer :
    // on les retire pour ne pas recréer de pages fantômes.
    chunk = chunk.replace(/^--\s*\d+\s+of\s+\d+\s*--$\n?/gm, '');

    // Le dernier morceau peut contenir la fin des blocs figures : on s'arrête
    // au prochain séparateur de bloc pour ne pas aspirer du commentaire visuel.
    if (i === visionMarks.length - 1) {
      const cut = chunk.search(/^---\s*\[|^={5,}$/m);
      if (cut > 200) chunk = chunk.slice(0, cut);
    }

    const text = chunk.trim();
    if (text.length > 0) {
      recovered.push(`-- ${visionMarks[i].page} of ${visionMarks[i].page} --\n${text}`);
    }
  }

  if (recovered.length === 0) return { bodyOnly, visionContent };

  return {
    bodyOnly: `${bodyOnly.trimEnd()}\n\n${recovered.join('\n\n')}\n`,
    visionContent,
  };
}

/**
 * Choisit les meilleures pages pour une requête, en scoreant le contenu de chacune.
 *
 * Utilisé quand aucune section « Exercice N » n'a pu être isolée : sans cela, le
 * code retombait systématiquement sur la page 1, qui n'est souvent que l'en-tête
 * administratif du sujet — et l'élève recevait une page vide d'intérêt.
 *
 * @param pages     Pages issues de `splitPdfIntoPages`.
 * @param query     Texte de la requête (déjà normalisé ou non).
 * @param normalize Fonction de normalisation du texte.
 * @param window    Nombre de pages consécutives à retourner à partir de la meilleure.
 */
export function pickBestPages(
  pages: PdfPageSlice[],
  query: string,
  normalize: (raw: string) => string,
  window = 2
): number[] {
  if (pages.length === 0) return [1];

  const tokens = normalize(query)
    .split(' ')
    .filter((t) => t.length > 2);

  if (tokens.length === 0) return [pages[0].page];

  let bestPage = pages[0].page;
  let bestScore = 0;

  for (const p of pages) {
    let score = 0;
    for (const t of tokens) {
      // Un mot trouvé dans l'en-tête de page (titre d'exercice) pèse plus lourd :
      // c'est le signal le plus fiable pour localiser un exercice précis.
      if (p.topNormText.includes(t)) score += 18;
      else if (p.normText.includes(t)) score += 10;
    }
    if (score > bestScore) {
      bestScore = score;
      bestPage = p.page;
    }
  }

  if (bestScore === 0) return [pages[0].page];

  const wanted: number[] = [];
  for (let i = 0; i < window; i++) wanted.push(bestPage + i);
  return wanted.filter((n) => pages.some((p) => p.page === n));
}

/**
 * Découpe une transcription paginée en pages.
 *
 * @param bodyOnly Contenu texte du PDF, marqueurs `-- N of M --` compris.
 * @param normalize Fonction de normalisation du texte (casse, accents, arabe).
 */
export function splitPdfIntoPages(
  bodyOnly: string,
  normalize: (raw: string) => string
): SplitResult {
  const markerRe = /^--\s*(\d+)\s+of\s+(\d+)\s*--$/gm;
  const marks: { index: number; end: number; page: number; total: number }[] = [];
  let found: RegExpExecArray | null;

  while ((found = markerRe.exec(bodyOnly)) !== null) {
    marks.push({
      index: found.index,
      end: found.index + found[0].length,
      page: parseInt(found[1], 10),
      total: parseInt(found[2], 10),
    });
  }

  if (marks.length === 0) {
    const trimmed = bodyOnly.trim();
    const topLines = trimmed.split('\n').filter((l) => l.trim()).slice(0, 6).join(' ');
    return {
      pages: [
        {
          page: 1,
          text: trimmed,
          normText: normalize(trimmed),
          topNormText: normalize(topLines),
        },
      ],
      totalPages: 1,
    };
  }

  const pages: PdfPageSlice[] = [];
  const pageByNumber = new Map<number, PdfPageSlice>();
  let totalPages = 1;
  let cursor = 0;

  const pushPage = (pageNum: number, rawSlice: string) => {
    const text = rawSlice.trim();
    const num = Number.isFinite(pageNum) && pageNum >= 1 ? pageNum : pages.length + 1;

    // Fusionner les doublons de numéro de page (sidecars avec plusieurs blocs
    // vision) au lieu de créer des pages fantômes qui gonflent `totalPages`.
    const existing = pageByNumber.get(num);
    if (existing) {
      if (!text) return;
      existing.text = `${existing.text}\n${text}`.trim();
      existing.normText = normalize(existing.text);
      const topLines = existing.text.split('\n').filter((l) => l.trim()).slice(0, 6).join(' ');
      existing.topNormText = normalize(topLines);
      return;
    }

    const topLines = text.split('\n').filter((l) => l.trim()).slice(0, 6).join(' ');
    const page: PdfPageSlice = {
      page: num,
      text,
      normText: normalize(text),
      topNormText: normalize(topLines),
    };
    pageByNumber.set(num, page);
    pages.push(page);
  };

  for (let i = 0; i < marks.length; i++) {
    const before = bodyOnly.slice(cursor, marks[i].index).trim();

    if (before.length > 0) {
      // Convention (a) : le bloc qui précède clôt la page courante.
      pushPage(marks[i].page, before);
      cursor = marks[i].end;
    } else {
      // Convention (b) : la page commence après le marqueur courant.
      const stop = i + 1 < marks.length ? marks[i + 1].index : bodyOnly.length;
      pushPage(marks[i].page, bodyOnly.slice(marks[i].end, stop));
      cursor = stop;
    }

    if (Number.isFinite(marks[i].total) && marks[i].total > totalPages) {
      totalPages = marks[i].total;
    }
  }

  // Reliquat après le dernier marqueur : page supplémentaire plutôt que contenu perdu.
  const tail = bodyOnly.slice(cursor).trim();
  if (tail.length > MIN_TAIL_LENGTH) {
    pushPage(pages.length + 1, tail);
  }

  totalPages = Math.max(totalPages, pages.length);
  return { pages, totalPages };
}
