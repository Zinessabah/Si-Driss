---
document: 2022_SN_PC_A
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 (4,5 points) — Dipôle RC et circuit RLC"
points: 4.5
source_pdf: 2022_SN_PC_A.pdf
adapte: true
---

Exercice 3 (4,5 points) — Dipôle RC et circuit RLC

- **ID :** `BAC-2022-SN-EX3`
- **Corrigé associé :** `2022_SN_PC_A_corrige.pdf` $\rightarrow$ `[ID: BAC-2022-SN-EX3]`
- **Mots-clés :** dipôle $RC$, constante de temps, circuit $RLC$, oscillations libres, énergie totale, énergie dissipée

On réalise un circuit avec générateur idéal $E$ ($E = 12\ \text{V}$ d'après la figure 2), condensateur $C$ initialement déchargé, bobine $(L, r)$, conducteur ohmique $R$ et interrupteur $K$ à deux positions.

### 1. Réponse d'un dipôle $RC$ à un échelon de tension (position 1 à $t = 0$)
- **1.1.** *(0,25 pt)* L'équation différentielle vérifiée par $u_C(t)$ s'écrit :
  - **A :** $\frac{du_C}{dt} - \frac{1}{RC}u_C = \frac{E}{RC}$ | **B :** $\frac{du_C}{dt} + \frac{1}{RC}u_C = -\frac{E}{RC}$ | **C :** $\frac{du_C}{dt} + \frac{1}{RC}u_C = \frac{E}{RC}$ | **D :** $-\frac{du_C}{dt} + \frac{1}{RC}u_C = \frac{E}{RC}$
- **1.2.** La solution est $u_C(t) = E(1 - e^{-t/RC})$.
  - **1.2.1.** *(0,5 pt)* L'expression de l'intensité du courant est : $i(t) = -\dfrac{E}{R} e^{-t/RC}$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
  - **1.2.2.** *(0,5 pt)* La valeur de $R$, déterminée en exploitant les courbes de la figure 2, est : $R = 1000\ \Omega$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
  - **1.2.3.** *(0,25 pt)* La capacité $C$ du condensateur est :
    - **A :** $C = 50\ \mu\text{F}$ | **B :** $C = 5\ \mu\text{F}$ | **C :** $C = 500\ \mu\text{F}$ | **D :** $C = 0{,}5\ \mu\text{F}$

### 2. Oscillations libres dans un circuit $RLC$ série (position 2, $C = 50\ \mu\text{F}$)
- **2.1. Premier cas ($r$ négligeable) :**
  - **2.1.1.** *(0,25 pt)* L'équation différentielle vérifiée par $u_C(t)$ est :
    - **A :** $\frac{d^2 u_C}{dt^2} - \frac{1}{LC}u_C = 0$ | **B :** $\frac{d^2 u_C}{dt^2} + \frac{1}{LC}u_C = 0$ | **C :** $\frac{d^2 u_C}{dt^2} + LC u_C = 0$ | **D :** $\frac{d^2 u_C}{dt^2} - LC u_C = 0$
  - **2.1.2.** *(0,5 pt)* Parmi les courbes $(C_1)$, $(C_2)$ et $(C_3)$ de la figure 3, celle qui représente $u_C(t)$ est $(C_3)$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
  - **2.1.3.** Solution $u_C(t) = U_0 \cos\left(\dfrac{2\pi}{T_0}t\right)$ :
    - **a-** *(0,5 pt)* $T_0 = 2\pi \cdot \dfrac{1}{\sqrt{LC}}$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
    - **b-** *(0,5 pt)* En prenant $\pi^2 = 10$, on trouve $L = 0{,}05\ \text{H}$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
- **2.2. Deuxième cas ($r$ non négligeable, figure 4) :**
  - **2.2.1.** *(0,5 pt)* L'expression de l'énergie totale $E_t$ du circuit est :
    - **A :** $E_t = \frac{1}{2}Cu_C + \frac{1}{2}Li$ | **B :** $E_t = -\frac{1}{2}Cu_C^2 + \frac{1}{2}Li^2$ | **C :** $E_t = \frac{1}{2}Cu_C^2 + \frac{1}{2}Li^2$ | **D :** $E_t = \frac{1}{2}Ci^2 + \frac{1}{2}Lu_C^2$
  - **2.2.2.** *(0,75 pt)* L'énergie dissipée entre $t_0 = 0$ et $t_1 = 9\ \text{ms}$ est : $\Delta E = -2 \times 10^{-2}\ \text{J}$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3, Figure 1] ---
- **Contexte de l'exercice** : Électricité (Réponse d'un dipôle RC et oscillations dans un circuit RLC)
- **Description du dispositif ou montage** :
  * Composants & notations : Un générateur idéal de tension de f.e.m $E$, un condensateur de capacité $C$ (initialement déchargé), une bobine d'inductance $L$ et de résistance $r$, un conducteur ohmique de résistance $R$, et un interrupteur $K$ à double position (position 1 pour la charge RC, position 2 pour les oscillations RLC).
  * Branchements : L'interrupteur bascule entre la position (1) branchée sur le circuit RC avec $E$ et $R$, et la position (2) fermant le circuit LC/RLC.
- **Analyse détaillée du graphe / de la courbe (si applicable)** : Schéma de montage structurel.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3, Figure 2] ---
- **Contexte de l'exercice** : Électricité (Réponse d'un dipôle RC à un échelon de tension)
- **Description du dispositif ou montage** : Visualisation simultanée de la tension $u_C(t)$ aux bornes du condensateur et de l'intensité $i(t)$ du courant.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Graphe de gauche ($u_C$ en fonction du temps) :
    - Ordonnée Y : Tension $u_C$ en Volts ($\text{V}$). Échelle : 0 à $15\text{ V}$ (graduations de 3 en 3 Volts par carreau).
    - Abscisse X : Temps $t$ en millisecondes ($\text{ms}$). Échelle : de 0 à $200\text{ ms}$ (chaque division verticale correspond à $50\text{ ms}$).
    - Courbe $(C_1)$ : Exponentielle croissante tendant vers une asymptote horizontale $E = 12\text{ V}$.
    - Tangente à l'origine $(T)$ : Intersection avec l'asymptote $E$ donne la constante de temps $\tau = R \cdot C$.
  * Graphe de droite ($i$ en fonction du temps) :
    - Ordonnée Y : Intensité $i(t)$ en milliampères ($\text{mA}$). Échelle : 0 à $12\text{ mA}$ (divisions de $3\text{ mA}$ par carreau).
    - Abscisse X : Temps $t$ en millisecondes ($\text{ms}$). Échelle : de 0 à $200\text{ ms}$ ($50\text{ ms}$ par division).
    - Courbe $(C_2)$ : Exponentielle décroissante démarrant à $I_0 = \frac{E}{R} = 12\text{ mA}$ à $t = 0$.
- **Formules et équations exploitables déduites de la figure** :
  * À $t = 0$, $u_C(0) = 0\text{ V}$ et $i(0) = I_0 = 12\text{ mA}$.
  * À l'asymptote ($t \rightarrow +\infty$), $u_C(+\infty) = E = 12\text{ V}$.
  * Constante de temps $\tau$ lue graphiquement à l'intersection de la tangente $(T)$ à l'origine avec l'asymptote $u_C = 12\text{ V}$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3, Figure 3] ---
- **Contexte de l'exercice** : Électricité (Oscillations libres non amorties dans un circuit LC idéal)
- **Description du dispositif ou montage** : Courbes d'évolution de la tension $u_C(t)$ pour le cas idéal ($r = 0$).
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Trois courbes comparatives $(C_1)$, $(C_2)$, $(C_3)$ représentant des variations de $u_C(t)$ sinusoïdales non amorties.
  * Ordonnée Y : Tension $u_C$ en Volts ($\text{V}$). Amplitude maximale $U_0 = 12\text{ V}$ ou $10\text{ V}$ selon le graphe.
  * Abscisse X : Temps $t$ en millisecondes ($\text{ms}$).
  * Valeurs remarquables & points clés :
    - Mesure de la période propre $T_0$ : Durée d'un motif complet (par exemple, 1 période complète ou plusieurs pour plus de précision). Sur le graphe $(C_3)$, 1 période correspond à $T_0 = 10\text{ ms}$.
- **Formules et équations exploitables déduites de la figure** :
  * Période propre : $T_0 = 2\pi\sqrt{L \cdot C}$

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3, Figure 4] ---
- **Contexte de l'exercice** : Électricité (Oscillations amorties dans un circuit RLC réel, $r \neq 0$)
- **Description du dispositif ou montage** : Visualisation simultanée de l'intensité $i(t)$ (graphe de gauche) et de la tension $u_C(t)$ (graphe de droite) lors de la décharge oscillante amortie dans un circuit RLC.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Graphe de gauche $i(t)$ :
    - Ordonnée Y : Intensité en $\text{mA}$ (de $-200\text{ mA}$ à $+200\text{ mA}$).
    - Abscisse X : Temps $t$ en $\text{ms}$ (de 0 à $12,5\text{ ms}$).
  * Graphe de droite $u_C(t)$ :
    - Ordonnée Y : Tension $u_C$ en $\text{V}$ (de $-10\text{ V}$ à $+10\text{ V}$).
    - Abscisse X : Temps $t$ en $\text{ms}$ (de 0 à $12,5\text{ ms}$).
  * Allure générale : Oscillations pseudo-périodiques amorties (l'amplitude diminue au cours du temps à cause de la dissipation d'énergie par effet Joule dans la résistance totale du circuit $R + r$).
- **Formules et équations exploitables déduites de la figure** :
  * Énergie totale du circuit : $E_t = \mathcal{E}_e + \mathcal{E}_m = \frac{1}{2} C \cdot u_C^2 + \frac{1}{2} L \cdot i^2$
  * Variation d'énergie entre deux instants (dissipation d'énergie) : $\Delta E_t = E_t(t_1) - E_t(t_0)$
