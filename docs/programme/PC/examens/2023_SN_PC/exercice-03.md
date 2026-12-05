---
document: 2023_SN_PC
branche: PC
categorie: examens
exercice: 3
titre: "EXERCICE 3 (5 points)"
pages: [4,5]
points: 5
source_pdf: 2023_SN_PC.pdf
---
EXERCICE 3 (5 points)

Cet exercice se propose d'étudier :

- la réponse d'un dipôle RL à un échelon de tension ;
- un circuit oscillant LC ;
- la modulation d'amplitude d'un signal.

1- Réponse d'un dipôle RL à un échelon de tension

On réalise le montage électrique, représenté sur le schéma de la figure 1, comportant :

- un générateur de tension de force électromotrice E = 24 V ;
- un conducteur ohmique de résistance R ;
- une bobine (b) d'inductance L et de résistance négligeable ;
- un interrupteur K.

On ferme l'interrupteur K à l'instant de date  $ t_{0}=0 $ . Un système d'acquisition informatisé adéquat permet d'obtenir la courbe représentant l'évolution temporelle de l'intensité du courant électrique i(t) dans le circuit (figure 2). La droite (T) représente la tangente à la courbe au point d'abscisse  $ t_{0}=0 $ .

1-1- Etablir l'équation différentielle vérifiée par i(t). (0,25 pt)

1-2- L'expression de l'intensité du courant circulant dans le circuit est :  $ i(t) = A + B.e^{-\frac{t}{\tau}} $  avec A et B deux constantes et  $ \tau $  la constante de temps du circuit.

1-2-1- Déterminer les expressions de A et B en fonction de E et R. (0,5 pt)

1-2-2- Montrer que L=1H. (0,5 pt)

1-3- Déterminer, en unité SI, l'expression numérique de la tension  $ u_{L}(t) $  aux bornes de la bobine lors de l'établissement du courant. (0,5 pt)

2- Circuit oscillant LC

On réalise un circuit oscillant LC en associant la bobine (b) précédemment utilisée avec un condensateur de capacité C chargé totalement par un générateur de tension de force électromotrice  $ E_{0} $  (figure 3).

2-1- Etablir l'équation différentielle vérifiée par la tension  $ u_{C}(t) $  entre les bornes du condensateur.(0,25 pt)

2-2- La courbe de la figure 4 représente les variations de la tension  $ u_{C}(t) $  en fonction du temps.

2-2-1- Trouver la valeur de la capacité C du condensateur. (On prend  $ \pi^{2}=10 $ ). (0,5 pt)

2-2-2- Trouver l'énergie magnétique  $ E_{m} $  emmagasinée dans la bobine à l'instant t=1,8 ms. (0,75 pt)

3- Modulation d'amplitude d'un signal

La courbe de la figure 5 représente l'évolution temporelle de la tension u(t) associée à un signal modulé en amplitude.

[FIGURE NON TRANSCRITE : img-1.jpeg — consulter la page PDF]

Figure 1

[FIGURE NON TRANSCRITE : img-2.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-3.jpeg — consulter la page PDF]

Figure 3

[FIGURE NON TRANSCRITE : img-4.jpeg — consulter la page PDF]

Figure 4

L'expression mathématique de u(t) est de la forme : u(t) = A(1 + m.cos(2πf_s.t)).cos(2πf_p.t) avec A est

une constante, m est le taux de modulation, f_s et f_p sont respectivement les fréquences du signal modulant et de la porteuse.

3-1- Choisir la bonne proposition : (0,5 pt)

A La fréquence du signal modulant est de 4 kHz.
B La fréquence de la porteuse est de 4 kHz.
C La fréquence du signal modulant est de 100 Hz
D La fréquence de la porteuse est de 200 Hz.

[FIGURE NON TRANSCRITE : img-5.jpeg — consulter la page PDF]

3-2- Répondre par vrai ou faux en justifiant :

a- Le taux de modulation est m = 0,4. (0,5 pt)

b- La valeur de la composante continue de la tension est : U₀ = 2V. (0,25 pt)

3-3- Représenter l'allure du spectre de fréquences du signal modulé u(t) sans respect d'échelle très précise. (0,5 pt)

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Figure 1 (Schéma du montage RL)] ---
- **Contexte de l'exercice** : Électricité (Réponse d'un dipôle RL à un échelon de tension)
- **Description du dispositif ou montage** :
  * Composants & notations : 
    - Un générateur de tension idéale de f.é.m. $E = 24\text{ V}$.
    - Un interrupteur $K$.
    - Une bobine (b) d'inductance $L$ et de résistance négligeable ($r \approx 0$).
    - Un conducteur ohmique de résistance $R$.
    - Le sens du courant électrique $i$ est indiqué par une flèche traversant le circuit en série.
  * Branchements : Circuit série comprenant le générateur $E$, l'interrupteur $K$, la bobine (b) et le conducteur ohmique $R$.

--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Figure 2 (Courbe $i(t)$ et tangente $(T)$)] ---
- **Contexte de l'exercice** : Électricité (Réponse d'un dipôle RL)
- **Description du dispositif ou montage** :
  * Graphe de l'évolution temporelle de l'intensité du courant $i(t)$ lors de l'établissement du courant.
- **Analyse détaillée du graphe / de la courbe** :
  * Grandeur en ordonnée (Axe vertical Y) : Intensité du courant $i$ (en $\text{mA}$).
    - Valeurs numériques clés sur l'axe : $9,6\text{ mA}$ et $19,2\text{ mA}$ (valeur maximale en régime permanent $I_0$).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ (en $\text{ms}$).
    - Graduations : Repères $0$, $2$, $4\text{ ms}$.
  * Allure de la courbe : Croissance exponentielle partant de $0$ et tendant vers une asymptote horizontale $I_0$.
  * Valeurs remarquables & points clés :
    - Valeur initiale à $t = 0$ : $i(0) = 0\text{ mA}$.
    - Régime permanent (asymptote) : $I_0 = 19,2\text{ mA} = 19,2 \times 10^{-3}\text{ A}$.
    - Tangente à l'origine $(T)$ : L'intersection de la tangente $(T)$ au point $t=0$ avec l'asymptote horizontale $I_0$ permet de déterminer directement la constante de temps $\tau$ du circuit sur l'axe des abscisses.

--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Figure 3 (Circuit LC)] ---
- **Contexte de l'exercice** : Électricité (Circuit oscillant LC)
- **Description du dispositif ou montage** :
  * Composants & notations : 
    - Un condensateur de capacité $C$ préalablement chargé.
    - La même bobine (b) d'inductance $L$ (résistance négligeable).
  * Branchements : Association en boucle fermée (parallèle) de la bobine (b) et du condensateur $C$. Le sens positif du courant $i$ est indiqué.

--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Figure 4 (Oscillogramme de $u_C(t)$)] ---
- **Contexte de l'exercice** : Électricité (Oscillations libres non amorties dans un circuit LC)
- **Description du dispositif ou montage** :
  * Visualisation de la tension $u_C(t)$ aux bornes du condensateur en fonction du temps.
- **Analyse détaillée du graphe / de la courbe** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_C$ (en $\text{V}$).
    - Échelle : Une division verticale majeure (un carreau) correspond à $5\text{ V}$ (repère $5\text{ V}$ indiqué).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ (en $\text{ms}$).
    - Échelle : Une division horizontale (un carreau) vaut $0,5\text{ ms}$ (repère $0,5\text{ ms}$ indiqué).
  * Allure de la courbe : Sinusoïde parfaite non amortie (oscillations libres).
  * Valeurs remarquables & points clés :
    - Pseudo-période / Période propre $T_0$ : Mesurée sur un motif complet (ou plusieurs périodes pour plus de précision). D'après le quadrillage et l'échelle de $0,5\text{ ms/div}$, on lit directement la valeur de $T_0$.

--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Figure 5 (Signal modulé en amplitude $u(t)$)] ---
- **Contexte de l'exercice** : Électromagnétisme (Modulation d'amplitude)
- **Description du dispositif ou montage** :
  * Oscillogramme représentant la tension modulée $u(t)$ en fonction du temps.
- **Analyse détaillée du graphe / de la courbe** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u$ (en $\text{V}$).
    - Échelle indiquée : $2\text{ V}$ par division.
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ (en $\text{ms}$).
    - Échelle indiquée : $1\text{ ms}$ par division.
  * Allure de la courbe : Enveloppe supérieure et inférieure sinusoïdales symétriques par rapport à l'axe des abscisses (ou décalées d'une composante continue $U_0$), enserrant les oscillations haute fréquence de la porteuse.
  * Valeurs remarquables & points clés :
    - Tension maximale de l'enveloppe : $U_{\max} = A (1 + m)$.
    - Tension minimale de l'enveloppe : $U_{\min} = A (1 - m)$.
    - Période du signal modulant $T_s$ et période de la porteuse $T_p$ déductibles du nombre de divisions par motif.

--------------------------------------------------------------------------------
