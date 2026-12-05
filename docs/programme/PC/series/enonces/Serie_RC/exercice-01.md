---
document: Serie_RC
branche: PC
categorie: series
exercice: 1
titre: "À l’aide d’un générateur de courant délivrant une intensité"
pages: [1]
source_pdf: Serie_RC.pdf
---
Exercice 1 :
À l’aide d’un générateur de courant délivrant une intensité
de courant constante I=12μA, on charge un condensateur de
capacité C. Le graphe ci-contre représente la variation de la
tension uc(t) aux bornes du condensateur en fonction du
temps. Déterminer la valeur de C.

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 1 - Graphe de uc(t)] ---
- **Contexte de l'exercice** : Électricité (Dipôle RC - Charge à courant constant)
- **Description du dispositif ou montage** :
  * Composants & notations : Générateur de courant constant ($I = 12\,\mu\text{A}$), condensateur de capacité $C$.
  * Branchements & oscilloscope : Graphe représentant la variation de la tension $u_C(t)$ en fonction du temps.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_C(t)$, en Volts ($\text{V}$). Échelle : 10 V par division (graduation de 0 à 80 V par pas de 10).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$, en secondes ($\text{s}$). Échelle : 1 seconde par division (graduation de 0 à 7 s).
  * Allure de la courbe : Droite linéaire croissante (car $i = C \frac{du_C}{dt} = I \implies u_C(t) = \frac{I}{C} t$).
  * Valeurs remarquables & points clés :
    - Valeur initiale à t=0 : $u_C(0) = 0\,\text{V}$
    - Points remarquables lissés sur le graphe :
      * À $t = 1,5\,\text{s}$ : $u_C = 18\,\text{V}$
      * À $t = 3\,\text{s}$ : $u_C = 36\,\text{V}$
      * À $t = 4,5\,\text{s}$ : $u_C = 54\,\text{V}$
      * À $t = 6\,\text{s}$ : $u_C = 72\,\text{V}$
- **Formules et équations exploitables déduites de la figure** :
  * $q(t) = I \cdot t = C \cdot u_C(t)$
  * $u_C(t) = \frac{I}{C} \cdot t \implies \text{Pente de la droite} : a = \frac{\Delta u_C}{\Delta t} = \frac{72 - 0}{6 - 0} = 12\,\text{V}\cdot\text{s}^{-1}$
  * $C = \frac{I}{a} = \frac{12 \times 10^{-6}}{12} = 1\,\mu\text{F}$ (ou calcul direct via un point du graphe).

---
