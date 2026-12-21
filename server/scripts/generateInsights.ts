import '../config';
import { ALL_INSIGHT_KINDS, isInsightKind, type InsightKind } from '../insights';
import type { DocumentCategory } from '../rag';
import {
  InsightsError,
  generateInsightsForDocs,
  getInsightsStatus,
} from '../insightsRunner';

const VALID_CATEGORIES: DocumentCategory[] = ['cours', 'cadres', 'examens', 'series', 'corriges', 'autre'];

function parseArgs() {
  const args = process.argv.slice(2);
  let force = false;
  let doc: string | undefined;
  let statusOnly = false;
  let delayMs: number | undefined;
  let kinds: InsightKind[] | undefined;
  let priorityCategories: DocumentCategory[] | undefined;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--force') force = true;
    else if (args[i] === '--doc' && args[i + 1]) doc = args[++i];
    else if (args[i] === '--status') statusOnly = true;
    else if (args[i] === '--delay' && args[i + 1]) {
      const n = parseInt(args[++i], 10);
      if (Number.isFinite(n) && n >= 0) delayMs = n;
    } else if (args[i] === '--priority' && args[i + 1]) {
      const list = args[++i].split(',').map((c) => c.trim().toLowerCase()).filter(Boolean);
      const invalid = list.filter((c) => !VALID_CATEGORIES.includes(c as DocumentCategory));
      if (invalid.length > 0) {
        console.error(`❌ Catégorie(s) de priorité invalide(s) : ${invalid.join(', ')}. Valeurs acceptées : ${VALID_CATEGORIES.join(', ')}`);
        process.exit(2);
      }
      priorityCategories = list as DocumentCategory[];
    } else if (args[i] === '--kinds' && args[i + 1]) {
      const list = args[++i].split(',').map((k) => k.trim()).filter(Boolean);
      const invalid = list.filter((k) => !isInsightKind(k));
      if (invalid.length > 0) {
        console.error(`❌ Type(s) d'insight invalide(s) : ${invalid.join(', ')}. Valeurs acceptées : ${ALL_INSIGHT_KINDS.join(', ')}`);
        process.exit(2);
      }
      kinds = list as InsightKind[];
    }
  }
  return { force, doc, statusOnly, delayMs, kinds, priorityCategories };
}

async function main() {
  const { force, doc, statusOnly, delayMs, kinds, priorityCategories } = parseArgs();

  if (statusOnly) {
    console.log(JSON.stringify(getInsightsStatus(), null, 2));
    return;
  }

  console.log('🧠 Génération des insights précalculés (documents officiels)...');
  if (doc) console.log(`   Document ciblé : ${doc}`);
  if (force) console.log('   Mode : régénération forcée');
  if (kinds) console.log(`   Types : ${kinds.join(', ')}`);
  if (priorityCategories) console.log(`   Priorité catégories : ${priorityCategories.join(', ')} puis le reste`);

  try {
    const result = await generateInsightsForDocs({
      relativePath: doc,
      force,
      kinds,
      priorityCategories,
      delayMs: delayMs ?? 1200,
    });
    console.log('\n✅ Génération terminée.');
    console.log(`   Fournisseur : ${result.provider} | Modèle : ${result.model}`);
    console.log(`   Documents   : ${result.totalDocs} examinés (${result.skippedDocs} déjà à jour, ${result.failedDocs} échec(s))`);
    console.log(`   Insights    : ${result.generatedCount} généré(s)`);
    console.log(`   Durée       : ${(result.durationMs / 1000).toFixed(1)} s`);
  } catch (err: any) {
    if (err instanceof InsightsError && err.code === 'NO_AI_CONFIG') {
      console.error('\n❌ Aucune configuration IA serveur trouvée.');
      console.error('Exemples :');
      console.error('  Gemini : GEMINI_API_KEY="..." AI_PROVIDER=gemini npm run insights');
      console.error('  Ollama : AI_PROVIDER=custom AI_BASE_URL=http://localhost:11434/v1 AI_MODEL=qwen3.5:4b npm run insights');
      process.exit(2);
    }
    if (err instanceof InsightsError && err.code === 'QUOTA_EXHAUSTED') {
      console.error(`\n⏳ ${err.message}`);
      process.exit(4);
    }
    console.error('\n❌ Échec de la génération :', err?.message || err);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Erreur inattendue :', err);
  process.exit(1);
});
