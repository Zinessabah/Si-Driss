---
document: 2026_SR_SM
branche: SM
categorie: examens
exercice: 3
titre: "Exercice 3 : Electricité (5 points)"
pages: [6,7,8]
points: 5
source_pdf: 2026_SR_SM.pdf
---
Exercice 3 : Electricité (5 points)

Les parties 1 et 2 sont indépendantes.

Partie 1: Etude énergétique de la charge et de la décharge d'un condensateur.

Pour étudier la charge d'un condensateur et sa décharge dans un dipôle D, on réalise le montage expérimental de la figure 1 qui se compose de :

- un générateur idéal de courant électrique qui débite un courant d'intensité constante $ I = 200 \, \mathrm{mA} $;
- un conducteur ohmique de résistance $ R_{1} $;
- un condensateur de capacité C initialement déchargé;
- un dipôle D modélisé par un conducteur ohmique de résistance R qui ne fonctionne normalement que si la tension $ u_{D} $ entre ses bornes est telle que: $ u_{D} \geq U_{f} = 8,95 \mathrm{~V} $;
- un interrupteur K.

1- Charge du condensateur

A un instant pris comme origine des dates t = 0, on bascule l'interrupteur K en position 1.

L'étude expérimentale a permis d'obtenir la courbe de la figure 2 représentant l'évolution temporelle de l'énergie électrique $ E_e(t) $ emmagasinée dans le condensateur lors de sa charge.

[FIGURE NON TRANSCRITE : img-5.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-6.jpeg — consulter la page PDF]

Figure 1

Figure 2

1.1- Montrer que C = 0,5 F. (0.5pt)
1.2- Trouver la durée  $ \Delta t $  nécessaire pour que la tension entre les bornes du condensateur atteigne la valeur  $ U_{0} = 20 \, V $ . (0.5pt)
2- Décharge du condensateur

Lorsque la tension $u_C$ prend la valeur $U_0$, on bascule l'interrupteur K en position 2 à un instant pris comme nouvelle origine des dates $t = 0$.

La courbe de la figure 3 représente l'évolution au cours du temps de l'énergie électrique emmagasinée dans le condensateur lors de sa décharge.

[FIGURE NON TRANSCRITE : img-7.jpeg — consulter la page PDF]

Figure 3

2.1- Etablir l'équation différentielle vérifiée par la tension $u_C(t)$. (0.25pt)
2.2- Déduire que l'équation différentielle vérifiée par $E_e(t)$ l'énergie électrique emmagasinée dans le condensateur s'écrit: $\frac{dE_e}{dt} + \frac{2}{\tau}E_e = 0$. Avec $\tau$ la constante du temps du dipôle RC. (0.25pt)
2.3- La solution de cette équation différentielle s'écrit: $E_e(t) = A.e^{-\alpha t}$. Trouver l'expression de A et celle de $\alpha$ en fonction des paramètres du circuit et $U_0$. (0.5pt)
2.4- Calculer $E_e(\tau)$ l'énergie électrique emmagasinée dans le condensateur à l'instant $t = \tau$. En déduire la valeur de R. (0.5pt)
2.5- Trouver $\Delta t$ la durée du fonctionnement normal du dipôle D. (0.5pt)

Partie 2: Modulation d'amplitude et réception d'un signal modulé

Afin de réaliser la modulation d'amplitude, on utilise le circuit intégré multiplieur X. (Figure 4).

On applique à l'entrée:

- $E_1$ une tension sinusoidale porteuse : $u_1(t) = 6 \cos(2\pi.10^4.t)$;

- $E_2$ une tension $u_2(t) = s(t) + U_0$ avec $U_0$ la tension continue de décalage, et $s(t) = S_m \cos(2\pi.f.t)$ la tension modulante. ($f \ll 10^4$ Hz)

[FIGURE NON TRANSCRITE : img-8.jpeg — consulter la page PDF]

Figure 4

On obtient à la sortie $S$ du multiplieur la tension modulée en amplitude $u_S(t)$ telle que: $u_S(t) = K.u_1(t).u_2(t)$, K étant une constante positive qui caractérise le multiplieur.

1- L'amplitude du signal modulé peut s'écrire sous la forme : $u_{sm}(t) = \alpha.s(t) + \beta$. Déterminer l'expression de la constante $\alpha$ et celle de $\beta$. (0.5pt)
2- Pour vérifier la qualité de la modulation, on représente à l'aide d'un système d'acquisition approprié les variations de l'amplitude $u_{sm}(t)$ en fonction du signal modulant $s(t)$. (Figure 5)
2.1- Trouver la valeur de K et celle de $U_0$. (0.5pt)
2.2- Calculer $m$ le taux de modulation et conclure. (0.5pt)

[FIGURE NON TRANSCRITE : img-9.jpeg — consulter la page PDF]

Figure 5

3- Pour une bonne réception du signal modulé, on utilise un circuit bouchon (circuit sélectif) formé d'une bobine, d'inductance $L_0 = 60$ mH et de résistance négligeable, et de deux condensateurs, montés en série, de capacité respectives $C_0 = 10$ nF et $C_1$. Déterminer la valeur de $C_1$. (0.5pt)

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3, Partie 1 - Figure 1 (Montrage électrique)] ---
- **Contexte de l'exercice** : Électricité (Charge et décharge d'un condensateur à courant constant / dipôle RC)
- **Description du dispositif ou montage** :
  * Composants & notations : 
    - Générateur idéal de courant débitant un courant d'intensité constante $I = 200\text{ mA}$.
    - Conducteur ohmique de résistance $R_1$.
    - Condensateur de capacité $C$ (tension aux bornes : $u_C$).
    - Interrupteur $K$ à deux positions ($1$ et $2$).
    - Position 1 : Charge du condensateur par le générateur de courant.
    - Position 2 : Décharge du condensateur dans un dipôle $D$ (modélisé par un résistor de résistance $R$).
    - Tension aux bornes du dipôle $D$ : $u_D$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3, Partie 1 - Figure 2] ---
- **Contexte de l'exercice** : Électricité (Étude énergétique de la charge du condensateur)
- **Description du dispositif ou montage** :
  * Composants & notations : Évolution de l'énergie électrique $E_e$ en fonction du carré du temps $t^2$ ($\text{en s}^2$).
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Énergie électrique $E_e$ en $10^{-2}\text{ J}$.
    - Échelle : Le repère $2$ correspond à $2$ grands carreaux, $4$ à $4$ grands carreaux $\rightarrow$ 1 grand carreau vertical = $1 \times 10^{-2}\text{ J}$.
  * Grandeur en abscisse (Axe horizontal X) : Carré du temps $t^2$ en $\text{s}^2$.
    - Échelle : Les repères indiqués sont $0$, $0,5$, $1$. Entre $0$ et $0,5$, il y a $5$ carreaux $\rightarrow$ 1 carreau = $0,1\text{ s}^2$.
  * Allure de la courbe : Droite passant par l'origine, traduisant une relation linéaire entre $E_e$ et $t^2$.
  * Valeurs remarquables & points clés :
    - Calcul de la pente de la droite pour en déduire la capacité $C$ (sachant que $E_e = \frac{1}{2C} q^2 = \frac{1}{2C} (I \cdot t)^2 = \frac{I^2}{2C} t^2$).

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3, Partie 1 - Figure 3] ---
- **Contexte de l'exercice** : Électricité (Décharge du condensateur)
- **Description du dispositif ou montage** :
  * Composants & notations : Évolution temporelle de l'énergie électrique $E_e$ emmagasinée dans le condensateur lors de sa décharge.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Énergie électrique $E_e$ en Joules ($\text{J}$).
    - Valeurs repères : $40\text{ J}$ et $13,5\text{ J}$.
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$ en secondes ($\text{s}$).
    - Valeurs repères : $0$, $2$, $4$.
  * Allure de la courbe : Décroissance exponentielle.
  * Valeurs remarquables & points clés :
    - Valeur initiale à $t = 0$ : $E_e(0) = 40\text{ J}$.
    - À $t = 2\text{ s}$, la valeur lue est $E_e \approx 13,5\text{ J}$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3, Partie 2 - Figure 4] ---
- **Contexte de l'exercice** : Électricité (Modulation d'amplitude)
- **Description du dispositif ou montage** :
  * Composants & notations : Circuit intégré multiplieur $X$.
    - Entrée $E_1$ : reçoît la tension porteuse sinusoïdale $u_1(t) = 6 \cos(2\pi \cdot 10^4 \cdot t)$.
    - Entrée $E_2$ : reçoît la tension $u_2(t) = s(t) + U_0$ (somme de la tension modulante $s(t)$ et de la tension continue de décalage $U_0$).
    - Sortie $S$ : délivre la tension modulée en amplitude $u_s(t) = K \cdot u_1(t) \cdot u_2(t)$.

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3, Partie 2 - Figure 5] ---
- **Contexte de l'exercice** : Électricité (Vérification de la qualité de la modulation d'amplitude)
- **Description du dispositif ou montage** :
  * Composants & notations : Variations de l'amplitude $u_{sm}(t)$ du signal modulé en fonction du signal modulant $s(t)$.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Amplitude $u_{sm}$ en Volts ($\text{V}$).
    - Repères : $1$, $2$.
  * Grandeur en abscisse (Axe horizontal X) : Tension modulante $s(t)$ en Volts ($\text{V}$).
    - Repères : $-2$, $-1$, $0$, $1$, $2$.
  * Allure de la courbe : Droite affine d'équation $u_{sm} = \alpha \cdot s(t) + \beta$.
  * Valeurs remarquables & points clés :
    - À $s(t) = 0$, $u_{sm} = \beta = 2\text{ V}$ (ordonnée à l'origine).
    - Exploitation de la pente $\alpha = K \cdot U_0 \cdot U_m$ (ou équivalent) pour déterminer $K$ et $U_0$.
