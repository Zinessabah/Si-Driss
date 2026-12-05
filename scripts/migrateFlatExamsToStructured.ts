/**
 * Migre les examens « plats » (PDF + .extracted.txt) vers la structure :
 *   <ID>/examen.json + <ID>/<ID>.pdf + exercice-XX.md
 *
 * Par défaut : dry-run. Utiliser --apply pour écrire.
 * Options : --branch=PC|SM --limit=N
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import {
  refreshDocumentsCache,
  discoverProgrammeFiles,
  extractExamExercise,
  computeExamPageRange,
} from '../server/rag';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOCS = path.join(ROOT, 'docs', 'programme');
const args = process.argv.slice(2);
const apply = args.includes('--apply');
const branchArg = (args.find((a) => a.startsWith('--branch='))?.split('=')[1] || 'PC').toUpperCase();
const limit = Number(args.find((a) => a.startsWith('--limit='))?.split('=')[1] || Infinity);
const only = args.find((a) => a.startsWith('--only='))?.split('=')[1]?.toUpperCase();
const roman: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8 };
const arabic: Record<string, number> = { الاول: 1, الثاني: 2, الثالث: 3, الرابع: 4, الخامس: 5 };

function detectMaxExercise(raw: string): number {
  let max = 0;
  // Le (?![\\p{L}\\d]) évite de lire « l'exercice vise… » comme « exercice V ».
  const re = /(?:Exercice|EXERCICE|Exercise|EXERCISE)\s*(?:N[°º]\s*)?(VIII|VII|VI|IV|V|III|II|I|\d{1,2})(?![\p{L}\d])|التمرين\s*(الاول|الأول|الثاني|الثالث|الرابع|الخامس)/giu;
  for (const m of raw.matchAll(re)) {
    const token = (m[1] || '').toUpperCase();
    const arToken = (m[2] || '').replace('الأول', 'الاول');
    const n = /^\d+$/.test(token) ? Number(token) : roman[token] || arabic[arToken] || 0;
    if (n > max && n <= 20) max = n;
  }
  return max;
}

function pdfPages(pdf: string): number {
  try {
    return Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [pdf], { encoding: 'utf-8' }))?.[1] || 0);
  } catch {
    return 0;
  }
}

function displayTitle(text: string): string {
  const line = text.split('\n').map((l) => l.trim()).find((l) => l.length > 0) || '';
  return line.replace(/[*#|]/g, '').replace(/^Barème\s+/i, '').slice(0, 120).trim();
}

function parsePoints(text: string): number | null {
  const m = /(\d+(?:[.,]\d+)?)\s*points?/i.exec(text.slice(0, 300));
  return m ? Number(m[1].replace(',', '.')) : null;
}

async function main() {
  await refreshDocumentsCache(true);
  const docs = discoverProgrammeFiles(DOCS).filter(
    (d) =>
      d.category === 'examens' &&
      !d.structured &&
      d.branch === branchArg &&
      d.name.toLowerCase().endsWith('.pdf') &&
      fs.existsSync(`${d.absolutePath}.extracted.txt`) &&
      (!only || d.name.toUpperCase().includes(only))
  );

  console.log(`Mode ${apply ? 'APPLY' : 'DRY-RUN'} — branche ${branchArg} — candidats ${docs.length}`);
  const skipped: string[] = [];
  let migrated = 0;
  let processed = 0;

  for (const doc of docs) {
    if (processed >= limit) break;
    processed++;
    const rel = path.relative(DOCS, doc.absolutePath).replace(/\\/g, '/');
    const id = path.basename(doc.name, '.pdf');
    const raw = fs.readFileSync(`${doc.absolutePath}.extracted.txt`, 'utf-8');
    if (/Answer elements|Marking scheme/i.test(raw)) {
      skipped.push(`${rel}: corrigé mélangé au sujet`);
      continue;
    }
    const maxExercise = detectMaxExercise(raw);
    if (maxExercise < 3) {
      skipped.push(`${rel}: exercices insuffisants détectés (${maxExercise})`);
      continue;
    }

    const exercises: {
      numero: number;
      fichier: string;
      titre: string;
      pages: number[];
      points: number | null;
      figures: number;
      content: string;
    }[] = [];
    let failure = '';
    for (let n = 1; n <= maxExercise; n++) {
      const result = extractExamExercise(raw, null, n);
      const length = result.exerciseText.trim().length;
      // 5900+ = repli sur le document entier tronqué à 6000 caractères.
      if (!result.matchedSection || length < 150 || length >= 5900) {
        failure = `exercice ${n} non extrait (${length} car.)`;
        break;
      }
      const markerIdx = raw.indexOf('=== TRANSCRIPTION VISUELLE');
      const body = markerIdx === -1 ? raw : raw.slice(0, markerIdx);
      const { pages } = computeExamPageRange(body, result.rawStart, result.rawEnd, result.matchedSection, null);
      const clean = result.exerciseText
        .replace(/^--\s*\d+\s+of\s+\d+\s*--\s*$/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      const content =
        clean + (result.visualText.trim() ? `\n\n## Figures\n\n${result.visualText.trim()}` : '');
      exercises.push({
        numero: n,
        fichier: `exercice-${String(n).padStart(2, '0')}.md`,
        titre: displayTitle(clean),
        pages,
        points: parsePoints(clean),
        figures: (result.visualText.match(/FIGURE\s*\/\s*SCHÉMA DÉCODÉ/gi) || []).length,
        content,
      });
    }
    if (failure) {
      skipped.push(`${rel}: ${failure}`);
      continue;
    }

    const parent = path.dirname(doc.absolutePath);
    const dir = path.join(parent, id);
    if (apply && fs.existsSync(dir)) {
      skipped.push(`${rel}: dossier ${id}/ déjà présent`);
      continue;
    }
    migrated++;
    console.log(`OK ${rel} → ${id}/ (${exercises.length} exercices)`);
    if (!apply) continue;
    const backup = path.join('/tmp/rag-structured-migration-backup', id);
    fs.mkdirSync(backup, { recursive: true });
    fs.copyFileSync(doc.absolutePath, path.join(backup, doc.name));
    fs.copyFileSync(`${doc.absolutePath}.extracted.txt`, path.join(backup, `${doc.name}.extracted.txt`));

    const tmp = path.join(parent, `.${id}.migrating-${process.pid}`);
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    fs.copyFileSync(doc.absolutePath, path.join(tmp, `${id}.pdf`));
    const manifest = {
      id,
      branche: branchArg,
      categorie: 'examens',
      annee: Number(/(20\d\d)/.exec(id)?.[1]) || null,
      session: /SN/i.test(id) ? 'SN' : /SR/i.test(id) ? 'SR' : null,
      titre: `Examen ${id}`,
      pdf: `${id}.pdf`,
      pages: pdfPages(doc.absolutePath),
      exercices: exercises.map((ex) => ({
        numero: ex.numero,
        fichier: ex.fichier,
        titre: ex.titre,
        pages: ex.pages,
        ...(ex.points !== null ? { points: ex.points } : {}),
        figures: ex.figures,
      })),
    };
    fs.writeFileSync(path.join(tmp, 'examen.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
    for (const ex of exercises) {
      const front = [
        '---',
        `document: ${id}`,
        `branche: ${branchArg}`,
        'categorie: examens',
        `exercice: ${ex.numero}`,
        `titre: "${ex.titre.replace(/"/g, "'")}"`,
        `pages: ${JSON.stringify(ex.pages)}`,
        ...(ex.points !== null ? [`points: ${ex.points}`] : []),
        `source_pdf: ${id}.pdf`,
        '---',
        '',
      ].join('\n');
      fs.writeFileSync(path.join(tmp, ex.fichier), front + ex.content + '\n', 'utf-8');
    }
    fs.renameSync(tmp, dir);
    fs.unlinkSync(doc.absolutePath);
    fs.unlinkSync(`${doc.absolutePath}.extracted.txt`);
  }

  console.log(`\nMigrés: ${migrated} | Ignorés: ${skipped.length}`);
  for (const s of skipped) console.log(' -', s);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
