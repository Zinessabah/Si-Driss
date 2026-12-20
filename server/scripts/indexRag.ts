import '../config';
import {
  RagIndexError,
  buildRagIndex,
  getRagIndexStatus,
} from '../ragIndexer';
import { EmbeddingError } from '../embeddings';

function parseArgs() {
  const args = process.argv.slice(2);
  let force = false;
  let doc: string | undefined;
  let statusOnly = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--force') force = true;
    else if (args[i] === '--doc' && args[i + 1]) doc = args[++i];
    else if (args[i] === '--status') statusOnly = true;
  }
  return { force, doc, statusOnly };
}

async function main() {
  const { force, doc, statusOnly } = parseArgs();

  if (statusOnly) {
    console.log(JSON.stringify(getRagIndexStatus(), null, 2));
    return;
  }

  console.log('🔎 Indexation vectorielle du corpus officiel Si Driss...');
  if (doc) console.log(`   Document ciblé : ${doc}`);
  if (force) console.log('   Mode : reconstruction forcée');

  try {
    const result = await buildRagIndex({
      force,
      relativePath: doc,
      delayMs: 0,
    });
    console.log('\n✅ Index vectoriel construit.');
    console.log(`   Fournisseur : ${result.provider} | Modèle : ${result.model} | Dimension : ${result.dim}`);
    console.log(`   Documents   : ${result.totalDocs} indexés (${result.skippedDocs} inchangés, ${result.failedDocs} échecs)`);
    console.log(`   Chunks      : ${result.totalChunks} au total, ${result.embeddedChunks} embarqués`);
    console.log(`   Durée       : ${(result.durationMs / 1000).toFixed(1)} s`);
    console.log(`   Dossier     : ${result.indexDir}`);
  } catch (err: any) {
    if (err instanceof RagIndexError && err.code === 'NO_EMBEDDING_CONFIG') {
      console.error('\n❌ Aucune configuration d’embedding trouvée.');
      console.error('Exemples :');
      console.error('  Ollama local : EMBEDDING_PROVIDER=ollama EMBEDDING_MODEL=nomic-embed-text OLLAMA_BASE_URL=http://localhost:11434/v1 npm run rag:index');
      console.error('  Gemini       : GEMINI_API_KEY="AIza..." EMBEDDING_PROVIDER=gemini EMBEDDING_MODEL=gemini-embedding-001 npm run rag:index');
      process.exit(2);
    }
    if (err instanceof EmbeddingError) {
      console.error(`\n❌ Erreur d’embedding : ${err.message}`);
      process.exit(3);
    }
    console.error('\n❌ Échec de l’indexation :', err?.message || err);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Erreur inattendue :', err);
  process.exit(1);
});
