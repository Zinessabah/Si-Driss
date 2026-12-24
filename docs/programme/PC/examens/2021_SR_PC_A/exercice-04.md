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
On charge totalement le condensateur précédent puis on le monte en série, à un instant choisi comme origine des dates $t = 0$, avec la bobine précédente et le conducteur ohmique (figure 4). On ajuste la résistance du conducteur ohmique successivement sur la valeur $R_3 = 10\ \Omega$ puis sur la valeur $R_4 = 100\ \Omega$. Un système d'acquisition informatisé permet de suivre l'évolution de la charge $q(t)$ du condensateur pour chaque résistance. On obtient alors les deux courbes $(a)$ (faiblement amortie) et $(b)$ (fortement amortie) représentées sur la figure 5.
- **1)** *(0,5 pt)* La courbe $(a)$ correspond à $R_4$ et la courbe $(b)$ correspond à $R_3$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*
- **2) a-** *(0,25 pt)* La pseudopériode des oscillations obtenues avec la résistance $R_3$ est :
  - **A :** $T = 22{,}5\ \text{ms}$ | **B :** $T = 45\ \text{ms}$ | **C :** $T = 90\ \text{ms}$ | **D :** $T = 45\ \text{s}$
- **2) b-** *(0,25 pt)* La période propre $T_0$ du circuit idéal $LC$ est : $T_0 \approx T$. $\square$ Vrai $\quad \square$ Faux
- **3)** *(0,5 pt)* Les courbes de la figure 6 représentent, pour la résistance $R_3$, l'évolution de l'énergie électrique $E_e(t)$ emmagasinée dans le condensateur ainsi que l'évolution de l'énergie magnétique $E_m(t)$ emmagasinée dans la bobine. L'énergie dissipée par effet Joule entre les instants de dates $t_0 = 0$ et $t_1 = 11{,}25\ \text{ms}$ est : $\Delta E_t = -0{,}72\ \text{mJ}$. $\square$ Vrai $\quad \square$ Faux *(Justifier)*

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 & Figure 2 (Page 9) - Réponse du dipôle RC] ---
- **Contexte de l'exercice** : Électricité (Charge d'un condensateur à travers un résistor sous un échelon de tension $E = 6\text{ V}$).
- **Description du montage (Figure 1)** :
  * Circuits en série comportant un générateur idéal de tension (f.é.m. $E$), un résistor réglable de résistance $R_1$, un condensateur de capacité $C$, et un interrupteur $K$.
- **Analyse détaillée du graphe $i(t)$ (Figure 2)** :
  * **Grandeur en ordonnée (Axe Y)** : Intensité du courant $i(t)$ (en mA, graduations de 25 mA par carreau, max $50\text{ mA}$).
  * **Grandeur en abscisse (Axe X)** : Temps $t$ (en ms, graduations de 12 ms par carreau : 0, 12, 24, 36 ms).
  * **Allure de la courbe** : Exponentielle décroissante.
  * **Valeurs remarquables & points clés** :
    - À $t = 0$ : $i(0) = I_0 = 50\text{ mA} = 50 \cdot 10^{-3}\text{ A}$.
    - Tangente $(T)$ à $t = 0$ : Couche l'axe des abscisses ($i=0$) exactement à $t = \tau = 12\text{ ms} = 12 \cdot 10^{-3}\text{ s}$.
- **Formules et équations exploitables déduites de la figure** :
  * $I_0 = \frac{E}{R_1} \implies R_1 = \frac{E}{I_0} = \frac{6\text{ V}}{0,050\text{ A}} = 120\ \Omega$.
  * Constante de temps : $\tau = R_1 \cdot C = 12\text{ ms}$.

---

--- [FIGURE / SCHÉMA DÉCODÉ : Figure Montage RL & Figure 3 (Page 10) - Réponse du dipôle RL] ---
- **Contexte de l'exercice** : Électricité (Établissement du courant dans un dipôle RL avec $R_2 = 95\ \Omega$).
- **Description du montage** :
  * Générateur $E$, résistor $R_2$, bobine d'inductance $L$ et résistance interne $r$, interrupteur $K$.
- **Analyse détaillée du graphe $i(t)$ (Figure 3)** :
  * **Grandeur en ordonnée (Axe Y)** : $i(t)$ (en mA, graduations : 0, 15, 30, 45, 60 mA ; $1\text{ carreau} = 15\text{ mA}$).
  * **Grandeur en abscisse (Axe X)** : Temps $t$ (en ms, graduations : 5,1 ms, 10,2 ms, 15,3 ms, 20,4 ms ; $1\text{ carreau} = 5,1\text{ ms}$).
  * **Allure de la courbe** : Exponentielle croissante atteignant un régime permanent asymptotique.
  * **Valeurs remarquables & points clés** :
    - Intensité maximale en régime permanent : $I_p = 60\text{ mA} = 0,060\text{ A}$.
    - Interception de la tangente $(T)$ à $t=0$ avec l'asymptote $I_p = 60\text{ mA}$ : Donnée précisément à $t = \tau = 5,1\text{ ms} = 5,1 \cdot 10^{-3}\text{ s}$.
- **Formules et équations exploitables déduites de la figure** :
  * $I_p = \frac{E}{R_2 + r} \implies R_2 + r = \frac{E}{I_p} = \frac{6}{0,060} = 100\ \Omega \implies r = 100 - 95 = 5\ \Omega$.
  * Constante de temps : $\tau = \frac{L}{R_2 + r} \implies L = \tau \cdot (R_2 + r) = 5,1 \cdot 10^{-3} \times 100 = 0,51\text{ H}$.

---

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 & Figure 5 (Page 11) - Oscillations RLC] ---
- **Contexte de l'exercice** : Électricité (Oscillations libres amorties de la charge $q(t)$ d'un condensateur).
- **Description des courbes de la Figure 5** :
  * **Grandeur en ordonnée (Axe Y)** : Charge $q(t)$ (en $\mu\text{C}$, graduations : -0,6 ; -0,3 ; 0 ; 0,3 ; 0,6 $\mu\text{C}$).
  * **Grandeur en abscisse (Axe X)** : Temps $t$ (en ms, repères explicites à $45\text{ ms}$ et $90\text{ ms}$).
  * **Analyse comparative** :
    - **Courbe (a)** : Régime pseudo-périodique à faible amortissement $\implies$ correspond à la plus faible résistance **$R_3 = 10\ \Omega$**.
      * Charge initiale : $q_0 = 0,6\ \mu\text{C}$.
      * Mesure temporelle : Deux pseudo-périodes complètes s'étalent de $t = 0$ à $t = 45\text{ ms} \implies 2T = 45\text{ ms} \implies T = 22,5\text{ ms}$.
    - **Courbe (b)** : Régime fortement amorti $\implies$ correspond à la résistance la plus élevée **$R_4 = 100\ \Omega$**.

---

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 6 (Page 12) - Énergies électrique et magnétique] ---
- **Contexte de l'exercice** : Électricité (Évolutions énergétiques dans le circuit RLC pour la résistance $R_3$).
- **Analyse détaillée du graphe** :
  * **Grandeur en ordonnée (Axe Y)** : Énergies (en mJ, graduations clés : $0$ ; $0,36$ ; $1,08$ ; $1,80\text{ mJ}$).
  * **Grandeur en abscisse (Axe X)** : Temps $t$ (en ms, repères $22,5\text{ ms}$ et $45\text{ ms}$).
  * **Allure des courbes** :
    - **Courbe $C_1$** : Démarre à la valeur maximale $1,80\text{ mJ}$ à $t=0 \implies$ représente **l'énergie électrique $E_e(t)$**.
    - **Courbe $C_2$** : Démarre de zéro à $t=0 \implies$ représente **l'énergie magnétique $E_m(t)$**.
  * **Point remarquable à $t_1 = 11,25\text{ ms} = \frac{T}{2}$** :
    - $E_m(t_1) = 0$.
    - $E_e(t_1) = 1,08\text{ mJ}$.
    - Énergie totale initiale : $E_t(0) = 1,80\text{ mJ}$.
    - Variation d'énergie totale subie par effet Joule : $\Delta E_t = E_t(t_1) - E_t(0) = 1,08 - 1,80 = -0,72\text{ mJ}$.

---
