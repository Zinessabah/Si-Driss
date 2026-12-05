---
document: 2015_SN_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 (04,5 points)"
pages: [4,5,6]
points: 4.5
source_pdf: 2015_SN_PC.pdf
---
Exercice 3 (04,5 points)
Les deux parties sont indépendantes
Première partie (02,5 points) : Etude d’un dipôle RC soumis à un échelon de tension ascendant
Les thérmomètres électroniques permettent le repérage des hautes températures non
repérables à l’aide des thérmomètres à mercure ou à alcool. Le fonctionnent de
certains de ces thérmomètres utilise le comportement du circuit RC soumis à un
échelon de tension ascendant, où R est la résistance d’une thermistance.
Pour établir la relation entre la résistance R
et la température θ, une enseignante réalise
le montage expérimental représenté sur la
figure 1, et constitué de :
 Un condensateur de capacité C = 1,5 μF ;
 Une sonde thermique, sous forme d’une
thérmistance de résistance variable avec θ;
 Interrupteur K ; Figure 1
 Générateur idéal de tension de f.é.m. E = 6 V ;
 Interface informatique permettant de suivre l’évolution de la tension uC aux bornes
du condensateur en fonction du temps.

5
0,5
0,5
0,5
0,5
0,5
Après immersion de la sonde thermique dans un milieu de température θ ajustable et
fermeture de l’interrupteur, l’enseignante charge le condensateur à différentes
température. Les courbes de la figure 2 résument les résultats obtenus.
Figure 2
1-1- Recopier, sur la copie de rédaction, le montage de la figure 1, et représenter
dessus la tension uC(t) aux bornes du condensateur, et uR(t) aux bornes de la
sonde thermique, en convension récepteur.
1-2- Etablir l’équation différentielle vérifiée par uC(t).
1-3- La solution de cette équation différentielle s’écrit sous la forme : $u_C(t) = A + B\,e^{-\frac{t}{\tau}}$ . Trouver les constantes A et B.
1-4- Déterminer la constante de temps τ1 à la température θ1 = 205 °C, puis en
déduire l’influence d’une élévation de température sur la durée de charge
du condensateur.
1-5- Pour mesurer la température θ2 d’un four électrique, l’enseignante
pose la sonde précédente dans le four, puis elle détermine, par utilisation
du même montage précédent (Figure 1), la constante de temps τ2.
Elle trouve comme valeur :
τ2 = 0,45 ms.
La courbe de la figure 3,
représente les variations de la
résistance R de la sonde
thermique en fonction de la
température θ.
Déterminer la valeur de la
température θ2 à l’intérieur du
four électrique.
Figure 3
Deuxième partie (02 points) : Etude de la modulation d’amplitude
La transmission d’informations sur de grandes distances à l’aides d’ondes
électromagnétique, nécessite la modulation d’amplitude. Parmis les composants
adoptées dans cette opération : le circuit multiplieur.
Le but de cette partie de l’exercice est l’étude de la modulation d’amplitude.

6
0,75
0,5
0,75
Au cours d’une séance de travaux pratiques, un
groupe d’élèves applique à l’entrée E1 du circuit
multiplieur une tension sinusoïdale d’expression
u1(t) = U0 + U1m cos (2π.f.t), et à l’entrée E2 du
circuit multiplieur une tension sinusoïdale
d’expression u2(t) = U2m cos (2π.F.t) correspondante
à une onde porteuse. (Figure 4)
(U0 est la composante continue de tension)
Figure 4
2-1- L’expression de la tension uS(t) à la sortie du circuit multiplieur est :
uS(t) = k.u1(t).u2(t), avec k une constante caractérisant le circuit multiplieur.
Montrer que l’amplitude de la tension uS(t) s’écrit sous la forme :
US = A[1 + m cos (2π.f.t)] en précisant les expresions de A et m.
2-2- Après réglage des sensibilités de
l’oscilloscope sur : 1V/div et
0,5 ms/div, les élèves ont visualisé
la tension de sortie uS(t) obtenue. La
figure 5 représente les variations de
cette tension.
Déterminer la fréquence f du signal
modulant, et la fréquence F de
l’onde porteuse.
2-3- Montrer, en calculant la valeur du
taux de modulation m, que la
modulation est bonne. Figure 5

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Exercice 3 - Première partie)] ---
- **Contexte de l'exercice** : Électricité — Étude d'un dipôle $RC$ soumis à un échelon de tension ascendant avec thermistance.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - `Milieu de température \theta` (enceinte schématisée) contenant une thermistance de résistance $R$ variable avec $\theta$.
    - Condensateur de capacité $C$ en série.
    - Générateur idéal de tension de f.é.m. $E$ (flèche orientée vers la gauche/sens du circuit).
    - Interrupteur $K$ en série.
  * Branchements & appareils :
    - Circuit série à une maille : $(E, K, R, C)$.
    - `Interface informatique` branchée en dérivation aux bornes du condensateur $C$ pour enregistrer l'évolution temporelle de $u_C(t)$.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : Sans objet (schéma électrique).
  * Grandeur en abscisse (axe X) : Sans objet.
  * Allure : Sans objet.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0$) : Sans objet.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : Sans objet.
- **Formules et équations exploitables déduites de la figure** :
  * $u_C + u_R = E$, soit $RC\frac{\mathrm{d}u_C}{\mathrm{d}t} + u_C = E$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Exercice 3 - Première partie)] ---
- **Contexte de l'exercice** : Électricité — Courbes de charge d'un condensateur à différentes températures.
- **Description du dispositif ou montage** :
  * Composants & notations : Trois courbes $u_C(t)$ tracées sur le même repère pour trois températures de la thermistance : $205\,^\circ\text{C}$, $185\,^\circ\text{C}$ et $175\,^\circ\text{C}$.
  * Branchements & appareils : Acquisition via l'interface informatique de la Figure 1.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_C$ en $\text{V}$ ; gradué $0, 2, 4, 6$, échelle de $1\text{ V}$ par grande division (5 petits carreaux par grande division, soit $0{,}2\text{ V}$ par petit carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; gradué $0, 1, 2, 3, 4, 5$, échelle de $1\text{ ms}$ par grande division (5 petits carreaux par grande division, soit $0{,}2\text{ ms}$ par petit carreau).
  * Allure : Trois exponentielles croissantes partant de $(0 ; 0)$ et tendant asymptotiquement vers la même limite, d'autant plus rapidement que la température est élevée.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ ms}$) : $u_C(0) = 0\text{ V}$ pour les trois courbes.
    - Asymptote / régime permanent : $u_{C,\infty} = E = 6\text{ V}$ pour les trois courbes.
    - Tangente à l'origine : Non tracée.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : À $u_C(\tau) = 0{,}63 \times E = 3{,}78\text{ V}$ ($\approx 3{,}8\text{ V}$) :
      * Courbe $205\,^\circ\text{C}$ : $\tau_1 = 0{,}6\text{ ms}$ (3 petits carreaux).
      * Courbe $185\,^\circ\text{C}$ : $\tau \approx 1{,}15\text{ ms}$.
      * Courbe $175\,^\circ\text{C}$ : $\tau \approx 1{,}5\text{ ms}$.
- **Formules et équations exploitables déduites de la figure** :
  * $\tau_1 = R_1 C = 0{,}6\text{ ms}$ à $\theta_1 = 205\,^\circ\text{C}$
  * Plus la température $\theta$ augmente, plus $\tau$ diminue (la durée de charge diminue car $R$ diminue).
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Exercice 3 - Première partie)] ---
- **Contexte de l'exercice** : Électricité — Étalonnage d'une thermistance : variation de sa résistance $R$ en fonction de la température $\theta$.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $R = f(\theta)$ tracée sur un quadrillage.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $R$ en $\text{k}\Omega$ ; gradué $0 ; 0{,}2 ; 0{,}4 ; 0{,}6 ; 0{,}8 ; 1$, échelle de $0{,}1\text{ k}\Omega$ par petit carreau (2 carreaux pour $0{,}2\text{ k}\Omega$).
  * Grandeur en abscisse (axe X) : $\theta$ en $^\circ\text{C}$ ; origine $0$ suivie d'une coupure jusqu'à $170$, puis gradué $170, 180, 190, 200, 210, 220$, échelle de $5\,^\circ\text{C}$ par petit carreau (2 carreaux pour $10\,^\circ\text{C}$).
  * Allure : Courbe décroissante concave vers le haut (thermistance CTN).
  * Valeurs remarquables :
    - Valeur initiale ($\theta = 170\,^\circ\text{C}$) : $R \approx 1{,}15\text{ k}\Omega$.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum :
      * $\theta = 180\,^\circ\text{C} \implies R = 0{,}8\text{ k}\Omega$
      * $\theta = 190\,^\circ\text{C} \implies R = 0{,}6\text{ k}\Omega$
      * $\theta = 205\,^\circ\text{C} \implies R = 0{,}4\text{ k}\Omega$
      * $\theta = 220\,^\circ\text{C} \implies R = 0{,}3\text{ k}\Omega$
- **Formules et équations exploitables déduites de la figure** :
  * $R_2 = \frac{\tau_2}{C} = \frac{0{,}45 \cdot 10^{-3}}{1{,}5 \cdot 10^{-6}} = 300\,\Omega = 0{,}3\text{ k}\Omega \implies \theta_2 = 220\,^\circ\text{C}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 (Exercice 3 - Deuxième partie)] ---
- **Contexte de l'exercice** : Électricité / Télécommunications — Modulation d'amplitude à l'aide d'un circuit multiplieur.
- **Description du dispositif ou montage** :
  * Composants & notations : Circuit multiplieur représenté par un rectangle contenant une croix ($\times$), avec deux bornes d'entrée $E_1$, $E_2$ et une borne de sortie $S$.
  * Branchements & appareils :
    - Entrée $E_1$ : tension modulante avec composante continue $u_1(t) = U_0 + U_{1m}\cos(2\pi f t)$.
    - Entrée $E_2$ : onde porteuse $u_2(t) = U_{2m}\cos(2\pi F t)$.
    - Sortie $S$ : tension modulée en amplitude $u_S(t)$.
    - Les tensions $u_1(t)$, $u_2(t)$ et $u_S(t)$ sont référencées par rapport à la masse commune (trait inférieur).
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : Sans objet (schéma fonctionnel).
  * Grandeur en abscisse (axe X) : Sans objet.
  * Allure : Sans objet.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0$) : Sans objet.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : Sans objet.
- **Formules et équations exploitables déduites de la figure** :
  * $u_S(t) = k \cdot u_1(t) \cdot u_2(t) = k U_0 U_{2m}\left[1 + \frac{U_{1m}}{U_0}\cos(2\pi f t)\right]\cos(2\pi F t)$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 5 (Exercice 3 - Deuxième partie)] ---
- **Contexte de l'exercice** : Électricité / Télécommunications — Oscillogramme d'une tension modulée en amplitude $u_S(t)$.
- **Description du dispositif ou montage** :
  * Composants & notations : Écran d'oscilloscope quadrillé ($10$ divisions horizontales, $8$ divisions verticales) avec indication `1div` entre la 4e et la 5e ligne verticale.
  * Branchements & appareils : Sensibilité verticale $1\text{ V}\cdot\text{div}^{-1}$ ; sensibilité horizontale $0{,}5\text{ ms}\cdot\text{div}^{-1}$.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_S(t)$, échelle $1\text{ V}\cdot\text{div}^{-1}$.
  * Grandeur en abscisse (axe X) : $t$, échelle $0{,}5\text{ ms}\cdot\text{div}^{-1}$.
  * Allure : Signal sinusoïdal haute fréquence (porteuse) dont l'enveloppe varie sinusoïdalement à basse fréquence (signal modulant), centré sur l'axe horizontal médian ($0\text{ V}$).
  * Valeurs remarquables :
    - Valeur initiale ($t = 0$) : L'enveloppe supérieure est à un maximum.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période :
      * Période du signal modulant $T_s$ : $4\text{ div}$ (maxima de l'enveloppe aux abscisses $0$, $4\text{ div}$ et $8\text{ div}$), soit $T_s = 4 \times 0{,}5\text{ ms} = 2{,}0\text{ ms}$.
      * Période de la porteuse $T_p$ : on compte $5$ périodes de la porteuse dans $1\text{ div}$ (soit $20$ périodes dans $T_s = 4\text{ div}$), d'où $T_p = \frac{0{,}5\text{ ms}}{5} = 0{,}1\text{ ms}$.
    - Point d'équivalence ou extremum :
      * Amplitude maximale de l'enveloppe : $U_{S,\max} = 3\text{ div} \times 1\text{ V/div} = 3\text{ V}$.
      * Amplitude minimale de l'enveloppe : $U_{S,\min} = 1\text{ div} \times 1\text{ V/div} = 1\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * $f = \frac{1}{T_s} = \frac{1}{2{,}0 \cdot 10^{-3}} = 500\text{ Hz}$
  * $F = \frac{1}{T_p} = \frac{1}{0{,}1 \cdot 10^{-3}} = 10^4\text{ Hz} = 10\text{ kHz}$
  * $m = \frac{U_{S,\max} - U_{S,\min}}{U_{S,\max} + U_{S,\min}} = \frac{3 - 1}{3 + 1} = 0{,}5 < 1$ (bonne modulation)
--------------------------------------------------------------------------------
