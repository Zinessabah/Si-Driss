---
document: Serie_RC
branche: PC
categorie: series
exercice: 4
titre: "1. Les téléphones portables contiennent des résistors, des condensateurs, …. Cet exercice"
pages: [2]
source_pdf: Serie_RC.pdf
---
Exercice 4 :
1. Les téléphones portables contiennent des résistors, des condensateurs, …. Cet exercice vise à
déterminer la capacité d’un condensateur.
On réalise un montage qui permet de charger un condensateur par
un générateur idéal de force électromotrice E et de le décharger
dans un conducteur ohmique de résistance R=2KΩ.
Reproduire le montage expérimental.
2. Montrer que l’équation différentielle lors de la décharge
du condensateur est : 𝜏 𝑑𝑢𝑐
𝑑𝑡 + 𝑢𝑐 = 0 en précisant l’expression
de τ.
3. Vérifier que l’équation 𝑢𝑐 = 𝐸. 𝑒−𝑡
𝜏 est une solution de
l’équation différentielle.
4. Un logiciel approprié permet de tracer le graphe ci-contre
de la fonction 𝑓(𝑡) = 𝑙𝑛(𝑢𝑐).
4.1. Montrer que 𝑙𝑛(𝑢𝑐) = − 1
𝜏 𝑡 + 𝑙𝑛(𝐸).
4.2. Déterminer les valeurs de E et τ.
4.3. Calculer la valeur de la capacité C.

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 4 - Graphe de ln(uc)] ---
- **Contexte de l'exercice** : Électricité (Dipôle RC - Décharge d'un condensateur)
- **Description du dispositif ou montage** :
  * Composants & notations : Condensateur préalablement chargé déchargé dans un résistor $R = 2\,\text{k}\Omega$.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : $\ln(u_C)$ (sans unité). Échelle : 0,5 par division (valeurs de 0 à 2, avec des graduations à 0,5; 1; 1,5; 2).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$, en millisecondes ($\text{ms}$). Échelle : 1 ms par division (graduations de 0 à 6 ms).
  * Allure de la courbe : Fonction affine décroissante de type $y = a \cdot t + b$.
  * Valeurs remarquables & points clés :
    - Ordonnée à l'origine ($t = 0$) : $\ln(E) \approx 1,6$ (ce qui donne $E = e^{1,6} \approx 5\,\text{V}$).
    - Point final à $t = 6\,\text{ms}$ : $\ln(u_C) = 0 \implies u_C = 1\,\text{V}$ (ou intersection avec l'axe des abscisses).
- **Formules et équations exploitables déduites de la figure** :
  * Loi de décharge : $u_C(t) = E \cdot e^{-\frac{t}{\tau}}$
  * Fonction logarithmique : $\ln(u_C(t)) = -\frac{1}{\tau} \cdot t + \ln(E)$
  * Pente de la droite : $-\frac{1}{\tau} = \frac{\Delta \ln(u_C)}{\Delta t}$

---
