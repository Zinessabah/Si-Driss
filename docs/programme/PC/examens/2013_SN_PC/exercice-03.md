---
document: 2013_SN_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 : Electricité (04,5 points):"
pages: [5,6]
points: 4.5
source_pdf: 2013_SN_PC.pdf
---
Exercice 3 : Electricité (04,5 points):
Le but de cet exercice est de s’assurer expérimentalement de la valeur de la capacité C
d’un condensateur, de déterminer le coefficient d’inductance L d’une bobine, et
d’étudier un circuit expérimental simple permettant de recevoir une onde AM.
1- Etude d’un circuit RC soumis à un échelon de tension :
Dans une première phase, on a réalisé le cirsuit de la figure 1,
qui est composé de :
 Condensateur de capacité C ;
 Conducteur ohmique de résistance $R = 10^{6}\ \Omega$ ;
 Générateur de f.é.m. E et de résistance négligeable ;
 Interrupteur K à double position.
On charge complétement le condensateur, puis on bascule
l’interrupteur vers la position (2) à l’instant t = 0. Figure 1
A l’aide d’un matériel informatique
convenable, on visualise, , les variations
de la tension uC aux bornes du
condensateur. On obtient la courbe de la
figure 2.
1-1- Etablir l’équation différentielle
vérifiée par la tension uC.
1-2- Etablir l’expression de τ pour
quet
τ
C max	u (t) U .e
	 , soit solution
de l’équation différentielle.
1-3- Montrer que la capacité du
condensateur est : C ≈ 1 nF. Figure 2
($1\ \text{nF} = 10^{-9}\ \text{F}$)
2- Etude des oscillations libres dans un circuit RLC série :
Dans une deuxième phase, on remplace le conducteur ohmique précédent par une
bobine (b) de coefficient d’inductance L et de résistance r (Figure 3).
On visualise à l’aide du même matériel informatique, les variations de la charge q(t)
du condensateur, on obtient la courbe de la figure 4.
Figure 3
Figure 4
2-1- Lequel des régimes d’oscillation représente la courbe de la figure 4 ?
2-2- Etablir l’équation différentielle vérifiée par la charge q(t) du condensateur.
2-3- En considérant que la pseudo période T est identique à la période propre T0
de l’oscillateur, déterminer la valeur du coefficient L.
2-4- Calculer l’énergie dissipée par effet joule entre les instant t1 = 0 et t2 = 2T.

6
0,25
0,5
0,75
3- Récéption d’un signal modulé en amplitude :
On réalise le circuit simple de réception d’une onde AM, représenté sur la figure 5, et
qui est constitué de trois parties principales. La première partie est constituée d’une
association parallèle d’une bobine d’inductance L1 = 1,1 mH et de résistance
négligeable, et du condensateur précédemment étudié.
3-1- Quel est le rôle de la partie 3 dans la démodulation ?
3-2- Quelle est la fréquence f0 de l’onde hertzienne quecapterace dispositif simple ?
3-3- On obtient une bonne détéction de crêtes en utilisant un condensateur de
capacité C2 = 4,7 nF et un conducteur ohmique de résistance R2. Parmi les
résistors de résistances suivantes : 0,1 kΩ, 1 kΩ, 150 kΩ, déterminer la
valeur de R2 convenable, sachant que la fréquence de l’onde sonore
modulante est : fS = 1 kHz.
Partie 1 Partie 2 Partie 3
Figure 5

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Électricité - 1.)] ---
- **Contexte de l'exercice** : Électricité — Étude de la décharge d'un condensateur dans un dipôle $RC$.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Générateur idéal de tension de f.é.m. $E$ dans la branche de gauche.
    - Interrupteur $K$ à double position `(1)` et `(2)` en haut de la branche centrale.
    - Condensateur de capacité $C$ dans la branche centrale.
    - Conducteur ohmique de résistance $R$ dans la branche de droite.
  * Branchements & appareils :
    - Position `(1)` : charge du condensateur par le générateur $E$.
    - Position `(2)` : décharge du condensateur à travers le conducteur ohmique $R$.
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
  * En position `(2)` : $u_C + R C \frac{\mathrm{d}u_C}{\mathrm{d}t} = 0$.
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Électricité - 1.)] ---
- **Contexte de l'exercice** : Électricité — Courbe de décharge $u_C(t)$ d'un condensateur dans un dipôle $RC$.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $u_C(t)$ accompagnée de sa tangente à l'origine à $t = 0$.
  * Branchements & appareils : Acquisition via un matériel informatique.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_C$ en $\text{V}$ ; gradué $0, 1, 2, 2{,}5$, échelle de $0{,}5\text{ V}$ par grande division (5 petits carreaux par grande division, soit $0{,}1\text{ V}$ par petit carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; gradué $0, 1, 2, 3$, échelle de $1\text{ ms}$ par grande division (5 petits carreaux par grande division, soit $0{,}2\text{ ms}$ par petit carreau).
  * Allure : Exponentielle décroissante partant de $2{,}5\text{ V}$ et tendant asymptotiquement vers $0\text{ V}$.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ ms}$) : $u_C(0) = U_{\max} = 2{,}5\text{ V}$.
    - Asymptote / régime permanent : $u_{C,\infty} = 0\text{ V}$.
    - Tangente à l'origine : Droite passant par $(0 ; 2{,}5\text{ V})$ et coupant l'axe des abscisses ($u_C = 0$) exactement à $t = \tau = 1\text{ ms}$ (1 grande division horizontale).
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : À $t = \tau = 1\text{ ms}$, $u_C(\tau) \approx 0{,}37 \times 2{,}5 \approx 0{,}9\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * $\tau = R C = 1\text{ ms} = 10^{-3}\text{ s}$
  * $C = \frac{\tau}{R} = \frac{10^{-3}}{10^6} = 10^{-9}\text{ F} = 1\text{ nF}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Électricité - 2.)] ---
- **Contexte de l'exercice** : Électricité — Oscillations libres amorties dans un circuit $RLC$ série.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Générateur idéal de tension de f.é.m. $E$ dans la branche de gauche.
    - Interrupteur $K$ à double position `(1)` et `(2)` en haut de la branche centrale.
    - Condensateur de capacité $C$ dans la branche centrale.
    - Bobine `(b)` d'inductance $L$ et de résistance $r$ dans la branche de droite.
  * Branchements & appareils :
    - Position `(1)` : charge du condensateur.
    - Position `(2)` : décharge oscillante du condensateur dans la bobine `(b)`.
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
  * $LC\frac{\mathrm{d}^2 q}{\mathrm{d}t^2} + rC\frac{\mathrm{d}q}{\mathrm{d}t} + q = 0$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 (Électricité - 2.)] ---
- **Contexte de l'exercice** : Électricité — Évolution temporelle de la charge $q(t)$ dans un circuit $RLC$ série.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $q(t)$ enregistrée par matériel informatique.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $q$ en $\text{C}$ ; gradué $0$ et $10^{-9}\text{ C}$, échelle de $10^{-9}\text{ C}$ par division (carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; gradué $0$ et $0{,}1\text{ ms}$, échelle de $0{,}1\text{ ms}$ par division (carreau).
  * Allure : Sinusoïde amortie (régime pseudopériodique).
  * Valeurs remarquables :
    - Valeur initiale ($t_1 = 0\text{ ms}$) : $q(0) = 2{,}5 \cdot 10^{-9}\text{ C}$ (2,5 carreaux au-dessus de 0).
    - Asymptote / régime permanent : $q \to 0$ lorsque $t \to +\infty$.
    - Tangente à l'origine : Horizontale en $t = 0$.
    - Période / pseudo-période : $T = 0{,}3\text{ ms} = 3 \cdot 10^{-4}\text{ s}$ (3 carreaux horizontaux entre deux maxima consécutifs : $0\text{ ms}$, $0{,}3\text{ ms}$, $0{,}6\text{ ms}$, $0{,}9\text{ ms}$).
    - Point d'équivalence ou extremum : À $t_2 = 2T = 0{,}6\text{ ms}$ (6 carreaux), maximum $q(2T) = 1{,}5 \cdot 10^{-9}\text{ C}$ (1,5 carreau au-dessus de 0).
- **Formules et équations exploitables déduites de la figure** :
  * $T \approx T_0 = 2\pi\sqrt{LC} = 3 \cdot 10^{-4}\text{ s} \implies L = \frac{T_0^2}{4\pi^2 C}$
  * Énergie dissipée par effet Joule entre $t_1 = 0$ et $t_2 = 2T$ : $E_J = |\Delta E_t| = \frac{q(t_1)^2 - q(t_2)^2}{2C}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 5 (Électricité - 3.)] ---
- **Contexte de l'exercice** : Électricité / Télécommunications — Chaîne de réception d'une onde modulée en amplitude (AM).
- **Description du dispositif ou montage** :
  * Composants & notations :
    - `Partie 1` : `Antenne` reliée à un circuit d'accord parallèle composé d'une bobine $L_1$ et d'un condensateur $C$, relié à la masse.
    - Étage intermédiaire : `Amplification`.
    - `Partie 2` : diode $D$ en série, suivie d'un condensateur $C_2$ en parallèle avec un résistor $R_2$, reliés à la masse.
    - `Partie 3` : condensateur $C_3$ en série, suivi d'un résistor $R_3$ relié à la masse.
    - Sortie : `Vers amplificateur puis Haut-parleur`.
  * Branchements & appareils : Les trois parties sont reliées en cascade et partagent la même masse inférieure.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : Sans objet (schéma électronique).
  * Grandeur en abscisse (axe X) : Sans objet.
  * Allure : Sans objet.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0$) : Sans objet.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : Sans objet.
- **Formules et équations exploitables déduites de la figure** :
  * Fréquence captée par la Partie 1 : $f_0 = \frac{1}{2\pi\sqrt{L_1 C}}$.
  * Condition de bonne détection de crêtes (Partie 2) : $T_0 \ll R_2 C_2 < T_S$ avec $T_S = \frac{1}{f_S}$.
  * Rôle de la Partie 3 : filtre passe-haut éliminant la composante continue du signal démodulé.
--------------------------------------------------------------------------------
