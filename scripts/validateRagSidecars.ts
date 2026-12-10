/**
 * Valide l'intégrité structurelle des sidecars RAG (examens + séries).
 *
 * Objectif : bloquer en CI les régressions qui ont causé des pertes de texte :
 * - en-tête d'exercice enfermé dans une ligne de tableau Markdown ;
 * - marqueurs de page incohérents avec le PDF ;
 * - plusieurs blocs TRANSCRIPTION VISUELLE ;
 * - corrigé mélangé à un sujet d'examen ;
 * - exercice non détecté par extractExamExercise.
 *
 * Usage : npx tsx scripts/validateRagSidecars.ts
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { extractExamExercise } from '../server/rag';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOCS = path.join(ROOT, 'docs', 'programme');

interface Issue {
  file: string;
  message: string;
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile() && entry.name.endsWith('.extracted.txt')) out.push(full);
  }
  return out;
}

function pdfPageCount(pdf: string): number | null {
  try {
    const info = execFileSync('pdfinfo', [pdf], {
      encoding: 'utf-8',
      maxBuffer: 16 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const match = info.match(/^Pages:\s+(\d+)/m);
    return match ? Number(match[1]) : null;
  } catch {
    return null;
  }
}

function walkManifests(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (fs.existsSync(path.join(full, 'examen.json')) || fs.existsSync(path.join(full, 'serie.json'))) {
        out.push(full);
      } else {
        out.push(...walkManifests(full));
      }
    }
  }
  return out;
}

function validateStructuredExams(issues: Issue[]): number {
  let checked = 0;
  for (const dir of walkManifests(DOCS)) {
    const rel = path.relative(DOCS, dir).replace(/\\/g, '/');
    const manifestName = fs.existsSync(path.join(dir, 'examen.json')) ? 'examen.json' : 'serie.json';
    const manifestPath = path.join(dir, manifestName);
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
        id?: string;
        pdf?: string;
        pages?: number;
        mode?: 'segments' | 'single';
        exercices?: { numero?: number; fichier?: string; pages?: number[] }[];
      };
      checked++;
      const pdf = path.join(dir, manifest.pdf || 'source.pdf');
      if (!fs.existsSync(pdf)) {
        issues.push({ file: `${rel}/${manifestName}`, message: 'PDF source introuvable' });
        continue;
      }
      const expected = pdfPageCount(pdf);
      if (expected !== null && manifest.pages !== expected) {
        issues.push({
          file: `${rel}/${manifestName}`,
          message: `pages du manifeste (${manifest.pages}) différentes du PDF (${expected})`,
        });
      }
      const exercises = Array.isArray(manifest.exercices) ? manifest.exercices : [];
      if (exercises.length === 0) {
        issues.push({ file: `${rel}/${manifestName}`, message: 'aucun exercice déclaré' });
      }
      const seen = new Set<number>();
      for (const ex of exercises) {
        if (!ex.fichier) {
          issues.push({ file: `${rel}/${manifestName}`, message: 'exercice sans fichier' });
          continue;
        }
        const exPath = path.join(dir, ex.fichier);
        if (!fs.existsSync(exPath)) {
          issues.push({ file: `${rel}/${ex.fichier}`, message: 'fichier déclaré absent' });
          continue;
        }
        if (typeof ex.numero === 'number') {
          if (seen.has(ex.numero)) issues.push({ file: `${rel}/${manifestName}`, message: `exercice ${ex.numero} dupliqué` });
          seen.add(ex.numero);
        }
        const content = fs.readFileSync(exPath, 'utf-8');
        if (!content.startsWith('---')) {
          issues.push({ file: `${rel}/${ex.fichier}`, message: 'front matter absent' });
        }
        if (/^--\s*\d+\s+of\s+\d+\s*--$/m.test(content)) {
          issues.push({ file: `${rel}/${ex.fichier}`, message: 'marqueurs de page résiduels' });
        }
        if (content.trim().length < 300) {
          issues.push({ file: `${rel}/${ex.fichier}`, message: 'contenu trop court' });
        }
        const bodyStart = content.replace(/^---[\s\S]*?\n---\n/, '').trimStart().split('\n')[0] || '';
        if (typeof ex.numero === 'number' && manifest.mode !== 'single') {
          const roman = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][ex.numero] || '';
          const numberPattern = roman ? `(?:${ex.numero}|${roman})` : String(ex.numero);
          const headingOk = new RegExp(
            `^[^\\p{L}\\p{N}]*(?:(?:BAR[ÈE]ME|PHYSIQUE|CHIMIE|PHYSICS|CHEMISTRY|MATI[EÈ]RE)\\s+)?(?:Exercice|Exercise|EXERCICE|EXERCISE)\\s*(?:N[°º]\\s*)?${numberPattern}\\b|^[^\\p{L}\\p{N}]*PHYSIQUE\\s+${numberPattern}\\b`,
            'iu'
          ).test(bodyStart);
          if (!headingOk) {
            issues.push({
              file: `${rel}/${ex.fichier}`,
              message: `l’exercice ${ex.numero} ne commence pas par son en-tête : « ${bodyStart.slice(0, 60)} »`,
            });
          }
        }
        if (Array.isArray(ex.pages) && ex.pages.length > 0) {
          const maxPage = typeof manifest.pages === 'number' ? manifest.pages : 0;
          const invalid = ex.pages.some((p) => !Number.isInteger(p) || p < 1 || (maxPage > 0 && p > maxPage));
          const sorted = ex.pages.every((p, i) => i === 0 || p >= ex.pages![i - 1]);
          if (invalid || !sorted) {
            issues.push({ file: `${rel}/${manifestName}`, message: `pages invalides pour l’exercice ${ex.numero}` });
          }
        }
      }
    } catch (err: any) {
      issues.push({ file: `${rel}/${manifestName}`, message: `manifeste illisible : ${err?.message || err}` });
    }
  }
  return checked;
}

function main(): void {
  if (!fs.existsSync(DOCS)) {
    console.error(`Dossier introuvable : ${DOCS}`);
    process.exit(1);
  }

  const issues: Issue[] = [];
  let checked = 0;

  for (const sidecar of walk(DOCS)) {
    const rel = path.relative(DOCS, sidecar).replace(/\\/g, '/');
    if (!rel.includes('/examens/') && !rel.includes('/series/')) continue;
    // Les dossiers structurés sont validés exercice par exercice. Un sidecar
    // laissé à côté du PDF ne doit pas être interprété comme un document plat.
    const parent = path.dirname(sidecar);
    if (
      fs.existsSync(path.join(parent, 'examen.json')) ||
      fs.existsSync(path.join(parent, 'serie.json'))
    ) {
      continue;
    }

    checked++;
    const text = fs.readFileSync(sidecar, 'utf-8');
    const pdf = sidecar.replace(/\.extracted\.txt$/, '');
    const isCorrection = /\/corriges\//i.test(rel);
    const body = text.split('=== TRANSCRIPTION VISUELLE DES SCHÉMAS & GRAPHES')[0];

    const markers = [...body.matchAll(/^--\s*(\d+)\s+of\s+(\d+)\s*--$/gm)];
    const maxPage = markers.reduce((m, x) => Math.max(m, Number(x[1])), 0);
    const declared = markers.reduce((m, x) => Math.max(m, Number(x[2])), 0);
    const expected = pdfPageCount(pdf);

    if (!isCorrection && expected !== null && (maxPage !== expected || declared !== expected)) {
      issues.push({
        file: rel,
        message: `marqueurs de page incohérents : max=${maxPage}, déclaré=${declared}, PDF=${expected}`,
      });
    }

    if ((text.match(/=== TRANSCRIPTION VISUELLE DES SCHÉMAS & GRAPHES/g) || []).length > 1) {
      issues.push({ file: rel, message: 'plusieurs blocs TRANSCRIPTION VISUELLE' });
    }

    for (const line of body.split('\n')) {
      if (line.trim().startsWith('|') && /(?:Exercice|Exercise|EXERCICE|EXERCISE)\s*(?:I{1,3}V?|IV|V|\d+)/i.test(line)) {
        issues.push({ file: rel, message: 'en-tête d’exercice enfermé dans une ligne de tableau Markdown' });
        break;
      }
    }

    if (!isCorrection && /Answer elements|Marking scheme/i.test(text)) {
      issues.push({ file: rel, message: 'texte de corrigé présent dans un sujet d’examen' });
    }

    if (!isCorrection) {
      for (let n = 1; n <= 5; n++) {
        const result = extractExamExercise(text, null, n);
        if (result.matchedSection && result.exerciseText.trim().length < 40) {
          issues.push({ file: rel, message: `exercice ${n} extrait mais quasi vide` });
        }
      }
    }

    try {
      const sidecarMtime = fs.statSync(sidecar).mtimeMs;
      const pdfMtime = fs.statSync(pdf).mtimeMs;
      if (!isCorrection && pdfMtime > sidecarMtime + 1000) {
        issues.push({ file: rel, message: 'sidecar plus ancien que le PDF (risque d’écrasement par extraction vide)' });
      }
    } catch {
      // PDF absent : signalé par les contrôles de pages si nécessaire.
    }
  }

  const structuredChecked = validateStructuredExams(issues);
  console.log(`Sidecars examens/séries contrôlés : ${checked}`);
  console.log(`Documents structurés contrôlés : ${structuredChecked}`);
  if (issues.length === 0) {
    console.log('Aucune anomalie structurelle détectée.');
    return;
  }

  console.error(`Anomalies détectées : ${issues.length}`);
  for (const issue of issues) console.error(` - ${issue.file} : ${issue.message}`);
  process.exit(1);
}

main();
