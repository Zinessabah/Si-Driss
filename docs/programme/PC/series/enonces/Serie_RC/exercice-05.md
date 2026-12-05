---
document: Serie_RC
branche: PC
categorie: series
exercice: 5
titre: "La minuterie est utilisée pour contrôler la consommation d’énergie dans les immeubles. C’e"
pages: [2,3,4]
source_pdf: Serie_RC.pdf
---
Exercice 5 :
La minuterie est utilisée pour contrôler la consommation d’énergie dans les immeubles. C’est un appareil
qui permet d’éteindre automatiquement les lampes des escaliers et couloirs après une durée
préalablement ajustable.
On vise à étudier le principe de fonctionnement d’une minuterie.
La figure 1, représente une partie d’un circuit simplifié d’une minuterie, constitué de :
• Un générateur idéal de tension, de force électromotrice E.
• Un interrupteur K.

3
D. Zinessabah
• Un conducteur ohmique de résistance R.
• Un condensateur de capacité C.
• Un bouton poussoir P qui joue le rôle d'un interrupteur. (Il est fermé seulement quand on
appuie dessus).
• Un composant électronique qui permet l'allumage de la lampe L tant que la tension uC aux
bornes du condensateur est inférieure ou égale à une tension limite US.
On admet que l’intensité du courant électrique à l’entrée du composant électronique reste nulle à
tout instant.
1. Étude du circuit RC :
A l'instant initial (t = 0 s), le condensateur est déchargé. On ferme l'interrupteur K, le bouton poussoir
P est relâché (Figure 1), le condensateur se charge progressivement à l’aide du générateur. On
visualise l’évolution de la tension uC(t) aux bornes du condensateur à l’aide d’une interface
informatique convenable.
1-1- Montrer que la tension uC vérifie l'équation différentielle : 𝑢𝐶 + 𝑑𝑢𝐶
𝑑𝑡 = 𝐸.
1-2- Déterminer les expressions de A et τ, pour que l’équation horaire : 𝐴(1 − 𝑒−𝑡
𝜏 ) soit solution
de l’équation différentielle précédente.
1-3- À l'aide d'une analyse dimensionnelle, montrer que τ est homogène à un temps.
1-4- La figure 2, représente les variations de uC(t). Déterminer graphiquement les valeurs de A et
τ, et déduire la valeur de la résistance R, sachant que la capacité du condensateur est :
C=220μF.
Figure 2
2. Détermination de la durée de fonctionnement de la minuterie:
La durée nécessaire pour qu’un habitant d’un l’immeuble arrive à la porte de sa
maison est Δt = 80 s.
2-1- Soit tS la date à laquelle la tension uC atteint la valeur limite US , exprimer tS en fonction de E,
τ et US.
2-2- Sachant que US = 15V, montrer que la lampe L s’éteint avant que l’habitant de l’immeuble
n’arrive chez soi.
2-3- Déterminer la valeur limite RS de la résistance du conducteur ohmique qui permettra à
l’habitant d’arriver chez soi avant que la lampe s’éteigne. (On considère que les valeurs de C,
E et US reste inchangées).

4
D. Zinessabah

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 5 - Schéma de la minuterie et Graphe uc(t)] ---
- **Contexte de l'exercice** : Électricité (Dipôle RC - Application pratique : Minuterie d'immeuble)
- **Description du dispositif ou montage** :
  * Composants & notations : Générateur $E$, interrupteur K, résistance $R$, bouton poussoir P, condensateur $C$, composant électronique de seuil $U_S$, et lampe L.
  * Branchements & oscilloscope : Circuit RC connecté à un dispositif logique commandant l'allumage d'une lampe.
- **Analyse détaillée du graphe / de la courbe (si applicable) [Figure 2]** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_C$, en Volts ($\text{V}$). Échelle : 5 V par division (graduations de 0 à 30 V par pas de 5).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$, en secondes ($\text{s}$). Échelle : 20 secondes par division (graduations de 0 à 180 s).
  * Allure de la courbe : Exponentielle croissante (charge du condensateur).
  * Valeurs remarquables & points clés :
    - Valeur initiale à t=0 : $u_C(0) = 0\,\text{V}$
    - Asymptote / Valeur finale en régime permanent : $E = 25\,\text{V}$ (la courbe se stabilise à 25 V).
    - Tangente à l'origine : Tracée en pointillé, elle coupe l'asymptote $E = 25\,\text{V}$ à l'abscisse $t = \tau \approx 40\,\text{s}$.
    - Tension seuil limite : $U_S = 15\,\text{V}$ (permettant de déterminer graphiquement le temps $t_S$).
- **Formules et équations exploitables déduites de la figure** :
  * $u_C(t) = A \cdot (1 - e^{-\frac{t}{\tau}})$ avec $A = E = 25\,\text{V}$
  * Constante de temps graphique : $\tau \approx 40\,\text{s}$
  * Valeur de la résistance $R$ déduite : $\tau = R \cdot C \implies R = \frac{\tau}{C} = \frac{40}{220 \times 10^{-6}} \approx 1,82 \times 10^5\,\Omega$.
