---
document: 2013_SR_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 : Electricité : (05 points):"
pages: [4,5]
points: 5
source_pdf: 2013_SR_PC.pdf
---
Exercice 3 : Electricité : (05 points):
La bobine est l’une des principales constituants des hauts-parleurs qui se trouvent
dans la pluspart des appareils audio.
Le but de cet exercice est de déterminer les deux caractéristiques d’une bobine d’un
haut-parleur, en réalisant deux expériences différentes.
Première expérience :
Un haut-parleur contient une bobine de coefficient d’inductance L et de résistance
interne r. Pour déterminer ces deux grandeurs, on a réalisé le montage électrique
représenté sur la figure 1, où : E = 12 V et R = 42 Ω.
Juste après la fermeture du circuit, on visualise à l’aide d’un dispositif informatique
convenable, l’évolution de la tension uR en fonction du temps. (Figure 2)
Figure 1
Figure 2

5
0,75
0,5
0,5
0,5
0,25
0,5
0,5
0,5
0,5
0,5
1- Montrer que la tension uR aux bornes du résistor verifie l’équation différentielle :
R
R
du
τ u A
dt  	
, en exprimant les constantes A et τ en fonctions des paramètres
du circuit.
2- S’assurer que la constante τ est homogène à un temps.
3- Trouver :
3-1- La valeur de la résistance r.
3-2- La valeur du coefficient d’inductance L de la bobine.
Deuxième expérience :
On monte la bobine précédente, en série, avec un condensateur (initialement chargé
complétement) de capacité C = 0,2 μF et un résistor de résistance R’ = 200 Ω.
On obtient, à l’aide du même dispositif informatique, la courbe de la figure 4 qui
représente les variations de la tension uC aux bornes du condensateur en fonction du
temps.
Figure 3 Figure 4
1- A quel des trois régimes d’oscillations, correspond la courbe de la figure 4 ?
2- Etablir l’équation différentielle vérifiée par la tension uC.
3- En considérant que la pseudopériode T est égale la période propre T0 de
l’oscillateur LC, vérifier la valeur de l’inductance de la bobine étudiée.
4- Calculer l’énergie dissipée par effet joule entre les instants t0 = 0 et	1
3
t T
2
	 .
5- Pour compenser l’énergie dissipée, on monte en sérié dans le circuit précédent
(figure 3), un générateur maintenant entre ses bornes une tension uG
proportinnelle à l’intensité du courant, tel que uG(t) = k.i(t).
5-1- Etablir, dans ce cas, l’équation différentielle vérifiée par la charge q(t) du
condensateur.
5-2- On fixe le paramètre k sur la valeur 208,4 pour obtenir des oscillations
électriques sinusoïdales. Vérifier la valeur de la résistance r de la bobine
étudiée.

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Électricité - Première expérience)] ---
- **Contexte de l'exercice** : Électricité — Détermination des caractéristiques $(L, r)$ d'une bobine par réponse d'un dipôle $RL$ à un échelon de tension.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Générateur idéal de tension de f.é.m. $E$ (flèche vers le haut à gauche), intensité $i$ fléchée vers le haut.
    - Interrupteur $K$ sur la branche supérieure.
    - Conducteur ohmique de résistance $R$ entre les nœuds $A$ et $B$ (tension $u_R$ fléchée vers le haut, en convention récepteur).
    - Bobine $(L, r)$ entre les nœuds $B$ et $C$.
  * Branchements & appareils : Circuit série à une seule maille $(E, K, R, (L, r))$.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : Sans objet (schéma électrique).
  * Grandeur en abscisse (axe X) : Sans objet.
  * Allure : Sans objet.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0$) : Sans objet.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : Sans objet.
- **Formules et équations exploitables déduites de la figure** :
  * Loi d'additivité des tensions : $u_R + u_b = E \implies \frac{L}{R + r}\frac{\mathrm{d}u_R}{\mathrm{d}t} + u_R = \frac{R \cdot E}{R + r}$.
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Électricité - Première expérience)] ---
- **Contexte de l'exercice** : Électricité — Évolution temporelle de la tension $u_R(t)$ aux bornes du conducteur ohmique lors de l'établissement du courant dans un dipôle $RL$.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $u_R(t)$ accompagnée de sa tangente à l'origine tracée.
  * Branchements & appareils : Acquisition via un dispositif informatique.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_R$ en $\text{V}$ ; gradué $2, 6, 10$, échelle de $2\text{ V}$ par grande division (5 petits carreaux par grande division, soit $0{,}4\text{ V}$ par petit carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; gradué $0, 5, 15, 25$, échelle de $5\text{ ms}$ par grande division (5 petits carreaux par grande division, soit $1\text{ ms}$ par petit carreau).
  * Allure : Exponentielle croissante partant de $(0 ; 0)$ et tendant asymptotiquement vers une valeur constante.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ ms}$) : $u_R(0) = 0\text{ V}$.
    - Asymptote / régime permanent : $u_{R,\infty} = 10\text{ V}$ (5 grandes divisions).
    - Tangente à l'origine : Droite passant par $(0 ; 0)$ et coupant l'asymptote horizontale $u_R = 10\text{ V}$ à l'abscisse $t = \tau = 5\text{ ms}$ (1 grande division horizontale).
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : À $t = \tau = 5\text{ ms}$, $u_R(\tau) \approx 6{,}3\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * $u_{R,\infty} = \frac{R \cdot E}{R + r} = 10\text{ V} \implies r = R\left(\frac{E}{u_{R,\infty}} - 1\right) = 8{,}4\,\Omega$
  * $\tau = \frac{L}{R + r} = 5\text{ ms} = 5 \cdot 10^{-3}\text{ s} \implies L = (R + r)\tau \approx 0{,}25\text{ H}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Électricité - Deuxième expérience)] ---
- **Contexte de l'exercice** : Électricité — Oscillations libres amorties dans un circuit $RLC$ série.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Condensateur de capacité $C$ initialement chargé sur la branche de gauche (tension $u_C$ fléchée vers le haut, intensité $i$ fléchée vers le bas).
    - Interrupteur $K$ sur la branche supérieure.
    - Conducteur ohmique de résistance $R'$ entre $A$ et $B$, en série avec la bobine $(L, r)$ entre $B$ et $C$ sur la branche de droite.
  * Branchements & appareils : Circuit série à une maille $(C, K, R', (L, r))$.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : Sans objet (schéma électrique).
  * Grandeur en abscisse (axe X) : Sans objet.
  * Allure : Sans objet.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0$) : Sans objet.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : Sans objet.
- **Formules et équations exploitables déduites de la figure** :
  * $LC \frac{\mathrm{d}^2 u_C}{\mathrm{d}t^2} + (R' + r)C \frac{\mathrm{d}u_C}{\mathrm{d}t} + u_C = 0$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 (Électricité - Deuxième expérience)] ---
- **Contexte de l'exercice** : Électricité — Courbe de décharge oscillante $u_C(t)$ dans un circuit $RLC$ série.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $u_C(t)$ enregistrée par dispositif informatique.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_C$ en $\text{V}$ ; graduation indiquée à $1\text{ V}$ (1 carreau au-dessus de 0), soit une échelle de $1\text{ V}$ par division (carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; graduation indiquée à $\frac{\pi}{5}\text{ ms}$ (2 carreaux à droite de 0), soit une échelle de $\frac{\pi}{10}\text{ ms}$ par division (carreau).
  * Allure : Sinusoïde amortie (régime pseudopériodique).
  * Valeurs remarquables :
    - Valeur initiale ($t_0 = 0\text{ ms}$) : $u_C(0) = 6\text{ V}$ (6 carreaux au-dessus de 0).
    - Asymptote / régime permanent : $u_C \to 0$ lorsque $t \to +\infty$.
    - Tangente à l'origine : Horizontale à $t = 0$.
    - Période / pseudo-période : $T = \frac{2\pi}{5}\text{ ms} = 0{,}4\pi\text{ ms}$ (4 carreaux horizontaux).
    - Point d'équivalence ou extremum :
      * Maximum à $t_0 = 0$ : $+6\text{ V}$.
      * Minimum à $t = \frac{\pi}{5}\text{ ms} = \frac{T}{2}$ : $\approx -4{,}2\text{ V}$.
      * Maximum à $t = \frac{2\pi}{5}\text{ ms} = T$ : $\approx +3{,}0\text{ V}$.
      * Minimum à $t_1 = \frac{3\pi}{5}\text{ ms} = \frac{3}{2}T$ (6 carreaux) : $u_C(t_1) \approx -2{,}1\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * $T \approx T_0 = 2\pi\sqrt{LC} = \frac{2\pi}{5} \cdot 10^{-3}\text{ s} \implies L = \frac{T_0^2}{4\pi^2 C}$
  * Énergie dissipée par effet Joule entre $t_0 = 0$ et $t_1 = \frac{3}{2}T$ : $E_J = |\Delta E_t| = \frac{1}{2}C\left(u_C^2(t_0) - u_C^2(t_1)\right)$
--------------------------------------------------------------------------------
