---
document: 2010_SR_PC
branche: PC
categorie: examens
exercice: 2
titre: "Exercice 2 : Les ondes - Étude de la propagation d'une onde dans une fibre optique"
pages: [3,4]
source_pdf: 2010_SR_PC.pdf
---
Exercice 2 : Les ondes - Étude de la propagation d'une onde dans une fibre optique

Les fibres optiques sont utilisées dans plusieurs domaines, surtout dans le domaine de la transmission des informations et des signaux numériques de haut débit.

Ces fibres sont caractérisées par leur légèreté (par comparaison aux autres conducteurs électriques), leur flexibilité et elles conservent la qualité de signal pour des longues distances.

Le cœur de la fibre optique est constitué d'un milieu transparent comme le verre mais plus pur. Cet exercice a pour objectif de déterminer la célérité d'une onde lumineuse au cœur d'une fibre optique et de déterminer son indice de réfraction

Pour déterminer la célérité d'une onde lumineuse dans une fibre optique de longueur L = 200 m, nous avons réalisé le montage représenté sur la figure 1. Les capteurs R₁ et R₂ montés aux deux extrémités de la fibre optique transforment l'onde lumineuse en onde électrique qu'on visualise sur l'écran d'un oscilloscope.

(figure2)

[FIGURE NON TRANSCRITE : img-2.jpeg — consulter la page PDF]

On donne :

- La sensibilité horizontale $0,2\mu \mathrm{s} / \mathrm{div}$
- La célérité de la lumière dans le vide : $ c = 3.108 \, \text{m.s}^{-1} $.

Figure 1

On lit sur l'étiquette de la source laser : longueur d'onde dans le vide λ₀ = 600 nm.

1- En exploitant la figure 2 :
1-1-Déterminer le retard temporel enregistré entre $\mathbf{R}_1$ et $\mathbf{R}_2$ (0,5 pts)
1-2-Calculator la celerite de l'onde lumineuse au cœur de la fibre optique. (0,5 pts)
1-3- En déduire l'indice de réfraction n du milieu transparent qui constitue le cœur de la fibre optique. (0,5pts)

[FIGURE NON TRANSCRITE : img-3.jpeg — consulter la page PDF]

1-4- Calculer la longueur de l'onde lumineuse λ au cœur de la fibre optique. (0,5 pts)

2- La fibre optique est un milieu transparent dont l'indice de réfraction varie avec la longueur d'onde selon la relation suivante :

$$n = 1,484 + \frac{5,6 \cdot 10^{-15}}{\lambda^2} \text{ dans le système international des unités}$$

On remplace la source lumineuse par une autre source monochromatique de longueur d'onde dans le vide λ₀' = 400 nm, sans aucun changement dans le montage expérimental précédent, déterminer le retard temporel τ' enregistré sur l'écran de l'oscilloscope. (1 pt)

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Physique - Exercice 2 : Les ondes)] ---
- **Contexte de l'exercice** : Ondes — Propagation d'une onde lumineuse dans une fibre optique.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Source `Laser` à gauche.
    - Capteur photoélectrique `R_1` placé à l'entrée de la fibre optique, relié à `Entrée 1` d'un oscilloscope.
    - `Fibre optique` de longueur $L = 200\text{ m}$ reliant `R_1` à `R_2`.
    - Capteur photoélectrique `R_2` placé à la sortie de la fibre optique, relié à `Entrée 2` de l'oscilloscope.
  * Branchements & appareils : Les deux capteurs sont référencés à la masse commune de l'oscilloscope.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : Sans objet (schéma expérimental).
  * Grandeur en abscisse (axe X) : Sans objet.
  * Allure : Sans objet.
  * Valeurs remarquables :
    - Longueur de la fibre : $L = 200\text{ m}$.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : Sans objet.
- **Formules et équations exploitables déduites de la figure** :
  * $v = \frac{L}{\tau}$ et $n = \frac{c}{v} = \frac{c \cdot \tau}{L}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Physique - Exercice 2 : Les ondes)] ---
- **Contexte de l'exercice** : Ondes — Oscillogramme des signaux lumineux captés par `R_1` et `R_2`.
- **Description du dispositif ou montage** :
  * Composants & notations : Écran d'oscilloscope quadrillé ($10$ divisions horizontales, $8$ divisions verticales, subdivisées en $0{,}2\text{ div}$) affichant deux impulsions sur deux voies superposées.
  * Branchements & appareils : Sensibilité horizontale $S_H = 0{,}2\ \mu\text{s}\cdot\text{div}^{-1}$.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : Tension électrique (sensibilité verticale non précisée).
  * Grandeur en abscisse (axe X) : Temps $t$, échelle $S_H = 0{,}2\ \mu\text{s}\cdot\text{div}^{-1}$.
  * Allure : Deux impulsions identiques (front montant vertical suivi d'une décroissance linéaire) décalées horizontalement.
  * Valeurs remarquables :
    - Impulsion supérieure (`Entrée 1`) : débute à $x_1 = 1\text{ div}$ depuis le bord gauche (durée $\approx 2{,}5\text{ div}$).
    - Impulsion inférieure (`Entrée 2`) : débute à $x_2 = 6\text{ div}$ depuis le bord gauche (1 division à droite de l'axe vertical central).
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : Décalage horizontal entre les deux fronts montants : $\Delta x = 6 - 1 = 5\text{ div}$.
- **Formules et équations exploitables déduites de la figure** :
  * $\tau = \Delta x \cdot S_H = 5 \times 0{,}2\ \mu\text{s} = 1{,}0\ \mu\text{s} = 1{,}0 \cdot 10^{-6}\text{ s}$
  * $v = \frac{L}{\tau} = \frac{200}{1{,}0 \cdot 10^{-6}} = 2{,}0 \cdot 10^8\text{ m}\cdot\text{s}^{-1}$ et $n = \frac{c}{v} = 1{,}5$
--------------------------------------------------------------------------------
