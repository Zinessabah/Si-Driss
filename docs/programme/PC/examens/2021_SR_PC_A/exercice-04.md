---
document: 2021_SR_PC_A
branche: PC
categorie: examens
exercice: 4
titre: "Exercice 4 (5,5 points) — Dipôles RC, RL et circuit RLC"
points: 5.5
source_pdf: 2021_SR_PC_A.pdf
adapte: true
---

Exercice 4 (5,5 points) — Dipôles RC, RL et circuit RLC

- **ID :** `BAC-2021-SR-EX4`
- **Corrigé associé :** `2021_SR_PC_A_corrige.pdf` $\rightarrow$ `[ID: BAC-2021-SR-EX4]`
- **Mots-clés :** dipôle $RC$, dipôle $RL$, constante de temps $\tau$, résistance interne $r$, inductance $L$, circuit $RLC$

On dispose d'un générateur idéal de f.é.m. $E = 6\ \text{V}$, d'un condensateur $C$, d'une bobine $(L, r)$, d'un conducteur ohmique réglable $R$ et d'un interrupteur $K$.

### I- Réponse d'un dipôle $RC$ à un échelon de tension
On règle $R = R_1$. La courbe $i(t)$ (figure 2) donne $i(0) = 50\ \text{mA}$ et la tangente $(T)$ à $t=0$ coupe l'axe des temps en $t = 12\ \text{ms}$.
- **1)** *(0,5 pt)* On montre que $R_1$ est :
  - **A :** $R_1 = 120\ \text{k}\Omega$ | **B :** $R_1 = 120\ \Omega$ | **C :** $R_1 = 1200\ \Omega$ | **D :** $R_1 = 1200\ \text{k}\Omega$
- **2)** *(0,5 pt)* L'équation différentielle vérifiée par $i(t)$ est : $i + R_1 C \dfrac{di}{dt} = 0$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
- **3)** *(0,5 pt)* L'expression de $\tau$ pour que $i(t) = I_0 e^{-t/\tau}$ soit solution est : $\tau = R_1 C$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
- **4) a-** *(0,25 pt)* La valeur de $\tau$ déterminée graphiquement est :
  - **A :** $\tau = 36\ \text{ms}$ | **B :** $\tau = 1{,}2\ \text{ms}$ | **C :** $\tau = 12\ \text{ms}$ | **D :** $\tau = 12\ \text{s}$
- **4) b-** *(0,25 pt)* On déduit que :
  - **A :** $C = 10\ \mu\text{F}$ | **B :** $C = 100\ \mu\text{F}$ | **C :** $C = 100\ \text{F}$ | **D :** $C = 1\ \mu\text{F}$

### II- Réponse d'un dipôle $RL$ à un échelon de tension
On remplace $C$ par la bobine $(L, r)$ avec $R = R_2 = 95\ \Omega$. La courbe $i(t)$ (figure 3) tend vers $I_p = 60\ \text{mA}$ et la tangente $(T)$ à $t=0$ coupe l'asymptote en $t = 5{,}1\ \text{ms}$.
- **1)** *(0,25 pt)* Schéma du montage expérimental réalisé. $\square$ Vrai $\quad \square$ Faux
- **2)** *(0,5 pt)* L'équation différentielle vérifiée par $i(t)$ s'écrit : $\dfrac{di}{dt} + \dfrac{1}{\tau} i = \dfrac{E}{L}$ avec $\tau = \dfrac{L}{R_2 + r}$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
- **3)** *(0,5 pt)* En régime permanent, $I_p$ vaut :
  - **A :** $I_p = \dfrac{R_2 + r}{E}$ | **B :** $I_p = \dfrac{E R_2}{R_2 + r}$ | **C :** $I_p = \dfrac{E}{R_2 + r}$ | **D :** $I_p = \dfrac{E + r}{R_2}$
- **4)** *(0,5 pt)* La résistance de la bobine est :
  - **A :** $r = 10\ \Omega$ | **B :** $r = 0{,}5\ \Omega$ | **C :** $r = 5\ \Omega$ | **D :** $r = 8\ \Omega$
- **5)** *(0,25 pt)* L'inductance $L$ a pour valeur :
  - **A :** $L = 0{,}51\ \text{mH}$ | **B :** $L = 0{,}51\ \text{H}$ | **C :** $L = 5{,}1\ \text{H}$ | **D :** $L = 0{,}051\ \text{H}$

### III- Oscillations libres dans un circuit $RLC$ série
On ajuste $R$ successivement sur $R_3 = 10\ \Omega$ puis $R_4 = 100\ \Omega$. La figure 5 montre les courbes $(a)$ (faiblement amortie) et $(b)$ (fortement amortie).
- **1)** *(0,5 pt)* La courbe $(a)$ correspond à $R_4$ et la courbe $(b)$ correspond à $R_3$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
*(Note : la page 12 de `2021_SR_PC_A.pdf` — questions III-2 et III-3 — ne figure pas dans les extraits récupérés ; les réponses officielles figurent dans `2021_SR_PC_A_corrige.pdf`.)*
