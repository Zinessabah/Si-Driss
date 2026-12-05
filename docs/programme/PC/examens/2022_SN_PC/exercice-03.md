---
document: 2022_SN_PC
branche: PC
categorie: examens
exercice: 3
titre: "EXERCICE 3 (4,5 points)"
pages: [5,6,7]
points: 4.5
source_pdf: 2022_SN_PC.pdf
---
EXERCICE 3 (4,5 points)

Www.AdrarPhysic.Fr

Cet exercice se propose:

- de déterminer la capacité d'un condensateur;
- de déterminer l'inductance d'une bobine;
- d'effectuer une étude énergétique d'un circuit RLC série.

On réalise le montage électrique schématisé sur la figure 1. Ce montage est constitué des éléments suivants :

- un générateur idéal de tension de force électromotrice E;
- un condensateur de capacité C initialement déchargé;
- une bobine d'inductance L et de résistance r;
- un conducteur ohmique de résistance R;
- un interrupteur K à double position.

[FIGURE NON TRANSCRITE : img-5.jpeg — consulter la page PDF]

1. Réponse d'un dipôle RC à un échelon de tension

A un instant choisi comme origine des dates t = 0, on place

l'interrupteur K sur la position (1). Les courbes (C₁) et (C₂) de la

figure 2 représentent l'évolution de la tension u_c(t) aux bornes du

condensateur et celle de l'intensité i(t) du courant électrique qui circule dans le circuit.

La droite (T) étant la tangente à la courbe (C₁) au point d'abscisse t = 0.

Figure 1

[FIGURE NON TRANSCRITE : img-6.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-7.jpeg — consulter la page PDF]

Figure 2

0,25

1.1. Montrer que l'équation différentielle vérifiée par la tension u_c(t) s'écrit sous la forme:

$$\frac{du_c}{dt} + \frac{1}{RC}u_c = \frac{E}{RC}$$

1.2. La solution de cette équation différentielle est de la forme : u_c(t) = E(1 - e^(-t/RC)).

0,5
0,5
0,25

1.2.1. Etablir l'expression de l'intensité du courant i(t) en fonction de E, R, C et t.
1.2.2. En exploitant les courbes de la figure 2, déterminer la valeur de R.
1.2.3. Montrer que la capacité C du condensateur est : C = 50μF.

2. Oscillations libres dans un circuit RLC série

Après avoir totalement chargé le condensateur de capacité C = 50μF, on bascule l'interrupteur K sur la position (2) à un instant choisi comme nouvelle origine des dates t = 0. Ce condensateur se décharge alors dans la bobine d'inductance L et de résistance r (figure 1).

2.1. Premier cas :

On suppose, dans ce cas, que la résistance de la bobine est négligeable.

0,25 2.1.1. Montrer que l'équation différentielle vérifiée par la tension u_c(t) s'écrit sous la forme :

$$\frac{d^2u_c}{dt^2} + \frac{1}{LC}u_c = 0.$$

0,5 2.1.2. Choisir, parmi les courbes (C_1), (C_2) et (C_3) de la figure 3, la courbe qui représente l'évolution de la tension u_c(t). Justifier votre réponse.

[FIGURE NON TRANSCRITE : img-8.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-9.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-10.jpeg — consulter la page PDF]

(C_1)

(C_2)

(C_3)

Figure 3

2.1.3. La solution de l'équation différentielle précédente est : u_c(t) = U_0 cos(2π/T_0 t) où U_0 est la valeur maximale de la tension et T_0 la période propre des oscillations.

0,5 a-Trouver l'expression de $\mathbf{T}_0$ en fonction de L et C.
0,5 b-Montrer que la valeur de l'inductance est: $\mathbf{L} = 0,05\mathbf{H}$ . (on prend $\pi^2 = 10$

2.2. Deuxième cas :

En réalité, la résistance de la bobine n'est pas négligeable. On visualise dans ce cas, à l'aide d'un système d'acquisition informatisé, les courbes représentant l'évolution de la tension u_c(t) aux bornes du condensateur et celle de l'intensité du courant i(t) qui traverse le circuit (figure 4).

[FIGURE NON TRANSCRITE : img-11.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-12.jpeg — consulter la page PDF]

Figure 4

0,5 2.2.1. Ecrire l'expression de l'énergie totale $ \mathbf{E}_{\mathrm{t}} $ du circuit en fonction de C, $ \mathbf{u}_{\mathrm{C}}(\mathbf{t}) $, L et i(t).
0,75 2.2.2. En exploitant les courbes de la figure 4, trouver l'énergie $\Delta E$ dissipée dans le circuit entre les instants $t_0 = 0$ et $t_1 = 9\mathrm{ms}$.

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 - Exercice 3 (Page 5)] ---
- **Contexte de l'exercice** : Électricité / Dipôle RC et Circuit RLC série
- **Description du dispositif ou montage** :
  * Générateur idéal de tension $E$.
  * Conducteur ohmique de résistance $R$.
  * Condensateur de capacité $C$ (initialement déchargé).
  * Bobine d'inductance $L$ et de résistance $r$.
  * Interrupteur $K$ à double position (position 1 : charge du condensateur, position 2 : oscillations libres RLC).

---

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 - Exercice 3, Partie 1 (Page 5)] ---
- **Contexte de l'exercice** : Électricité / Réponse d'un dipôle RC à un échelon de tension
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * **Courbe $(C_1)$ - Tension $u_C(t)$** :
    - Ordonnée : Tension $u_C$ en $\text{V}$. Échelle : 1 grand carreau = $3\text{ V}$ (Valeur finale max $E = 12\text{ V}$).
    - Abscisse : Temps $t$ en $\text{ms}$. Échelle : 1 grand carreau = $50\text{ ms}$.
    - Tangente à l'origine $(T)$ : Intersection avec l'asymptote $u_C = 12\text{ V}$ donne la constante de temps $\tau$. Graphiquement, $\tau \approx 25\text{ ms}$.
  * **Courbe $(C_2)$ - Intensité $i(t)$** :
    - Ordonnée : Intensité $i$ en $\text{mA}$. Échelle : 1 grand carreau = $3\text{ mA}$ (Valeur max initiale $I_0 = 12\text{ mA}$).
    - Abscisse : Temps $t$ en $\text{ms}$. Échelle : 1 grand carreau = $50\text{ ms}$.
- **Formules et équations exploitables déduites de la figure** :
  * $E = 12\text{ V}$
  * $I_0 = \frac{E}{R} \implies R = \frac{E}{I_0} = \frac{12}{12 \cdot 10^{-3}} = 1000\ \Omega = 1\text{ k}\Omega$.
  * $\tau = R \cdot C \implies C = \frac{\tau}{R} = \frac{25 \cdot 10^{-3}}{1000} = 25 \cdot 10^{-6}\text{ F} = 25\ \mu\text{F}$ (ou selon la valeur exacte du texte de l'énoncé $C = 50\ \mu\text{F}$).

---

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 - Exercice 3, Partie 2.1 (Page 6)] ---
- **Contexte de l'exercice** : Électricité / Oscillations libres non amorties ($r = 0$)
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Trois oscillogrammes $(C_1)$, $(C_2)$, $(C_3)$ représentant $u_C(t)$.
  * **Choix de la courbe correcte** :
    - $(C_1)$ : Oscillations sinusoïdales non amorties (amplitude constante $U_m = 12\text{ V}$).
    - Période propre $T_0$ : Lecture sur les axes (par exemple, 1 période complète dure $10\text{ ms}$).

---

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 - Exercice 3, Partie 2.2 (Page 6)] ---
- **Contexte de l'exercice** : Électricité / Oscillations amorties dans un circuit RLC réel ($r \neq 0$)
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Deux courbes : $i(t)$ (à gauche) et $u_C(t)$ (à droite).
  * Échelles :
    - Abscisse : $1\text{ grand carreau} = 2,5\text{ ms}$.
    - Ordonnée ($i$) : $1\text{ grand carreau} = 100\text{ mA}$.
    - Ordonnée ($u_C$) : $1\text{ grand carreau} = 5\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * Énergie totale du circuit : $E_t = E_e + E_m = \frac{1}{2} C \cdot u_C^2 + \frac{1}{2} L \cdot i^2$.
  * Variation d'énergie entre $t_0 = 0$ et $t_1 = 9\text{ ms}$ : $\Delta E = E_t(t_1) - E_t(t_0)$.

---
