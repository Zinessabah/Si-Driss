---
document: 2010_SR_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 : Electricité - Étude d'un circuit électrique RLC"
pages: [4,5,6]
source_pdf: 2010_SR_PC.pdf
---
Exercice 3 : Electricité - Étude d'un circuit électrique RLC

Le condensateur et la bobine sont des réservoirs d'énergie; lorsqu'ils sont montés ensemble dans un circuit électrique, il se produit un échange d'énergie entre eux. On se propose à partir de cet exercice, d'étudier un circuit idéal LC et la modulation d'un signal sinusoidal.

Figure 2

I - Les oscillations libres dans un circuit LC idéal :

Un groupe d'élève a chargé complètement un condensateur de capacité C sous une tension continue U, et l'on monté avec une bobine (b) d'inductance L et de résistance interne négligeable (figure 1).

1-1- Recopier le schéma de la figure 1, et représenter dessus, en adoptant la convention récepteur, les tensions U_C entre les bornes du condensateur et la tension U_L entre les bornes de la bobine. (0,25 pts)

1-2- Établir l'équation différentielle vérifiée par la tension U_C. (0,25 pts)

1-3- La figure 2 représente les variations de la tension U_C en fonction du temps. En exploitant la courbe, établir l'expression numérique de la tension U_C(t). (0,5 pts)

1-4- L'énergie magnétique E_m emmagasinée dans la bobine varie selon la courbe représentée sur la figure 3.

1-4-1- Montrer que l'énergie magnétique peut s'écrire sous la forme :

$$E_m(t) = \frac{1}{4} \cdot C \cdot U^2 (1 - \cos \frac{4\pi}{T_0} t) \quad (0,5 \text{ pts})$$

On rappelle que sin²x = ½ · (1 - cos 2x)

1-4-2- En déduire la valeur maximale E_m,max de l'énergie magnétique en fonction de C et U. (0,5 pts)

1-4-3- En se basant sur la courbe E_m=f(t), déterminé la valeur de la capacité C du condensateur utilisé. (0,5pts)

1-5- Déterminer l'inductance L de la bobine. (0,5 pts)

II - Modulation du signal :

Afin de transmettre un signal s(t) de fréquence f_S, le groupe d'élèves précédent a réalisé dans une deuxième étape, le montage représenté sur la figure 4. Ils ont appliqué la tension p(t) = P_m.cos2πF_p t à l'entrée E_1 et la

tension s(t)+U_o = S_m.cos2πf_s t + U_o à l'entrée E_2.

(U_o est la composante continue de la tension);

Le groupe d'élèves a visualisé sur l'écran de l'oscilloscope les tensions p(t) et s(t)+U_o, puis la tension U_S(t) à la sortie du circuit multiplieur et il a obtenu les courbes représentées sur les figures 5 et 6.

[FIGURE NON TRANSCRITE : img-4.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-5.jpeg — consulter la page PDF]

Figure 2

[FIGURE NON TRANSCRITE : img-6.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-7.jpeg — consulter la page PDF]

Figure 4

[FIGURE NON TRANSCRITE : img-8.jpeg — consulter la page PDF]

Figure 5

[FIGURE NON TRANSCRITE : img-9.jpeg — consulter la page PDF]

Figure 6

2-1- Quelle est la condition que doivent satisfaire les deux fréquences f_s et F_p pour avoir une bonne modulation ? (0,25 pts)
2-2- Relier les courbes des figures 5 et 6 aux tensions correspondantes. (0,75 pts)
2-3- Déterminer le taux de modulation m, sachant que la sensibilité verticale de l'oscilloscope est 1 V/div. Que peut-on déduire ? (0,5 pts)

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Physique - Exercice 3 : Électricité, I)] ---
- **Contexte de l'exercice** : Électricité — Oscillations libres dans un circuit idéal $LC$.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Condensateur de capacité $C$ initialement chargé sous la tension $U$, sur la branche supérieure.
    - Bobine d'inductance $L$ et de résistance interne négligeable, sur la branche inférieure.
  * Branchements & appareils : Circuit fermé à une maille $(C, L)$ ; sens positif du courant $i$ fléché vers la droite sur la branche supérieure (entrant dans l'armature gauche du condensateur).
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
  * En convention récepteur : $u_C$ est fléchée de droite à gauche (opposée à $i$) et $u_L$ de gauche à droite.
  * $u_C + u_L = 0 \implies \frac{\mathrm{d}^2 u_C}{\mathrm{d}t^2} + \frac{1}{LC} u_C = 0$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Physique - Exercice 3 : Électricité, I)] ---
- **Contexte de l'exercice** : Électricité — Évolution temporelle de la tension $u_C(t)$ dans un circuit idéal $LC$.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $u_C(t)$ tracée sur un quadrillage.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_C$ en $\text{V}$ ; gradué $-4, -2, 0, 2, 4$, échelle de $2\text{ V}$ par division (carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; gradué $0 ; 0{,}7 ; 1{,}4 ; 2{,}1$, échelle de $0{,}7\text{ ms}$ par division (carreau).
  * Allure : Sinusoïde pure non amortie (oscillations harmoniques).
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ ms}$) : $u_C(0) = +4\text{ V}$ (amplitude $U = 4\text{ V}$, phase $\varphi = 0\text{ rad}$).
    - Asymptote / régime permanent : Régime périodique non amorti.
    - Tangente à l'origine : Horizontale en $t = 0$.
    - Période / pseudo-période : $T_0 = 1{,}4\text{ ms} = 1{,}4 \cdot 10^{-3}\text{ s}$ (2 carreaux horizontaux).
    - Point d'équivalence ou extremum : Maxima à $+4\text{ V}$ ($t = 0\text{ ms}, 1{,}4\text{ ms}$) ; minima à $-4\text{ V}$ ($t = 0{,}7\text{ ms}, 2{,}1\text{ ms}$).
- **Formules et équations exploitables déduites de la figure** :
  * $u_C(t) = 4\cos\left(\frac{2\pi}{1{,}4 \cdot 10^{-3}}t\right)$ (en $\text{V}$)
  * $T_0 = 2\pi\sqrt{LC} = 1{,}4 \cdot 10^{-3}\text{ s}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Physique - Exercice 3 : Électricité, I, 1-4-)] ---
- **Contexte de l'exercice** : Électricité — Évolution temporelle de l'énergie magnétique $E_m(t)$ emmagasinée dans la bobine d'un circuit $LC$.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $E_m(t)$ tracée sur un quadrillage.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $E_m$ en $\text{mJ}$ ; gradué $0 ; 0{,}1 ; 0{,}2 ; 0{,}3 ; 0{,}4$, échelle de $0{,}1\text{ mJ}$ par division (carreau).
  * Grandeur en abscisse (axe X) : $t$ (graduations non chiffrées).
  * Allure : Courbe périodique positive non amortie (de forme $\sin^2$) oscillant entre $0$ et son maximum.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0$) : $E_m(0) = 0\text{ mJ}$.
    - Asymptote / régime permanent : Régime périodique non amorti.
    - Tangente à l'origine : Horizontale en $t = 0$.
    - Période / pseudo-période : Période énergétique égale à $\frac{T_0}{2} = 0{,}7\text{ ms}$.
    - Point d'équivalence ou extremum : Maxima à $E_{m,\max} = 0{,}4\text{ mJ} = 4 \cdot 10^{-4}\text{ J}$ ; minima à $0\text{ mJ}$.
- **Formules et équations exploitables déduites de la figure** :
  * $E_{m,\max} = \frac{1}{2} C U^2 = 0{,}4 \cdot 10^{-3}\text{ J} \implies C = \frac{2 E_{m,\max}}{U^2} = \frac{2 \times 0{,}4 \cdot 10^{-3}}{4^2} = 5 \cdot 10^{-5}\text{ F} = 50\ \mu\text{F}$
  * $L = \frac{T_0^2}{4\pi^2 C}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 (Physique - Exercice 3 : Électricité, II)] ---
- **Contexte de l'exercice** : Électricité / Télécommunications — Modulation d'amplitude à l'aide d'un circuit multiplieur.
- **Description du dispositif ou montage** :
  * Composants & notations : Circuit multiplieur représenté par un rectangle portant le symbole $\times$, muni de deux entrées $E_1$, $E_2$ et d'une sortie $S$.
  * Branchements & appareils :
    - Entrée $E_1$ : tension porteuse $p(t) = P_m\cos(2\pi F_p t)$ (flèche vers le haut).
    - Entrée $E_2$ : tension modulante décalée $s(t) + U_0 = S_m\cos(2\pi f_s t) + U_0$ (flèche vers le haut).
    - Sortie $S$ : tension modulée en amplitude $u_S(t)$ (flèche vers le haut).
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
  * $u_S(t) = k \cdot p(t) \cdot (s(t) + U_0)$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 5 (Physique - Exercice 3 : Électricité, II)] ---
- **Contexte de l'exercice** : Électricité / Télécommunications — Oscillogrammes de la porteuse et du signal modulant avec composante continue.
- **Description du dispositif ou montage** :
  * Composants & notations : Écran d'oscilloscope quadrillé ($10$ divisions horizontales, $8$ divisions verticales, subdivisées en $0{,}2\text{ div}$) affichant deux courbes étiquetées `(A)` et `(B)`.
  * Branchements & appareils : Sensibilité verticale $1\text{ V}\cdot\text{div}^{-1}$.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : Tension électrique, échelle $1\text{ V}\cdot\text{div}^{-1}$.
  * Grandeur en abscisse (axe X) : Temps $t$ (sensibilité horizontale non précisée).
  * Allure :
    - Courbe `(B)` (en haut) : sinusoïde basse fréquence décalée vers le haut par une composante continue positive.
    - Courbe `(A)` (en bas) : sinusoïde haute fréquence d'amplitude constante centrée sur l'axe horizontal médian ($0\text{ V}$).
  * Valeurs remarquables :
    - Courbe `(B)` : oscille entre $+1{,}5\text{ div}$ ($+1{,}5\text{ V}$) et $+2{,}5\text{ div}$ ($+2{,}5\text{ V}$) autour d'une valeur moyenne $U_0 = 2{,}0\text{ V}$ (amplitude $S_m = 0{,}5\text{ V}$, période $4\text{ div}$).
    - Courbe `(A)` : oscille entre $-1{,}0\text{ div}$ ($-1{,}0\text{ V}$) et $+1{,}0\text{ div}$ ($+1{,}0\text{ V}$) (amplitude $P_m = 1{,}0\text{ V}$).
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Période de `(B)` égale à $4\text{ div}$.
    - Point d'équivalence ou extremum : Sans objet.
- **Formules et équations exploitables déduites de la figure** :
  * Courbe `(A)` $\leftrightarrow p(t)$ (onde porteuse) ; Courbe `(B)` $\leftrightarrow s(t) + U_0$ (signal modulant + composante continue).
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 6 (Physique - Exercice 3 : Électricité, II)] ---
- **Contexte de l'exercice** : Électricité / Télécommunications — Oscillogramme de la tension modulée en amplitude $u_S(t)$.
- **Description du dispositif ou montage** :
  * Composants & notations : Écran d'oscilloscope quadrillé ($10$ divisions horizontales, $8$ divisions verticales, subdivisées en $0{,}2\text{ div}$).
  * Branchements & appareils : Sensibilité verticale $1\text{ V}\cdot\text{div}^{-1}$.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : Tension $u_S(t)$, échelle $1\text{ V}\cdot\text{div}^{-1}$.
  * Grandeur en abscisse (axe X) : Temps $t$ (sensibilité horizontale non précisée).
  * Allure : Signal haute fréquence modulé en amplitude, symétrique par rapport à l'axe horizontal médian ($0\text{ V}$).
  * Valeurs remarquables :
    - Valeur initiale ($t = 0$) : Sans objet.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période : Période de l'enveloppe égale à $4\text{ div}$.
    - Point d'équivalence ou extremum :
      * Amplitude maximale de l'enveloppe : $U_{S,\max} = 2{,}0\text{ div} \times 1\text{ V/div} = 2{,}0\text{ V}$.
      * Amplitude minimale de l'enveloppe : $U_{S,\min} = 1{,}0\text{ div} \times 1\text{ V/div} = 1{,}0\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * Figure 6 $\leftrightarrow u_S(t)$ (tension modulée en amplitude).
  * $m = \frac{U_{S,\max} - U_{S,\min}}{U_{S,\max} + U_{S,\min}} = \frac{2{,}0 - 1{,}0}{2{,}0 + 1{,}0} = \frac{1}{3} \approx 0{,}33 < 1$ (bonne modulation).
--------------------------------------------------------------------------------
