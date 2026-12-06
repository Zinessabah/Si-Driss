# Audit des examens — 6 décembre 2026

Périmètre : uniquement les documents présents dans l’application.
Soit **42 examens** (38 PC + 4 SM) et **175 exercices**.

## Méthode

1. Audit déterministe : manifestes, PDF, pages, en-têtes, numérotation, figures,
   absence de corrigé, routage `/examen AAAA session normale|rattrapage`,
   restitution de tous les exercices.
2. Audit indépendant par 4 sous-agents, sur 4 lots :
   - PC 2008–2013
   - PC 2014–2019
   - PC 2020–2026
   - SM
3. Chaque exercice a été comparé aux pages PDF officielles : questions,
   données, tableaux, figures, pagination et fin de texte.

## Résultat final

- Routage `/examen` : **42/42**
- Restitution complète des exercices : **42/42**
- Contrôle structurel déterministe : **0 anomalie**
- Tests : **16/16**
- Validateur RAG : **50 documents structurés, aucune anomalie**

## Corrections appliquées

### Pagination
- **2017 SN** : pages corrigées pour les 4 exercices (2-3, 3-4, 4-5, 6-7).
- **2019 SN** : exercice 1 corrigé en pages 2-3.
- **2019 SM EN** : exercice 3 ramené à la page 3.
- **2026 SR SM** : exercice 2 ramené aux pages 4-5.

### Données manquantes
- **2019 SM EN, exercice 1** : ajout du paragraphe officiel sur la dilution
  ×100 et du données `Ke = 10^-14`, absents de l’extraction.
- **2010 SR, exercice 1** : formules semi-développées complétées et équation
  de synthèse remplacée (le placeholder image ne suffisait pas).
- **2013 SN, exercice 1** : correction de `Ke = 10^14` en `Ke = 10^-14`.

### Figures mal affectées ou manquantes
- Réaffectation des figures pour **2008 SR**, **2009 SN**, **2009 SR**,
  **2010 SR** après renumérotation de la chimie en exercice 1.
- Déplacement de la figure AM de l’exercice 2 vers l’exercice 3 pour
  **2012 SR** et **2013 SN**.
- Ajout de descriptions de figures non transcrites pour **2020 SN exercice 2**
  et **2022 SR exercices 1 et 2**, avec axes, échelle et données exploitables.

### Nettoyage
- **2017 SN, exercice 4** : suppression d’un bloc de questions dupliqué.
- **2021 SN, exercice 5** : suppression d’une note étrangère sur des pages
  de barème inexistantes dans le sujet.

## Points de vigilance

- Les figures ajoutées pour **2020 SN ex2** et **2022 SR ex1/ex2** sont
  décrites mais leurs valeurs numériques ne sont pas inventées : le PDF reste
  la référence pour les lectures graphiques.
- Les autres années SM seront auditées lorsqu’elles seront ajoutées.
