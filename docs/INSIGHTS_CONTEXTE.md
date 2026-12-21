# Insights précalculés, contexte « résumé » et budget de tokens (Phase B)

Cette phase complète le RAG vectoriel de la Phase A : elle précalcule des
résumés fidèles par document officiel et permet de les utiliser comme contexte
de chat à la place du texte intégral, avec un budget de contexte maîtrisé.

## 1. Insights précalculés

Un insight est la sortie d'un prompt sauvegardé exécuté sur un document
officiel :

| Type (`kind`) | Contenu | Catégories |
|---|---|---|
| `resume_dense` | Résumé dense et fidèle (400–700 mots) | tous |
| `points_cles` | 10–20 puces : définitions, formules, méthodes | tous |
| `pieges_bareme` | Pièges classiques et attentes du barème national | `examens`, `series` |

- **Stockage** : sidecar `<document>.insights.json` à côté de
  `<document>.extracted.txt` (ignoré par git via `*.insights.json`, volume
  Docker `./docs/programme` déjà persistant).
- **Invalidation** : le fichier stocke le hash SHA-256 du texte source
  (`readDocumentFullText`). Si le PDF, l'OCR ou le texte extrait change, les
  insights deviennent périmés et sont régénérés ; un repli sur le texte complet
  est immédiat en attendant.
- **Règle « Zéro Invention »** : les prompts (`server/insightPrompts.ts`)
  interdisent toute donnée absente du document, conservent le LaTeX et les
  numéros d'exercices/pages.

### Génération (configuration IA **serveur** uniquement, jamais la clé d'un élève)

```bash
# Tous les documents (incrémental : seuls les documents modifiés sont traités)
GEMINI_API_KEY="..." AI_PROVIDER=gemini npm run insights

# Un seul document, en régénérant tout
npm run insights -- --doc "PC/cours/Dipole RC.pdf" --force

# Seulement certains types, avec un délai entre appels (ms)
npm run insights -- --kinds resume_dense,points_cles --delay 1500

# État de la configuration et des sidecars existants
npm run insights -- --status
```

Variables : `AI_PROVIDER`, `AI_MODEL`, clé du fournisseur (`GEMINI_API_KEY`,
`OPENAI_API_KEY`…) ou `AI_BASE_URL`/`OLLAMA_BASE_URL` (fournisseur `custom`).
Réglages : `INSIGHTS_DELAY_MS` (défaut 1200 ms), `SI_DRISS_INSIGHT_MAX_INPUT_TOKENS`
(défaut 30000).

Routes d'administration (`x-admin-token` requis si `ADMIN_TOKEN` est défini) :

- `GET /api/admin/insights/status`
- `POST /api/admin/insights/generate` — corps `{ "relativePath"?, "kinds"?, "force"? }`

## 2. Contexte « résumé seul » (`contextLevel`)

- API : `POST /api/chat` et `POST /api/chat/stream` acceptent
  `contextLevel: "full" | "summary"` (défaut `full`).
- En mode `summary`, si le document officiel ciblé possède des insights frais,
  le contexte envoyé au modèle est remplacé par le résumé dense, les points clés
  et (pour les examens/séries) les pièges du barème. `officialSource`, les pages
  PDF et la visionneuse restent inchangés.
- Si aucun insight frais n'existe, repli silencieux sur le texte complet.
- UI : sélecteur **« Complet / Résumé »** dans la barre d'envoi du chat
  (`localStorage` : `sidriss_context_level_v1`, défaut `Complet`).

## 3. Budget de contexte en tokens

`server/tokenBudget.ts` fournit une estimation sans dépendance (conservatrice
FR/AR/LaTeX, plafond mots × 1,3 et plancher 1 token / 4 caractères) et une
troncature sur frontière de mot incluant l'avis
`[Texte tronqué pour respecter le budget de contexte (N tokens).]` dans le budget.

- Variable `SI_DRISS_CONTEXT_TOKEN_BUDGET` (ex. `3000`, minimum 200) : active la
  troncature en tokens sur les extraits officiels (séries/examens structurés,
  corrigés, documents explicites).
- **Si la variable est absente**, les limites historiques en caractères
  (`MAX_GENERIC_BODY_CHARS`, 24000…) sont conservées à l'identique.

## Tests

- `server/insights.test.ts` — stockage, hash, invalidation, sidecars ignorés
- `server/insightsRunner.test.ts` — génération incrémentale, ciblage `--doc`, erreurs clé/quota
- `server/insightsSummary.test.ts` — mode `summary`, `officialSource` conservé, repli
- `server/tokenBudget.test.ts`, `server/contextBudget.test.ts` — estimation, troncature, budget actif/inactif
