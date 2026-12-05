---
document: 2019_SN_SM_EN
branche: SM
categorie: examens
exercice: 3
titre: "Exercise 3: Electricity (5 points)"
pages: [3,4]
points: 5
source_pdf: 2019_SN_SM_EN.pdf
---
Exercise 3: Electricity (5 points)**

The circuits of many electronic devices are formed by components such as resistors, capacitors, conductors, diodes...

In this exercise, we propose to study:
- The response of the RC dipole to a step of voltage;
- Free oscillations and forced oscillations in RLC series circuit;
- Reception of a hertzian wave.

#### **1- Charge of a capacitor - Free oscillations in RLC series circuit.**

The electric mounting schematized in figure 1 consists of:
- An ideal generator of voltage of e.m.f $E$.
- Two capacitors of a same capacitance $C$;
- A resistor of variable resistance $R$;
- An inductor of variable inductance $L$ and a negligible resistance;
- A double switch $K$;

We adjust the value of the resistance to the value $R = R_0 = 1\text{ k}\Omega$ and we put the switch $K$ at position (1), at an instant chosen as origin of dates ($t = 0$). A suitable computing system allowed to trace the curve representing the voltage $u_C(t)$ (fig 2).
(T) represents the tangent of the curve at the instant $t = 0$.

1-1- Find out the differential equation for the voltage $u_C(t)$. **(0.5 pt)**

1-2- Determine the value of the current intensity $i$ just after closing the circuit. **(0.25 pt)**

1-3- Check that the value of the capacitance is $C = 120\text{ nF}$. **(0.5 pt)**

1-4- When the steady state is reached; we switch the switch $K$ in position (2), at an instant $t$ chosen as a new origin of dates ($t = 0$).
- 1-4-1- Find out the differential equation for the charge $q(t)$ of the equivalent capacitor of the two capacitors. **(0.5 pt)**
- 1-4-2- Establish the expression of the derivative of the total energy $E_T$ of the circuit with respect to time in terms of $R_0$ and the current intensity $i(t)$ in the circuit, and justify the diminution of $E_T$ during the time. **(0.75 pt)**

---

#### **2- RLC series oscillator in forced state**

We supply a circuit, formed by the inductor, the resistor and one of the two previously capacitors used, by a generator GBF delivering a sinusoidal alternating of adjustable frequency $N$ and constant amplitude $U_m = 100\text{ V}$ (figure 3).

We adjust the inductance $L$ to the value $L_1 = 2.5\text{ mH}$ and the resistance $R$ to the value $R_1$.
For frequency $N_0$, the value of the effective current intensity is maximum: $I_0 = 0.71\text{ A}$.
For frequencies $N_1 = 6.54\text{ kHz}$, and $N_2 = 12.90\text{ kHz}$ this intensity is: $I_{\text{eff}} = 0.50\text{ A}$.

2-1- Determine the frequency $N_0$. **(0.5 pt)**

2-2- Check that $N_1$ and $N_2$ delineate the bandwidth at $-3\text{ dB}$ and deduce the value of the quality factor $Q$. **(0.5 pt)**

2-3- Calculate the value of $R_1$. **(0.25 pt)**

2-4- Calculate, at the resonance the value of the average power dissipated by Joule effect. **(0.5 pt)**

---

#### **3- Reception of a hertzian wave**

To receive a hertzian wave, we use the receiving mounting formed by an electronic chain consisted by several stages.
After receiving the modulated signal, we demodulate it by connecting the bung circuit LC with the circuit of a demodulation as shown in figure 4.

3-1- What is the meaning of "demodulate the received signal"? **(0.25 pt)**

3-2- The graphs (1), (2), (3) and (4) of figure 5 represent the voltages displayed with the help of an adequate system:
- $u_{PM}$ by the switches $K_1$ and $K_2$ opened;
- $u_{QM}$ by the switches $K_1$ and $K_2$ opened;
- $u_{SM}$ by $K_1$ closed and $K_2$ opened;
- $u_{TM}$ by the switches $K_1$ and $K_2$ closed.

Associate, by justifying, the graph corresponding to $u_{QM}$ and the one corresponding to $u_{TM}$. **(0.5 pt)**

---

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercise 3 - Figure 1] ---
- **Contexte de l'exercice** : Électricité - Charge d'un condensateur et décharge dans un circuit RLC.
- **Description du dispositif ou montage** : Schéma du circuit comportant :
  - Générateur idéal de tension $E$.
  - Interrupteur bipolaire (double switch) $K$ à 2 positions : (1) branchement du générateur pour la charge de deux condensateurs identiques en série/parallèle, (2) basculement sur la bobine d'inductance $L$ et résistance variable $R$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercise 3 - Figure 2] ---
- **Contexte de l'exercice** : Électricité - Charge d'un condensateur (réponse à un échelon de tension).
- **Description du dispositif ou montage** : Courbe $u_C(t)$ en volts (V) en fonction du temps $t$ (en ms).
- **Analyse détaillée du graphe / courbe / tableau** :
  - **Axe des ordonnées** : Tension $u_C(\text{V})$, gradué à 0, 2, 4 V. Tension finale à l'état permanent $E = 6\text{ V}$.
  - **Axe des abscisses** : Temps $t(\text{ms})$, gradué à 0, 0.24, 0.48 ms.
  - **Ligne remarquable** : Tangente (T) à $t=0$, coupant l'asymptote $u_C = 6\text{ V}$ à la date $\tau = 0.24\text{ ms}$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercise 3 - Figure 3] ---
- **Contexte de l'exercice** : Électricité - Circuit RLC série en régime forcé.
- **Description du dispositif ou montage** : Circuit en série alimenté par un GBF (Générateur Basse Fréquence) délivrant une tension sinusoïdale, relié à un résistor $R$, une bobine $L$ et un condensateur $C$, avec un ampèremètre A.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercise 3 - Figure 4 et 5] ---
- **Contexte de l'exercice** : Électricité - Chaîne de réception et démodulation d'un signal hertzien.
- **Description du dispositif ou montage** : 
  - **Figure 4** : Circuit démodulateur avec circuit d'accord LC, diode, filtre passe-bas ($R, C_0$), et filtre passe-haut/éliminateur de composante continue ($C_1, R_2$) muni des interrupteurs $K_1$ et $K_2$. Points de mesure $P, Q, S, T, M$.
  - **Figure 5** : Oscillogrammes enregistrés (1), (2), (3), (4).
    - Signal (1) : Sinusoïde modulée haute fréquence (signal modulé avec porteuse).
    - Signal (2) : Enveloppe supérieure redressée avec ondulations.
    - Signal (3) : Enveloppe lissée positive (composante continue présente).
    - Signal (4) : Signal basse fréquence sinusoïdal centré sur zéro (signal modulant démodulé).
