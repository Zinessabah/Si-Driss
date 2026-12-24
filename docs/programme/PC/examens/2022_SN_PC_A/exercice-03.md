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
  - *(Note : la question 1.2.2 ne figure pas dans les extraits récupérés ; sa réponse figure dans `2022_SN_PC_A_corrige.pdf`.)*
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
