---
document: 2021_SN_PC_A
branche: PC
categorie: examens
exercice: 4
titre: "Exercice IV (4,75 points) — Électricité et modulation d'amplitude"
points: 4.75
source_pdf: 2021_SN_PC_A.pdf
adapte: true
---

Exercice IV (4,75 points) — Électricité et modulation d'amplitude

- **ID :** `BAC-2021-SN-EX4`
- **Corrigé associé :** `2021_SN_PC_A_corrige.pdf` $\rightarrow$ `[ID: BAC-2021-SN-EX4]`
- **Mots-clés :** dipôle $RC$, oscillations libres $LC$, période propre, modulation d'amplitude, taux de modulation

L'objectif de cet exercice est d'étudier :
- la réponse d'un dipôle $RC$ à un échelon de tension ;
- les oscillations électriques non amorties dans un circuit $LC$ ;
- la modulation d'amplitude d'un signal.

### I- Réponse d'un dipôle $RC$ à un échelon de tension

On réalise le montage, représenté sur le schéma de la figure 1, constitué des éléments suivants :
- un générateur idéal de tension de force électromotrice $E$ ;
- un condensateur $D$ de capacité $C$ initialement déchargé ;
- un conducteur ohmique de résistance $R = 10^3\ \Omega$ ;
- un interrupteur $K$.

On ferme l'interrupteur à un instant choisi comme origine des dates $t = 0$. Un système d'acquisition informatisé permet de tracer la courbe de la figure 2, représentant les variations de $\dfrac{du_C}{dt}$ en fonction de $u_C$ ; $u_C$ étant la tension à un instant $t$ aux bornes du condensateur et $\dfrac{du_C}{dt}$ sa dérivée par rapport au temps.

- **1)** *(0,50 pt)* L'équation différentielle vérifiée par la tension $u_C(t)$ s'écrit sous la forme :
  - **A :** $\dfrac{du_C}{dt} = \dfrac{1}{RC}u_C + \dfrac{E}{RC}$ | **B :** $\dfrac{du_C}{dt} = -\dfrac{1}{RC}u_C - \dfrac{E}{RC}$
  - **C :** $\dfrac{du_C}{dt} = -\dfrac{1}{RC}u_C + \dfrac{E}{RC}$ | **D :** $\dfrac{du_C}{dt} = \dfrac{1}{RC}u_C - \dfrac{E}{RC}$
- **2)** *(0,50 pt)* La capacité du condensateur, déterminée en exploitant la courbe de la figure 2, est : $C = 12\ \mu\text{F}$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*

### II- Oscillations électriques non amorties dans un circuit $LC$

On réalise le montage, représenté sur le schéma de la figure 3. Ce montage est constitué du condensateur précédent $D$, initialement chargé, et d'une bobine d'inductance $L$ et de résistance négligeable. Un système d'acquisition informatisé permet de tracer la courbe représentant l'évolution de la charge $q(t)$ du condensateur (figure 4) : oscillations sinusoïdales entre $+72\ \mu\text{C}$ et $-72\ \mu\text{C}$, de période $14\ \text{ms}$.

- **1)** *(0,25 pt)* Le régime d'oscillations mis en évidence par la courbe de la figure 4 est :
  - **A :** pseudopériodique | **B :** apériodique | **C :** périodique
- **2)** *(0,5 pt)* L'équation différentielle vérifiée par la charge $q(t)$ du condensateur est :

$$\frac{d^2 q}{dt^2} + \frac{1}{LC} q = 0$$

  $\square$ Vrai $\quad \square$ Faux *(Justifier)*

- **3)** *(0,5 pt)* L'expression de la période propre $T_0$ de l'oscillateur, pour que l'équation différentielle ait comme solution $q(t) = Q_m \cos\left(\dfrac{2\pi}{T_0}t\right)$, est : $T_0 = 2\pi C \sqrt{L}$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
- **4)** *(0,25 pt)* La valeur de $T_0$, déterminée graphiquement, est : $T_0 = 21\ \text{ms}$. $\square$ Vrai $\quad \square$ Faux
- **5)** *(0,5 pt)* En prenant $\pi^2 = 10$, on trouve que la valeur de $L$ est :
  - **A :** $L \approx 1{,}92\ \text{H}$ | **B :** $L \approx 0{,}92\ \text{H}$ | **C :** $L \approx 0{,}092\ \text{H}$ | **D :** $L \approx 0{,}5\ \text{H}$

### III- Modulation d'amplitude d'un signal

On réalise le montage à multiplieur $X$ (entrées $E_1$ et $E_2$, sortie $S$). On applique :
- sur $E_1$ : $u_1(t) = P_m \cos(2\pi F_p t)$ ;
- sur $E_2$ : $u_2(t) = U_0 + s(t)$ où $s(t) = S_m \cos(2\pi f_s t)$ est la tension modulante et $U_0$ la composante continue.

Données de l'oscillogramme (figure 6) : sensibilité verticale $1\ \text{V/div}$ ; sensibilité horizontale $2\ \text{ms/div}$.

- **1)** *(0,25 pt)* La modulation d'amplitude est de rendre l'amplitude modulée $U_m(t)$ sous forme d'une fonction affine de la tension modulante $s(t)$. $\square$ Vrai $\quad \square$ Faux
- **2) 2.1)** *(0,5 pt)* On trouve graphiquement que les valeurs de $F_p$ et $f_s$ sont :
  - **A :** $F_p = 1500\ \text{Hz}$ ; $f_s = 125\ \text{Hz}$ | **B :** $F_p = 0{,}666\ \text{Hz}$ ; $f_s = 8\ \text{Hz}$
  - **C :** $F_p = 125\ \text{Hz}$ ; $f_s = 1500\ \text{Hz}$ | **D :** $F_p = 8\ \text{Hz}$ ; $f_s = 0{,}666\ \text{Hz}$
- **2) 2.2)** *(0,5 pt)* $S_m$ et $U_0$ sont :
  - **A :** $S_m = 0{,}5\ \text{V}$ ; $U_0 = 1\ \text{V}$ | **B :** $S_m = 1\ \text{V}$ ; $U_0 = 1{,}5\ \text{V}$
  - **C :** $S_m = 0{,}5\ \text{V}$ ; $U_0 = 1{,}5\ \text{V}$ | **D :** $S_m = 2\ \text{V}$ ; $U_0 = 1\ \text{V}$
- **3)** *(0,5 pt)* La modulation réalisée dans ce cas sera de bonne qualité. $\square$ Vrai $\quad \square$ Faux *(Justifier)*

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 et Figure 2 - Exercice IV, Partie I (Page 10)] ---
- **Contexte de l'exercice** : Électricité (Réponse d'un dipôle $RC$ à un échelon de tension)
- **Description du dispositif ou montage** :
  * Composants & notations : Générateur idéal de tension de f.e.m $E$, résistor de résistance $R = 10^3\ \Omega$, condensateur $C$ initialement déchargé, interrupteur $K$.
  * Branchements : Le schéma indique la flèche de tension aux bornes du condensateur $u_C$ et l'intensité $i$.
- **Analyse détaillée du graphe / de la courbe (Figure 2)** :
  * Grandeur en ordonnée (Axe vertical Y) : Dérivée $\frac{du_C}{dt}$, exprimée en $\text{V.s}^{-1}$.
    - Échelle : Graduations de $0$ à $1000$. Principales : $0, 500, 1000$.
  * Grandeur en abscisse (Axe horizontal X) : Tension $u_C$, exprimée en Volts ($\text{V}$).
    - Échelle : Graduations de $0$ à $12\text{ V}$ ($0, 6, 12$).
  * Allure de la courbe : Droite affine descendante.
  * Équation mathématique de la droite : $\frac{du_C}{dt} = -\frac{1}{RC} \cdot u_C + \frac{E}{RC}$.
    - Ordonnée à l'origine : $\frac{E}{RC} = 1000\text{ V.s}^{-1}$ (pour $u_C = 0$).
    - Intersection avec l'axe horizontal : Pour $\frac{du_C}{dt} = 0$, $u_C = E = 12\text{ V}$.
    - Pente de la droite : Pente négative égale à $-\frac{1}{RC}$, permettant d'extraire la valeur de la capacité $C$.

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 et Figure 4 - Exercice IV, Partie II (Pages 10 & 11)] ---
- **Contexte de l'exercice** : Électricité (Oscillations électriques non amorties dans un circuit $LC$ idéal)
- **Description du dispositif ou montage** :
  * Composants & notations : Condensateur $D$ de capacité $C$ (initialement chargé), bobine $L$ d'inductance $L$ et de résistance négligeable ($r=0$).
- **Analyse détaillée du graphe (Figure 4 - Évolution de la charge $q(t)$)** :
  * Grandeur en ordonnée (Axe vertical Y) : Charge $q(t)$, exprimée en microcoulombs ($\mu\text{C}$).
    - Valeur maximale (amplitude) : $Q_m = 72\ \mu\text{C}$.
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$, exprimé en millisecondes ($\text{ms}$).
    - Échelle : Graduations marquées : $7, 14, 21, 28\text{ ms}$.
  * Allure de la courbe : Oscillations sinusoïdales non amorties (régime périodique).
  * Valeurs remarquables & points clés :
    - Période propre $T_0$ : Mesurée sur la figure entre plusieurs motifs élémentaires (ex: durée de $1$ période complète ou $3$ périodes sur $21\text{ ms} \rightarrow T_0 = 7\text{ ms}$ ou sur $28\text{ ms}$ pour $4$ périodes, soit $T_0 = 7\text{ ms}$).

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 5 et Figure 6 - Exercice IV, Partie III (Page 12)] ---
- **Contexte de l'exercice** : Électricité (Modulation d'amplitude d'un signal)
- **Description du dispositif ou montage** :
  * Composants & notations : Multiplieur $X$ possédant deux entrées $E_1$ (tension porteur $u_1(t) = P_m \cos(2\pi F_p t)$) et $E_2$ (tension modulante $u_2(t) = U_0 + s(t) = U_0 + S_m \cos(2\pi f_s t)$), et une sortie $S$ délivrant la tension modulée $u_s(t)$.
- **Analyse détaillée du graphe (Figure 6 - Oscillogramme)** :
  * Sensibilité verticale : $1\text{ V/div}$.
  * Sensibilité horizontale : $2\text{ ms/div}$.
  * Allure de l'oscillogramme : Enveloppe supérieure et inférieure modulées par le signal basse fréquence $s(t)$, portant la haute fréquence de la porteuse $u_1(t)$.
  * Valeurs remarquables & points clés :
    - Période de la haute fréquence $T_p$ et période de la basse fréquence $T_s$ lues directement via la sensibilité horizontale ($2\text{ ms/div}$).
    - Tensions maximales et minimales de l'enveloppe ($U_{\max}$ et $U_{\min}$) lues via la sensibilité verticale ($1\text{ V/div}$) pour déterminer $S_m$ et $U_0$.
