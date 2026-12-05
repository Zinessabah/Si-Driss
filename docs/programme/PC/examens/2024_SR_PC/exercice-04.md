---
document: 2024_SR_PC
branche: PC
categorie: examens
exercice: 4
titre: "EXERCICE 4 ( 3,5 points ) : Electricité"
pages: [4,5]
points: 3.5
source_pdf: 2024_SR_PC.pdf
---
EXERCICE 4 ( 3,5 points ) : Electricité

Les circuits RC, RLC, ... sont utilisés dans les montages électroniques de plusieurs appareils électriques et électroniques.

On se propose, dans cet exercice d'étudier :

- la réponse d'un dipôle RC à un échelon de tension ;
- les oscillations libres dans un circuit RLC série.

Le montage électrique schématisé sur la figure 1 comporte :

- un générateur idéal de tension de force électromotrice E ;
- un condensateur de capacité C initialement déchargé ;
- un conducteur ohmique de résistance R = 50Ω ;
- une bobine d'inductance L = 20mH et de résistance r ;
- un interrupteur K à double position.

[FIGURE NON TRANSCRITE : img-4.jpeg — consulter la page PDF]

Figure 1

1-Réponse d'un dipôle RC à un échelon de tension

A un instant choisi comme origine des dates  $ t_{0}=0 $  on met l'interrupteur K en position (1).

Un système d'acquisition informatisé adéquat permet de suivre l'évolution temporelle de la tension  $ u_{R}(t) $  aux bornes du conducteur ohmique (figure 2). Dans cette figure, (T) représente la tangente à la courbe au point d'abscisse  $ t_{0}=0 $  et  $ \tau $  la constante de temps du circuit.

1-1- En utilisant la loi d'additivité des tensions, montrer que l'équation différentielle vérifiée par la tension  $ u_{R}(t) $  s'écrit

sous la forme :  $ \frac{\mathrm{du}_{\mathrm{R}}(\mathrm{t})}{\mathrm{dt}} + \frac{1}{\mathrm{RC}} \mathrm{u}_{\mathrm{R}}(\mathrm{t}) = 0 $ . (0,5pt)

1-2- En s'aidant du graphe de la figure 2 :

1-2-1-Déterminer la valeur de E. (0,25pt)

1-2-2-Vérifier que C=0,10μF. (0,75pt)

2-Oscillations libres dans un circuit RLC série

Le condensateur précédent étant chargé totalement, on bascule l'interrupteur K en position (2) à un instant pris comme nouvelle origine des dates  $ t_{0}=0 $ . Le même système d'acquisition utilisé a permis de suivre l'évolution temporelle de la tension  $ u_{C}(t) $  aux bornes du condensateur (figure 3) et de la tension  $ u_{R}(t) $  aux bornes du conducteur ohmique (figure 4).

[FIGURE NON TRANSCRITE : img-5.jpeg — consulter la page PDF]

Figure 3

[FIGURE NON TRANSCRITE : img-6.jpeg — consulter la page PDF]

Figure 4

2-1- En s'aidant de la loi d'additivité des tensions :

2-1-1- Déterminer la valeur de la tension aux bornes de la bobine juste après le basculement de l'interrupteur K en position (2). (0,25pt)

2-1-2- Etablir l'équation différentielle vérifiée par la tension  $ u_{C}(t) $  aux bornes du condensateur. (0,75pt)

2-2- Exprimer l'énergie totale  $ E_{t} $  du circuit en fonction de L, C,  $ u_{C}(t) $ , R et  $ u_{R}(t) $ . (0,5pt)

2-3- En s'aidant des courbes de la figure 3 et de la figure 4, vérifier que l'énergie dissipée par effet Joule dans le circuit entre l'instant $ t_0 = 0 $ et l'instant $ t_1 $ est: $ E_j = |\Delta E_i| \approx 1,1\mu J $. (0,5pt)

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Exercice 4 - Électricité, p. 4 & 5)] ---
- **Contexte de l'exercice** : Électricité (Dipôle RC et circuit RLC série)
- **Description du dispositif ou montage** :
  * Composants & notations : Générateur idéal de tension de f.e.m $E$, condensateur de capacité $C$ (initialement déchargé), résistor de résistance $R = 50\,\Omega$, bobine d'inductance $L = 20\,\text{mH}$ et de résistance $r$, interrupteur $K$ à double position ((1) pour la charge du RC, (2) pour les oscillations RLC).
  * Branchements : Le sens du courant $i$ est indiqué de la plaque positive du condensateur vers le circuit. Les tensions aux bornes du condensateur ($u_C$), du résistor ($u_R$) et de la bobine ($u_L, r$) sont fléchées en convention récepteur.

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Exercice 4 - Réponse du dipôle RC, p. 5)] ---
- **Contexte de l'exercice** : Électricité (Évolution temporelle de $u_R(t)$ pour un dipôle RC)
- **Analyse détaillée du graphe / de la courbe** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_R(t)$ en volts ($\text{V}$). Graduations : $1\,\text{V}$, $2\,\text{V}$, etc.
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ en microsecondes ($\mu\text{s}$). Graduations principales à $10$, $20$, etc. (attention à l'unité sur l'axe : $t(\mu\text{s})$).
  * Allure de la courbe : Décroissance exponentielle.
  * Valeurs remarquables & points clés :
    - Valeur initiale à $t = 0$ : $u_R(0) = E$ (lecture de l'ordonnée à l'origine, soit $E = 4\,\text{V}$ ou valeur lue sur le graphe).
    - Tangente à l'origine $(T)$ : Son intersection avec l'asymptote horizontale (axe des abscisses) donne directement la constante de temps $\tau = R \cdot C$.
    - Valeur finale : Tend vers $0\,\text{V}$ en régime permanent.

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Exercice 4 - Oscillations RLC, p. 5)] ---
- **Contexte de l'exercice** : Électricité (Oscillations libres amorties dans un circuit RLC)
- **Analyse détaillée du graphe / de la courbe** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_C(t)$ aux bornes du condensateur en volts ($\text{V}$). Échelle : Graduations principales à $-2$, $0$, $2\,\text{V}$.
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ en millisecondes ($\text{ms}$).
  * Allure de la courbe : Oscillations quasi-sinusoïdales amorties.
  * Valeurs remarquables & points clés :
    - Valeur initiale à $t = 0$ : $u_C(0) = E$.
    - Pseudo-période $T$ : Mesurée entre deux maxima consécutifs.
    - Repérage de l'instant $t_1$ indiqué sur le graphe pour le calcul de l'énergie dissipée par effet Joule.

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 (Exercice 4 - Oscillations RLC, p. 5)] ---
- **Contexte de l'exercice** : Électricité (Évolution temporelle de la tension $u_R(t)$ dans le circuit RLC)
- **Analyse détaillée du graphe / de la courbe** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_R(t)$ en millivolts ($\text{mV}$). Graduations : $-5$, $0$, $5\,\text{mV}$.
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ en millisecondes ($\text{ms}$). Graduations : $10$, $20\,\text{ms}$.
  * Allure de la courbe : Oscillations sinusoïdales amorties proportionnelles au courant $i(t)$ ($u_R = R \cdot i$).
  * Valeurs remarquables & points clés :
    - Repérage de l'instant $t_1$ pour l'exploitation énergétique ($\Delta E = E(t_1) - E(0)$).
