---
document: 2026_SR_PC
branche: PC
categorie: examens
exercice: 4
titre: "Exercice 4 : Mécanique (5,5 points)"
pages: [6,7,8]
points: 5.5
source_pdf: 2026_SR_PC.pdf
---
Exercice 4 : Mécanique (5,5 points)

Les parties I et II sont indépendantes :

Partie I: Chute verticale d'une balle

[FIGURE NON TRANSCRITE : img-7.jpeg — consulter la page PDF]

On lâche à partir d'un point $O$ sans vitesse initiale à l'instant $t = 0$, une balle de tennis de table modélisée par un corps $(S)$ de masse $m$ et de centre d'inertie $G$ (Figure 1).

La balle est soumise à deux forces:

- Son poids $\vec{P}$;
- la force de frottement $\vec{f}$. On admet que son intensité est $f = \mu v^2$, avec $\mu$ une constante positive et $\vec{v} = v_z \vec{k}$ le vecteur vitesse de $G$.

On note que la poussée d'Archimède est négligeable devant le poids de la balle.

On étudie le mouvement de $G$ dans un repère $(O, \vec{k})$ lié à un référentiel terrestre supposé galiléen.

Figure 1

Données:

- Intensité de la pesanteur: $ g = 10\mathrm{m}\cdot \mathrm{s}^{-2} $
- $m = 2,45\mathrm{g}$

L'exploitation d'un enregistrement vidéo du mouvement de G à l'aide d'un logiciel adéquat a permis d'obtenir la vitesse limite de G : v_z,lim = 7,00 m · s⁻¹.

1- Montrer que l'équation différentielle vérifiée par la vitesse v_z de G s'écrit:

$$\frac{dv_z}{dt} + \frac{\mu}{m}v_z^2 = g. \quad (0.5 \text{ pt})$$

2- Déduire l'expression de v_z,lim en fonction de μ, m et g et vérifier que μ = 5 · 10⁻⁴ kg · m⁻¹. (0.75 pt)
3- Déterminer, en utilisant la méthode d'Euler, v_z(t₂) la valeur approchée de la vitesse de G à la date t₂ = t₁ + 0,07 s sachant que v_z(t₁) = 5,50 m · s⁻¹. (0.75 pt)

Partie II: Mouvement d'un système oscillant

Un pendule élastique est constitué d'un solide (S), de masse m = 0,25 kg, de centre d'inertie G et d'un ressort à spires non jointives de masse négligeable et de raideur k. Le solide (S) est attaché à l'une des extrémités du ressort, tandis que l'autre extrémité est attachée à un support fixe (Figure 2).

[FIGURE NON TRANSCRITE : img-8.jpeg — consulter la page PDF]

On étudie le mouvement de G dans un repère (O, i) lié à un référentiel terrestre supposé galiléen.

On repère la position de G à un instant t par l'abscisse x sur l'axe (O, i). A l'équilibre, l'abscisse de G est nulle (Figure 2).

On écarte le solide, dans le sens positif, de sa position d'équilibre d'une distance X_m = 2 cm, puis on le lâche sans vitesse initiale à un instant choisi comme origine des dates t₀ = 0. Le solide (S) effectue alors un mouvement oscillatoire sans frottement.

On choisit le plan horizontal passant par G comme référence de l'énergie potentielle de pesanteur E_pp (E_pp = 0) et l'état où G est à la position d'équilibre (x = 0) comme référence de l'énergie potentielle élastique E_pe (E_pe = 0).

[FIGURE NON TRANSCRITE : img-9.jpeg — consulter la page PDF]

La courbe de la figure 3 représente les variations de l'énergie potentielle élastique E_pe du système oscillant en fonction de x².

1- Exprimer E_pe en fonction de k et de x. (0.5 pt)
2- En exploitant la courbe de la figure 3, déterminer la valeur de k la raideur du ressort. En déduire alors la valeur de T₀ la période propre du système oscillant. (1 pt)

3- Déterminer la valeur de $E_m$ l'énergie mécanique du système oscillant. (0.5 pt)
4- Déduire la valeur algébrique $v_x$ de la vitesse de $G$ lors de son passage pour la première fois par la position d'abscisse $x = \frac{X_m}{2}$. (0.75 pt)
5- Déterminer le travail de la force de rappel lorsque $G$ se déplace de la position d'abscisse $x = 0$ à la position d'abscisse $x = \frac{X_m}{2}$. (0.75 pt)

Typesetted by Pr. Mohammed BOUZAID

Www.AdrarPhysic.Fr

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 4 - Partie I : Figure 1] ---
- **Contexte de l'exercice** : Mécanique (Chute verticale d'un corps solide avec frottements fluides)
- **Description du dispositif ou montage** :
  * Composants & notations : Axe vertical $(O, \vec{k})$ orienté vers le bas. Corps (S) de centre d'inertie $G$.
  * Forces représentées : Poids $\vec{P}$ vertical vers le bas, force de frottement $\vec{f} = -\mu v^2 \vec{k}$ dirigée vers le haut (opposée au vecteur vitesse $\vec{v} = v_z \vec{k}$).
- **Analyse détaillée du graphe / de la courbe (si applicable)** : *Schéma mécanique de modélisation.*
- **Formules et équations exploitables déduites de la figure** :
  * Deuxième loi de Newton : $\vec{P} + \vec{f} = m \vec{a}_G$.
  * Projection sur l'axe $(Oz)$ : $m \cdot g - \mu \cdot v_z^2 = m \frac{dv_z}{dt} \implies \frac{dv_z}{dt} + \frac{\mu}{m} v_z^2 = g$.
  * Vitesse limite (régime permanent où $\frac{dv_z}{dt} = 0$) : $v_{z,\text{lim}} = \sqrt{\frac{m \cdot g}{\mu}}$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 4 - Partie II : Figure 2] ---
- **Contexte de l'exercice** : Mécanique (Système oscillant horizontal - Pendule élastique non amorti)
- **Description du dispositif ou montage** :
  * Composants & notations : Support fixe, ressort à spires non jointives de raideur $k$, solide (S) de masse $m$ et de centre d'inertie $G$ se déplaçant sur un plan horizontal sans frottement. Axe horizontal $(O, \vec{i})$ orienté vers la droite, origine $O$ positionnée à l'équilibre ($x = 0$).
  * Élongation maximale : $X_m$ (écarté dans le sens positif).
- **Analyse détaillée du graphe / de la courbe (si applicable)** : *Schéma cinématique et dynamique du pendule élastique.*
- **Formules et équations exploitables déduites de la figure** :
  * Énergie potentielle élastique : $E_{pe} = \frac{1}{2} k \cdot x^2 + C^{te}$. Avec la référence choisie ($E_{pe} = 0$ à l'équilibre $x = 0$), on a : $E_{pe} = \frac{1}{2} k \cdot x^2$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 4 - Partie II : Figure 3] ---
- **Contexte de l'exercice** : Mécanique (Exploitation énergétique d'un pendule élastique)
- **Description du dispositif ou montage** : Graphe représentant les variations de l'énergie potentielle élastique $E_{pe}$ en fonction du carré de l'élongation $x^2$.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : $E_{pe}$ en millijoules ($\text{mJ}$). Graduations indiquées : $0$, $2$, $4$, avec des subdivisions.
  * Grandeur en abscisse (Axe horizontal X) : $x^2$ en $\text{cm}^2$. Graduations indiquées : $0$, $1$, $2$.
  * Allure de la courbe : Droite linéaire passant par l'origine ($0,0$).
  * Valeurs remarquables & points clés :
    - Pour $x^2 = 2\text{ cm}^2$ ($= 2 \times 10^{-4}\text{ m}^2$), l'ordonnée lue sur la courbe est $E_{pe} = 4\text{ mJ}$ ($= 4 \times 10^{-3}\text{ J}$).
- **Formules et équations exploitables déduites de la figure** :
  * Pente de la droite : $\text{Pente} = \frac{\Delta E_{pe}}{\Delta(x^2)} = \frac{1}{2} k$.
  * Calcul de la raideur $k$ : $k = 2 \times \text{pente} = 2 \times \frac{4 \times 10^{-3}\text{ J}}{2 \times 10^{-4}\text{ m}^2} = 40\text{ N}\cdot\text{m}^{-1}$ (à vérifier par application numérique rigoureuse).
  * Période propre du pendule élastique : $T_0 = 2\pi \sqrt{\frac{m}{k}}$.
