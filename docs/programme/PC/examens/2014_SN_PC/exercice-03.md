---
document: 2014_SN_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 : Electricité (04,5 points) :"
pages: [4,5,6]
points: 4.5
source_pdf: 2014_SN_PC.pdf
---
Exercice 3 : Electricité (04,5 points) :
On trouve dans les laboatoires des produits chimiques sensibles à l’humidité de
l’air. Pour déterminer le taux d’humidité x dans un laboratoire, un technicien a
choisit de réaliser deux expériences, à fin de :
 S’assurer de coefficient d’inductance L d’une bobine (b) de résistance r ;
 Déterminer le taux d’humidité x, à l’aide d’un condensateur de capacité C
variable avec le taux d’humidité.
1- Première expérience :
S’assurer du coefficient d’inductance d’une bobine
Le technicien de la boratpire a monté en série les composants suivants :
 Un conducteur ohmique de résistance R = 200 Ω ;
 La bobine (b) ;
 Un générateur idéal de tension de force électromotrice E ;
 Un interuupteur K.

5
0,5
0,5
0,5
0,75
0,25
0,5
0,5
Dans cette expérience, on néglige la résistance r de
la bobine devant R.
A un instant t = 0, le technicien ferme
l’interrupteur, et visualise, à l’aide d’une interface
informatique, la tension uR aux bornes du
conducteur ohmique.
Après un traitement informatique des données, il
obtient la courbe de la figure 1, représentant
l’intensité du courant i(t) traversant le circuit.
1-1- Représenter le schéma du circuit, et
indiquer dessus, le branchement de
l’interface informatique. Figure 1
(le branchement de l’interface est similaire à celui de l’oscilloscope)
1-2- Etablir l’équation différentielle vérifiée par l’intensité du courant i(t).
1-3- La solution de cette équation différentielle est : $i(t) = \frac{E}{R}\left(1 - e^{-\frac{t}{\tau}}\right)$ , exprimer τ
en fonction des paramètres du circuit.
1-4- Vérifier que l’inductance de la bobine (b) est : L = 0,4 H.
2- Deuxième expérience :
Détermination du taux d’humidité à l’aide d’un oscillateur électrique
Le technicien réalise le montage expérimental de la
figure 2, qui est constitué de :
 La bobine précédente (b) de résistanre r et de
coefficient d’inductance L ;
 Le générateur idéal de tension de f.é.m. E ;
 Un conducteur ohmique de résistance R’ ;
 Un interrupteur K à double position ;
 Un générateur G délivrant une tension uG = k.i(t), où k
est un paramètre positif ajustable. Figure 2
Après avoir chargé complétement le condensateur, le technicien bascule l’interrupteur
vers la position 2, à un instant t0 = 0. (Figure 2)
La courbe de la figure 3 représente la tension
uC(t) obtenue lorsque le paramètre k est fixé sur
la valeur k = r.
2-1- Quel est le régime des oscillations mis
en évidence par la courbe ?
2-2- Etablir l’équation différentielle
vérifiée par uC(t).
2-3- La solution de cette équation
différentielle s’écrit sous la forme :
$u_C(t) = U_0 \cdot \cos\left(\frac{2\pi}{T_0}\,t\right)$
Trouver l’expression de la période
propre T0 de l’oscillateur électrique. Figure 3

6
1
0,5
1
2-4- La capacité C du condensateur, varie avec le taux d’humidité x selon la
relation : C = 0,5.x – 20, où C est donnée en (μF), et x un poucentage (%).
Déterminer le taux d’humidité x à l’intérieur du laboratoire.

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Électricité - 1.)] ---
- **Contexte de l'exercice** : Électricité — Réponse d'un dipôle $RL$ à un échelon de tension ascendant.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe d'évolution temporelle de l'intensité du courant $i(t)$ traversant le circuit $RL$, avec sa tangente à l'origine tracée en pointillés.
  * Branchements & appareils : Acquisition via une interface informatique branchée aux bornes du conducteur ohmique $R$.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $i$ en $\text{mA}$ ; gradué $0, 10, 20, 30$, échelle de $10\text{ mA}$ par grande division (5 petits carreaux par grande division, soit $2\text{ mA}$ par petit carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; gradué $0, 2, 4, 6, 8, 10$, échelle de $2\text{ ms}$ par grande division (5 petits carreaux par grande division, soit $0{,}4\text{ ms}$ par petit carreau).
  * Allure : Exponentielle croissante partant de $(0 ; 0)$ et tendant asymptotiquement vers un palier horizontal.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ ms}$) : $i(0) = 0\text{ mA}$.
    - Asymptote / régime permanent : $I_p = \frac{E}{R} = 30\text{ mA}$.
    - Tangente à l'origine : Droite en pointillés passant par $(0 ; 0)$ et coupant l'asymptote horizontale $i = 30\text{ mA}$ exactement à $t = \tau = 2\text{ ms}$ (1 grande division horizontale).
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : À $t = \tau = 2\text{ ms}$, $i(\tau) \approx 0{,}63 \times 30 \approx 19\text{ mA}$.
- **Formules et équations exploitables déduites de la figure** :
  * $\tau = \frac{L}{R} = 2\text{ ms} = 2 \cdot 10^{-3}\text{ s}$
  * $L = R \cdot \tau = 200 \times 2 \cdot 10^{-3} = 0{,}4\text{ H}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Électricité - 2.)] ---
- **Contexte de l'exercice** : Électricité — Entretien des oscillations dans un circuit $RLC$ série à l'aide d'un générateur auxiliaire $G$.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Générateur idéal de tension de f.é.m. $E$ (flèche vers le haut) en série avec un conducteur ohmique de résistance $R'$ dans la branche de gauche.
    - Interrupteur $K$ à double position (`1` et `2`) en haut de la branche centrale.
    - Condensateur de capacité $C$ dans la branche centrale, tension $u_C$ fléchée vers le haut.
    - Bobine $(b)$ d'inductance $L$ et de résistance $r$ en série avec un générateur $G$ délivrant $u_G = k \cdot i(t)$ dans la branche de droite (courant $i$ fléché vers le bas, tension $u_G$ fléchée vers le haut).
  * Branchements & appareils :
    - Position `1` : charge du condensateur $C$ par $(E, R')$.
    - Position `2` : décharge oscillante du condensateur $C$ dans la bobine $(b)$ en série avec le générateur $G$.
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
  * En position `2` : $u_C + u_b - u_G = 0 \implies LC\frac{\mathrm{d}^2 u_C}{\mathrm{d}t^2} + (r - k)C\frac{\mathrm{d}u_C}{\mathrm{d}t} + u_C = 0$.
  * Pour $k = r$ : $\frac{\mathrm{d}^2 u_C}{\mathrm{d}t^2} + \frac{1}{LC}u_C = 0$.
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Électricité - 2.)] ---
- **Contexte de l'exercice** : Électricité — Oscillations sinusoïdales entretenues dans un circuit $RLC$ série ($k = r$).
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $u_C(t)$ aux bornes du condensateur lorsque $k = r$.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_C$ en $\text{V}$ ; gradué $0$ et $2$, échelle de $2\text{ V}$ par division (carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; gradué $0$ et $2$, échelle de $2\text{ ms}$ par division (carreau).
  * Allure : Sinusoïde pure non amortie (régime périodique).
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ ms}$) : $u_C(0) = U_0 = 6\text{ V}$ (3 carreaux au-dessus de 0).
    - Asymptote / régime permanent : Régime périodique entretenu d'amplitude constante $U_0 = 6\text{ V}$.
    - Tangente à l'origine : Horizontale à $t = 0$.
    - Période / pseudo-période : $T_0 = 8\text{ ms}$ (4 carreaux horizontaux : minimum à $t = 4\text{ ms}$, maximum suivant à $t = 8\text{ ms}$).
    - Point d'équivalence ou extremum : Maxima à $+6\text{ V}$ ($t = 0\text{ ms}, 8\text{ ms}, 16\text{ ms}$) ; minima à $-6\text{ V}$ ($t = 4\text{ ms}, 12\text{ ms}$).
- **Formules et équations exploitables déduites de la figure** :
  * $T_0 = 2\pi\sqrt{LC} = 8\text{ ms} = 8 \cdot 10^{-3}\text{ s}$
  * $C = \frac{T_0^2}{4\pi^2 L}$
--------------------------------------------------------------------------------
