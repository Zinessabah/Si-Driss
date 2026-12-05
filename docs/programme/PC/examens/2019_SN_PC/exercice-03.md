---
document: 2019_SN_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice III — Dipôles RC et RLC"
pages: [4, 5]
points: 4.5
source_pdf: 2019_SN_PC.pdf
---

Exercice III ( 4,5 points)
Charge et décharge d'un condensateur
*Les condensateurs et les bobines sont des composants essentiels de nombreux appareils électriques tels ceux utilisés pour l'émission et la réception des ondes électromagnétiques.*

*Cet exercice se propose d'étudier la charge d'un condensateur et sa décharge dans une bobine.*

On réalise le montage électrique schématisé sur la figure 1, constitué des éléments suivants:

- un générateur idéal de tension de force électromotrice $E = 10\text{V}$ ;
- un condensateur de capacité C initialement déchargé ;
- un conducteur ohmique de résistance R ;
- une bobine d'inductance L et de résistance négligeable ;
- un interrupteur K à double position.

I - Etude de la charge du condensateur
On met l'interrupteur K sur la position (1) à un instant choisi comme origine des dates ($t = 0$). Un système d'acquisition informatisé adéquat permet de tracer la courbe d'évolution de la charge $q(t)$ du condensateur.

La droite (T) représente la tangente à la courbe à la date $t = 0$ (figure 2).

**0,5** 1. Etablir l'équation différentielle vérifiée par $q(t)$ au cours de la charge du condensateur.

**0,5** 2. Trouver, en fonction des paramètres du circuit, les expressions des constantes $A$ et $\alpha$ pour que la solution de cette équation différentielle s'écrive sous la forme : $q(t) = A(1 - e^{-\alpha t})$

3. Déterminer graphiquement :

[FIGURE NON TRANSCRITE : img-1.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-2.jpeg — consulter la page PDF]

0,25 3.1. la valeur de la charge Q du condensateur quand le régime permanent est établi.

0,25 3.2. la valeur de la constante de temps τ.

0,25 4. Montrer que la capacité du condensateur est: C = 10 μF.

0,25 5. Trouver la valeur de la résistance R.

II-Etude des oscillations électriques dans le circuit LC
Une fois que le régime permanent est établi, on bascule l'interrupteur K en position (2) à un instant choisi comme nouvelle origine des dates (t=0). On visualise, à l'aide d'un dispositif adéquat, les variations de la tension $u_c$ aux bornes du condensateur en fonction du temps.

0,25 1. Montrer que l'équation différentielle vérifiée par la tension $u_c(t)$ aux bornes du condensateur s'écrit :

$$\frac{d^2u_c}{dt^2} + \frac{1}{LC}u_c = 0$$

2. L'une des trois courbes (a),(b) ou (c) de la figure 3 représente, pour cette expérience, l'évolution de la tension $u_c(t)$.

[FIGURE NON TRANSCRITE : img-3.jpeg — consulter la page PDF]

0,5 2.1. Indiquer la courbe qui représente l'évolution de la tension $u_c(t)$ lors de cette expérience. Justifier votre réponse.

0,25 2.2. Trouver la période propre $T_0$ de l'oscillateur LC.

0,5 3. Déterminer l'inductance L de la bobine.(On prend $\pi^2=10$).

4. A l'aide de la courbe représentant l'évolution de la tension $u_c(t)$ pour cette expérience :

0,5 4.1. Trouver l'énergie totale $E_t$ du circuit.

0,5 4.2. En déduire l'énergie magnétique $E_{m1}$ emmagasinée dans la bobine à l'instant $t_1=12\text{ ms}$.

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice III, Figure 1 - Schéma du circuit électrique (Page 4)] ---
- **Contexte de l'exercice** : Électricité - Charge d'un condensateur et décharge oscillante dans une bobine (Dipôles RC et LC).
- **Description du dispositif ou montage** :
  * Composants & notations : 
    - Un générateur idéal de tension de force électromotrice $E = 10 \, \text{V}$.
    - Un interrupteur $K$ à double position (position 1 pour la charge, position 2 pour la décharge dans la bobine).
    - Un conducteur ohmique de résistance $R$.
    - Un condensateur de capacité $C$, initialement déchargé, aux bornes duquel est mesurée la tension $u_C$.
    - Une bobine d'inductance $L$ et de résistance négligeable ($r = 0$).
  * Branchements : Le circuit de charge relie le générateur, l'interrupteur en position (1), le résistor $R$ et le condensateur $C$ en série. La position (2) connecte le condensateur $C$ directement aux bornes de la bobine $L$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice III, Figure 2 - Courbe d'évolution de la charge $q(t)$ (Page 4)] ---
- **Contexte de l'exercice** : Électricité - Étude de la charge d'un condensateur (Dipôle RC).
- **Analyse détaillée du graphe / de la courbe** :
  * Grandeur en ordonnée (Axe vertical Y) : Charge du condensateur $q$, en $\mu\text{C}$. Graduations principales : 0, 25, 50, 75, 100 $\mu\text{C}$.
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$, en $\text{ms}$. Graduations principales : 0, 1, 2, 3, 4 $\text{ms}$.
  * Allure de la courbe : Fonction exponentielle croissante tendant vers une asymptote horizontale (régime permanent).
  * Valeurs remarquables & points clés :
    - Valeur initiale à $t = 0 \, \text{ms}$ : $q(0) = 0 \, \mu\text{C}$.
    - Valeur finale en régime permanent (asymptote) : $Q = 100 \, \mu\text{C}$.
    - Tangente à l'origine $(T)$ : Droite passant par l'origine $(0,0)$ et croisant l'asymptote $Q = 100 \, \mu\text{C}$ à l'abscisse $t = \tau$ (constante de temps).
- **Formules et équations exploitables déduites de la figure** :
  * $q(t) = Q \cdot (1 - e^{-\frac{t}{\tau}})$ avec $Q = C \cdot E$ et $\tau = R \cdot C$.
  * À $t = \tau$, $q(\tau) = 0,63 \cdot Q = 63 \, \mu\text{C}$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice III, Figure 3 - Oscillogrammes de $u_C(t)$ (a), (b) et (c) (Page 5)] ---
- **Contexte de l'exercice** : Électricité - Oscillations électriques libres non amorties dans un circuit $LC$.
- **Analyse détaillée du graphe / de la courbe** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_C(t)$, en $\text{V}$. Échelle : 5 V par carreau (valeurs repérées : $-10, -5, 0, 5, 10 \, \text{V}$).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$, en $\text{ms}$. Échelle : 5 ms par carreau (les valeurs affichées sur l'axe sont 10 et 20 ms).
  * Allure des courbes : 
    - (a) Oscillations sinusoïdales commençant à $u_C(0) = +10 \, \text{V}$ avec une période propre $T_0$.
    - (b) Oscillations sinusoïdales commençant à $u_C(0) = +10 \, \text{V}$ avec une période différente.
    - (c) Oscillations sinusoïdales.
  * Valeurs remarquables & points clés pour la courbe correcte :
    - À $t = 0 \, \text{ms}$, $u_C(0) = E = 10 \, \text{V}$ (car le condensateur était totalement chargé en régime permanent).
    - Mesure de la période propre $T_0$ : Durée d'une oscillation complète (par exemple, 1 période correspond à la distance entre deux crêtes consécutives ou un motif élémentaire complet). Sur les graphes, une période complète s'étale sur une durée précise (à lire graphiquement, par ex. $T_0 = 20 \, \text{ms}$).
- **Formules et équations exploitables déduites de la figure** :
  * $T_0 = 2\pi\sqrt{L \cdot C}$
  * Énergie totale du circuit : $E_t = E_e + E_m = \frac{1}{2} C \cdot u_C^2 + \frac{1}{2} L \cdot i^2 = \text{constante} = \frac{1}{2} C \cdot U_{max}^2$.
