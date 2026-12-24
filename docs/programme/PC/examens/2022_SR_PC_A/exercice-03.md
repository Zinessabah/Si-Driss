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

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 - Circuit RL - Page 7] ---
- **Contexte de l'exercice** : Électricité (Réponse d’un dipôle RL à un échelon de tension)
- **Description du dispositif ou montage** :
  * Composants & notations : Générateur idéal de tension $E = 10\text{ V}$, interrupteur $K$, bobine d'inductance $L$ réglable et de résistance $r$, conducteur ohmique de résistance $R = 490\ \Omega$.
  * Montage en série.
- **Analyse détaillée du graphe / de la courbe (si applicable)** : (Voir Figure 2 pour l'analyse graphique).
- **Formules et équations exploitables déduites de la figure** :
  * Loi d'additivité des tensions : $u_R + u_L = E$
  * Avec $u_R = R \cdot i$ et $u_L = L \frac{di}{dt} + r \cdot i$

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 - Courbe $u_R(t)$ (RL) - Page 8] ---
- **Contexte de l'exercice** : Électricité (Réponse d’un dipôle RL à un échelon de tension)
- **Description du dispositif ou montage** : Visualisation de la tension $u_R(t)$ aux bornes du conducteur ohmique à l'aide d'un système d'acquisition informatisé (masse reliée entre le résistor et la bobine selon le schéma de câblage associé).
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_R$ en $\text{V}$ (Graduation de 0 à 10 V, pas de 2 V).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ en $\text{ms}$ (Graduation de 0 à 6 ms, pas de 1 ms).
  * Allure de la courbe ($C_1$) : Exponentielle croissante.
  * Valeurs remarquables & points clés :
    - Valeur initiale à $t = 0$ : $u_R(0) = 0\text{ V}$.
    - Valeur finale en régime permanent ($U_0$) : Asymptote horizontale à $U_0 \approx 9,8\text{ V}$.
    - Tangente à l'origine $(T)$ : Intersection avec l'asymptote horizontale $U_0$ donne la constante de temps $\tau = \frac{L_0}{R+r}$.
- **Formules et équations exploitables déduites de la figure** :
  * $U_0 = R \cdot I_p = R \cdot \frac{E}{R+r} \implies r = R \cdot \left(\frac{E}{U_0} - 1\right)$
  * À $t = \tau$, $u_R(\tau) = 0,63 \cdot U_0$

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 - Famille de courbes $u_R(t)$ pour différentes inductances - Page 9] ---
- **Contexte de l'exercice** : Électricité (Étude de l'influence de l'inductance $L$ sur la réponse d'un dipôle RL)
- **Description du dispositif ou montage** : Comparaison des courbes $C_1, C_2, C_3, C_4$ obtenues pour différentes valeurs de l'inductance ($L_0$ et $L_1 = 2L_0$).
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée : $u_R$ en $\text{V}$.
  * Grandeur en abscisse : $t$ en $\text{ms}$.
  * Allure de la courbe : Courbes exponentielles croissantes avec des pentes à l'origine différentes.
  * Valeurs remarquables & points clés :
    - Plus l'inductance $L$ est grande, plus la constante de temps $\tau = \frac{L}{R+r}$ est grande, et donc plus le régime permanent est atteint lentement (pente à l'origine plus faible).

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 & Figure 5 - Circuit RLC et Courbe $q(t)$ - Page 9] ---
- **Contexte de l'exercice** : Électricité (Oscillations libres dans un circuit RLC série)
- **Description du dispositif ou montage** :
  * Composants & notations : Condensateur de capacité $C$ initialement chargé, bobine d'inductance $L = 1\text{ H}$ et de résistance $r$, interrupteur $K$.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Charge $q(t)$ en $\text{mC}$ (Échelle de $-2\text{ mC}$ à $+2\text{ mC}$).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ en $\text{s}$ (Graduations : 0,04 ; 0,08 ; 0,12 ; 0,16 ; 0,2 $\text{s}$).
  * Allure de la courbe : Oscillations électriques libres amorties (pseudo-périodiques).
  * Valeurs remarquables & points clés :
    - Charge maximale initiale à $t = 0$ : $Q_max = 2\text{ mC}$.
    - Pseudo-période $T$ : Mesurée entre deux passages successifs par un maximum (ex: $T \approx 0,08\text{ s}$).
- **Formules et équations exploitables déduites de la figure** :
  * Équation différentielle : $\frac{d^2q}{dt^2} + \frac{r}{L}\frac{dq}{dt} + \frac{1}{LC}q = 0$
  * Pseudo-période $T \approx T_0 = 2\pi \sqrt{LC} \implies C = \frac{T^2}{4\pi^2 L}$

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 6 - Schéma de réception d'une onde modulée - Page 10] ---
- **Contexte de l'exercice** : Électricité / Ondes (Réception d’une onde modulée en amplitude)
- **Description du dispositif ou montage** :
  * Partie 1 : Circuit d'accord (antenne, bobine $L$ réglable, condensateur $C_1 = 85,4\text{ pF}$) -> Rôle : Sélection de la fréquence (sélectif).
  * Partie 2 : Détecteur d'enveloppe (diode $D$, résistor $R$, condensateur $C$) -> Rôle : Détection de l'enveloppe (démodulation).
  * Partie 3 : Circuit de suppression de la composante continue (filtre passe-haut / condensateur $C_2$, résistor $R_2$) -> Rôle : Éliminer la tension continue offset.
- **Analyse détaillée du graphe / de la courbe (si applicable)** : Non applicable (schéma bloc fonctionnel).
- **Formules et équations exploitables déduites de la figure** :
  * Condition d'accord du circuit RL-C : $f_0 = \frac{1}{2\pi \sqrt{L \cdot C_1}}$
