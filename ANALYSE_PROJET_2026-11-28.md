# Analyse Technique — Si Driss v2.2.0 (état réel du dépôt)

> **Date de l'analyse :** 28 novembre 2026
> **Commit analysé :** `3b21d30` — *chore(rag): pré-transcrire les 16 PDF scannés (13 examens PC, cours manuscrit et cadres)*
> **Branche :** `main`, synchronisée avec `origin/main` (fast-forward de 5 commits appliqué le 28/11)
> **Écart avec l'analyse existante :** `ANALYSE_APPLICATION.md` décrit le commit `c7b7d9e` ; **16 commits** ont été ajoutés depuis (≈ 13 000 lignes), dont le module persona, les commandes slash, le thème clair/sombre, l'OCR des PDF scannés, le fournisseur NVIDIA NIM et la pré-transcription du corpus scanné. Ce document analyse le code tel qu'il est aujourd'hui.
>
> **Mise à jour du 28/11 :** deux chantiers menés dans la même journée.
> 1. `git pull` — 5 commits récupérés ; les PDF scannés sont désormais pré-transcrits (§3.4, résolue).
> 2. **Correction des deux failles critiques de sécurité** (§3.1 et §3.2) : `accessGate` durci, routes admin protégées, `/api/version/update` testé sur la connexion TCP réelle. Chaque correctif a été **vérifié en exécution** (401/403 attendus, flux légitime préservé). Les modifications sont dans l'arbre de travail, **non commitées**.
>
> Restent ouverts : la télémétrie de démonstration, l'absence de tests, le poids du dépôt et les 2 PDF SM non indexés.

---

## 1. Ce qu'est le projet

**Si Driss** est une plateforme éducative de Physique-Chimie pour la **2ème année Bac BIOF marocaine**, filières **PC** (Sciences Physiques) et **SM** (Sciences Mathématiques). Elle se présente comme un professeur virtuel : chat de coaching socratique, audit de copies au barème, mémento de formules, laboratoires virtuels, et consultation des sujets d'examen nationaux officiels.

Ce n'est pas un prototype : c'est une application complète, déployée, avec PWA, Docker, CI/CD et un moteur RAG sur 62 PDF officiels.

### Chiffres vérifiés

| Métrique | Valeur mesurée |
|---|---|
| Lignes TypeScript (src/ + server/) | **34 260** |
| Fichiers source | 54 frontend (`.ts`/`.tsx`) + 21 backend (`.ts`) |
| Composants React | 33 `.tsx` (dont 8 simulateurs) |
| Documents officiels | **62 PDF** + 4 `.md`, soit 119 Mo |
| Documents indexés au RAG | **63** (59 PC + 4 SM), dont **17 avec schémas décodés** |
| Bundle de production | 5,0 Mo (build en **~1 s**) |
| `tsc --noEmit` | **0 erreur** (revérifié après pull) |
| `npm audit` | **0 vulnérabilité** |
| Dépendances | ~533 Mo (`node_modules`) |
| Historique Git | 153 Mo |

---

## 2. Architecture

```
Navigateur (React 19 SPA + PWA)
        │  HTTP / SSE
        ▼
Express 4 (server.ts, exécuté par tsx — pas de compilation serveur)
        ├── server/security.ts     rate-limit ×3, jetons temps constant, accessGate
        ├── server/ai/             9 fournisseurs, failover, adaptateurs, parser SSE
        ├── server/rag.ts          index in-memory des PDF, étanchéité PC/SM
        ├── server/prompts.ts      prompt système + persona (SOUL.md) + skills
        ├── server/metrics.ts      télémétrie → data/metrics.json
        ├── server/visionExtractor.ts  OCR Gemini Vision des PDF scannés
        ├── server/driveSync.ts    synchro Google Drive biquotidienne
        └── server/routes/         ai, documents, admin, version
```

**Points d'architecture solides :**

- **Séparation nette** : `server.ts` n'est qu'un point d'entrée (86 lignes) ; toute la logique est dans `server/`. Les commentaires expliquent les décisions (chargement de `dotenv` en premier, ordre d'évaluation ESM).
- **Moteur IA unifié** : `resolveAIConfig` normalise **9** fournisseurs (Gemini, Groq, OpenAI, Anthropic, DeepSeek, Mistral, **NVIDIA NIM**, OpenRouter, Ollama/custom), avec remapping des modèles obsolètes et vocabulaire `reasoning_effort` validé. Une route `POST /api/list-models` permet de découvrir les modèles disponibles par fournisseur.
- **Résilience** : failover Gemini sur 2 tours de modèles candidats, retry sur 429/502/503/504 avec `Retry-After`, timeouts à 90 s (fetch) / 180 s (stream), `AbortSignal.any` pour l'annulation propre.
- **Secrets bien traités** : une clé fournie par le client n'est **jamais** « secourue » par la clé serveur (protection contre le vol de quota). Une `baseUrl` client n'est acceptée que pour `custom` (loopback/RFC1918) ou si le client fournit sa propre clé.
- **Code splitting** : 13 `React.lazy()`, chunks manuels `vendor-react` et `vendor-katex`, `documentExporter` (850 Ko) chargé uniquement à l'export.
- **Sécurité LaTeX** : `trust: false` + DOMPurify. Aucun `eval` ni `new Function` dans tout le code source — le parseur d'expressions mathématiques est un évaluateur récursif maison.

---

## 3. Problèmes trouvés (par gravité)

### ✅ Corrigé (28/11) — `/api/admin/*` était accessible sans jeton

**Faille fermée.** Voici l'état antérieur, conservé pour mémoire.

`requireAdmin` laissait passer quand `ADMIN_TOKEN` est vide, et `accessGate` exemptait tout `/admin` :

```ts
// security.ts:48 — AVANT
if (req.path === '/ai-status' || req.path.startsWith('/admin')) return next();
```

Trois routes étaient joignables sans aucun jeton : `GET /api/admin/metrics`, `POST /api/admin/metrics/reset` et surtout `POST /api/admin/metrics/event` (aucun `requireAdmin` du tout). La télémétrie était donc falsifiable, et les compteurs remis à zéro par n'importe qui.

**Correctifs appliqués :**

| Fichier | Changement |
|---|---|
| `server/security.ts` | `/admin` n'est plus exempté : un jeton admin valide **ou** le mot de passe de classe est exigé. Nouveau `adminLimiter` (60 req / 10 min). |
| `server/routes/admin.ts` | `requireAdmin` + `adminLimiter` sur les **trois** routes, y compris `metrics/event`. |
| `server/security.ts` | Message d'aide corrigé (il affichait un marqueur de rédaction à la place du nom du paramètre). |

**Vérifié en exécution** (`NODE_ENV=production`, jetons configurés) :

```
GET  /api/admin/metrics           sans jeton → 401   avec jeton → 200
POST /api/admin/metrics/reset     sans jeton → 401
POST /api/admin/metrics/event     sans jeton → 401   avec jeton → 200
GET  /api/rag/status              sans jeton → 401   avec mdp   → 200
GET  /api/ai-status               → 200 (sonde publique, inchangée)
```

Sans `SI_DRISS_ACCESS_TOKEN` configuré, seules les routes admin exigent le jeton — comportement vérifié également.

### ✅ Corrigé (28/11) — `/api/version/update` exécutait `git pull` + `npm install`

**Faille fermée.** Rappel du risque : la route lançait `execSync('git pull origin main')` puis `execSync('npm install')` sur la machine hôte, protégée uniquement par un test d'IP basé sur `req.ip`. Comme `server.ts` active `trust proxy 1`, un en-tête `X-Forwarded-For: 127.0.0.1` suffisait à usurper une origine locale — **reproduit depuis `192.168.0.31`**.

**Correctifs appliqués :**

| Fichier | Changement |
|---|---|
| `server/security.ts` | Nouveaux `socketAddress()` et `isLoopbackConnection()` : le test porte sur `req.socket.remoteAddress`, **non falsifiable par en-tête**. |
| `server/routes/version.ts` | Contrôle réseau en premier, puis `requireAdmin`. Nouvelle variable `SI_DRISS_ALLOW_SELF_UPDATE=false` pour désactiver totalement la route. |
| `src/components/CloudUpdateBanner.tsx` | Le bouton « Mettre à jour » transmet désormais `x-admin-token` et affiche un message explicite en cas de 401. |

**Vérifié en exécution** avec `SI_DRISS_ALLOW_SELF_UPDATE=false` :

```
LAN 192.168.0.31 + X-Forwarded-For: 127.0.0.1 + les 2 jetons → 403 « uniquement localement »
loopback + les 2 jetons                                      → 403 « désactivée par variable »
sans jeton (LAN ou loopback)                                 → 401
```

Le journal confirme l'adresse réellement vue : `[Version] Mise à jour refusée depuis 192.168.0.31.` — le spoof n'a pas pris.

### 🟠 Majeur — La télémétrie affichée est en grande partie fabriquée

`INITIAL_STATE` (server/metrics.ts:53) contient **92 450 questions**, 38 210 simulations et des répartitions régionales précises. `data/metrics.json` — non versionné — contient 92 451. Ces chiffres ne proviennent d'aucune collecte réelle : ils sont **codés en dur**. Pire, plusieurs valeurs sont **purement décoratives** :

```ts
isps: [
  { name: 'Maroc Telecom (IAM)', pct: totalRegionHits > 0 ? 51 : 0 },
  { name: 'Inwi', pct: totalRegionHits > 0 ? 27 : 0 },   // constant
  ...
]
```

Les parts FAI sont des constantes (51/27/18/4 %) et `avgDurationMin` vaut toujours 26. Les « régions » reposent sur des en-têtes `cf-region` que Render ne fournit probablement pas → tout tombe dans un seul bucket. **Si un tableau de bord enseignant affiche ces chiffres, il est trompeur.** À traiter comme un choix produit assumé (démo) ou à corriger.

### 🟡 Résolu (28/11) — Les sujets d'examen scannés étaient indexés « à vide »

**Ce constat est désormais corrigé** par le commit `3b21d30` arrivé avec le `git pull`.

L'état antérieur : onze fichiers `.extracted.txt` de `docs/programme/PC/examens/` faisaient **96 à 171 octets** — des placeholders, pas du texte (`2025_SR_PC`, `2008_SN_PC`, `2024_SN_PC`, `SN_2025_PC`, `2019_SN_PC`…). Le RAG croyait donc avoir indexé 59 documents PC alors que plusieurs sujets ne retournaient **aucun contenu exploitable**.

Après pull, vérifié : **plus aucun sidecar sous 200 octets** (16 PDF scannés pré-transcrits : 13 examens PC, le cours manuscrit RC, les cadres PC et SM). Le compteur `visuallyDecodedCount` de `/api/rag/status` passe de **1 à 17**. Les transcriptions contiennent désormais 200 à 1 000 lignes de texte par document.

**Ce qui reste :** les deux PDF SM `Série_onde1.pdf` et `Série_onde2.pdf` (1,1 Mo) n'ont **toujours aucun sidecar** — ils ne sont donc pas indexés. C'est le seul trou restant dans le corpus.

### 🟠 Majeur — Le fichier `.env` local est entièrement vide

Les 19 variables sont présentes mais toutes de longueur 0 (`GEMINI_API_KEY`, `ADMIN_TOKEN`, `SI_DRISS_ACCESS_TOKEN`, les 8 clés fournisseurs…). L'application démarre donc en mode « BYOK uniquement » : `/api/ai-status` renvoie `serverConfigured: false`, et sans clé saisie dans l'interface, le chat ne peut pas répondre. Par ailleurs `ACCESS_TOKEN` vide = **aucun mot de passe de classe**, et `ADMIN_TOKEN` vide = **mutations de documents ouvertes en développement**. Ce n'est pas un bug, mais c'est la configuration réellement active sur cette machine.

### 🟡 Moyen — Pas un seul test, aucun linter, pas de `lint` en CI

- Aucun fichier `*.test.*` ni `*.spec.*`, aucun `vitest.config.*`.
- `npm run lint` = `tsc --noEmit` seulement ; pas d'ESLint.
- Les deux workflows GitHub ne font **ni lint ni test** : `deploy-render.yml` déclenche Render à chaque push sur `main`, `scrape-bac-examens.yml` scrape et commit des PDF chaque lundi à 6 h.
- Pour 34 000 lignes — dont un parseur SSE, un évaluateur mathématique et un moteur RAG — l'absence de tests est le risque de régression le plus élevé du projet.

### 🟡 Moyen — Le fournisseur NVIDIA NIM n'est déclaré nulle part dans la configuration

Le commit `1ab1e7d` ajoute `nvidia` comme 9ème fournisseur (`server/ai/providers.ts`, base URL `https://integrate.api.nvidia.com/v1`, modèle par défaut `nvidia/nemotron-3.5-super-vl-120b-a12b`). Mais `NVIDIA_API_KEY` est **absent** de `.env`, `.env.example` et `docker-compose.yml` :

- Aucun élève ne découvrira la variable à configurer en lisant `.env.example` ;
- En déploiement Docker, la variable n'est même pas transmise au conteneur ;
- L'auto-détection du fournisseur (`else if (process.env.NVIDIA_API_KEY)`) ne peut donc jamais se déclencher en pratique.

Le mode BYOK via l'interface fonctionne (la clé est saisie côté client), mais l'exploitation serveur est incomplète. À aligner.

### 🟡 Moyen — Code mort et incohérences mineures

| Constat | Détail |
|---|---|
| **`DocumentPickerModal.tsx` orphelin** | 0 import dans tout le dépôt ; composant mort. |
| **`KATEX_MACROS` dupliqué** | 12 macros identiques dans `MathView.tsx:18` et `ScientificGraphicsRenderer.tsx:6`. |
| **Message d'aide corrompu** | `security.ts:53` : le message d'erreur affiché à l'élève contient un marqueur de rédaction (`[redacted]`) à la place du nom du paramètre attendu, le rendant inutilisable. |
| **Pas de corrections PC** | `docs/programme/PC/series/corriges/` ne contient qu'un `.gitkeep`. Idem `SM/cours/`. |
| **`DocumentManager` liste des documents via `requireAdmin`** | En dev sans jeton, tout est ouvert ; en prod sans `ADMIN_TOKEN`, la route renvoie 503 et l'onglet devient inutilisable. |

### 🟡 Moyen — Le dépôt Git est lourd et grossit à chaque push

L'historique pèse **153 Mo**. Le plus gros fichier suivi est `examens_elect08_18.pdf` (17,5 Mo), puis trois PDF de 8 à 10 Mo. Aucun Git LFS. Le workflow de scraping ajoute des PDF chaque semaine et pousse directement sur `main` — chaque clone et chaque déploiement Render traîne ces 119 Mo.

### 🟢 Mineur — Divers

- `index.html` et `metadata.json` annoncent encore « Prof 2ème Bac **PC** BIOF » alors que l'application est PC **et** SM. Le manifeste PWA, lui, est bien à jour.
- Pas d'authentification individuelle : au-delà du mot de passe de classe partagé, aucune notion d'élève côté serveur.
- Sessions et clés API stockées en clair dans `localStorage` (les images sont compressées/élaguées, les PDF vidés de leur base64 — bon réflexe).
- `documentExporter` dépasse 500 Ko minifiés (850 Ko), signalé par le build.
- Pas d'ESLint, donc pas de garde-fou sur les règles React (deps de hooks, etc.).
- `npm audit` est propre, et `tsc --noEmit` passe : la base est saine.

---

## 4. Ce qui est réellement bon

Il faut le dire nettement, parce que c'est rare sur un projet de cette taille mené par un enseignant :

1. **La rigueur pédagogique est encodée dans le produit.** Le prompt système impose « zéro invention » : si une donnée manque, le prof le dit au lieu d'inventer un nombre. C'est la bonne réponse au problème n°1 des LLM en sciences.
2. **L'étanchéité PC/SM est réelle**, pas décorative : `resolveDocumentBranch` et le filtrage `doc.branch === branchUpper` empêchent un élève PC de voir les documents SM.
3. **La sécurité applicative est pensée** : comparaison de jetons en temps constant via SHA-256, trois limiteurs distincts, protection SSRF sur les `baseUrl`, rejet des traversées de chemin (testé : `../../etc/passwd` → 400), DOMPurify sur tout HTML injecté, aucun `eval`.
4. **La gestion d'erreur IA est mature** : failover, retry avec backoff, distinction erreur fatale (400/401/403) vs transitoire, abort propre à la déconnexion du client.
5. **Le build est rapide et propre.** `vite build` en 1,05 s, TypeScript strict à 0 erreur, 0 vulnérabilité npm. Le découpage en chunks est réfléchi.
6. **La documentation d'exploitation est complète** : `README.md` couvre local, Docker, VPS, Render, Cloud Run et Ollama hors-ligne ; `Dockerfile` multi-stage non-root avec healthcheck ; `docker-compose.yml` prêt à l'emploi.

---

## 5. Plan d'action recommandé

### ✅ Fait le 28/11 (sécurité)

| # | Action | État |
|---|---|---|
| 1 | Protéger `/api/admin/metrics/event` par `requireAdmin` et retirer `/admin` de l'exemption `accessGate` | **Corrigé et testé** |
| 2 | Durcir `/api/version/update` : test sur `req.socket.remoteAddress` + `requireAdmin` | **Corrigé et testé** |
| 3 | Restaurer le message d'aide de `accessGate` | **Corrigé** |
| 4 | Renseigner le `.env` (`ADMIN_TOKEN`, `SI_DRISS_ACCESS_TOKEN`) ou assumer le mode ouvert | À décider |
| 5 | Ajouter `SI_DRISS_ALLOW_SELF_UPDATE` dans `.env.example` et `docker-compose.yml` | À faire |

> ⚠️ **Point d'attention pour le déploiement :** si `SI_DRISS_ACCESS_TOKEN` est configuré en production, les routes `/api/*` exigent désormais le mot de passe de classe. Le client le transmet déjà via `x-access-token`, mais **vérifie le parcours élève sur l'instance Render** après déploiement avant de considérer la mise en production comme validée.

### Ensuite (fiabilité)

| # | Action | Bénéfice |
|---|---|---|
| 6 | Ajouter Vitest + 3 tests ciblés (parser SSE, évaluateur math, `resolveDocumentBranch`) | Filet de sécurité minimal |
| 7 | Générer le sidecar manquant des 2 PDF SM (`Série_onde1`, `Série_onde2`) | RAG réellement complet |
| 8 | Trancher sur les métriques : soit les brancher sur de vraies données, soit les étiqueter « démonstration » | Honnêteté du tableau de bord |
| 9 | Ajouter un job `lint` (`tsc --noEmit`) dans GitHub Actions avant le déploiement Render | Bloque les régressions de type |

### Plus tard (dette)

| # | Action |
|---|---|
| 10 | Migrer `docs/` vers Git LFS ou un stockage externe (le scraping hebdomadaire va continuer à grossir) |
| 11 | Supprimer `DocumentPickerModal.tsx`, factoriser `KATEX_MACROS` |
| 12 | Découper `SocraticChat.tsx` (1 976 lignes) et `documentExporter.ts` (1 538 lignes) |
| 13 | Corriger `index.html` / `metadata.json` pour mentionner PC **et** SM |
| 14 | Ajouter ESLint + `eslint-plugin-react-hooks` |

---

## 6. Verdict

**Le produit est solide ; la sécurité périphérique et l'exploitation des données sont les points faibles.**

Sur le cœur — moteur IA multi-fournisseurs, RAG étanche PC/SM, rendu scientifique, simulateurs, PWA — le niveau est celui d'une application professionnelle. Le code est lisible, commenté, découpé, et TypeScript strict passe sans une seule erreur sur 34 000 lignes. C'est un vrai accomplissement.

Les deux failles critiques sont **désormais corrigées et testées** : `/api/admin/*` exige un jeton, et `/api/version/update` s'appuie sur la connexion TCP réelle plutôt que sur un en-tête falsifiable. C'étaient les deux seuls points réellement bloquants avant une exposition réseau.

Le reste relève de la dette classique : pas de tests, dépôt Git lourd, métriques de démonstration présentées comme réelles, et deux séries SM encore non indexées. Rien qui remette en cause la qualité du travail — mais ce sont les chantiers qui feront passer Si Driss d'un excellent projet personnel à une plateforme fiable à l'échelle d'un établissement.

**Bonne nouvelle du 28/11 :** le `git pull` a corrigé de lui-même le point le plus concret du rapport précédent — les 16 PDF scannés sont désormais transcrits et le compteur de décodage visuel passe de 1 à 17. Cela confirme que le projet est activement maintenu et que les trous de corpus se résorbent.

> **Prochaine priorité :** renseigner `ADMIN_TOKEN` et `SI_DRISS_ACCESS_TOKEN` dans `.env`, et vérifier le parcours élève sur Render après déploiement. Le reste peut attendre.
