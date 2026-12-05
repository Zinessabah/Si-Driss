---
document: 2011_SN_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 : électricité (04,5 points)"
pages: [4,5,6]
points: 4.5
source_pdf: 2011_SN_PC.pdf
---
Exercice 3 : électricité (04,5 points)
La minuterie est utilisée pour contrôler la consommation d’énergie dans les
immeubles. C’est un appareil qui permet d’éteindre automatiquement les lampes
des escaliers et couloirs après une durée préalablement ajustable.
On vise à étudier le principe de fonctionnement d’une minuterie.
Figure 1

5
0,5
0,75
0,25
0,75
La figure 1, représente une partie d’un circuit simplifié d’une minuterie, constitué de :
 Un générateur idéal de tension, de force électromotrice E ;
 Un interrupteur K ;
 Un conducteur ohmique de résistance R ;
 Un condensateur de capacité C ;
 Un bouton poussoir P qui joue le rôle d'un interrupteur. (Il est fermé seulement
quand on appuie dessus).
 Un composant électronique qui permet l'allumage de la lampe L tant que la tension
uC aux bornes du condensateur est inférieure ou égale à une tension limite US.
On admet que l’intensité du courant électrique à l’entrée du composant électronique
reste nulle à tout instant.
1- Étude du circuit RC :
A l'instant initial (t = 0 s), le condensateur est déchargé. On ferme l'interrupteur K, le
bouton poussoir P est relâché (Figure 1), le condensateur se charge progressivement à
l’aide du générateur. On visualise l’évolution de la tension uC(t) aux bornes du
condensateur à l’aide d’une interface informatique convenable.
1-1- Montrer que la tension uC vérifie l'équation différentielle :	C
C
du
u RC E
dt
 	 .
1-2- Déterminer les expressions de A et τ, pour que l’équation horaire :t
τ	
A.(1 e )


soit solution de l’équation différentielle précédente.
1-3- A l'aide d'une analyse dimensionnelle, montrer que τ est homogène à un
temps.
1-4- La figure 2, représente les variations de uC(t).
Figure 2
Déterminer graphiquement les valeurs de A et τ, et déduire la valeur de la résistance
R, sachant que la capacité du condensateur est : C = 220 μF.

6
1
0,5
0,75
0,75
0,25
2- Détermination de la durée de fonctionnement de la minuterie:
La durée nécessaire pour qu’un habitant d’un l’immeuble arrive à la porte de sa
maison est Δt = 80 s.
2-1- Soit tS la date à laquelle la tension uC atteint la valeur limite US , exprimer
tS en fonction de E,  et US.
2-2- Sachant que US = 15 V, montrer que la lampe L s’éteint avant que
l’habitant de l’immeuble n’arrive chez soi.
2-3- Déterminer la valeur limite RS de la résistance du conducteur ohmique qui
permettra à l’habitant d’arriver chez soi avant que la lampe s’éteigne.
(On considère que les valeurs de C, E et US n’ont pas changé).

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Électricité)] ---
- **Contexte de l'exercice** : Électricité — Étude du principe de fonctionnement d'une minuterie à l'aide d'un dipôle $RC$.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Générateur idéal de tension de f.é.m. $E$ (bornes `+` en haut, `-` en bas, flèche $E$ orientée vers le haut) dans la branche de gauche.
    - Interrupteur $K$ sur la branche supérieure.
    - Conducteur ohmique de résistance $R$ entre les nœuds $A$ et $B$.
    - Condensateur de capacité $C$ entre les nœuds $B$ et $D$, avec la tension $u_C$ fléchée vers le haut.
    - Bouton poussoir $P$ branché en parallèle avec le condensateur $C$ (entre $B$ et $D$).
    - Bloc `Composant électronique` en série avec la lampe $L$ (symbole du cercle croisé), branchés en parallèle avec $C$ (entre $B$ et $D$).
  * Branchements & appareils : Lorsque $K$ est fermé et $P$ relâché, $C$ se charge à travers $R$ sous la tension $E$ (le courant d'entrée dans le composant électronique étant nul).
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
  * $u_C + R C \frac{\mathrm{d}u_C}{\mathrm{d}t} = E$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Électricité - 1-4-)] ---
- **Contexte de l'exercice** : Électricité — Évolution temporelle de la tension $u_C(t)$ aux bornes du condensateur lors de la charge.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $u_C(t)$ accompagnée de sa tangente à l'origine tracée en tirets.
  * Branchements & appareils : Acquisition via une interface informatique.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_C$ en $\text{V}$ ; gradué $0, 5, 10, 15, 20, 25$, échelle de $5\text{ V}$ par grande division (5 petits carreaux par grande division, soit $1\text{ V}$ par petit carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{s}$ ; gradué $0, 20, 40, 60, 80, 100, 120, 140, 160, 180$, échelle de $20\text{ s}$ par grande division (4 petits carreaux par grande division, soit $5\text{ s}$ par petit carreau).
  * Allure : Exponentielle croissante partant de $(0 ; 0)$ et tendant asymptotiquement vers une valeur constante.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ s}$) : $u_C(0) = 0\text{ V}$.
    - Asymptote / régime permanent : Palier horizontal de la courbe à $A = E = 24\text{ V}$ (1 petit carreau en dessous de $25\text{ V}$).
    - Tangente à l'origine : Droite en tirets passant par $(0 ; 0)$ et coupant l'asymptote horizontale $u_C = 24\text{ V}$ exactement à l'abscisse $t = \tau = 40\text{ s}$ (2 grandes divisions horizontales).
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : À $t = \tau = 40\text{ s}$, $u_C(\tau) \approx 0{,}63 \times 24 \approx 15{,}1\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * $A = E = 24\text{ V}$ et $\tau = R C = 40\text{ s}$
  * $R = \frac{\tau}{C} = \frac{40}{220 \cdot 10^{-6}} \approx 1{,}82 \cdot 10^5\,\Omega$
--------------------------------------------------------------------------------
