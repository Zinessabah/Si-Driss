---
document: 2022_SR_PC_A
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 (4,5 points) — Dipôle RL, circuit RLC et réception AM"
points: 4.5
source_pdf: 2022_SR_PC_A.pdf
adapte: true
---

Exercice 3 (4,5 points) — Dipôle RL, circuit RLC et réception AM

- **ID :** `BAC-2022-SR-EX3`
- **Corrigé associé :** `2022_SR_PC_A_corrige.pdf` $\rightarrow$ `[ID: BAC-2022-SR-EX3]`
- **Mots-clés :** dipôle $RL$, inductance, oscillations libres $RLC$, pseudopériode, modulation d'amplitude, récepteur radio

### 1. Réponse d'un dipôle $RL$ à un échelon de tension
Montage avec $E = 10\ \text{V}$, bobine $(L, r)$, conducteur ohmique $R = 490\ \Omega$, interrupteur $K$. Pour $L = L_0$, la courbe $C_1$ donne $u_R(\infty) = 9{,}8\ \text{V}$ et la tangente à $t=0$ coupe l'asymptote en $\tau = 1\ \text{ms}$.

- **1.1.** *(0,25 pt)* Branchement du système d'acquisition aux bornes de $R$ (entrée et masse inversées par rapport au sens de $i$). $\square$ Vrai $\quad \square$ Faux
- **1.2.** *(0,5 pt)* L'équation différentielle vérifiée par $u_R(t)$ est : $\dfrac{du_R}{dt} + \dfrac{R + r}{L_0} u_R = \dfrac{E R}{L_0}$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
- **1.3.** *(0,25 pt)* Valeur de $U_0$ en régime permanent : **A :** $10\ \text{V}$ | **B :** $9{,}8\ \text{V}$ | **C :** $9{,}9\ \text{V}$ | **D :** $9{,}8\ \text{mV}$
- **1.4.** *(0,5 pt)* La résistance de la bobine est : $r = 10\ \Omega$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
- **1.5.** *(0,25 pt)* Valeur de l'inductance $L_0$ : **A :** $0{,}05\ \text{H}$ | **B :** $0{,}5\ \text{H}$ | **C :** $0{,}005\ \text{H}$ | **D :** $0{,}01\ \text{H}$
- **1.6.** *(0,5 pt)* Pour $L = L_1 = 2L_0$, la courbe représentant $u_R(t)$ sur la figure 3 est $C_2$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*

### 2. Oscillations libres dans un circuit $RLC$ série
Condensateur $C$ initialement chargé, bobine précédente avec $L = 1\ \text{H}$. La figure 5 montre $q(t)$ pseudopériodique de pseudopériode $T = 0{,}1\ \text{s}$.

- **2.1.** *(0,5 pt)* L'équation différentielle vérifiée par $q(t)$ est : $\dfrac{d^2 q}{dt^2} - \dfrac{r}{L}\dfrac{dq}{dt} + \dfrac{1}{LC} q = 0$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
- **2.2.** *(0,75 pt)* En prenant $\pi^2 = 10$ et $T \approx T_0$, on trouve $C = 250\ \mu\text{F}$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*

### 3. Réception d'une onde modulée en amplitude
Onde radio de fréquence $f_0 = 171\ \text{kHz}$. Circuit d'accord (Partie 1) : $C_1 = 85{,}4\ \text{pF}$ et $L$ réglable ; Partie 2 : détecteur d'enveloppe ; Partie 3 : filtre passe-haut ($C_2, R_2$).

- **3.1. a-** *(0,25 pt)* Le rôle de la partie 1 est : **A :** éliminer la composante continue | **B :** sélectif | **C :** détecter l'enveloppe | **D :** amplifier
- **3.1. b-** *(0,25 pt)* Le rôle de la partie 3 est : **A :** éliminer la composante continue | **B :** sélectif | **C :** détecter l'enveloppe | **D :** amplifier
- **3.2.** *(0,5 pt)* En prenant $\pi^2 = 10$, l'inductance permettant de recevoir $f_0$ est : $L = 0{,}1\ \text{H}$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
