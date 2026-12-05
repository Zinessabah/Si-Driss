---
document: 2026_SR_PC
branche: PC
categorie: examens
exercice: 3
titre: "EXERCICE 3 : Électricité (5 points)"
pages: [4,5,6]
points: 5
source_pdf: 2026_SR_PC.pdf
---
EXERCICE 3 : Électricité (5 points)

Dans les circuits intégrés, les amplificateurs et les appareils d'émission et de réception des ondes on trouve plusieurs composantes électroniques telles que les condensateurs, les conducteurs ohmiques, les bobines...

On se propose dans cet exercice:

- de déterminer certains paramètres d'un circuit à travers la charge d'un condensateur;
- d'étudier un circuit simplifié de la réception et de la démodulation d'un signal modulé en amplitude.

1- Charge d'un condensateur

On réalise le circuit électrique schématisé sur la figure 1 comportant:

- un générateur idéal de tension E;
- un conducteur ohmique de résistance R₀ = 100 kΩ;
- un condensateur de capacité C₀ initialement déchargé;
- un interrupteur K.

A un instant choisi comme origine des dates (t = 0), on ferme l'interrupteur K.

[FIGURE NON TRANSCRITE : img-3.jpeg — consulter la page PDF]

Figure 1

1.1- Etablir l'équation différentielle vérifiée par u_c la tension aux bornes du condensateur. (0.5 pt)
1.2- La solution de cette équation différentielle s'écrit: u_c(t) = E(1 - e^(-t/τ)) avec τ la constante du temps du dipôle RC. Trouver l'expression de τ. (0.5 pt)
1.3- Montrer que l'expression de u_R(t) la tension aux bornes du conducteur ohmique s'écrit: u_R(t) = E · e^(-t/τ). (0.5 pt)
1.4- Déduire l'expression de ln(u_R) en fonction de E, τ et t. (0.25 pt)
1.5- Un système d'acquisition informatisé adéquat a permis d'obtenir la courbe représentant

l'évolution temporelle de ln(u_R) (Figure 2).

En exploitant cette courbe, déduire la valeur de E et vérifier que C₀ = 2,5 nF. (0.75 pt)

[FIGURE NON TRANSCRITE : img-4.jpeg — consulter la page PDF]

Figure 2

1.6- Déterminer Eₑ l'énergie électrique emmagasinée dans le condensateur à l'instant t = 55 · 10⁻⁵ s. (0.5 pt)

2- Réception d'un signal modulé en amplitude

Le montage de la figure 3 consiste à la réception, à la sélection et à la démodulation d'un signal modulé en amplitude. Le condensateur de capacité C₀ précédemment utilisé est monté avec une bobine d'inductance L₀ = 1 mH et de résistance négligeable. (Figure 3)

[FIGURE NON TRANSCRITE : img-5.jpeg — consulter la page PDF]

Figure 3

2.1- Choisir l'affirmation juste parmi les affirmations suivantes : (0.5 pt)

A La fréquence de u₁(t) est celle de la tension modulante.
B u₂(t) est la tension modulée.
C u₃(t) est la tension démodulée.
D Le circuit de la partie encadrée en pointillés dans la figure 3 joue le rôle d'un filtre passe-bas.

2.2- Calculer F la fréquence du signal sélectionné. (0.75 pt)

2.3- La courbe de la figure 4 correspond à la tension $u_3(t)$.

La valeur de $R$ étant $R = 10\text{k}\Omega$ et on dispose de trois condensateurs de capacités: $120\text{nF}$, $100\text{nF}$ et $50\text{nF}$.

Indiquer, en justifiant, parmi les valeurs des capacités ci-dessus, celle qui permet d'avoir une bonne détection d'enveloppe. (0.75 pt)

[FIGURE NON TRANSCRITE : img-6.jpeg — consulter la page PDF]

Figure 4

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Partie 1 : Figure 1] ---
- **Contexte de l'exercice** : Électricité (Réponse d'un dipôle $RC$ à un échelon de tension - Charge d'un condensateur)
- **Description du dispositif ou montage** :
  * Composants & notations : Générateur idéal de tension $E$, interrupteur $K$, conducteur ohmique de résistance $R_0$, condensateur de capacité $C_0$ initialement déchargé.
  * Branchements : Circuit série comportant le générateur, l'interrupteur, le résistor (aux bornes duquel règne la tension $u_R$) et le condensateur (aux bornes duquel règne la tension $u_C$).
- **Analyse détaillée du graphe / de la courbe (si applicable)** : *Schéma de montage électrique.*
- **Formules et équations exploitables déduites de la figure** :
  * Loi d'additivité des tensions : $u_C(t) + u_R(t) = E$.
  * Loi d'Ohm : $u_R(t) = R_0 \cdot i(t) = R_0 \cdot C_0 \frac{du_C}{dt}$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Partie 1 : Figure 2] ---
- **Contexte de l'exercice** : Électricité (Exploitation de l'évolution temporelle de $\ln(u_R)$ lors de la charge d'un condensateur)
- **Description du dispositif ou montage** : Graphe semi-logarithmique de $\ln(u_R)$ en fonction du temps $t$.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : $\ln(u_R)$, sans unité. Graduations indiquées : $0{,}5$, $1$ et des graduations supérieures.
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ en $10^{-5}\text{ s}$. Graduations : $0$, $25$, $50$ ($\times 10^{-5}\text{ s}$).
  * Allure de la courbe : Fonction affine strictement décroissante (droite de pente négative).
  * Valeurs remarquables & points clés :
    - À $t = 0$ : $\ln(u_R(0)) = \ln(E)$. En prolongeant ou lisant l'ordonnée à l'origine, on accède à $\ln(E)$, donc à $E$.
    - À $t = 50 \times 10^{-5}\text{ s}$ : la droite coupe l'axe des abscisses ($\ln(u_R) = 0 \implies u_R = 1\text{ V}$).
- **Formules et équations exploitables déduites de la figure** :
  * Expression théorique : $u_R(t) = E \cdot e^{-\frac{t}{\tau}} \implies \ln(u_R(t)) = -\frac{1}{\tau} \cdot t + \ln(E)$.
  * Pente de la droite : $\text{Pente} = -\frac{1}{\tau} = \frac{\Delta \ln(u_R)}{\Delta t}$. Cela permet de déterminer directement la constante de temps $\tau = R_0 \cdot C_0$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Partie 2 : Figure 3] ---
- **Contexte de l'exercice** : Ondes et Électricité (Réception et démodulation d'un signal modulé en amplitude)
- **Description du dispositif ou montage** :
  * Composants & notations : 
    - Bloc 1 (Sélection / Circuit accordé) : Antenne reliée à une bobine d'inductance $L_0$ et un condensateur variable $C_0$ en parallèle, reliés à la masse $M$. Tension aux bornes : $u_1(t)$.
    - Bloc 2 (Détection d'enveloppe / Démodulation) : Diode $D$, condensateur de démodulation $C$ et résistor $R$ montés en parallèle, délivrant la tension $u_2(t)$.
    - Bloc 3 (Filtre passe-bas / Élimination de la composante continue) : Partie encadrée en pointillés contenant un condensateur de liaison $C_1$ et un résistor $R_2$, délivrant en sortie la tension démodulée $u_3(t)$.
- **Analyse détaillée du graphe / de la courbe (si applicable)** : *Schéma synoptique et électronique complet.*
- **Formules et équations exploitables déduites de la figure** :
  * Fréquence du circuit accordé (résonance) : $f_0 = \frac{1}{2\pi \sqrt{L_0 C_0}}$.
  * Condition d'élimination de la haute fréquence (filtre passe-bas / détection d'enveloppe) : $T_s \ll \tau = R \cdot C \ll T_p$ (avec $T_s$ la période du signal modulant et $T_p$ la période de la porteuse).

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Partie 2 : Figure 4] ---
- **Contexte de l'exercice** : Électricité (Oscillogramme de la tension démodulée $u_3(t)$)
- **Description du dispositif ou montage** : Visualisation sur écran de la tension $u_3(t)$ après élimination de la composante continue.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_3(t)$ en volts (axe central de symétrie horizontal).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ en millisecondes ($\text{ms}$).
  * Allure de la courbe : Signal sinusoïdal centré sur zéro (représentant la tension modulante restaurée).
  * Valeurs remarquables & points clés :
    - Double flèche horizontale indiquant une période complète ou une portion caractéristique : la légende indique $0{,}4\text{ ms}$ pour une division ou un intervalle temporel donné (ex: une période $T_s$ du signal modulant).
- **Formules et équations exploitables déduites de la figure** :
  * Période du signal modulant $T_s$ lue directement sur les divisions horizontales ($\text{ex: } T_s = 0{,}4\text{ ms} \implies F_s = \frac{1}{T_s} = 2500\text{ Hz}$).
