---
document: 2015_SR_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 : (04,5 points)"
pages: [4,5]
points: 4.5
source_pdf: 2015_SR_PC.pdf
---
Exercice 3 : (04,5 points)
Les résistors, les condensateurs et les bobines, sont parmi les composants essentiels
entrant dans la composition de plusieurs appareils électroniques qu’on utilise dans
notre vie quotidienne.
Le but de cet exercice est de déterminer les deux grandeurs caractérisant une bobine,
et à l’étude d’un circuit électrique oscillant librement, pour déterminer la capacité
d’un condensateur.
1- Réponse d’un dipôle RL à un échelon de tension ascendant :
Le circuit de la figure 1 est constitué de :
 Un générateur idéal de tension de f.é.m. E ;
 Une bobine d’inductance L et de résistance interne r ;
 Un résistor de résistance R = 90 Ω ;
 Un interrupteur K.
On ferme l’interrupteur à l’instant t = 0. Le suivi de
l’évolution des tensions uR aux bornes du résistor et la
tension UPN aux bornes du générateur, permet de tracer
les courbes uR(t) et UPN(t) de la figure 2 ci-dessous. Figure 1
1-1- Recopier sur la copie, le schéma du circuit de la figure 1, et représenter dessus la
tension uR en convention récepteur.
1-2- Par exploitation du document de la figure 2, déterminer :
a- La force électromotrice E du générateur.
b- La valeur de la constante de temps τ.
c- La résistance r de la bobine.
1-3- Vérifier que la valeur du coefficient d’inductance de la bobine est : L = 0,2 H.

5
0,5
0,5
0,5
0,5
0,5
Figure 2
2- Oscillations libres dans un circuit RLC série :
Pour obtenir des oscillations
électriques libres, on remplace, le
générateur, dans le circuit précédent
(Figure 1), par un condensateur de
capacité C initialement chargé.
Le suivi de l’évolution de la tension
uC aux bornes du condensateur en
fonction du temps, à l’aide d’un
matériel informatique convenable,
permet d’obtenir la courbe de la
figure 3. Figure 3
2-1- Représenter le schéma du dispositif expérimental, et montrer dessus, le
branchement du système d’acquisition permettant de suivre uC(t).
2-2- Etablir l’équation différentielle vérifiée par la tension uC(t).
2-3- Calculer la valeur de la capacité du condensateur, sachant que la valeur de la
pseudo période est égale à celle de la péride propre de l’oscillateur.
2-4- Déterminer la valeur E1 de l’énergie du circuit à l’instant t = 36 ms.
2-5- Justifier, du point de vue énergétique, le régime oscillatoire représenté sur la
figure 3.

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 (Exercice 3 - 1. Dipôle RL)] ---
- **Contexte de l'exercice** : Électricité — Réponse d'un dipôle $RL$ à un échelon de tension ascendant.
- **Description du dispositif ou montage** :
  * Composants & notations :
    - Générateur idéal de tension de f.é.m. $E$ entre les bornes $P$ (en haut) et $N$ (en bas), avec la flèche $E$ orientée vers le haut.
    - Interrupteur $K$ placé sur la branche supérieure.
    - Bobine d'inductance $L$ et de résistance interne $r$ sur la branche verticale de droite.
    - Résistor de résistance $R$ en série sous la bobine sur la branche verticale de droite.
  * Branchements & appareils :
    - Circuit série à une seule maille : $P \to K \to (L, r) \to R \to N$.
    - Sens positif du courant $i$ fléché vers le haut à la sortie du pôle positif $P$ du générateur (courant circulant dans le sens horaire).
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
  * Loi d'additivité des tensions : $u_b + u_R = U_{PN} = E$, soit $L\frac{\mathrm{d}i}{\mathrm{d}t} + (R + r)i = E$.
  * En convention récepteur, $u_R$ est fléchée vers le haut (opposée au sens de $i$ qui descend dans la branche de droite).
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 2 (Exercice 3 - 1.)] ---
- **Contexte de l'exercice** : Électricité — Réponse d'un dipôle $RL$ à un échelon de tension ascendant.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbes d'évolution temporelle de la tension $U_{PN}(t)$ aux bornes du générateur et de la tension $u_R(t)$ aux bornes du résistor, avec la tangente à l'origine de $u_R(t)$ tracée.
  * Branchements & appareils : Sans objet.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $U_{PN}, u_R$ en $\text{V}$ ; gradué $1, 5$, échelle de $1\text{ V}$ par grande division (5 petits carreaux par grande division, soit $0{,}2\text{ V}$ par petit carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; gradué $0, 2, 10$, échelle de $2\text{ ms}$ par grande division (5 petits carreaux par grande division, soit $0{,}4\text{ ms}$ par petit carreau).
  * Allure :
    - $U_{PN}(t)$ : droite horizontale constante.
    - $u_R(t)$ : exponentielle croissante tendant asymptotiquement vers une valeur constante.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0$) : $U_{PN}(0) = 10\text{ V}$ ; $u_R(0) = 0\text{ V}$.
    - Asymptote / régime permanent : $U_{PN} = E = 10\text{ V}$ (10 grands carreaux) ; $u_{R,\infty} = 9\text{ V}$ (9 grands carreaux).
    - Tangente à l'origine : La tangente à la courbe $u_R(t)$ en $t = 0$ passe par $(0 ; 0)$ et coupe l'asymptote horizontale $u_R = 9\text{ V}$ à l'abscisse $t = \tau = 2\text{ ms}$ (1 grand carreau horizontal).
    - Période / pseudo-période : Sans objet.
    - Point d'équivalence ou extremum : À $t = \tau = 2\text{ ms}$, $u_R(\tau) \approx 5{,}7\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * $E = 10\text{ V}$
  * $u_{R,\infty} = R \cdot I_p = \frac{R \cdot E}{R + r} = 9\text{ V}$
  * $\tau = \frac{L}{R + r} = 2\text{ ms} = 2 \cdot 10^{-3}\text{ s}$
--------------------------------------------------------------------------------

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Exercice 3 - 2.)] ---
- **Contexte de l'exercice** : Électricité — Oscillations libres amorties dans un circuit $RLC$ série.
- **Description du dispositif ou montage** :
  * Composants & notations : Courbe d'évolution temporelle de la tension $u_C(t)$ aux bornes du condensateur.
  * Branchements & appareils : Circuit série constitué du condensateur $C$ initialement chargé, du résistor $R$ et de la bobine $(L, r)$, suivi par acquisition informatique.
- **Analyse détaillée du graphe / de la courbe / du tableau** :
  * Grandeur en ordonnée (axe Y) : $u_C$ en $\text{V}$ ; gradué $-6, -3, 0, 3, 6, 9$, échelle de $3\text{ V}$ par division (carreau).
  * Grandeur en abscisse (axe X) : $t$ en $\text{ms}$ ; gradué $0, 9, 18, 36$, échelle de $9\text{ ms}$ par division (carreau).
  * Allure : Sinusoïde amortie (régime pseudopériodique) dont l'amplitude décroît exponentiellement au cours du temps.
  * Valeurs remarquables :
    - Valeur initiale ($t = 0\text{ ms}$) : $u_C(0) = 9\text{ V}$ (3 carreaux au-dessus de 0).
    - Asymptote / régime permanent : $u_C \to 0$ quand $t \to +\infty$.
    - Tangente à l'origine : Horizontale à $t = 0$.
    - Période / pseudo-période : $T = 18\text{ ms}$ (2 carreaux horizontaux entre deux maxima consécutifs : $0\text{ ms}$, $18\text{ ms}$, $36\text{ ms}$, $54\text{ ms}$, $72\text{ ms}$).
    - Point d'équivalence ou extremum :
      * Maximum à $t = 0\text{ ms}$ : $u_C = 9\text{ V}$.
      * Minimum à $t = 9\text{ ms}$ : $u_C \approx -7{,}5\text{ V}$.
      * Maximum à $t = 18\text{ ms}$ : $u_C = 6\text{ V}$.
      * Minimum à $t = 27\text{ ms}$ : $u_C \approx -5{,}2\text{ V}$.
      * Maximum à $t = 36\text{ ms}$ : $u_C = 4{,}5\text{ V}$ (1,5 carreau au-dessus de 0).
      * Maximum à $t = 54\text{ ms}$ : $u_C = 3\text{ V}$.
- **Formules et équations exploitables déduites de la figure** :
  * $T \approx T_0 = 2\pi\sqrt{LC} = 18\text{ ms} = 18 \cdot 10^{-3}\text{ s}$
  * À $t = 36\text{ ms}$ (extremum de $u_C$), $i = 0$ donc $\mathcal{E}_1 = \frac{1}{2} C u_C^2(36\text{ ms})$ avec $u_C(36\text{ ms}) = 4{,}5\text{ V}$.
--------------------------------------------------------------------------------
