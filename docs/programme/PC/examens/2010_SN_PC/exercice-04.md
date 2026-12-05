---
document: 2010_SN_PC
branche: PC
categorie: examens
exercice: 4
titre: "Exercice 4 : Mécanique (06 points)"
pages: [5,6]
points: 6
source_pdf: 2010_SN_PC.pdf
---
Exercice 4 : Mécanique (06 points)
Les toboggans dans les piscines permettent aux nageurs de glisser et de plonger
dans l’eau.
On modélise un toboggan par une piste ABC constituée d’une partie AB inclinée
d’un angle α par rapport au plan horizontal et d’une partie circulaire BC, et on
modélise le nageur par un solide (S) de centre d’inertie G et de masse m (Figure1).
Données :
AB = 2,4 m , α = 20° , g = 9,8 m.s-2 , m = 70 Kg.
1- Etude du mouvement sur la partie AB :
Le solide (S) part de la position A supposée confondue avec G, à l’instant t = 0, sans
vitesse initiale, et glisse sans frottement sur la piste AB (Figure 1). On étudie le
mouvement de G dans le repère terrestre	1 1 1	R (A,i , j )	 supposé galiléen.

6
0,5
0,5
0,5
0,5
0,5
1
1
0,5
1
Par application de la deuxième
loi de Newton déterminer :
1-1- Les composantes du
vecteur accélération
G	a	
dans le repère
1 1 1	R (A,i , j )
.
1-2- VB la vitesse de G
au point B.
1-3- L’intensité R de la
force associée à
l’action du plan AB
sur le solide (S). Figure 1
Dans la suite de l’exercice, on étudiera le mouvement de G dans le repère terrestre
(O,i, j)	R	
supposé galiléen (Figure 1).
2- Etude du mouvement de G dans l’air :
Le solide (S) arrive au point C avec une vitesse de vecteur horizontal, et de valeur
VC = 4,67 m.s-1, pour le quitter à un instant supposé comme nouvelle origine des temps.
Le solide est soumis, en plus de son poids, à l’action d’une air artificielle, modélisée
par la force d’expression :	1 1	f f .i	 	 .
2-1- Trouver, à un instant t, l’expression vx de la composante horizontale du
vecteur vitesse en fonction de : m, VC, f1, et t.
2-2- A l’instant tD = 0,86 s, G arrive au point D se trouvant à la surface de l’eau,
où s’annule la composante horizontale de sa vitesse.
a- Calculer f1.
b- Calculer l’altitude h de C par rapport à la surface de l’eau.
3- Etude du mouvement vertical de G dans l’eau :
Le solide (S) poursuit son mouvement dans l’eau, avec une vitesse verticaleV	 . Il subit
en plus de son poids à :
 Une force de frottement fluide modélisée dans le système international
d’unité par :2
f 140.V . j		 .
 La poussée d’Archimède	A	F	 d’intensité FA = 637 N.
On considère l’instant d’entrée de (S) dans l’eau comme nouvelle origine des temps.
3-1- Montrer que la vitesse V(t) de G vérifie l’équation différentielle suivante :
2	dV(t) 2.V 0,7 0
dt   
3-2- Trouver la valeur de la vitesse limite Vℓ.
3-3- Déterminer à l’aide du tableau suivant, et par utilisation de la méthode
d’Euler, les valeurs : a i+1 et Vi+2.
t (s) V (m.s-1) a (m.s-2)
ti = 1,8.10-1 - 1,90 6,52
ti+1 = 1,95.10-1 - 1,80 ai+1
ti+2 = 2,1.10-1 Vi+2 5,15

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Mécanique)] ---
- **Contexte de l'exercice** : Mécanique — Mouvement d'un nageur sur un toboggan incliné, suivi d'un saut dans l'air et d'une chute verticale dans l'eau.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Piste $ABC$ constituée d'une partie rectiligne $AB$ inclinée d'un angle $\alpha$ par rapport à l'horizontale, puis d'une partie circulaire $BC$ se terminant horizontalement en $C$.
    - Solide $(S)$ de centre d'inertie $G$ glissant sur $AB$.
    - Vecteur vitesse $\vec{V}_C$ horizontal dirigé vers la droite au point $C$.
    - Bassin d'eau en contrebas ; point $D$ à la surface de l'eau.
  * Branchements & appareils :
    - Repère $R_1(A, \vec{i}_1, \vec{j}_1)$ sur $AB$ : origine $A$, $\vec{i}_1$ parallèle à $AB$ vers le bas, $\vec{j}_1$ perpendiculaire à $AB$ vers le haut.
    - Repère $\mathcal{R}(O, \vec{i}, \vec{j})$ : origine $O$ à la surface de l'eau à la verticale de $C$, axe $(Ox)$ horizontal vers la droite au niveau de l'eau, axe $(Oy)$ vertical vers le haut passant par $O$ et $C$.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : Altitude $Y$ (non graduée).
  * Grandeur en abscisse (axe X) : Distance horizontale $X$ (non graduée).
  * Allure : Schéma mécanique du toboggan et du bassin.
  * Valeurs remarquables :
    - Angle d'inclinaison : $\alpha = 20^\circ$.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : Point $C$ à l'altitude $y_C = h$ au-dessus de $O$.
- **Formules et équations exploitables déduites de la figure** :
  * Sur $AB$ dans $R_1(A, \vec{i}_1, \vec{j}_1)$ : $a_{Gx} = g\sin\alpha$ et $a_{Gy} = 0$, avec $R = mg\cos\alpha$.
  * Dans l'air après $C$ dans $\mathcal{R}(O, \vec{i}, \vec{j})$ : $m\frac{\mathrm{d}v_x}{\mathrm{d}t} = -f_1$ et $y(t) = -\frac{1}{2}gt^2 + h$.
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Tableau de la méthode d'Euler (Mécanique - 3-3-)] ---
- **Contexte de l'exercice** : Mécanique — Résolution numérique de l'équation différentielle $\frac{\mathrm{d}V(t)}{\mathrm{d}t} - 2V^2 + 0{,}7 = 0$ par la méthode d'Euler lors de la chute dans l'eau.
- **Description du dispositif ou montage** :
  * Composants & notations : Tableau à 4 lignes et 3 colonnes donnant $t(\text{s})$, $V(\text{m}\cdot\text{s}^{-1})$ et $a(\text{m}\cdot\text{s}^{-2})$.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : Sans objet.
  * Grandeur en abscisse (axe X) : Sans objet.
  * Allure : Tableau de valeurs :
    - $t_i = 1{,}8 \cdot 10^{-1}\text{ s}$ ; $V_i = -1{,}90\text{ m}\cdot\text{s}^{-1}$ ; $a_i = 6{,}52\text{ m}\cdot\text{s}^{-2}$
    - $t_{i+1} = 1{,}95 \cdot 10^{-1}\text{ s}$ ; $V_{i+1} = -1{,}80\text{ m}\cdot\text{s}^{-1}$ ; $a_{i+1}$ (à calculer)
    - $t_{i+2} = 2{,}1 \cdot 10^{-1}\text{ s}$ ; $V_{i+2}$ (à calculer) ; $a_{i+2} = 5{,}15\text{ m}\cdot\text{s}^{-2}$
  * Valeurs remarquables :
    - Pas de calcul : $\Delta t = t_{i+1} - t_i = 0{,}15 \cdot 10^{-1}\text{ s} = 0{,}015\text{ s}$.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : Sans objet.
- **Formules et équations exploitables déduites de la figure** :
  * $a_{i+1} = 2 V_{i+1}^2 - 0{,}7$
  * $V_{i+2} = V_{i+1} + a_{i+1} \cdot \Delta t$ avec $\Delta t = 0{,}015\text{ s}$.
--------------------------------------------------------------------------------
