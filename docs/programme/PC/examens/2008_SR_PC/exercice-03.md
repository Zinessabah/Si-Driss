---
document: 2008_SR_PC
branche: PC
categorie: examens
exercice: 3
titre: "Exercice 3 : Electricité - Principe du lancement d'une étincelle dans le moteur d'une voiture"
pages: [4,5,6]
source_pdf: 2008_SR_PC.pdf
---
Exercice 3 : Electricité - Principe du lancement d'une étincelle dans le moteur d'une voiture

Le système de lancement d'une étincelle dans un moteur de voiture est basé sur deux circuits électriques. Un circuit primaire constitué d'une bobine d'inductance L et de résistance interne r, alimentée par la batterie de la voiture et un circuit secondaire constitué d'une autre bobine et une bougie d'allumage. L'ouverture du circuit primaire provoque l'apparition d'une étincelle aux bornes de la bougie d'allumage ce qui engendre l'inflammation du mélange air-benzène. Cette étincelle apparaît lorsque la valeur absolue de la tension aux bornes de la bougie est supérieure à U=10000V.

On peut modéliser le système de lancement d'une étincelle dans un moteur de voiture par le schéma (figure 1) :

![Figure 1 : Circuit primaire et secondaire]
circuit primaire          circuit secondaire
E (source) --- K --- (b) || --- U --- bougie

Traduction : A. EL AAMRANI

**Partie 1 : Etablissement du courant électrique dans le circuit primaire :**

On modélise le circuit primaire selon le montage représenté dans la figure 2 :

• G : La batterie de la voiture, considérée comme un générateur idéal de tension E = 12 V.
• (b) : Bobine d'inductance L et de résistance interne r = 1,5 $\Omega$.
• D : Un conducteur ohmique équivalent aux autres constituants du circuit de résistance R = 4,5 $\Omega$.
• K : Interrupteur du courant.

![Figure 2 : Schéma du circuit primaire]
G (+) --- (b) --- D --- K --- G (-)

1. On ferme l'interrupteur du courant à l'instant t=0, dès lors, un courant i(t) traverse le circuit électrique.

1.1. Recopier le schéma de la (figure 2) en représentant les tensions en convention récepteur. (0,5pts)

1.2. Montrer que l'équation différentielle vérifiée par l'intensité du courant i(t) s'écrit sous la forme
$$ \frac{di}{dt} + \frac{i}{\tau} = A $$
en précisant les expressions des constantes A et $\tau$. (1pt)

1.3. Montrer par analyse dimensionnelle que $\tau$ est homogène à un temps. (0,5pts)

1.4. La courbe de la figure 3 montre les variations de l'intensité du courant en fonction du temps.

1.4.1. Déterminer graphiquement la constante du temps $\tau$ et l'intensité du courant $I_0$ en régime permanent. (0,5pts)

1.4.2. En déduire l'inductance L de la bobine (b). (0,5pts)

![Figure 3 : Graphique i(A) en fonction de t($\mu$s)]
i(A)
4,5
4
3,5
3
2,5
2
1,5
1
0,5
0   10   20   30   40   50   t($\mu$s)

Traduction : A. EL AAMRANI

**Partie 2 : Interruption du courant dans le circuit primaire**

2. On ouvre le circuit primaire à une date choisie pour origine des dates (t=0). L'intensité du courant i(t) diminue et une étincelle se produit aux bornes de la bougie d'allumage dans le circuit secondaire.

2.1. Laquelle de ces deux expressions de i(t) est celle qui correspond à ce cas. Justifier. (0,5pts)
$$ i(t) = B.e^{-\frac{t}{\tau}} \quad ; \quad i(t) = B(1 - e^{-\frac{t}{\tau}}) \text{ avec B une constante.} $$

2.2. Les deux courbes (A) et (B) de la figure 4 représentent des allures de l'évolution de l'intensité du courant en fonction du temps pour deux bobines A et B de même résistance r et d'inductances différentes. Sachant que la tension U dans le circuit secondaire est directement proportionnelle à $|\frac{di}{dt}|$ et que l'allumage de la bougie se fait d'une manière efficace plus la tension U est élevée. Préciser la bobine avec laquelle la bougie s'allume mieux. (1pt)

![Figure 4 : Graphique i en fonction de t]
i
(A)
(B)
0   t

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Texte Exercice 3 page 6] ---
- **Contexte de l'exercice** : Exercice 3, Mécanique, Satellite Zarkae Al Yamama.
- **Description du dispositif ou montage** : Texte descriptif encadré. Pas de schéma visuel associé sur cette page, mais description d'un satellite en orbite circulaire.
- **Analyse détaillée du graphe / courbe / tableau** : Données textuelles : hauteur h, date de placement (10/12/2001), fréquence (14 tours/jour). Hypothèses : trajectoire circulaire, référentiel géocentrique, Terre symétrique sphérique, dimensions du satellite négligeables.
