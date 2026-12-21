# Fiabilité IA (Phase C)

Deux protections transverses sur les réponses des fournisseurs d'IA.

## 1. Filtre des blocs de raisonnement `<think>`

`server/ai/thinkingFilter.ts` retire le raisonnement des modèles qui le mélangent
au texte de réponse (DeepSeek, Qwen, Gemini thinking…) :

- balises `<think>…</think>` et `<thinking …>…</think>` correctement appariées ;
- balises coupées entre deux chunks SSE (le filtre conserve le suffixe en attente) ;
- préambule sans balise ouvrante terminé par `</think>` (mémoire tampon initiale
  de 400 caractères) ;
- bloc `<think>` non fermé : le raisonnement est abandonné au flush.

Intégré aux trois flux de `streamUnifiedChat` (Gemini, Anthropic, OpenAI-compatibles)
et à `generateUnifiedCompletion` (réponses non streamées).

## 2. Détection des réponses tronquées

`server/ai/finishReason.ts` reconnaît `length` (OpenAI), `max_tokens`
(Anthropic) et `MAX_TOKENS` / `max_output_tokens` (Gemini).

- **Stream** : `streamUnifiedChat` émet un événement SSE `{ "truncated": true }`
  après le texte ; le chat affiche
  « ⚠️ Réponse tronquée par la limite de sortie du modèle — demande "continue"… ».
- **Non stream** : `generateUnifiedCompletion` renvoie `truncated: boolean` ;
  `/api/chat` expose `truncated: true` et le chat ajoute la même note.
- `/api/evaluate` et `/api/generate-exercise` refusent une réponse tronquée
  (`502 FORMAT_INVALID`) au lieu de tenter de parser un JSON incomplet.

## Tests

`server/thinkingFilter.test.ts`, `server/streamThinking.test.ts`,
`server/truncation.test.ts`.
