---
document: 2025_SR_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 : Electricité (5 points)"
pages: [4,5]
points: 5
source_pdf: 2025_SR_PC.pdf
---
Exercice 3 : Electricité (5 points)

Les deux parties sont indépendantes

Le but de cet exercice est d'étudier :

- l'établissement et la rupture du courant électrique dans un circuit RL ;
- un circuit LC idéal ;
- la modulation d'amplitude.

Partie I : L'établissement et la rupture du courant dans un circuit RL

Le dispositif schématisé dans la figure 1 ci-contre comporte :

- Un générateur de force électromotrice E=10V et de résistance interne négligeable ;

- Une bobine d'inductance L et de résistance négligeable ;

- Deux conducteurs ohmiques l'un de résistance R=100 Ω et l'autre de résistance R₁=1kΩ ;

- Une diode supposée idéale de tension seuil  $ u_{s}=0 $ ;

- Un interrupteur K.

1- À la date t=0, on ferme K et par suite un courant électrique d'intensité i circule dans le circuit.

1-1- Montrer que l'équation différentielle vérifiée par la tension  $ u_{R} $  aux bornes du conducteur ohmique de résistance R s'écrit :  $ \frac{du_{R}}{dt} + \frac{R}{L}u_{R} = \frac{RE}{L} $ . (0,5pt)

1-2- On visualise à l'aide d'un dispositif adéquat l'évolution temporelle de la tension  $ u_{R} $ . On obtient ainsi la courbe de la figure 2. La droite (T) représente la tangente à la courbe au point d'abscisse t=0.

En exploitant la courbe de la figure 2, déterminer τ la constante du temps du circuit et I₀ l'intensité du courant en régime permanent. (0,75pt)

1-3- Vérifier que L=0,10H. (0,5pt)

1-4- Quand le régime permanent est atteint, calculer la tension  $ u_{M} $  aux bornes de la bobine et  $ E_{m} $  l'énergie qui y est emmagasinée. (0,75pt)

2- Le régime permanent étant établit. A un instant t=0 choisi comme nouvelle origine des dates, on ouvre l'interrupteur K.

Juste après l'ouverture de K (à l'instant t=0°):

2-1- déterminer l'intensité du courant traversant la bobine. (0,25pt)

2-2- vérifier que la tension aux bornes du conducteur ohmique de résistance  $ R_{1} $  est  $ u_{R1}=100V $ . (0,25pt)

[FIGURE NON TRANSCRITE : img-3.jpeg — consulter la page PDF]

[FIGURE NON TRANSCRITE : img-4.jpeg — consulter la page PDF]

الصفحة 5 6 RS28F الامتحان الوطني الموحد للبكالوريا - الدورة الاستدراكية 2025 - الموضوع - مادة: الفيزياء والكيمياء - شعبة العلوم التجريبية مسلك العلوم الفيزيائية (خيار فرنسية) Ω

2-3- déduire la valeur de $ u_{\mathrm{bo}} $ la tension aux bornes de la bobine. (0,25pt)
3- On forme un circuit oscillant LC considere ideal par la bobine precedente et un condensateur de capacite $C = 1\mu F$ totalement charge par le genérateur de f.e.m E.
3-1-Calculator $\mathbf{N}_0$ la fréquence propre de cet oscillateur. (0,25pt)
3-2-Déterminer $\mathbf{I}_{\mathrm{m}}$ l'intensité maximale du courant électrique circulant dans ce circuit. (0,25pt)

Partie II : Modulation d'amplitude

Le but de cette partie est d'étudier la technique de modulation d'amplitude afin de transmettre une onde sonore audible de fréquence f.

On réalise le montage de modulation d'amplitude schématisé sur la figure 3.

[FIGURE NON TRANSCRITE : img-5.jpeg — consulter la page PDF]

On applique respectivement aux entrées E₁ et E₂ du circuit multiplieur X:

- la tension u(t) = U₀ + Sₘ cos(2πft) constituée d'une composante

continue U₀ et de la tension S(t) = Sₘ cos(2πft)

correspondant à l'onde sonore qu'on désire transmettre.

- la tension porteuse p(t) = Pₘ.cos(2πFt) de fréquence F.

A la sortie du multiplieur, on visualise à l'aide d'un dispositif adéquat l'évolution temporelle de la tension de sortie uₛ(t) = k.u(t).p(t), avec k constante relative au multiplieur. On obtient alors le graphique de la figure 4.

[FIGURE NON TRANSCRITE : img-6.jpeg — consulter la page PDF]

On peut écrire la tension uₛ(t) sous la forme :

uₛ(t) = A.(1 + m.cos(2πft)).cos(2πFt), avec A et m des paramètres du circuit.

En s'aidant du graphique :

1-Déterminer la fréquence F de la porteuse et la fréquence f de l'onde sonore. (0,5pt)
2-Déterminer la valeur de A et celle de m. Conclure à propos de la qualité de la modulation. (0,75pt)

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Exercice 3 : Électricité - Partie I)] ---
- **Contexte de l'exercice** : Électricité — Établissement et rupture du courant dans un circuit $RL$ avec diode de protection.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Générateur idéal de tension de f.é.m. $E = 10\text{ V}$ dans la branche de gauche (intensité $i$ fléchée vers le haut).
    - Interrupteur $K$ sur la branche supérieure.
    - Conducteur ohmique de résistance $R = 100\,\Omega$ sur la branche inférieure (tension $u_R$ fléchée vers la gauche, en convention récepteur).
    - Bobine d'inductance $L$ et de résistance négligeable dans la branche verticale centrale (tension $u_b$ fléchée vers le haut).
    - Branche de droite en dérivation aux bornes de la bobine : diode idéale (orientée vers le haut) en série avec un conducteur ohmique de résistance $R_1 = 1\text{ k}\Omega$.
  * Branchements & appareils :
    - Lorsque $K$ est fermé : la diode est bloquée, la maille active est $(E, K, L, R)$.
    - À l'ouverture de $K$ ($t = 0^+$) : la diode devient passante et permet la continuité du courant dans la maille $(L, R_1, \text{diode})$.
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
  * À la fermeture de $K$ : $\frac{\mathrm{d}u_R}{\mathrm{d}t} + \frac{R}{L}u_R = \frac{RE}{L}$.
  * À l'ouverture de $K$ ($t = 0^+$) : $i(0^+) = I_0$ et $u_{R_1} = R_1 I_0 = -u_{b0}$.
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Exercice 3 : Électricité - Partie I, 1-2-)] ---
- **Contexte de l'exercice** : Électricité — Évolution temporelle de la tension $u_R(t)$ lors de l'établissement du courant dans le dipôle $RL$.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe $u_R(t)$ accompagnée de la droite `(T)` tangente à la courbe à $t = 0$.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_R$ en $\text{V}$ ; gradué $0 ; 2{,}5 ; 5$, échelle de $2{,}5\text{ V}$ par carreau.
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; gradué $0, 2, 4$, échelle de $2\text{ ms}$ par grande division (2 petits carreaux par grande division, soit $1\text{ ms}$ par petit carreau).
  * Allure : Exponentielle croissante partant de $(0 ; 0)$ et tendant asymptotiquement vers une tension constante.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ ms}$) : $u_R(0) = 0\text{ V}$.
    - Asymptote / régime permanent : $u_{R,\infty} = E = 10\text{ V}$ (4 carreaux verticaux).
    - Tangente à l'origine : La droite `(T)` part de $(0 ; 0)$ et coupe l'asymptote horizontale $u_R = 10\text{ V}$ à l'abscisse $t = \tau = 1\text{ ms}$ (1 petit carreau horizontal).
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : À $t = \tau = 1\text{ ms}$, $u_R(\tau) \approx 6{,}3\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * $\tau = \frac{L}{R} = 1\text{ ms} = 10^{-3}\text{ s} \implies L = R\tau = 100 \times 10^{-3} = 0{,}10\text{ H}$
  * $I_0 = \frac{u_{R,\infty}}{R} = \frac{10}{100} = 0{,}10\text{ A}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Exercice 3 : Électricité - Partie II)] ---
- **Contexte de l'exercice** : Électricité / Télécommunications — Modulation d'amplitude à l'aide d'un circuit multiplieur `X`.
- **Description du dispositif ou montage** :
  * Composants & notations : Circuit multiplieur représenté par un rectangle portant la lettre `X`, avec deux entrées $E_1$, $E_2$ et une sortie $S$.
  * Branchements & appareils :
    - Entrée $E_1$ : tension $u(t) = U_0 + S_m\cos(2\pi f t)$ (flèche vers le haut).
    - Entrée $E_2$ : tension porteuse $p(t) = P_m\cos(2\pi F t)$ (flèche vers le haut).
    - Sortie $S$ : tension modulée $u_S(t)$ (flèche vers le haut).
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
  * $u_S(t) = k \cdot u(t) \cdot p(t) = A\left(1 + m\cos(2\pi f t)\right)\cos(2\pi F t)$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 4 (Exercice 3 : Électricité - Partie II)] ---
- **Contexte de l'exercice** : Électricité / Télécommunications — Évolution temporelle de la tension modulée en amplitude $u_S(t)$.
- **Description du dispositif ou montage** :
  * Composants & notations : Signal haute fréquence modulé en amplitude tracé sur un quadrillage, avec une double flèche en haut indiquant `0,10` (ms) pour 2 petits carreaux horizontaux.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_S$ en $\text{V}$ ; gradué $-0{,}33 ; 0 ; 0{,}33$ (3 petits carreaux entre $0$ et $0{,}33\text{ V}$), soit une échelle de $0{,}11\text{ V}$ par petit carreau.
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; la double flèche `0,10` couvre $2$ petits carreaux, soit une échelle de $0{,}05\text{ ms}$ par petit carreau.
  * Allure : Onde porteuse sinusoïdale haute fréquence dont l'enveloppe varie sinusoïdalement à basse fréquence, symétrique par rapport à l'axe $0\text{ V}$.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ ms}$) : L'enveloppe supérieure est à son maximum.
    - Asymptote / régime permanent : Sans objet.
    - Tangente à l'origine : Sans objet.
    - Période / pseudo-période :
      * Période du signal modulant : $T_s = 10$ petits carreaux $= 10 \times 0{,}05\text{ ms} = 0{,}50\text{ ms}$.
      * Période de la porteuse : $2$ périodes de la porteuse tiennent dans `0,10 ms` (2 petits carreaux), soit $T_p = 0{,}05\text{ ms}$.
    - Point d'équivalence ou extremum :
      * Amplitude maximale de l'enveloppe : $U_{S,\max} = 5$ petits carreaux $= 0{,}55\text{ V}$.
      * Amplitude minimale de l'enveloppe : $U_{S,\min} = 3$ petits carreaux $= 0{,}33\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * $F = \frac{1}{T_p} = \frac{1}{0{,}05 \cdot 10^{-3}} = 20\text{ kHz}$ et $f = \frac{1}{T_s} = \frac{1}{0{,}50 \cdot 10^{-3}} = 2\text{ kHz}$
  * $A = \frac{U_{S,\max} + U_{S,\min}}{2} = \frac{0{,}55 + 0{,}33}{2} = 0{,}44\text{ V}$
  * $m = \frac{U_{S,\max} - U_{S,\min}}{U_{S,\max} + U_{S,\min}} = \frac{0{,}55 - 0{,}33}{0{,}55 + 0{,}33} = 0{,}25 < 1$ (bonne modulation)
--------------------------------------------------------------------------------
