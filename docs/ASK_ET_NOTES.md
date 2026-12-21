# Recherche transversale (Ask) et notes de révision (Phase D)

## 1. Mode Ask — recherche transversale multi-étapes

Inspiré du flux « Ask » d'Open Notebook, adapté aux documents officiels Si Driss
et à l'index vectoriel de la Phase A.

```
Question élève
   │
   ├─ 1. STRATÉGIE   un modèle planifie ≤ 5 recherches (JSON strict)
   ├─ 2. RECHERCHES  chaque terme interroge l'index vectoriel (filtre strict PC/SM)
   │                 + un modèle rédige une réponse partielle citée [S1], [S2]…
   └─ 3. FINALE      un modèle synthétise une réponse unique citée [Sx]
```

- **Route SSE** : `POST /api/ask/stream` — corps `{ question, branch }`
  (en-têtes IA habituels `x-ai-*`, clé élève ou clé serveur).
- **Événements** : `strategy` → `answer` (un par recherche) → `final_answer`
  (avec `sources` et `model`) → `complete` ; en cas d'erreur : `error` + `errorCode`.
- **Sources** : clés `S1`, `S2`… dédupliquées entre recherches, avec document,
  page(s), exercice et titre.
- **Zéro Invention** : réponses uniquement à partir des extraits ; si aucun
  extrait n'est trouvé, réponse honnête sans appel IA supplémentaire.
- **Prérequis** : index vectoriel + configuration d'embedding (sinon `503
  VECTOR_RAG_UNAVAILABLE` avec message d'aide).
- **UI** : bouton **Recherche** dans la barre d'outils du chat (`AskModal.tsx`) :
  stratégie et réponses intermédiaires repliables, étapes 1/3 → 3/3, bouton
  Arrêter, réponse finale rendue avec `MathView`, liste des sources.

Fichiers : `server/askPrompts.ts`, `server/askPipeline.ts`, `server/routes/ask.ts`,
`src/components/AskModal.tsx`.

## 2. Notes de révision

- Stockage **local au navigateur** (IndexedDB `sidriss_revision_notes_db`), aucune
  donnée envoyée au serveur.
- Création : manuelle dans le panneau **Notes** du chat, ou bouton **Note** sur
  chaque réponse assistant et sur la réponse finale Ask.
- Contenu : titre (dérivé de la première ligne si vide), contenu Markdown/LaTeX,
  chapitre lié détecté automatiquement (modifiable), filière, sources officielles.
- Gestion : filtre, édition, suppression, export Markdown individuel ou global.
- Fichiers : `src/utils/revisionNotes.ts`, `src/components/RevisionNotesPanel.tsx`.

## Tests

`server/askPipeline.test.ts` (4 cas avec IA simulée),
`src/utils/revisionNotes.test.ts` (3 cas).
