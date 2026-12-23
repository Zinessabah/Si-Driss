# Comptes élèves & professeurs — inscription obligatoire

Depuis cette version, **toute personne doit créer un compte puis se connecter**
pour utiliser Si Driss (élèves et professeurs).

## 1. Parcours utilisateur

1. Au premier accès, l'application affiche l'écran **Créer un compte / Se connecter**.
2. Inscription : **Rôle** (Élève ou Professeur), **Email**, **Lycée**, **Ville**, **Mot de passe** (8 caractères minimum).
3. Après inscription, la session est ouverte automatiquement (cookie `HttpOnly`) et l'application s'affiche.
4. La barre latérale affiche le compte connecté (email, rôle, lycée, ville) et un bouton **Se déconnecter**.
5. En cas d'expiration/révocation de session, toute réponse `401 AUTH_REQUIRED` ramène à l'écran de connexion.

## 2. API

| Route | Accès | Description |
|---|---|---|
| `POST /api/auth/register` | public | Crée un compte (`role`, `email`, `lycee`, `ville`, `password`) et ouvre une session |
| `POST /api/auth/login` | public | Connexion par email + mot de passe |
| `POST /api/auth/logout` | public | Révoque la session et efface le cookie |
| `GET /api/auth/me` | session | Retourne l'utilisateur connecté |
| `GET /api/admin/metrics` | `x-admin-token` | Métriques existantes + `registrations` + `sessions` + `connections` + `userActivity` |
| `GET /api/admin/registrations` | `x-admin-token` | Agrégats anonymisés des comptes (rôle, lycée, ville) |

- Routes publiques sans session : `/api/auth/*`, `/api/ai-status`, `/api/contact`.
- `/api/admin/*` reste accessible avec le jeton `ADMIN_TOKEN` (`x-admin-token`) pour les scripts et le dashboard analytics externe.
- Toutes les autres routes `/api/*` exigent une session valide (cookie `sidriss_session` ou `Authorization: Bearer <jeton>`).

## 3. Sécurité

- Mots de passe hachés avec **scrypt** (sel aléatoire, comparaison en temps constant) ; jamais renvoyés par l'API.
- Session : jeton aléatoire 32 octets, **stocké haché (SHA-256)** côté serveur, TTL 30 jours, cookie `HttpOnly`, `SameSite=Lax`, `Secure` en production.
- Rate-limit dédié connexion/inscription (30 tentatives / 10 min).
- Erreurs de connexion génériques (« Email ou mot de passe incorrect ») pour éviter l'énumération des comptes.
- Aucun email ni hash dans les agrégats analytics.

## 4. Stockage & déploiement

- Comptes : `data/auth/users.json` — sessions : `data/auth/sessions.json` (écritures atomiques, permissions `600`).
- Dossier configurable via `AUTH_DATA_DIR` (défaut `data/auth/`). `data/` est ignoré par git.
- **Docker** : volume `./data:/app/data` déjà configuré dans `docker-compose.yml`.
- **Render / cloud** : sans disque persistant monté sur `/app/data`, les comptes et sessions sont perdus à chaque redéploiement. Monter un disque persistant, définir `AUTH_DATA_DIR` vers un volume, ou activer le stockage GitHub ci-dessous.
- `ADMIN_TOKEN` dans `.env` reste nécessaire pour les routes d'administration et le dashboard externe.

### Stockage chiffré sur une branche GitHub (sans disque persistant)

Les comptes (`auth/users.enc`) et sessions (`auth/sessions.enc`) peuvent être conservés sur une branche GitHub dédiée, **sans jamais toucher à `main`** :

- **Chiffrement** : AES-256-GCM côté serveur avant chaque commit. La branche peut être publique, son contenu reste illisible sans la clé.
- **Variables d'environnement serveur** :
  - `GITHUB_DATA_TOKEN` : fine-grained PAT avec le droit **Contents: Read and write** sur le dépôt ;
  - `DATA_ENCRYPTION_KEY` : 32 octets en base64 (`openssl rand -base64 32`) ou 64 caractères hexadécimaux ;
  - `GITHUB_DATA_BRANCH` : branche de données (défaut `runtime-data`, **interdit : `main`**) ;
  - `GITHUB_DATA_REPO` : dépôt cible (défaut `Zinessabah/Si-Driss`) ; un dépôt **privé** dédié est encore plus sûr ;
  - `GITHUB_DATA_BASE_BRANCH` : branche de base pour créer la branche si absente (défaut `main`).
- **Fonctionnement** : au démarrage, le serveur crée la branche si besoin puis télécharge et déchiffre les fichiers dans le dossier local éphémère. Chaque inscription, connexion, déconnexion ou purge de session commit le fichier chiffré mis à jour sur la branche. Un échec GitHub bloque l'opération sans écraser l'état local. Si la branche est vide et qu'un fichier local existe, il est migré automatiquement.
- **Limites** : en cas de perte de `DATA_ENCRYPTION_KEY`, les données de la branche sont irrécupérables. Chaque écriture crée un commit (adapté à un trafic modéré). Les métriques (`metrics.json`), embeddings et insights ne sont pas encore synchronisés sur cette branche.
- Sans `GITHUB_DATA_TOKEN` et `DATA_ENCRYPTION_KEY`, le stockage reste local (`data/auth/`).

## 5. Analytics

- Chaque événement chat/simulation enregistre le profil connecté (`userRole`, `lycee`, `ville`, `userId`).
- Chaque **inscription** et **connexion réussie** ajoute un événement `Inscription` / `Connexion` au flux récent (`recentEvents`, `branch: "AUTH"`), avec le rôle, le lycée et la ville (jamais l'email ni le mot de passe). Seules les connexions alimentent les compteurs `connections`.
- `/api/admin/metrics` expose en plus :
  - `registrations` : `total`, `students`, `teachers`, `byLycee`, `byVille` ;
  - `sessions` : sessions actuellement valides (`activeSessions`, `activeUsers`, `byRole`, `byLycee`, `byVille`, `recent`) pour voir les comptes connectés sans attendre un nouvel événement ;
  - `connections` : `total`, `today`, `byRole`, `byLycee`, `byVille` ;
  - `userActivity` : `byRole`, `byLycee`, `byVille`.
- Ces champs sont **additifs** : le format existant du dashboard externe reste compatible.

## 6. Limites connues (v1)

- Pas de réinitialisation de mot de passe par email (aucun serveur SMTP configuré) : suppression/mise à jour manuelle dans `data/auth/users.json` ou via un futur écran d'administration.
- Les données locales du navigateur (sessions de chat, notes de révision, clés API) ne sont pas encore cloisonnées par compte : sur un ordinateur partagé, elles restent visibles après changement de compte. Le cloisonnement par utilisateur pourra être ajouté ensuite.
- Pas de vérification d'email à l'inscription.
