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

*(Note : la page 10 de `2021_SN_PC_A.pdf` — Partie I : réponse d'un dipôle $RC$ à un échelon de tension — ne figure pas dans les extraits récupérés ; les réponses officielles figurent dans `2021_SN_PC_A_corrige.pdf`.)*

### II- Oscillations électriques non amorties dans un circuit $LC$

La figure 4 donne l'évolution de la charge $q(t)$ du condensateur (oscillations sinusoïdales entre $+72\ \mu\text{C}$ et $-72\ \mu\text{C}$, de période $14\ \text{ms}$).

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
