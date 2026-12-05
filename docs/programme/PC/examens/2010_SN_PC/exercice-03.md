---
document: 2010_SN_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 : Electricité (05 points)"
pages: [4,5]
points: 5
source_pdf: 2010_SN_PC.pdf
---
Exercice 3 : Electricité (05 points)
Les conducteurs ohmiques, les condensateurs et les bobines sont utilisés dans le
montage de différents appareils électroniques
On étudie dans cet exercice quelques dipôles utilisés pour réaliser une radio simple
AM permettant de capter une chaine radio de fréquence f.
Première partie : Charge d’un condensateur par un générateur idéal de tension
Le montage représenté dans la figure 1 se
compose de :
 Un générateur idéal de tension de f.é.m.
E = 9V ;
 Un conducteur ohmique de résistance R ;
 Un condensateur de capacité C0 ;
 Un interrupteur K. Figure 1
On ferme l’interrupteur à l’instant t = 0, le
circuit est désormais traversé par un courant
d’intensité i variable en fonction du temps
comme l’indique le graphe de la figure 2.
(La droite (T) représente la tangente à la
courbe à l’origine des temps)
1-1- Recopier sur votre copie le schéma
du montage, et représenter dessus,
en convention récepteur :
 La tension uc aux bornes du
condensateur ;
 La tension uR aux bornes du
conducteur ohmique. Figure 2

5
0,5
0,5
0,5
0,25
0,25
0,75
0,75
1
1-2- Montrer sur le montage précédent, comment faut-il brancher un oscilloscope
à mémoire pour visualiser la tension uc.
1-3- Etablir l’équation différentielle vérifiée par la charge du condensateur q(t).
1-4- La solution de cette équation s’écrit sous la forme :α.t
q(t) A(1 e )
 	 .
Déterminer les expressions de A et de α.
1-5- Montrer que l’expression de l’intensité du courant circulant dans le circuit
s’écrit sous la forme :t
τ	
E
i(t) e
R

	 , où τ est une constante qu’il faut exprimer
en fonction de R et C0.
1-6- Montrer, par analyse dimentionnelle, que τ est homogène à un temps.
1-7- En utilisant le graphe i = f(t), déterminer la résistance R et la capacite C0.
Deuxième partie : Réalisation d’une radio AM simple
Au cours d’une séance de travaux pratiques, le montage de la figure 3 a été réalisé
pour recevoir une émission radio de fréquence f = 540 kHz, en utilisant trois étages :
X, Y et Z.
L’étage X est constitué d’une bobine (b) d’inductance L = 5,3 mH et de résistance
négligeable, et d’un condensateur de capacité C ajustable entre deux valeurs :
C1 = 13,1 pF et C2 = 52,4 pF. (on rappelle que : 1 μF = 10-12 F).
Etage X Etage Y Etage Z
Figure 3
2-1- Quel est le rôle de chacun des étages Y et Z dans la réception de l’émission?
2-2- S’assurer que l’étage X permet la sélection de l’émission désirée.

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Électricité - Première partie)] ---
- **Contexte de l'exercice** : Électricité — Charge d'un condensateur de capacité $C_0$ par un générateur idéal de tension.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Générateur idéal de tension de f.é.m. $E = 9\text{ V}$ sur la branche inférieure (intensité $i$ fléchée vers la gauche à gauche du générateur).
    - Interrupteur $K$ sur la branche supérieure à gauche.
    - Condensateur de capacité $C_0$ et conducteur ohmique de résistance $R$ en série sur la branche supérieure.
  * Branchements & appareils : Circuit série à une maille $(E, K, C_0, R)$.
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
  * $u_C + u_R = E \implies R\frac{\mathrm{d}q}{\mathrm{d}t} + \frac{q}{C_0} = E$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Électricité - Première partie)] ---
- **Contexte de l'exercice** : Électricité — Évolution temporelle de l'intensité du courant $i(t)$ lors de la charge d'un condensateur.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $i(t)$ accompagnée de la droite $(T)$, tangente à la courbe à l'origine des temps $t = 0$.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $i$ en $\text{mA}$ ; gradué $0 ; 0{,}5 ; 1 ; 1{,}5 ; 2$, échelle de $0{,}5\text{ mA}$ par grande division (10 petits carreaux par grande division, soit $0{,}05\text{ mA}$ par petit carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; gradué $0, 10, 20, 30$, échelle de $10\text{ ms}$ par grande division (10 petits carreaux par grande division, soit $1\text{ ms}$ par petit carreau).
  * Allure : Exponentielle décroissante partant de $I_0$ et tendant asymptotiquement vers $0\text{ mA}$.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ ms}$) : $i(0) = I_0 = 2{,}0\text{ mA}$ (départ sur la graduation $2\text{ mA}$).
    - Asymptote / régime permanent : $i_\infty = 0\text{ mA}$.
    - Tangente à l'origine : La droite $(T)$ part de $(0 ; 2{,}0\text{ mA})$ et coupe l'axe des abscisses ($i = 0$) à l'abscisse $t = \tau = 14\text{ ms}$ (1 grande division + 4 petits carreaux).
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : À $t = \tau = 14\text{ ms}$, $i(\tau) \approx 0{,}74\text{ mA}$.
- **Formules et équations exploitables déduites de la figure** :
  * $I_0 = \frac{E}{R} = 2{,}0 \cdot 10^{-3}\text{ A} \implies R = \frac{9}{2{,}0 \cdot 10^{-3}} = 4500\,\Omega = 4{,}5\text{ k}\Omega$
  * $\tau = R C_0 = 14\text{ ms} = 14 \cdot 10^{-3}\text{ s} \implies C_0 = \frac{\tau}{R} = \frac{14 \cdot 10^{-3}}{4500} = 3{,}1 \cdot 10^{-6}\text{ F} = 3{,}1\ \mu\text{F}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Électricité - Deuxième partie)] ---
- **Contexte de l'exercice** : Électricité / Télécommunications — Récepteur radio AM simple à trois étages.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - `Etage X` : `Antenne` reliée à un circuit d'accord parallèle composé d'une bobine d'inductance $L$ et d'un condensateur de capacité variable $C$, relié à la masse.
    - Bloc intermédiaire : `Amplification`.
    - `Etage Y` : diode $D$ en série, suivie d'un condensateur $C_0$ en parallèle avec un résistor $R_0$, reliés à la masse.
    - `Etage Z` : condensateur $C_3$ en série, suivi d'un résistor $R_3$ relié à la masse.
    - Sortie : `Vers amplificateur puis haut-parleur`.
  * Branchements & appareils : Les trois étages sont branchés en cascade et partagent la même masse inférieure.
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
  * Fréquences propres de l'étage X : $f_0 = \frac{1}{2\pi\sqrt{LC}}$ avec $C \in [C_1 ; C_2]$.
  * Rôle de l'étage Y : démodulation d'amplitude (détection de crêtes).
  * Rôle de l'étage Z : filtre passe-haut (élimination de la composante continue).
--------------------------------------------------------------------------------
