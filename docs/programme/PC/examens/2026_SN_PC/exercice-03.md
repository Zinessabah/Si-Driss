---
document: 2026_SN_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 : Électricité (5 points)"
pages: [4,5,6]
points: 5
source_pdf: 2026_SN_PC.pdf
---
Exercice 3 : Électricité (5 points)

Les parties I et II sont indépendantes.

On se propose, dans la partie I de cet exercice, de déterminer quelques grandeurs caractéristiques des éléments d'un circuit électrique, en étudiant la réponse d'un dipôle RL à un échelon de tension. On étudiera dans la partie II, la transmission et la réception d'un signal.

Partie I : Réponse d'un dipôle RL à un échelon de tension

Le montage de la figure 1 comporte un générateur idéal de tension de f.é.m. $E$, un conducteur ohmique de résistance $R$, une bobine d'inductance $L$ et de résistance $r$ et un interrupteur $K$. Les valeurs de $E$, $R$ et $L$ sont ajustables.

À un instant choisi comme origine des dates ($t = 0$), on ferme $K$. Un système d'acquisition adéquat a permis d'obtenir les courbes représentant l'évolution temporelle de la tension $u_R$ aux bornes du conducteur ohmique (figure 2) selon les valeurs de $E$, $R$ et $L$ indiquées dans le tableau ci-dessous. ($T$) représente la tangente à la courbe ($b$) au point d'abscisse $t = 0$.

[FIGURE NON TRANSCRITE : img-3.jpeg — consulter la page PDF]

Figure 1

$E$ (V) $R$ ($\Omega$) $L$ (H)
Expérience (1) 9 80 $L_1$
Expérience (2) 4,5 80 $L_2$
Expérience (3) 6,4 150 $L_3$

[FIGURE NON TRANSCRITE : img-4.jpeg — consulter la page PDF]

Figure 2

1- Montrer que l'équation différentielle vérifiée par la tension $u_R$ s'écrit: $\frac{du_R}{dt} + \frac{(R+r)}{L}u_R = \frac{RE}{L}$. (0.75 pt)
2- Déduire l'expression de $u_{Rp}$ la tension aux bornes du conducteur ohmique en régime permanent en fonction des paramètres du circuit. (0.5 pt)
3- Sachant que la courbe (b) correspond à l'expérience (3):
3.1- Déterminer $r$ et $L_3$. (0.5 pt)
3.2- Calculer l'énergie magnétique emmagasinée dans la bobine en régime permanent pour cette expérience. (0.5 pt)
4- Indiquer, en justifiant, la courbe qui correspond à l'expérience (1). (0.5 pt)

Partie II : Transmission et réception d'un signal

Le montage de la figure 3 permet d'obtenir un signal modulé en amplitude et de le transmettre à travers une antenne.

L'expression de la tension $u_s(t)$ associée à ce signal modulé en amplitude s'écrit:

$$u_s(t) = A [1 + m . \cos(2\pi f . t)] . \cos(2\pi F . t)$$

avec $f$ la fréquence du signal informatif, $F$ la fréquence de la porteuse, $m$ le taux de modulation et $A$ une constante positive.

Le circuit du schéma de la figure 4 permet la réception, la sélection du signal modulé ainsi que sa démodulation.

[FIGURE NON TRANSCRITE : img-5.jpeg — consulter la page PDF]

Figure 3

[FIGURE NON TRANSCRITE : img-6.jpeg — consulter la page PDF]

Figure 4

Les oscillogrammes de la figure 5 visualisés correspondent aux tensions $u_{AM}$, $u_{QM}$ et $u_{TM}$ avec M étant la masse du circuit.

[FIGURE NON TRANSCRITE : img-7.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-8.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-9.jpeg — consulter la page PDF]

Figure 5

1- Identifier l'oscillogramme correspondant à la tension $u_{AM}$ et déterminer la fréquence $F$. (0.75 pt)
2- Trouver $C_0$ la valeur à laquelle il faut ajuster la capacité $C$ pour sélectionner le signal de fréquence $F$ sachant que $L_0 = 2$ mH (on prend $\pi^2 = 10$). (0.5 pt)
3- Indiquer en justifiant l'oscillogramme correspondant à la tension obtenue après la détection de l'enveloppe. (0.5 pt)
4- Déterminer $m$ le taux de modulation. (0.5 pt)

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Figure 1 (Page 4)] ---
- **Contexte de l'exercice** : Électricité (Réponse d'un dipôle RL à un échelon de tension)
- **Description du dispositif ou montage** :
  * Composants & notations : Générateur idéal de tension de f.é.m. $E$, interrupteur $K$, bobine d'inductance $L$ et de résistance $r$, conducteur ohmique de résistance $R$, intensité du courant $i$, tension $u_R$ aux bornes du résistor.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Schéma purement topologique (circuit série).

---

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Figure 2 (Page 5)] ---
- **Contexte de l'exercice** : Électricité (Évolution temporelle de la tension $u_R$ pour un dipôle RL)
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_R$ en $\text{V}$ (graduations avec repères $2\text{ V}$, $4\text{ V}$).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ en $\text{ms}$ (repères numériques $1{,}25\text{ ms}$, $2{,}5\text{ ms}$).
  * Allure de la courbe : Trois courbes exponentielles croissantes ((a), (b), (c)) tendant vers des régimes permanents distincts.
  * Valeurs remarquables & points clés :
    - Tangente à l'origine $(T)$ tracée pour la courbe (b) au point d'abscisse $t = 0$.
    - Intersection de la tangente $(T)$ avec l'asymptote horizontale de la courbe (b) permettant de déterminer la constante de temps $\tau = \frac{L}{R+r}$.

---

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Figure 3 & Figure 4 (Pages 5 et 6)] ---
- **Contexte de l'exercice** : Électricité - Ondes (Transmission et réception d'un signal modulé en amplitude)
- **Description du dispositif ou montage** :
  * **Figure 3** : Bloc multiplicateur/générateur de signal modulé $X$ recevant les tensions $u_1(t)$ (signal informatif) et $u_2(t)$ (porteuse) pour délivrer $u_s(t)$ vers l'antenne $S$.
  * **Figure 4** : Circuit de réception complet comprenant :
    - Un circuit accordé (antenne, bobine $L_0$ et condensateur variable $C$).
    - Un étage de détection d'enveloppe (diode $D$, résistor $R$ et condensateur $C'$ en parallèle).
    - Un filtre passe-haut ou bloc de déblocage (condensateur $C_1$ et résistor $R_1$) pour éliminer la composante continue.
    - Points clés repérés par des lettres : $A$ (entrée modulation), $D$ (diode), $Q$ (sortie enveloppe), $T$ (sortie signal démodulé), $M$ (masse).
- **Analyse détaillée du graphe / de la courbe (Figure 5, Page 6)** :
  * **Oscillogramme (a)** : Tension $u_{AM}$ (ou tension liée au signal modulant ou démodulé).
    - Axe vertical : Sensibilité $1\text{ V/div}$.
    - Axe horizontal : Base de temps $0{,}4\text{ ms/div}$.
  * **Oscillogramme (b)** : Tension modulée en amplitude $u_QM$ (haute fréquence porteuse enserrée dans l'enveloppe basse fréquence).
    - Sensibilités : $1\text{ V/div}$ verticalement, $0{,}4\text{ ms/div}$ horizontalement.
  * **Oscillogramme (c)** : Tension obtenue après détection d'enveloppe $u_{TM}$ (comportant une composante continue).
    - Sensibilités : $1\text{ V/div}$ verticalement, $0{,}4\text{ ms/div}$ horizontalement.
  * **Formules exploitables** :
    - Période de la porteuse $T_F$ ou période du signal modulant $T_f$ lues directement via la base de temps ($0{,}4\text{ ms/div}$).
    - Taux de modulation : $m = \frac{U_{max} - U_{min}}{U_{max} + U_{min}}$ (déterminé à partir des amplitudes extrêmes de l'enveloppe).

---
