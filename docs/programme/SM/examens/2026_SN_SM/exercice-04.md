---
document: 2026_SN_SM
branche: SM
categorie: examens
exercice: 4
titre: "Exercice 4 : Electricité (4,25 points)"
pages: [6,7,8]
points: 4.25
source_pdf: 2026_SN_SM.pdf
---
Exercice 4 : Electricité (4,25 points)

Les parties 1 et 2 sont indépendantes :

Partie 1 : Détermination des caractéristiques d'une bobine et d'un condensateur

Les bobines et les condensateurs sont utilisés dans la fabrication de nombreux appareils électriques et électroniques que nous utilisons dans notre vie quotidienne.

Pour déterminer l'inductance $L$, la résistance $r$ d'une bobine et la capacité $C$ d'un condensateur, on réalise le montage expérimental schématisé sur la figure 1 comportant :

- un générateur idéal de tension de force electromotrice $E = 6 \text{ V}$ ;
- un conducteur ohmique de résistance $R = 50 \Omega$ ;
- une bobine d'inductance $L$ et de résistance $r$ ;
- un condensateur de capacité $C$ initialement déchargé ;
- les interrupteurs $K_1$, $K_2$ et $K_3$.

1- Détermination des caractéristiques de la bobine :

Pour déterminer l'inductance $L$ et la résistance $r$ de la bobine, on ferme, à un instant choisi comme origine des dates ($t = 0$), les interrupteurs $K_1$ et $K_3$ ($K_2$ étant ouvert). Un système d'acquisition informatisé adéquat a permis de tracer la courbe $\frac{du_R}{dt} = f(u_R)$, $u_R$ étant la tension aux bornes du conducteur ohmique (Figure 2).

1.1- Montrer que l'équation différentielle vérifiée par la tension $u_R$ s'écrit : $\frac{du_R}{dt} = -\frac{R+r}{L} \cdot u_R + \frac{R \cdot E}{L}$. (0,5pt)
1.2- En exploitant la courbe de la figure 2, vérifier que $L = 60 \text{ mH}$ et trouver la valeur de $r$. (0,5pt)

2- Les oscillations électriques libres dans le circuit RLC série :

[FIGURE NON TRANSCRITE : img-6.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-7.jpeg — consulter la page PDF]

On ferme les interrupteurs $K_1$ et $K_2$ ($K_3$ étant ouvert), le condensateur se charge totalement sous la tension $E$, puis on ouvre l'interrupteur $K_1$. A un instant choisi comme nouvelle origine des dates ($t = 0$) on ferme $K_3$.

On visualise, à l'aide d'un dispositif adéquat, l'évolution de la tension $u_C(t)$ aux bornes du condensateur en fonction du temps, (T) étant la tangente à la courbe au point d'abscisse $t_1 = 4,8$ ms. (Figure 3)

[FIGURE NON TRANSCRITE : img-8.jpeg — consulter la page PDF]

Figure 2

2.1- Etablir l'équation différentielle vérifiée par la tension $u_C$. (0,5pt)
2.2- En assimilant la pseudo-période à la période propre du circuit, calculer la valeur de la capacité $C$. (0,25pt)
2.3- Montrer que l'énergie totale stockée dans le circuit RLC à un instant $t$ s'écrit sous la forme :

$$E_T(t) = \frac{1}{2}C \left[ u_C^2 + L \cdot C \cdot \left( \frac{du_C}{dt} \right)^2 \right]. \quad (0,25\text{pt})$$

2.4- Calculer $\Delta E_T$, la variation de l'énergie totale du circuit entre les instants $t = 0$ et $t_1 = 4,8$ ms, puis expliquer ce résultat. (0.75pt)
2.5- On monte en série avec la bobine, le conducteur ohmique et le condensateur chargé initialement, un générateur délivrant une tension $u_g(t) = 60 \cdot i(t)$.

Choisir la proposition juste parmi les propositions suivantes : (0.5pt)

a- le régime des oscillations obtenues est apériodique.
b- l'énergie électrique emmagasinée dans le condensateur est constante au cours du temps.
c- l'énergie totale emmagasinée dans le dipôle RLC est constante au cours du temps.
d- l'énergie dissipée par effet Joule dans le circuit est nulle.

Partie 2 : Oscillateur RLC en régime sinusoïdal forcé

On réalise le montage expérimental schématisé dans la figure 4 comportant :

[FIGURE NON TRANSCRITE : img-9.jpeg — consulter la page PDF]

- un condensateur de capacité $ C = 120\mathrm{nF} $
- une bobine d'inductance $ L = 2,5\mathrm{mH} $ et de résistance négligeable;
- un conducteur ohmique de résistance R ;
- un générateur GBF délivrant une tension alternative sinusoidale de fréquence N variable et d'amplitude constante $ U_{m} = 100\mathrm{V} $.

Figure 4

Pour une fréquence $N_0$, la valeur efficace de l'intensité du courant est maximale : $I_0 \simeq 1,41$ A.
Pour les fréquences $N_1 = 6,54$ kHz et $N_2$, cette intensité devient : $I_{eff} \simeq 1$ A.

1- Détérminer $N_0$. (0,25pt)
2- Vérifier que $N_{1}$ et $N_{2}$ délimitent la bande passante à -3dB. (0,25pt)
3- Détérminer la valeur de $ N_{2} $ sachant que la valeur du facteur de qualité de ce circuit est : $ Q = 1,44 $. (0,25pt)
4- Calculer la valeur de $ R $. (0,25pt)

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 et Figure 2 - Exercice 4 (Électricité - Partie 1)] ---
- **Contexte de l'exercice** : Électricité - Détermination des caractéristiques d'une bobine et d'un condensateur
- **Description du dispositif ou montage** :
  * Composants & notations : 
    - Générateur idéal de tension de f.e.m $E = 6\text{ V}$.
    - Conducteur ohmique de résistance $R = 50\ \Omega$.
    - Bobine d'inductance $L$ et de résistance $r$.
    - Condensateur de capacité $C$ initialement déchargé.
    - Trois interrupteurs $K_1$, $K_2$, $K_3$.
  * Montage de la Figure 1 : Circuit comportant $E$, $K_1$, $K_3$, le résistor $R$ en série avec la bobine $(L, r)$, et le condensateur $C$ commandé par $K_2$.
- **Analyse détaillée du graphe / de la courbe (Figure 2)** :
  * Grandeur en ordonnée : Dérivée $\frac{du_R}{dt}$ en $10^3\text{ V}\cdot\text{s}^{-1}$.
  * Grandeur en abscisse : Tension $u_R$ en $\text{V}$.
  * Allure : Droite décroissante de type $\frac{du_R}{dt} = -\frac{R+r}{L}u_R + \frac{R\cdot E}{L}$.
  * Points remarquables sur les axes :
    - À $u_R = 0\text{ V}$, l'ordonnée à l'origine vaut $\frac{du_R}{dt} = 2{,}5 \cdot 10^3\text{ V}\cdot\text{s}^{-1}$ (ce qui correspond à $\frac{R\cdot E}{L}$).
    - À $\frac{du_R}{dt} = 0$, la valeur de $u_R$ correspond à l'intersection avec l'axe horizontal (échelles graduées avec repères $0$, $1{,}25$, $2{,}5$).
- **Formules et équations exploitables déduites de la figure** :
  * Équation différentielle : $\frac{du_R}{dt} = -\frac{R+r}{L} \cdot u_R + \frac{R\cdot E}{L}$
  * Pente de la droite : $p = -\frac{R+r}{L}$
  * Ordonnée à l'origine : $ ordenada = \frac{R\cdot E}{L}$

---

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (oscillogramme $u_C(t)$) - Exercice 4 (Électricité)] ---
- **Contexte de l'exercice** : Électricité - Oscillations électriques libres dans un circuit RLC série
- **Description du dispositif ou montage** :
  * Visualisation de l'évolution de la tension $u_C(t)$ aux bornes du condensateur en fonction du temps $t$ après fermeture de $K_3$.
- **Analyse détaillée du graphe / de la courbe** :
  * Grandeur en ordonnée : Tension $u_C$ en $\text{V}$ (échelle : valeurs de $-4\text{ V}$ à $+4\text{ V}$, avec graduations intermédiaires).
  * Grandeur en abscisse : Temps $t$ en $\text{ms}$ (graduations : $0$, $2$, $4$, $6\text{ ms}$).
  * Allure : Pseudo-périodique (oscillations amorties).
  * Points remarquables :
    - Valeur initiale à $t = 0\text{ ms}$ : $u_C(0) = E = 4\text{ V}$ (ou tension initiale de charge).
    - Présence d'une tangente $(T)$ tracée au point d'abscisse $t_1 = 4{,}8\text{ ms}$.
    - Mesure de la pseudo-période $T$ en comptant les maxima successifs (les pics se situent approximativement à $t = 0$, $2\text{ ms}$, $4\text{ ms}$, etc., ou lecture directe de la période propre $T_0 \approx T$).
- **Formules et équations exploitables déduites de la figure** :
  * Équation différentielle en $u_C$ : $\frac{d^2u_C}{dt^2} + \frac{R+r}{L}\frac{du_C}{dt} + \frac{1}{LC}u_C = 0$.
  * Expression de l'énergie totale : $E_T(t) = \frac{1}{2}C u_C^2 + \frac{1}{2}L i^2 = \frac{1}{2}C \left[u_C^2 + L\cdot C \left(\frac{du_C}{dt}\right)^2\right]$.

---

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 - Exercice 4 (Partie 2)] ---
- **Contexte de l'exercice** : Électricité - Oscillateur RLC en régime sinusoïdal forcé (Résonance d'intensité)
- **Description du dispositif ou montage** :
  * Composants & notations : Circuit série comprenant un générateur GBF (délivrant $u_g(t)$ d'amplitude $U_m = 100\text{ V}$ et de fréquence $N$ variable), un conducteur ohmique de résistance $R$, une bobine d'inductance $L = 2{,}5\text{ mH}$ et de résistance négligeable, un condensateur de capacité $C = 120\text{ nF}$, et un ampèremètre $A$.
- **Analyse des données textuelles associées** :
  * Fréquence de résonance $N_0$ pour laquelle $I = I_0 \approx 1{,}41\text{ A}$.
  * Fréquences $N_1 = 6{,}54\text{ kHz}$ et $N_2$ délimitant la bande passante à $-3\text{ dB}$ (où l'intensité efficace vaut $I_{\text{eff}} \approx 1\text{ A} = \frac{I_0}{\sqrt{2}}$).
  * Facteur de qualité $Q = 1{,}44$.

---
