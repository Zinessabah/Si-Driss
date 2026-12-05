---
document: 2017_SN_PC
branche: PC
categorie: examens
exercice: 3
titre: "EXERCISE III (5 points)"
pages: [3,4,5]
points: 5
source_pdf: 2017_SN_PC.pdf
---
EXERCISE III (5 points)

In our everyday life we use a number of electric and electronic devices. The circuits of these devices contain resistors, inductors, capacitors and integrated circuits that perform different mathematical or logical operations.

The first part of this exercise aims at studying appearance and disappearance of the current in an inductor. The second part aims at studying the amplitude modulation.

Part one and part two are independent

[FIGURE NON TRANSCRITE : img-4.jpeg — consulter la page PDF]

Part one: Response of RL dipole to a step voltage

To study the RL dipole response to a step voltage, a teacher of physics performs with his students the electric circuit shown in figure1.

This circuit consists of:

-An ideal power supply of electromotive force $\mathrm{E} = 6,5\mathrm{V}$
- An inductor (coil) of inductance L and resistance r;
- A resistor of resistance $ \mathrm{R} = {60\Omega } $ ;
- A double switch K.

Figure 1

1- In the first step, the teacher studied the appearance of the electric current in the inductor by putting K at position (1).

[FIGURE NON TRANSCRITE : img-5.jpeg — consulter la page PDF]

0,25

1.1- Copy the circuit on your answer sheet and represent the voltage u_R between the resistor terminals using the receiver convention.

0,5

1.2- Find out, in the steady state, the expression of the electric current intensity $\mathrm{I_p}$ in terms of the circuit parameters.
2- In the second step, the teacher studied the disappearance of the electric current in the inductor. After obtaining the steady state and taking safety measures, the teacher puts at an instant $ t = 0 $, the switch K at position (2).

Figure 2

Using a datalogger, the teacher obtained the curve of voltage $u_R(t)$ variation between resistor terminals (figure2 page4).

The straight (T) represents the tangent of the curve at $t = 0$

0,5

2.1- Find out the differential equation for the voltage $u_R(t)$.

0,5

2.2- The solution of this differential equation is $u_R(t) = R.I_p \cdot e^{-\frac{t}{\tau}}$. Find out the expression of the time-constant $\tau$.

2.3- Exploiting the curve in figure 2:

0,5

a- Show that the resistance of the inductor is $r = 5\Omega$.

0,5

b- Verify that the approximate value of the inductance is $L = 182 \text{ mH}$.

0,5

2.4- Find out the value of the energy stored $\mathcal{E}_m$ in the inductor at the instant $t_1 = \tau$.

Part two: Amplitude modulation
To study the amplitude modulation and to check its quality during a practical work lesson, the teacher performs with his students the electric circuit shown in figure 3, using an integrated circuit (X) that makes the product. He applies a sinusoidal voltage $u_1(t) = P_m \cdot \cos(2\pi F_c \cdot t)$ at $E_1$ and a voltage $u_2(t) = U_0 + s(t)$ at $E_2$, where $U_0$ is the direct current component (DC component) of the voltage $u_2(t)$ and $s(t) = S_m \cdot \cos(2\pi f_m \cdot t)$ is the modulating voltage (figure 3).

The curve in figure 4 shows the output voltage $u_s(t) = k \cdot u_1(t) \cdot u_2(t)$ which students observe on the oscilloscope screen. The positive constant k characterises the integrated circuit (X).

[FIGURE NON TRANSCRITE : img-6.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-7.jpeg — consulter la page PDF]

0,75

1- Show that the voltage $u_s(t)$ is written as: $u_s(t) = A \left[ 1 + m \cdot \cos(2\pi f_m t) \right] \cos(2\pi F_c t)$, highlighting both expressions of A and m.

2- Exploiting the curve shown in figure 4:

0,5

2.1- Find out the values of $F_c$ the frequency of the carrier voltage, and $f_m$ the frequency of the modulating voltage.

0,5

2.2- Determine the value of the modulation index m. What would you conclude about the quality of the modulation?

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 - Circuit RL et double interrupteur K] ---
- **Contexte de l'exercice** : Électricité (Réponse d'un dipôle RL à échelon de tension)
- **Description du dispositif ou montage** :
  * Composants & notations : 
    - Générateur idéal de tension de force électromotrice $E = 6,5\text{ V}$ (bornes $P$ et $N$).
    - Bobine d'inductance $L$ et de résistance interne $r$.
    - Résistor ohmique de résistance $R = 60\ \Omega$.
    - Double interrupteur $K$ permettant de basculer entre la position (1) (établissement du courant) et la position (2) (rupture/disparition du courant).
  * Branchements & conventions : Représentation de la tension $u_R$ aux bornes du résistor en convention récepteur (flèche de $u_R$ de sens opposé au sens du courant $i$).

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 - Courbe de variation de $u_R(t)$ lors de la rupture du courant] ---
- **Contexte de l'exercice** : Électricité (Disparition du courant dans un dipôle RL)
- **Description du dispositif ou montage** :
  * Graphe de la tension $u_R(t)$ en fonction du temps $t$ lors de la phase de décroissance (interrupteur basculé en position (2) à $t = 0$).
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_R$, en volts ($\text{V}$). Échelle : 1 grand carreau = $2\text{ V}$ (divisions de $0$ à $8\text{ V}$).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$, en millisecondes ($\text{ms}$). Échelle : 1 grand carreau = $2\text{ ms}$ (repères $0, 2, 4, 6, 8\text{ ms}$).
  * Allure de la courbe : Décroissance exponentielle de la forme $u_R(t) = A \cdot e^{-t/\tau}$.
  * Valeurs remarquables & points clés :
    - Valeur initiale à $t = 0$ : $u_R(0) = 6\text{ V}$ (correspondant à $R \cdot I_p$).
    - Tangente à l'origine $(T)$ : Sa construction permet de déterminer la constante de temps $\tau$ par intersection avec l'axe des abscisses (ou asymptote $u_R = 0$).
    - À $t = \tau$ : $u_R(\tau) = u_R(0) \cdot e^{-1} \approx 0,37 \times 6 = 2,22\text{ V}$. Par lecture graphique, on trouve $\tau \approx 3\text{ ms} = 3 \cdot 10^{-3}\text{ s}$.
- **Formules et équations exploitables déduites de la figure** :
  * Équation différentielle : $\frac{di}{dt} + \frac{R+r}{L}i = 0$ $\rightarrow$ $\frac{du_R}{dt} + \frac{1}{\tau}u_R = 0$ avec $\tau = \frac{L}{R+r}$.
  * Régime permanent initial : $I_p = \frac{E}{R+r} \implies u_R(0) = R \cdot I_p = \frac{R \cdot E}{R+r}$.

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 et Figure 4 - Modulation d'amplitude] ---
- **Contexte de l'exercice** : Électricité / Électronique (Modulation d'amplitude à l'aide d'un circuit intégré (X) réalisant le produit)
- **Description du dispositif ou montage** :
  * Composants & notations : Circuit intégré $(X)$ multipliateur, entrées $E_1$ (tension porteuse $u_1(t) = U_{m}\cos(2\pi F_c t)$) et $E_2$ (tension modulante superposée à une composante continue $u_2(t) = U_0 + s(t)$), sortie $S$ fournissant la tension modulée $u_s(t) = k \cdot u_1(t) \cdot u_2(t)$.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_s$, en volts ($\text{V}$). Échelle : 1 grand carreau = $1\text{ V}$ (amplitude variant entre $-3\text{ V}$ et $+3\text{ V}$).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$, en millisecondes ($\text{ms}$). Échelle : Repères à $5\text{ ms}$ et $15\text{ ms}$.
  * Allure de la courbe : Enveloppe sinusoïdale haute fréquence porteuse modulée en amplitude par la basse fréquence.
  * Valeurs remarquables & points clés :
    - Amplitude maximale de la tension modulée : $S_{\max} = 3\text{ V}$.
    - Amplitude minimale de la tension modulée : $S_{\min} = 1\text{ V}$.
    - Période de la porteuse $T_c$ : Mesurée sur un grand nombre de motifs haute fréquence.
    - Période du signal modulant $T_m$ : Correspond à la distance temporelle entre deux maxima de l'enveloppe (ex: intervalle entre deux pics de l'enveloppe mesuré à partir de l'oscillogramme).
- **Formules et équations exploitables déduites de la figure** :
  * Expression générale : $u_s(t) = A \cdot [1 + m \cos(2\pi f_m t)] \cos(2\pi F_c t)$.
  * Taux de modulation : $m = \frac{S_{\max} - S_{\min}}{S_{\max} + S_{\min}} = \frac{3 - 1}{3 + 1} = \frac{2}{4} = 0,5$.
