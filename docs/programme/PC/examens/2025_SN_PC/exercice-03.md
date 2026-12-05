---
document: 2025_SN_PC
branche: PC
categorie: examens
exercice: 3
titre: "EXERCICE 3 : Electricité(5 points)"
pages: [4,5]
points: 5
source_pdf: 2025_SN_PC.pdf
---
EXERCICE 3 : Electricité(5 points)

Les composantes électroniques telle que les diodes, les bobines, les condensateurs se trouvent dans différents circuits électriques et électroniques de plusieurs appareils électriques qui sont utilisés dans le domaine industriel, de communication, de numérisation...

[FIGURE NON TRANSCRITE : img-1.jpeg — consulter la page PDF]

On se propose dans cet exercice d'étudier :

- la charge d'un condensateur et sa décharge dans un dipôle RL;
- la sélection et la démodulation d'une onde modulée en amplitude.

Le montage électrique représenté par le schéma de la figure 1 comporte un circuit de charge d'un condensateur et un autre de sa décharge.

1- Charge d'un condensateur par une source de courant

On veut déterminer la capacité C₀ d'un condensateur, initialement déchargé, en utilisant le montage présenté sur la figure 1. Le générateur de courant G débite un courant électrique d'intensité constante I₀=1μA.

[FIGURE NON TRANSCRITE : img-2.jpeg — consulter la page PDF]

A un instant choisi comme origine des dates (t₀=0), on met l'interrupteur K en position (1). Un système d'acquisition informatisé adéquat permet d'obtenir la courbe d'évolution temporelle de la tension u_c(t) aux bornes du condensateur lors de sa charge (figure 2).

1-1- Exprimer la tension u_c(t) en fonction de I₀, C₀ et t. (0,5pt)

1-2- Vérifier que C₀=1μF. (0,5pt)

2- Décharge d'un condensateur dans un dipôle RL

Lorsque la tension entre les bornes du condensateur prend la valeur u_c = U₀=10 V, on bascule l'interrupteur K en position (2) à un instant pris comme nouvelle origine des dates (t₀=0). Un système d'acquisition informatisé adéquat permet d'obtenir la courbe représentant la tension u_c(t) (figure 3).

2-1- Établir l'équation différentielle vérifiée par u_c(t). (0,5pt)

2-2- En exploitant la courbe de la figure 3, déterminer :
2-2-1- la valeur de la pseudopériode des oscillations. (0,5pt)
2-2-2- le signe de l'intensité du courant i

entre l'instant t_A et l'instant t_B. (0,5pt)

[FIGURE NON TRANSCRITE : img-3.jpeg — consulter la page PDF]

2-3- Montrer que : $$\frac{\mathrm{d}E_T}{\mathrm{d}t} = -r_i r^2$$,

avec E_T l'énergie totale du circuit à un instant t. (0,5pt)

2-4- Calculer |E_th| l'énergie dissipée par effet joule dans le circuit entre les instant t=0 et t=t_A. (0,5pt)

3- Sélection et démodulation d'une onde modulée en amplitude

Figure 3

On utilise une chaine électronique simplifiée représentée sur la figure 4 pour sélectionner et démoduler

une onde électromagnétique modulée en amplitude.

[FIGURE NON TRANSCRITE : img-4.jpeg — consulter la page PDF]

Dans cette chaine on utilise une diode D considérée idéale, la bobine (b) (supposée aussi idéale) et le condensateur de capacité C_0 précédemment utilisé.

Figure 4

3-1- Quel est le role de l' étage 2 ? (0,25pt)
3-2-Trouver la valeur $C_1$ à laquelle il faut ajuster la capacité C pour capter le signal modulé de fréquence $f_{\mathrm{p}} = 162\mathrm{kHz}$ sachant que $\mathrm{L} = 2\mathrm{mH}$ (on prend $\pi^2 = 10$). (0,75pt)
3-3-La fréquence du signal modulant est $ f_{s} = 5\mathrm{kHz} $. Si on ajuste R à la valeur $ R_0 = 1,5\mathrm{k}\Omega $, aura-t-on une démodulation de bonne qualité? Justifier. (0,5pt)

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Exercice 3 : Électricité)] ---
- **Contexte de l'exercice** : Électricité — Charge d'un condensateur par un générateur de courant et décharge oscillante dans un dipôle $RL$.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Générateur idéal de courant `G` (cercle traversé par un trait vertical) en série avec un conducteur ohmique `R` dans la branche de gauche.
    - Interrupteur `K` à double position `(1)` et `(2)` en haut de la branche centrale.
    - Condensateur de capacité `C_0` dans la branche centrale (entre `K` et le nœud `M`), tension `u_C` fléchée vers le haut et courant `i` fléché vers le bas.
    - Bobine `(b)` d'inductance `L` et de résistance interne `r` dans la branche de droite (entre le nœud `N` relié à `(2)` et le nœud `M`).
  * Branchements & appareils :
    - Position `(1)` : charge de `C_0` à courant constant $I_0 = 1\ \mu\text{A}$.
    - Position `(2)` : décharge oscillante de `C_0` dans la bobine `(b)`.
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
  * En position `(1)` : $u_C(t) = \frac{I_0}{C_0} t$.
  * En position `(2)` : $L C_0 \frac{\mathrm{d}^2 u_C}{\mathrm{d}t^2} + r C_0 \frac{\mathrm{d}u_C}{\mathrm{d}t} + u_C = 0$ avec $i(t) = C_0 \frac{\mathrm{d}u_C}{\mathrm{d}t}$ (en convention récepteur pour le sens de $i$ indiqué ? Attention : si $i$ sort de l'armature inférieure vers `M`, alors $i = C_0 \frac{\mathrm{d}u_C}{\mathrm{d}t}$).
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Exercice 3 - 1. Charge d'un condensateur)] ---
- **Contexte de l'exercice** : Électricité — Évolution temporelle de la tension $u_C(t)$ lors de la charge d'un condensateur à courant constant $I_0 = 1\ \mu\text{A}$.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $u_C(t)$ obtenue par acquisition informatisée.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_C$ en $\text{V}$ ; gradué $0, 2, 4$, échelle de $2\text{ V}$ par grande division (2 petits carreaux par grande division, soit $1\text{ V}$ par petit carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{s}$ ; gradué $0, 2, 4$, échelle de $2\text{ s}$ par grande division (2 petits carreaux par grande division, soit $1\text{ s}$ par petit carreau).
  * Allure : Droite linéaire croissante passant par l'origine $(0 ; 0)$.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ s}$) : $u_C(0) = 0\text{ V}$.
    - Points exacts sur la droite : $(2\text{ s} ; 2\text{ V})$, $(4\text{ s} ; 4\text{ V})$, $(6\text{ s} ; 6\text{ V})$, $(8\text{ s} ; 8\text{ V})$.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Confondue avec la droite.
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : Sans objet.
- **Formules et équations exploitables déduites de la figure** :
  * Coefficient directeur : $k = \frac{\Delta u_C}{\Delta t} = 1\text{ V}\cdot\text{s}^{-1}$
  * $C_0 = \frac{I_0}{k} = \frac{1 \cdot 10^{-6}}{1} = 10^{-6}\text{ F} = 1\ \mu\text{F}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Exercice 3 - 2. Décharge dans un dipôle RL)] ---
- **Contexte de l'exercice** : Électricité — Oscillations libres amorties dans un circuit $RLC$ série.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $u_C(t)$ avec deux instants repérés $t_A$ et $t_B$, et une double flèche horizontale en haut indiquant la durée $7 \cdot 10^{-5}\text{ s}$ entre $t_A$ et $t_B$.
  * Branchements & appareils : Acquisition informatisée.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_C$ en $\text{V}$ ; gradué $-4, 0, 4, 7$, échelle de $1\text{ V}$ par petit carreau.
  * Grandeur en abscisse (axe X) : $t$ (unité en secondes donnée par la double flèche `7.10^{-5} s` correspondant à 7 petits carreaux), soit une échelle de $10^{-5}\text{ s}$ par petit carreau.
  * Allure : Sinusoïde amortie (régime pseudopériodique).
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ s}$) : $u_C(0) = U_0 = 10\text{ V}$ (3 petits carreaux au-dessus de $7\text{ V}$).
    - Asymptote / régime permanent : $u_C \to 0$ quand $t \to +\infty$.
    - Tangente à l'origine : Horizontale à $t = 0$.
    - Période / pseudo-période : $T = 4 \times (t_B - t_A) = 4 \times 7 \cdot 10^{-5}\text{ s} = 2{,}8 \cdot 10^{-4}\text{ s}$ (28 petits carreaux).
    - Point d'équivalence ou extremum :
      * Instant $t_A = 14 \cdot 10^{-5}\text{ s}$ (premier minimum négatif) : $u_C(t_A) = -7\text{ V}$ (3 petits carreaux sous $-4\text{ V}$).
      * Instant $t_B = 21 \cdot 10^{-5}\text{ s}$ (passage par $0$ en croissant) : $u_C(t_B) = 0\text{ V}$.
      * Deuxième maximum à $t = 28 \cdot 10^{-5}\text{ s}$ : $u_C = +5\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * Pseudo-période : $T = 2{,}8 \cdot 10^{-4}\text{ s}$
  * Entre $t_A$ et $t_B$, $u_C(t)$ est croissante ($\frac{\mathrm{d}u_C}{\mathrm{d}t} > 0$), d'où le signe de $i(t) = C_0\frac{\mathrm{d}u_C}{\mathrm{d}t} > 0$.
  * Énergie dissipée par effet Joule entre $t = 0$ et $t = t_A$ (deux extrema où $i = 0$) :
    $$|E_{\text{th}}| = \frac{1}{2} C_0 \left(U_0^2 - u_C^2(t_A)\right) = \frac{1}{2} \times 10^{-6} \times (10^2 - (-7)^2) = 2{,}55 \cdot 10^{-5}\text{ J}$$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 (Exercice 3 - 3. Réception AM)] ---
- **Contexte de l'exercice** : Électricité / Télécommunications — Sélection et démodulation d'une onde modulée en amplitude.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - `Étage 1` : Antenne reliée au circuit d'accord parallèle composé de la bobine `(b)` d'inductance $L$ et d'un condensateur variable $C$, relié à la masse.
    - Bloc `Amplification` intermédiaire.
    - `Étage 2` : Diode idéale `D` en série (passante vers le nœud `B`), suivie du résistor `R` et du condensateur `C_0` en parallèle entre `B`, `N` et la masse `M`, puis du condensateur `C_2` en série et du résistor `R_2` en parallèle avec la masse `M`.
    - Bloc `Amplification` final suivi du haut-parleur `HP`.
  * Branchements & appareils : Chaîne complète de réception AM référencée à la masse commune `M`.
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
  * Sélection (Étage 1) : $f_p = \frac{1}{2\pi\sqrt{L C_1}} \implies C_1 = \frac{1}{4\pi^2 L f_p^2}$.
  * Démodulation (Étage 2 : détecteur d'enveloppe + élimination de la composante continue) : bonne détection si $T_p \ll R_0 C_0 < T_s$ avec $T_p = \frac{1}{f_p}$ et $T_s = \frac{1}{f_s}$.
--------------------------------------------------------------------------------
