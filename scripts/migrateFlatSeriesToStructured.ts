/**
 * Migre les séries « plates » (PDF + .extracted.txt) vers la structure :
 *   <ID>/serie.json + <ID>/<ID>.pdf + exercice-XX.md
 *
 * Les séries sans en-têtes fiables (compilations, contrôles) deviennent une
 * série à un seul exercice : le document entier reste ainsi indexé sans être
 * découpé au mauvais endroit.
 *
 * Par défaut : dry-run. Utiliser --apply pour écrire.
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { computeExamPageRange } from '../server/rag';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOCS = path.join(ROOT, 'docs', 'programme');
const apply = process.argv.includes('--apply');

interface SeriesDefinition {
  id: string;
  sourcePdf: string;
  sourceSidecar: string;
  branch: 'PC' | 'ALL';
  title: string;
  mode: 'segments' | 'single';
}

const DEFINITIONS: SeriesDefinition[] = [
  {
    id: 'Serie_onde1',
    sourcePdf: 'PC/series/enonces/Série_onde1.pdf',
    sourceSidecar: 'PC/series/enonces/Série_onde1.pdf.extracted.txt',
    branch: 'ALL',
    title: 'Série 1 — Ondes mécaniques progressives',
    mode: 'segments',
  },
  {
    id: 'Serie_onde2',
    sourcePdf: 'PC/series/enonces/Série_onde2.pdf',
    sourceSidecar: 'PC/series/enonces/Série_onde2.pdf.extracted.txt',
    branch: 'ALL',
    title: 'Série 2 — Ondes mécaniques périodiques',
    mode: 'segments',
  },
  {
    id: 'Serie_RC',
    sourcePdf: 'PC/series/enonces/Série RC.pdf',
    sourceSidecar: 'PC/series/enonces/Série RC.pdf.extracted.txt',
    branch: 'PC',
    title: 'Série RC — Dipôle RC',
    mode: 'segments',
  },
  {
    id: 'Serie_nucleaire',
    sourcePdf: 'PC/series/enonces/Série_nucléaire.pdf',
    sourceSidecar: 'PC/series/enonces/Série_nucléaire.pdf.extracted.txt',
    branch: 'PC',
    title: 'Série nucléaire — Énergie du noyau',
    mode: 'segments',
  },
  {
    id: 'Serie_ondes_lumineuses',
    sourcePdf: 'PC/series/enonces/série 3 ondes lumineuses.pdf',
    sourceSidecar: 'PC/series/enonces/série 3 ondes lumineuses.pdf.extracted.txt',
    branch: 'PC',
    title: 'Série 3 — Ondes lumineuses',
    mode: 'segments',
  },
  {
    id: 'Controle1',
    sourcePdf: 'PC/series/enonces/Controle1.pdf',
    sourceSidecar: 'PC/series/enonces/Controle1.pdf.extracted.txt',
    branch: 'PC',
    title: 'Contrôle N°1 2020-2021 — Ondes',
    mode: 'single',
  },
  {
    id: 'examens_elect08_18',
    sourcePdf: 'PC/series/enonces/examens_elect08_18.pdf',
    sourceSidecar: 'PC/series/enonces/examens_elect08_18.pdf.extracted.txt',
    branch: 'PC',
    title: 'Compilation électricité 2008-2018',
    mode: 'single',
  },
  {
    id: 'NUCLEAIRE_PC_BIOF_2008_2019',
    sourcePdf: 'PC/series/enonces/NUCLEAIRE  PC BIOF 2008_2019.pdf',
    sourceSidecar: 'PC/series/enonces/NUCLEAIRE  PC BIOF 2008_2019.pdf.extracted.txt',
    branch: 'PC',
    title: 'Compilation nucléaire 2008-2019',
    mode: 'single',
  },
];

const ROMAN: Record<string, number> = {
  I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10,
  XI: 11, XII: 12,
};

interface Heading {
  start: number;
  numero: number;
  line: string;
}

function detectHeadings(body: string): Heading[] {
  const re = /^[^\p{L}\p{N}]*((?:EXERCICE|Exercice|Exercise)\s*(?:N[°ºo]?\s*)?|PHYSIQUE\s+)(\d{1,2}|XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)\b/gimu;
  const out: Heading[] = [];
  let last = 0;
  for (const m of body.matchAll(re)) {
    const token = (m[2] || '').toUpperCase();
    const numero = /^\d+$/.test(token) ? Number(token) : ROMAN[token];
    if (!numero || numero <= last) continue;
    // [^\p{L}\p{N}]* peut englober les retours à la ligne précédents :
    // on repositionne le début sur le véritable en-tête.
    const start = m.index + (m[0].length - m[0].trimStart().length);
    const lineEnd = body.indexOf('\n', start);
    out.push({
      start,
      numero,
      line: body.slice(start, lineEnd === -1 ? body.length : lineEnd).trim(),
    });
    last = numero;
  }
  return out;
}

function cleanHeading(line: string): string {
  return line
    .replace(/^[^\p{L}\p{N}]*/u, '')
    .replace(/[*#|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

function firstMeaningfulLine(text: string): string {
  const line = text
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length > 20 && !/^--\s*\d+\s+of\s+\d+\s*--$/.test(l));
  return (line || '').replace(/[*#|]/g, '').slice(0, 90);
}

function figuresFor(vision: string, numero: number): string {
  if (!vision) return '';
  const blocks = vision.split(/(?=---\s*\[(?:FIGURE\s*\/\s*SCHÉMA\s*DÉCODÉ|TABLEAU\s*\/\s*QCM))/g);
  const re = new RegExp(`\\b(?:exercice|exercise|physique)\\s*(?:n[°o]\\s*)?0?${numero}\\b`, 'i');
  const selected = blocks
    .map((b) => b.trim())
    .filter((b) => b && re.test(b.slice(0, 400)));
  return selected.join('\n\n');
}

function pdfPages(pdf: string): number {
  try {
    return Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [pdf], { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }))?.[1] || 0);
  } catch {
    return 0;
  }
}

function main(): void {
  console.log(`Mode ${apply ? 'APPLY' : 'DRY-RUN'} — ${DEFINITIONS.length} séries`);
  for (const def of DEFINITIONS) {
    const pdf = path.join(DOCS, def.sourcePdf);
    const sidecar = path.join(DOCS, def.sourceSidecar);
    if (!fs.existsSync(pdf) || !fs.existsSync(sidecar)) {
      console.log(`SKIP ${def.id}: source introuvable`);
      continue;
    }
    const raw = fs.readFileSync(sidecar, 'utf-8');
    const markerIdx = raw.indexOf('=== TRANSCRIPTION VISUELLE');
    const body = markerIdx === -1 ? raw : raw.slice(0, markerIdx);
    const vision = markerIdx === -1 ? '' : raw.slice(markerIdx);
    const totalPages = pdfPages(pdf);

    let exercises: {
      numero: number;
      titre: string;
      pages: number[];
      content: string;
      figures: number;
    }[] = [];

    const headings = def.mode === 'segments' ? detectHeadings(body) : [];
    if (def.mode === 'segments' && headings.length >= 2) {
      exercises = headings.map((h, i) => {
        const end = i + 1 < headings.length ? headings[i + 1].start : body.length;
        const segment = body
          .slice(h.start, end)
          .replace(/^--\s*\d+\s+of\s+\d+\s*--\s*$/gm, '')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
        const figuresText = figuresFor(vision, h.numero);
        const topicLine = firstMeaningfulLine(segment.slice(0, 600));
        const base = cleanHeading(h.line);
        const subtitle = topicLine
          .replace(/^(?:EXERCICE|Exercice|Exercise|PHYSIQUE)\s*(?:N[°ºo]?\s*)?\d+\s*[:\-–—]*\s*/i, '')
          .trim();
        const title = subtitle.length > 3 ? subtitle : base;
        const { pages } = computeExamPageRange(body, h.start, end, true, null);
        return {
          numero: h.numero,
          titre: title.slice(0, 140),
          pages: pages.length ? pages : [1],
          content: segment + (figuresText ? `\n\n## Figures\n\n${figuresText}` : ''),
          figures: (figuresText.match(/FIGURE\s*\/\s*SCHÉMA DÉCODÉ/gi) || []).length,
        };
      });
      // Le préambule (titre de la série, consignes) n'est pas injecté dans
      // l'exercice 1 : chaque fichier doit commencer par son propre en-tête.

    } else {
      const content =
        body
          .replace(/^--\s*\d+\s+of\s+\d+\s*--\s*$/gm, '')
          .replace(/\n{3,}/g, '\n\n')
          .trim() + (vision.trim() ? `\n\n${vision.trim()}` : '');
      const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
      exercises = [{
        numero: 1,
        titre: def.title,
        pages: pages.length ? pages : [1],
        content,
        figures: (vision.match(/FIGURE\s*\/\s*SCHÉMA DÉCODÉ/gi) || []).length,
      }];
    }

    console.log(`${def.id} → ${exercises.length} exercice(s), ${totalPages} pages`);
    for (const ex of exercises) {
      console.log(`   ${ex.numero}. ${ex.titre.slice(0, 100)} [p.${ex.pages.join(',')}]`);
    }
    if (!apply) continue;

    const parent =
      def.branch === 'ALL'
        ? path.join(DOCS, 'COMMUN', 'series')
        : path.join(DOCS, path.dirname(def.sourcePdf));
    const dir = path.join(parent, def.id);
    if (fs.existsSync(dir)) {
      console.log(`   SKIP: ${dir} existe déjà`);
      continue;
    }
    const backup = path.join('/tmp/rag-series-migration-backup', def.id);
    fs.mkdirSync(backup, { recursive: true });
    fs.copyFileSync(pdf, path.join(backup, path.basename(pdf)));
    fs.copyFileSync(sidecar, path.join(backup, path.basename(sidecar)));

    const tmp = path.join(parent, `.${def.id}.migrating-${process.pid}`);
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    fs.copyFileSync(pdf, path.join(tmp, `${def.id}.pdf`));

    const manifest = {
      id: def.id,
      branche: def.branch,
      categorie: 'series',
      mode: def.mode === 'segments' ? 'segments' : 'single',
      titre: def.title,
      pdf: `${def.id}.pdf`,
      pages: totalPages,
      exercices: exercises.map((ex) => ({
        numero: ex.numero,
        fichier: `exercice-${String(ex.numero).padStart(2, '0')}.md`,
        titre: ex.titre,
        pages: ex.pages,
        figures: ex.figures,
      })),
    };
    fs.writeFileSync(path.join(tmp, 'serie.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
    for (const ex of exercises) {
      const front = [
        '---',
        `document: ${def.id}`,
        `branche: ${def.branch}`,
        'categorie: series',
        `exercice: ${ex.numero}`,
        `titre: "${ex.titre.replace(/"/g, "'")}"`,
        `pages: ${JSON.stringify(ex.pages)}`,
        `source_pdf: ${def.id}.pdf`,
        '---',
        '',
      ].join('\n');
      fs.writeFileSync(path.join(tmp, `exercice-${String(ex.numero).padStart(2, '0')}.md`), front + ex.content + '\n', 'utf-8');
    }
    fs.renameSync(tmp, dir);
    fs.unlinkSync(pdf);
    fs.unlinkSync(sidecar);
  }
}

main();
