import '../config';
import fs from 'fs';
import path from 'path';
import { DOCS_DIR, ROOT_DIR } from '../config';
import { discoverProgrammeFiles, searchLocalDocumentsDetailed } from '../rag';
import type { DocumentBranch } from '../rag';

interface EvalCase {
  id: string;
  question: string;
  branch: 'PC' | 'SM';
  kind: 'exact' | 'semantic';
  expectedDocs: string[];
  expectedExercise?: number;
}

type Mode = 'lexical' | 'vector' | 'compare';

interface CaseResult {
  id: string;
  kind: EvalCase['kind'];
  hit: boolean;
  matchedDoc: string | null;
  leakedDocs: string[];
  lexicalHit?: boolean;
  vectorHit?: boolean;
  vectorAvailable?: boolean;
  latencyMs: number;
}

const CASES_PATH = path.join(ROOT_DIR, 'server', 'ragEvalCases.json');

function parseArgs(): { mode: Mode; filterId: string | null; branch: DocumentBranch | null; json: boolean } {
  const args = process.argv.slice(2);
  let mode: Mode = 'compare';
  let filterId: string | null = null;
  let branch: DocumentBranch | null = null;
  let json = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--mode' && args[i + 1]) {
      const m = args[++i];
      if (m === 'lexical' || m === 'vector' || m === 'compare') mode = m;
    } else if (arg === '--id' && args[i + 1]) {
      filterId = args[++i];
    } else if (arg === '--branch' && args[i + 1]) {
      const b = args[++i].toUpperCase();
      if (b === 'PC' || b === 'SM' || b === 'ALL') branch = b as DocumentBranch;
    } else if (arg === '--json') {
      json = true;
    }
  }
  return { mode, filterId, branch, json };
}

function normalizePath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^docs\/programme\//, '').replace(/^\/+/, '');
}

/**
 * Retrouve les documents cités dans le contexte retourné par le RAG.
 * Le contexte contient le nom de fichier dans ses en-têtes ; on le compare aux
 * fichiers réellement découverts pour en déduire le chemin et la filière.
 */
function findReferencedDocs(contextText: string, files: ReturnType<typeof discoverProgrammeFiles>) {
  const referenced: { relativePath: string; branch: string; name: string }[] = [];
  if (!contextText) return referenced;
  for (const f of files) {
    if (f.name && contextText.includes(f.name)) {
      referenced.push({ relativePath: normalizePath(f.relativePath), branch: f.branch, name: f.name });
    }
  }
  return referenced;
}

async function runOne(c: EvalCase, files: ReturnType<typeof discoverProgrammeFiles>, mode: Mode) {
  const opts: any = { latestUserText: c.question };
  if (mode === 'lexical') opts.useVector = false;
  if (mode === 'vector') opts.useVector = true;

  const started = Date.now();
  const result = await searchLocalDocumentsDetailed(c.question, c.branch, opts);
  const latencyMs = Date.now() - started;

  const expected = new Set(c.expectedDocs.map(normalizePath));
  const referenced = findReferencedDocs(result.contextText, files);
  const officialPath = result.officialSource ? normalizePath(result.officialSource.relativePath) : null;

  const matchedDoc =
    (officialPath && expected.has(officialPath) ? officialPath : null) ||
    referenced.find((r) => expected.has(r.relativePath))?.relativePath ||
    null;

  // Détection de fuite inter-filière : un document de l'autre filière (jamais ALL)
  // ne doit jamais apparaître dans le contexte, sauf s'il fait partie des attendus.
  const opposite = c.branch === 'PC' ? 'SM' : 'PC';
  const leaked = new Set<string>();
  for (const r of referenced) {
    if (r.branch === opposite && !expected.has(r.relativePath)) {
      leaked.add(r.relativePath);
    }
  }
  if (officialPath) {
    const offFile = files.find((f) => normalizePath(f.relativePath) === officialPath);
    if (offFile && offFile.branch === opposite && !expected.has(officialPath)) {
      leaked.add(officialPath);
    }
  }

  return {
    hit: Boolean(matchedDoc),
    matchedDoc,
    leakedDocs: [...leaked],
    latencyMs,
    vectorAvailable:
      typeof (result as any).vectorRagUsed === 'boolean' ? (result as any).vectorRagUsed : undefined,
  };
}

async function main() {
  const { mode, filterId, branch, json } = parseArgs();
  const allCases = JSON.parse(fs.readFileSync(CASES_PATH, 'utf-8')) as EvalCase[];
  const cases = allCases.filter(
    (c) => (!filterId || c.id === filterId) && (!branch || branch === 'ALL' || c.branch === branch)
  );
  const files = discoverProgrammeFiles(DOCS_DIR);

  if (cases.length === 0) {
    console.error('Aucun cas d’évaluation ne correspond au filtre.');
    process.exit(1);
  }

  const results: CaseResult[] = [];

  for (const c of cases) {
    if (mode === 'compare') {
      const lexical = await runOne(c, files, 'lexical');
      const vector = await runOne(c, files, 'vector');
      results.push({
        id: c.id,
        kind: c.kind,
        hit: vector.hit || lexical.hit,
        matchedDoc: vector.matchedDoc || lexical.matchedDoc,
        leakedDocs: [...new Set([...lexical.leakedDocs, ...vector.leakedDocs])],
        lexicalHit: lexical.hit,
        vectorHit: vector.hit,
        vectorAvailable: vector.vectorAvailable,
        latencyMs: lexical.latencyMs + vector.latencyMs,
      });
    } else {
      const r = await runOne(c, files, mode);
      results.push({
        id: c.id,
        kind: c.kind,
        hit: r.hit,
        matchedDoc: r.matchedDoc,
        leakedDocs: r.leakedDocs,
        ...(mode === 'lexical' ? { lexicalHit: r.hit } : { vectorHit: r.hit }),
        vectorAvailable: r.vectorAvailable,
        latencyMs: r.latencyMs,
      });
    }
  }

  if (json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    console.log(`\n📊 Évaluation RAG — mode: ${mode} — ${results.length} cas\n`);
    for (const r of results) {
      const icon = r.hit ? '✅' : '❌';
      const details =
        mode === 'compare'
          ? `lexical=${r.lexicalHit ? 'ok' : 'non'} | vectoriel=${r.vectorAvailable === false ? 'indispo' : r.vectorHit ? 'ok' : 'non'}`
          : `${r.latencyMs} ms`;
      console.log(`${icon} [${r.kind}] ${r.id} — ${r.matchedDoc || 'aucun document attendu trouvé'} (${details})`);
      if (r.leakedDocs.length > 0) {
        console.log(`   ⚠️ FUITE INTER-FILIÈRE : ${r.leakedDocs.join(', ')}`);
      }
    }
  }

  const total = results.length;
  const hits = results.filter((r) => r.hit).length;
  const leaks = results.reduce((acc, r) => acc + r.leakedDocs.length, 0);
  const exact = results.filter((r) => r.kind === 'exact');
  const semantic = results.filter((r) => r.kind === 'semantic');
  const rate = (arr: CaseResult[]) => (arr.length ? Math.round((arr.filter((r) => r.hit).length / arr.length) * 100) : 0);

  console.log('\n──────────────────────────────────────────────');
  console.log(`Exact    : ${exact.filter((r) => r.hit).length}/${exact.length} (${rate(exact)}%)`);
  console.log(`Sémantique: ${semantic.filter((r) => r.hit).length}/${semantic.length} (${rate(semantic)}%)`);
  console.log(`Global   : ${hits}/${total} (${Math.round((hits / total) * 100)}%)`);
  console.log(`Fuite inter-filière : ${leaks}`);
  if (mode === 'compare') {
    const lexHits = results.filter((r) => r.lexicalHit).length;
    const vecResults = results.filter((r) => r.vectorAvailable !== false);
    const vecHits = results.filter((r) => r.vectorHit).length;
    console.log(`Lexical  : ${lexHits}/${total} (${Math.round((lexHits / total) * 100)}%)`);
    console.log(
      `Vectoriel: ${vecHits}/${vecResults.length} sur les cas où l'index est disponible (${vecResults.length}/${total} cas)`
    );
  }
}

main().catch((err) => {
  console.error('Erreur évaluation RAG :', err);
  process.exit(1);
});
