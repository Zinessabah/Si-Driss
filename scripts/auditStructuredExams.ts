/**
 * Audit déterministe des examens structurés présents dans l'application.
 *
 * Vérifie, sans passer par le modèle :
 * - présence du PDF et cohérence du nombre de pages ;
 * - présence et en-tête de chaque exercice ;
 * - pages, longueur, figures, absence de corrigé et de marqueurs résiduels ;
 * - routage `/examen AAAA session normale|rattrapage` vers le bon document ;
 * - restitution de tous les exercices pour une demande large.
 *
 * Usage : npx tsx scripts/auditStructuredExams.ts [--json]
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { discoverProgrammeFiles, searchLocalDocumentsDetailed } from '../server/rag';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOCS = path.join(ROOT, 'docs', 'programme');
const jsonOnly = process.argv.includes('--json');

interface Issue {
  document: string;
  exercice?: number;
  type: string;
  severite: 'haute' | 'moyenne' | 'basse';
  detail: string;
}

interface Manifest {
  id: string;
  branche: 'PC' | 'SM' | 'ALL';
  categorie?: string;
  annee?: number;
  session?: 'SN' | 'SR' | null;
  pdf: string;
  pages: number;
  exercices: { numero: number; fichier: string; titre?: string; pages?: number[] }[];
}

function pdfPages(pdf: string): number | null {
  try {
    const out = execFileSync('pdfinfo', [pdf], {
      encoding: 'utf-8',
      maxBuffer: 16 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const m = out.match(/^Pages:\s+(\d+)/m);
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}

const ROMAN: Record<string, number> = {
  I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8,
  IX: 9, X: 10, XI: 11, XII: 12,
};

function questionNumbers(content: string): number[] {
  const nums: number[] = [];
  for (const line of content.split('\n')) {
    const m = /^\s*(\d{1,2})\s*(?:[.)\-–]|\s)/.exec(line);
    if (!m) continue;
    const n = Number(m[1]);
    if (n >= 1 && n <= 30) nums.push(n);
  }
  return [...new Set(nums)];
}

function bodyOf(content: string): string {
  return content.replace(/^---[\s\S]*?\n---\n/, '').trim();
}

function exerciseLabel(content: string, fallback: number): string {
  const first = bodyOf(content).split('\n')[0] || '';
  const m = first.match(/\b(?:EXERCICE|Exercice|Exercise|PHYSIQUE)\s*(?:N[°ºo]?\s*)?([IVXLCDM]+|\d{1,2})\b/i);
  return m ? m[1].toUpperCase() : String(fallback);
}

async function main(): Promise<void> {
  await searchLocalDocumentsDetailed('initialisation audit', 'PC', {
    latestUserText: 'initialisation audit',
  });

  const discovered = discoverProgrammeFiles(DOCS).filter(
    (d) => d.category === 'examens' && d.structured
  );
  const issues: Issue[] = [];
  const documents: {
    id: string;
    branche: string;
    annee?: number;
    session?: string | null;
    pages: number;
    exercices: number;
    questions: number;
    figures: number;
    route: 'OK' | 'ECHEC' | 'ERREUR';
    complet: boolean;
  }[] = [];

  // 1. Contrôles structurels et de contenu.
  for (const file of discovered.sort((a, b) => a.relativePath.localeCompare(b.relativePath))) {
    const manifest = file.structured as Manifest;
    const dir = path.dirname(file.absolutePath);
    const realPages = pdfPages(file.absolutePath);
    const docIssues: Issue[] = [];
    let totalQuestions = 0;
    let totalFigures = 0;

    if (realPages === null) {
      docIssues.push({ document: manifest.id, type: 'PDF_ILLISIBLE', severite: 'haute', detail: 'pdfinfo échoue' });
    } else if (realPages !== manifest.pages) {
      docIssues.push({
        document: manifest.id,
        type: 'PAGES_MANIFESTE',
        severite: 'haute',
        detail: `manifeste=${manifest.pages}, PDF=${realPages}`,
      });
    }

    if (!Array.isArray(manifest.exercices) || manifest.exercices.length < 3) {
      docIssues.push({
        document: manifest.id,
        type: 'NB_EXERCICES',
        severite: 'haute',
        detail: `${manifest.exercices?.length ?? 0} exercice(s) déclaré(s)`,
      });
    }

    for (const ex of manifest.exercices || []) {
      const exPath = path.join(dir, ex.fichier);
      if (!fs.existsSync(exPath)) {
        docIssues.push({
          document: manifest.id,
          exercice: ex.numero,
          type: 'FICHIER_ABSENT',
          severite: 'haute',
          detail: ex.fichier,
        });
        continue;
      }
      const content = fs.readFileSync(exPath, 'utf-8');
      const body = bodyOf(content);
      const head = body.split('\n')[0] || '';
      const label = exerciseLabel(content, ex.numero);
      const expected = ROMAN[label] ?? Number(label);
      if (Number.isFinite(expected) && expected !== ex.numero) {
        docIssues.push({
          document: manifest.id,
          exercice: ex.numero,
          type: 'NUMERO_INCOHERENT',
          severite: 'haute',
          detail: `manifeste=${ex.numero}, en-tête=${label}`,
        });
      }
      if (!head) {
        docIssues.push({
          document: manifest.id,
          exercice: ex.numero,
          type: 'EN_TETE_ABSENT',
          severite: 'haute',
          detail: 'première ligne vide',
        });
      }
      if (body.length < 180) {
        docIssues.push({
          document: manifest.id,
          exercice: ex.numero,
          type: 'CONTENU_COURT',
          severite: 'moyenne',
          detail: `${body.length} caractères`,
        });
      }
      if (/^--\s*\d+\s+of\s+\d+\s*--$/m.test(body)) {
        docIssues.push({
          document: manifest.id,
          exercice: ex.numero,
          type: 'MARQUEURS_PAGE',
          severite: 'basse',
          detail: 'marqueurs de page résiduels',
        });
      }
      if (
        /(?:^|\n)\s*(?:R[ée]ponse|Corrig[ée]|CORRIG[ÉE]|Solution|SOLUTION)\s*:/.test(body) &&
        !/QCM|r[ée]ponses?\s+propos/i.test(body)
      ) {
        docIssues.push({
          document: manifest.id,
          exercice: ex.numero,
          type: 'CORRIGE_MELANGE',
          severite: 'haute',
          detail: 'vocabulaire de corrigé détecté',
        });
      }
      const declaredFigures = (ex as { figures?: number }).figures;
      const actualFigures = (body.match(/FIGURE\s*\/\s*SCHÉMA DÉCODÉ/gi) || []).length;
      totalFigures += actualFigures;
      if (typeof declaredFigures === 'number' && declaredFigures !== actualFigures) {
        docIssues.push({
          document: manifest.id,
          exercice: ex.numero,
          type: 'FIGURES_INCOHERENTES',
          severite: 'moyenne',
          detail: `manifeste=${declaredFigures}, fichier=${actualFigures}`,
        });
      }
      const questions = questionNumbers(body);
      totalQuestions += questions.length;
      const pages = ex.pages || [];
      if (pages.length === 0) {
        docIssues.push({
          document: manifest.id,
          exercice: ex.numero,
          type: 'PAGES_ABSENTES',
          severite: 'haute',
          detail: 'aucune page déclarée',
        });
      } else if (
        !pages.every((p, i) => Number.isInteger(p) && p >= 1 && p <= manifest.pages && (i === 0 || p >= pages[i - 1]))
      ) {
        docIssues.push({
          document: manifest.id,
          exercice: ex.numero,
          type: 'PAGES_INVALIDES',
          severite: 'haute',
          detail: pages.join(','),
        });
      }
    }

    // 2. Routage /examen AAAA session X et restitution large.
    let route: 'OK' | 'ECHEC' | 'ERREUR' = 'ERREUR';
    let complet = false;
    let contextText = '';
    if (manifest.annee && manifest.session) {
      const sessionLabel = manifest.session === 'SN' ? 'session normale' : 'rattrapage';
      const query = `${manifest.annee} ${sessionLabel}`;
      try {
        const result = await searchLocalDocumentsDetailed(query, manifest.branche === 'ALL' ? 'PC' : manifest.branche, {
          latestUserText: query,
          forcedCommand: 'examen',
          commandArg: query,
          explicitOfficialRequested: true,
          explicitExamRequested: true,
        });
        contextText = result.contextText || '';
        route = result.officialSource?.name === manifest.id + '.pdf' ? 'OK' : 'ECHEC';
        if (route === 'ECHEC') {
          docIssues.push({
            document: manifest.id,
            type: 'ROUTAGE_EXAMEN',
            severite: 'haute',
            detail: `source=${result.officialSource?.name || 'aucune'}`,
          });
        }
        const sectionCount = (contextText.match(/^---\s*EXERCICE\s+/gm) || []).length;
        complet = sectionCount === manifest.exercices.length;
        if (!complet) {
          docIssues.push({
            document: manifest.id,
            type: 'RESTITUTION_INCOMPLETE',
            severite: 'haute',
            detail: `${sectionCount}/${manifest.exercices.length} exercices dans le contexte`,
          });
        }
      } catch (err: any) {
        docIssues.push({
          document: manifest.id,
          type: 'ERREUR_RECHERCHE',
          severite: 'haute',
          detail: String(err?.message || err),
        });
      }
    }

    issues.push(...docIssues);
    documents.push({
      id: manifest.id,
      branche: manifest.branche,
      annee: manifest.annee,
      session: manifest.session,
      pages: manifest.pages,
      exercices: manifest.exercices.length,
      questions: totalQuestions,
      figures: totalFigures,
      route,
      complet,
    });
  }

  // 3. Couverture PC attendue 2008-2026 × SN/SR.
  const expectedPc = new Set<string>();
  for (let year = 2008; year <= 2026; year++) {
    expectedPc.add(`${year}_SN_PC`);
    expectedPc.add(`${year}_SR_PC`);
  }
  const presentPc = new Set(documents.filter((d) => d.branche === 'PC').map((d) => d.id));
  for (const id of [...expectedPc].filter((id) => !presentPc.has(id)).sort()) {
    issues.push({
      document: id,
      type: 'DOCUMENT_ABSENT',
      severite: 'haute',
      detail: 'sujet PC 2008-2026 attendu mais absent',
    });
  }

  const summary = {
    documents: documents.length,
    exercises: documents.reduce((n, d) => n + d.exercices, 0),
    issues: issues.length,
    high: issues.filter((i) => i.severite === 'haute').length,
    medium: issues.filter((i) => i.severite === 'moyenne').length,
    low: issues.filter((i) => i.severite === 'basse').length,
    routesOk: documents.filter((d) => d.route === 'OK').length,
    complete: documents.filter((d) => d.complet).length,
  };

  if (jsonOnly) {
    console.log(JSON.stringify({ summary, documents, issues }, null, 2));
    return;
  }

  console.log(`Documents: ${summary.documents} | Exercices: ${summary.exercises}`);
  console.log(`Routage /examen OK: ${summary.routesOk}/${summary.documents}`);
  console.log(`Restitution complète: ${summary.complete}/${summary.documents}`);
  console.log(`Anomalies: ${summary.issues} (haute=${summary.high}, moyenne=${summary.medium}, basse=${summary.low})`);
  if (issues.length) {
    console.log('\nDétail:');
    for (const issue of issues) {
      const ex = issue.exercice ? ` ex${issue.exercice}` : '';
      console.log(` - [${issue.severite}] ${issue.document}${ex} ${issue.type}: ${issue.detail}`);
    }
  } else {
    console.log('Aucune anomalie déterministe détectée.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
