---
document: 2023_SR_PC
branche: PC
categorie: examens
exercice: 3
titre: "EXERCICE 3 ( 4,75 points)"
pages: [4,5]
points: 4.75
source_pdf: 2023_SR_PC.pdf
---
EXERCICE 3 ( 4,75 points)

On se propose dans cet exercice d'étudier :

- la charge d'un condensateur et sa décharge dans un dipôle $R_L$ ;
- la détection d'un signal modulé en amplitude.

Le montage électrique représenté par le schéma de la figure 1 comporte :

- un générateur de tension de force électromotrice $E$ ;
- un condensateur de capacité $C$ ajustable, initialement déchargé ;
- un conducteur ohmique de résistance $R = 35 \Omega$ ;
- un interrupteur $K$ à double position ;
- une bobine d'inductance $L$ et de résistance négligeable.

1- Réponse d'un dipôle $R_C$ à un échelon de tension

A un instant choisi comme origine des dates $t_0 = 0$ on met l'interrupteur $K$ en position (1).

Un système d'acquisition informatisé adéquat permet d'obtenir la courbe d'évolution temporelle de la charge $q(t)$ du condensateur lors de sa charge. (T) représente la tangente à la courbe au point d'abscisse $t_0 = 0$ (figure 2).

1-1- Etablir l'équation différentielle vérifiée par la charge $q(t)$. (0,5pt)

1-2- En vous aidant du graphe de la figure 2, vérifier que la valeur à laquelle est ajustée la capacité $C$ du condensateur est $C_0 = 10\mu F$. (0,5pt)

1-3- Déterminer la valeur de $E_e$ l'énergie électrique emmagasinée dans le condensateur en régime permanent. (0,5pt)

2- Oscillations libres dans un circuit $R_L C$ série

Lorsque le régime permanent est atteint, on bascule l'interrupteur $K$ en position (2) à un instant pris comme nouvelle origine des dates $t_0 = 0$.

[FIGURE NON TRANSCRITE : img-2.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-3.jpeg — consulter la page PDF]

Le même système d'acquisition informatisé, utilisé dans la charge du condensateur, a permis d'obtenir la courbe d'évolution temporelle de la charge q(t) du condensateur (figure 3).

2-1- Montrer que l'équation différentielle vérifiée par la charge q(t) s'écrit :

$$\frac{d^2q(t)}{dt^2} + \frac{R}{L}\frac{dq(t)}{dt} + \frac{1}{LC_0}q(t) = 0. \quad (0,5pt)$$

2-2- Expliquer la diminution de l'amplitude des oscillations au cours du temps. (0,5pt)

2-3- Calculer |ΔE| l'énergie dissipée par effet Joule dans le circuit entre l'instant t₀=0 et l'instant t₁ indiqué sur la courbe de la figure 3. (0,75pt)

2-4- Pour entretenir les oscillations amorties obtenues, on introduit en série dans le circuit un générateur délivrant une tension u_g = k.i(t) avec u_g exprimée en volt (V) et i(t) exprimée en ampère (A) et k une constante positive.

Déterminer la valeur de k. (0,5pt)

3- Détection d'un signal modulé en amplitude

On réalise un circuit d'accord (circuit bouchon) par le condensateur de capacité C ajustable et par la bobine d'inductance L=0,1H précédemment utilisés. Ce circuit est schématisé avec une antenne réceptrice d'ondes électromagnétiques (figure 4).

3-1- Donner le rôle de ce circuit bouchon LC. (0,25pt)

3-2- Trouver les valeurs limites C₁ et C₂ de la capacité C du condensateur pour balayer la plage de fréquences qui va en modulation d'amplitude de f₁ = 150 kHz à f₂ = 280 kHz

(on prend π² = 10). (0,75pt)

[FIGURE NON TRANSCRITE : img-4.jpeg — consulter la page PDF]

Figure 3

[FIGURE NON TRANSCRITE : img-5.jpeg — consulter la page PDF]

Figure 4

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 - Exercice 3 (Circuit RC et RL)] ---
- **Contexte de l'exercice** : Électricité (Charge d'un condensateur et décharge oscillante dans un dipôle RL)
- **Description du dispositif ou montage** :
  * Composants & notations : Un générateur de tension de force électromotrice $E$, un interrupteur $K$ à double position (position 1 pour la charge, position 2 pour la décharge), un conducteur ohmique de résistance $R = 35\,\Omega$, un condensateur de capacité $C$ ajustable (initialement déchargé, tension $u_C$ à ses bornes, charge $q$, intensité $i$), et une bobine d'inductance $L$ et de résistance négligeable.
  * Branchements : En position 1, le circuit relie le générateur, le résistor $R$ et le condensateur $C$. En position 2, le condensateur se décharge dans la bobine d'inductance $L$ et le résistor $R$.
- **Analyse détaillée du graphe / de la courbe (si applicable)** : Non applicable (schéma électrique).
- **Formules et équations exploitables déduites de la figure** :
  * Loi des tensions pour le circuit RC : $u_R + u_C = E \implies R\,i + u_C = E$
  * Relation charge-courant : $i = \frac{dq}{dt}$ et $q = C \cdot u_C$

---

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 - Exercice 3 (Courbe de charge $q(t)$)] ---
- **Contexte de l'exercice** : Électricité (Réponse d'un dipôle RC à un échelon de tension)
- **Description du dispositif ou montage** : Graphe représentant l'évolution temporelle de la charge $q(t)$ du condensateur lors de sa charge.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Charge $q$ en $\mu\text{C}$.
    - Échelle verticale : $0$ à $40\,\mu\text{C}$. La valeur maximale (régime permanent) est atteinte à l'asymptote horizontale. Par lecture graphique, $q_{\max} = Q_m = 40\,\mu\text{C}$.
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ en $\text{ms}$.
    - Graduations : $0$, $0,5\,\text{ms}$, $1\,\text{ms}$.
  * Allure de la courbe : Exponentielle croissante tendant vers une valeur limite constante.
  * Valeurs remarquables & points clés :
    - Valeur initiale à $t = 0$ : $q(0) = 0\,\mu\text{C}$.
    - Valeur en régime permanent : $q(\infty) = C \cdot E = 40\,\mu\text{C}$.
    - Tangente à l'origine $(T)$ : La droite $(T)$ passe par l'origine $(0,0)$ et coupe l'asymptote horizontale $q = 40\,\mu\text{C}$ en un point dont l'abscisse correspond à la constante de temps $\tau = R \cdot C$.
- **Formules et équations exploitables déduites de la figure** :
  * $q(t) = Q_m \left(1 - e^{-\frac{t}{\tau}}\right)$ avec $\tau = R \cdot C$.
  * À $t = \tau$, $q(\tau) = 0,63 \cdot Q_m = 0,63 \times 40\,\mu\text{C} = 25,2\,\mu\text{C}$.

---

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 - Exercice 3 (Oscillations amorties $q(t)$)] ---
- **Contexte de l'exercice** : Électricité (Oscillations libres amorties dans un circuit RLC série)
- **Description du dispositif ou montage** : Oscillogramme ou courbe d'évolution temporelle de la charge $q(t)$ lors de la décharge du condensateur dans le circuit RLC.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Charge $q$ en $\mu\text{C}$.
    - Échelle verticale : Gradué de $+40\,\mu\text{C}$ à $-40\,\mu\text{C}$ avec un zéro central. 
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ en millisecondes ($\text{ms}$).
    - L'axe horizontal représente le temps $t$, avec un instant particulier $t_1$ indiqué par une flèche verticale (correspondant au passage par un maximum ou un zéro particulier).
  * Allure de la courbe : Oscillations quasi-sinusoïdales amorties (l'amplitude diminue au cours du temps).
  * Valeurs remarquables & points clés :
    - Valeur initiale à $t_0 = 0$ : Le condensateur est initialement chargé au maximum, $q(0) = Q_m = 40\,\mu\text{C}$.
    - Pseudo-période $T$ : Intervalle de temps entre deux passages consécutifs de la courbe par la même valeur avec la même pente (mesurable sur plusieurs périodes pour plus de précision).
- **Formules et équations exploitables déduites de la figure** :
  * Équation différentielle : $\frac{d^2q}{dt^2} + \frac{R}{L}\frac{dq}{dt} + \frac{1}{LC}q = 0$
  * Perte d'énergie entre $t = 0$ et $t_1$ : $\Delta E = E(t_1) - E(0) = \frac{1}{2}\frac{q(t_1)^2}{C} - \frac{1}{2}\frac{q(0)^2}{C}$

---

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 - Exercice 3 (Circuit d'accord / Détection de modulation)] ---
- **Contexte de l'exercice** : Électricité (Réception d'ondes électromagnétiques et circuit bouchon)
- **Description du dispositif ou montage** :
  * Composants & notations : Une antenne réceptrice reliée à un circuit parallèle LC (circuit bouchon) comportant une bobine d'inductance $L = 0,1\,\text{H}$ et un condensateur de capacité $C$ ajustable.
- **Analyse détaillée du graphe / de la courbe (si applicable)** : Non applicable (schéma de circuit).
- **Formules et équations exploitables déduites de la figure** :
  * Fréquence propre du circuit LC : $f_0 = \frac{1}{2\pi \sqrt{L \cdot C}}$
  * Expression de la capacité $C$ en fonction de la fréquence $f$ : $C = \frac{1}{4\pi^2 L f^2}$

---
