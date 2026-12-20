# RAG vectoriel Si Driss — architecture et exploitation

Le RAG vectoriel complète la recherche mots-clés existante sans la remplacer :
les routes déterministes (examen national, cours, série, cadre, commandes `/…`)
restent prioritaires et autoritaires. Le vectoriel intervient sur la **route
générale** (questions formulées naturellement, reformulations, recherche
transversale) avec **repli automatique** sur les mots-clés si la configuration
ou l'index ne sont pas disponibles.

## Architecture

```
Question élève
   │
   ├─► Routes prioritaires (examen / cours / série / cadre)  → inchangées
   │
   └─► Route générale hybride
         ├─ embedding de la requête (config serveur)
         ├─ recherche cosinus top-K, filtre strict PC/SM/ALL AVANT scoring
         ├─ ré-ordonnancement : similarité + bonus mots-clés + bonus thème
         ├─ contexte : 5 chunks max, en-têtes document/page/exercice + officialSource
         └─ si indisponible ou 0 résultat : RAG mots-clés existant
```

Modules :

| Fichier | Rôle |
|---|---|
| `server/embeddings.ts` | Client d'embeddings (Gemini natif ou endpoint OpenAI-compatible), lots, reprise 429/5xx, cache LRU des requêtes |
| `server/ragChunker.ts` | Découpage structurel : 1 chunk par exercice (structurés), par page + unités (cours/cadres), chunks figures ; ne coupe jamais une formule LaTeX |
| `server/vectorStore.ts` | Manifeste JSON + `vectors.bin` (Float32Array normalisés), écriture atomique, recherche cosinus filtrée par filière |
| `server/ragIndexer.ts` | Construction incrémentale par hash de document, reprise, retrait des documents supprimés |
| `server/ragVector.ts` | Disponibilité auto, réglages, recherche vectorielle de requête |
| `server/routes/ragIndex.ts` | Routes admin de statut et de lancement |
| `server/scripts/indexRag.ts` | CLI `npm run rag:index` |
| `server/scripts/evalRag.ts` | Évaluation `npm run rag:eval` (jeu `server/ragEvalCases.json`) |

## Configuration

Variables d'environnement (voir `.env.example`) :

| Variable | Défaut | Description |
|---|---|---|
| `EMBEDDING_PROVIDER` | auto | `gemini`, `openai`, `mistral`, `openrouter`, `ollama`, `custom` |
| `EMBEDDING_MODEL` | selon fournisseur | `gemini-embedding-001`, `text-embedding-3-small`, `mistral-embed`, `nomic-embed-text`… |
| `EMBEDDING_API_KEY` | clé du fournisseur / `GEMINI_API_KEY` | Clé dédiée aux embeddings |
| `EMBEDDING_BASE_URL` | selon fournisseur | Ex. `http://localhost:11434/v1` pour Ollama |
| `EMBEDDING_BATCH_SIZE` | `32` | Textes par requête (1–128) |
| `VECTOR_RAG_ENABLED` | auto | `true`/`false`/`auto` — auto active dès que config + index compatibles |
| `VECTOR_RAG_TOP_K` | `5` | Chunks injectés dans le contexte |
| `VECTOR_RAG_MIN_SCORE` | `0.35` | Seuil de similarité cosinus minimal |
| `RAG_INDEX_DIR` | `data/embeddings` | Dossier de l'index (volume Docker `./data:/app/data`) |

> ⚠️ L'index et les requêtes doivent utiliser **le même modèle** d'embedding.
> En cas de changement de fournisseur/modèle, l'index est détecté comme
> incompatible et la reconstruction est automatique (ou via `--force`).

## Commandes

```bash
# Construire / mettre à jour l'index (incrémental)
EMBEDDING_PROVIDER=ollama EMBEDDING_MODEL=nomic-embed-text \
OLLAMA_BASE_URL=http://localhost:11434/v1 npm run rag:index

# Reconstruire entièrement
npm run rag:index -- --force

# Réindexer un seul document (les autres sont conservés)
npm run rag:index -- --doc "PC/cours/Dipole RC.pdf" --force

# État de l'index et de la configuration
npm run rag:index -- --status

# Évaluer (lexical / vectoriel / comparaison)
npm run rag:eval -- --mode compare
```

Routes d'administration (en-tête `x-admin-token` requis si `ADMIN_TOKEN` est défini) :

- `GET /api/admin/rag/index/status`
- `POST /api/admin/rag/index` — corps `{ "force"?: boolean, "relativePath"?: string }`

## Évaluation (A6)

Jeu de 26 cas (`server/ragEvalCases.json`) : 12 questions exactes + 14 questions
sémantiques (paraphrases, questions transversales, 2 questions en arabe), PC et SM.

Index de test : 82 documents, 1 841 chunks, `nomic-embed-text` (768 dimensions, Ollama CPU).

| Mode | Exact | Sémantique | Global | Fuites PC/SM |
|---|---|---|---|---|
| Mots-clés (avant) | 12/12 (100 %) | 3/14 (21 %) | 15/26 (58 %) | 0 |
| **Hybride vectoriel** | **12/12 (100 %)** | **12/14 (86 %)** | **24/26 (92 %)** | **0** |

- Seuil `VECTOR_RAG_MIN_SCORE` stable de 0,25 à 0,55 sur ce jeu (24/26 à chaque valeur).
- Les 2 échecs sont les questions en **arabe** : `nomic-embed-text` est
  anglophone et ne relie pas correctement l'arabe au contenu français/arabe.
  Pour un usage bilingue complet, utiliser un modèle multilingue
  (`EMBEDDING_MODEL=bge-m3` avec Ollama, ou un modèle Gemini) et reconstruire l'index.

## Sécurité et confidentialité

- Seuls les documents officiels du programme sont indexés (les documents
  personnels de l'élève restent dans son navigateur / IndexedDB).
- L'étanchéité PC/SM est appliquée par métadonnée `branch` **avant** le scoring,
  doublée d'une vérification dans la recherche et couverte par des tests dédiés.
- La question de l'élève est envoyée au fournisseur d'embedding configuré
  (Ollama local = 100 % hors-ligne).
