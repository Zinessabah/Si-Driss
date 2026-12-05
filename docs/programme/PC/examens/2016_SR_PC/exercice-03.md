---
document: 2016_SR_PC
branche: PC
categorie: examens
exercice: 3
titre: "EXERCICE III ( 5 points)"
pages: [4,5]
points: 5
source_pdf: 2016_SR_PC.pdf
---
EXERCICE III ( 5 points)
Les parties I et II sont indépendantes
On doit à M. Faraday (1791-1867 la découverte de l’induction électromagnétique. Par ce
phénomène, une bobine se comporte comme un conducteur ohmique en régime permanant, et
différemment en régime variable.
L’objectif de cet exercice est d’étudier dans un premier temps, l’établissement du courant dans un
dipôleRL	 , puis dans un deuxième temps la réception d’une onde modulée en amplitude.
Partie I: Etude du dipôle RL (3,5 pts)
On réalise le circuit électrique, schématisé sur la figure 1, qui comporte :
- Un générateur de tension de f.e.m.E 12V		 ;
- Une bobine d’inductanceL	 et de résistance négligeable ;
- Deux conducteurs ohmiques de résistanceR 40	 	 et r ;
- Un interrupteur K.
On ferme l’interrupteur K à l’instant t=0. Avec un système d’acquisition informatisé, on
enregistre les courbes	1	(C )	 et	2	(C )	 représentant les tensions des voiesA	 etB	 (voir figure2).
1. Identifier la courbe qui représente la tension	R	u (t)	 et celle qui représente	PN	u (t)	 .
2. Déterminer la valeur de	P	I	 ; l’intensité du courant électrique en régime permanent .
3. Vérifier que la valeur de la résistance r du conducteur ohmique est	r =8Ω	 .
4. Etablir l’équation différentielle régissant l’établissement du couranti(t)	 dans le circuit.
5. Trouver les expressions de A et de	 en fonction des paramètres du circuit pour que
l’expressiont
	- τ	i(t) = A.(1-e )	 soit solution de cette équation différentielle.
6. Déterminer la valeur de la constante du temps	 .
7. En déduire la valeur de l’inductance L de la bobine.
8. Trouver l’énergieE	 emmagasinée par la bobine à l’instant	t 2

	 .

7 5
الصفحة
7
االمتحان الوطني الموحد للبكالوريا	-	الدورة اال	ستدراكية	2016	-	الموضوع
-	مادة	:	الفيزياء والكيمياء	–	مسلك	ال	علوم الفيزيائية	–	المسالك الدولية	(	خيار فرنسية	)
RS28F
0,25
0,5
0,25
0,5
Partie II : Réception d’une onde modulée en amplitude (1,5 pts)
Pour recevoir une onde radio, modulée en amplitude de fréquence	0	f 594kHz		 , on utilise le
dispositif simplifié représenté par le schéma de la figure 3.
Parmi les réponses proposées préciser, sans aucune justification, la réponse juste :
1. La partie 1 du dispositif comporte une antenne et une bobine d’inductance	1	L 1 44mH	,		 et de
résistance négligeable qui est montée en parallèle avec un condensateur de capacité C variable.
1.1. La partie 1 sert à :
recevoir et sélectionner l’onde éliminer la composante continue
éliminer la porteuse moduler l’onde
1.2. Pour capter l’onde radio de la fréquence	0	f	 , la capacitéC	 doit être fixée sur la valeur :
499 pF	49 9pF	,
4 99pF	,	0 499pF	,
2. La partie 2 joue le rôle du détecteur d'enveloppe. La capacité du condensateur utilisé dans cette
partie est	2	C 50 nF		 .
2.1. La dimension du produit	2 2	R C	.	 est :
 	L	 	T1
T	 
  	I
2.2. La moyenne des fréquences des ondes sonores est 1 kHz. La valeur de la résistance	2	R	 qui
permet d’avoir une bonne démodulation de l’onde radio étudiée est:
20k	5k
35	10

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 1 et Figure 2 (Exercice III, Partie I - Étude du dipôle RL)] ---
- **Contexte de l'exercice** : Électricité - Établissement du courant dans un dipôle RL et étude des tensions.
- **Description du dispositif ou montage** :
  * Composants & notations : Générateur de f.e.m. $E = 12\,\text{V}$, résistor de résistance interne $r$, bobine d'inductance $L$ et de résistance négligeable, conducteur ohmique de résistance $R = 40\,\Omega$, interrupteur $K$.
  * Branchements & oscilloscope : Entrée A mesure $u_{PN}(t)$ (ou la tension totale aux bornes du dipôle/générateur selon les voies), Entrée B mesure $u_R(t)$ aux bornes du résistor de résistance $R$.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u$ en volts ($\text{V}$).
    - Échelle : 0, 2, 4, 6, 8, 10, 12 V. Chaque grand carreau vertical vaut $2\,\text{V}$.
  * Grandeur en abscisse (Axe horizontal X) : Le temps $t$, exprimé en millisecondes ($\text{ms}$).
    - Valeurs repères : 0, 3, 6, 9. Entre 0 et 3, il y a 3 grands carreaux (donc $1\,\text{ms}$ par division).
  * Allure de la courbe :
    - Courbe $C_1$ : Croissante (part de 12 V pour tendre vers 10 V, correspondant à $u_{PN}(t) = E - r\cdot i$).
    - Courbe $C_2$ : Croissante exponentielle (part de 0 V pour tendre vers une asymptote horizontale, correspondant à la tension aux bornes du résistor $u_R(t) = R\cdot i(t)$).
  * Valeurs remarquables & points clés :
    - Régime permanent (pour $t \to +\infty$) : 
      * Pour $C_2$ ($u_R$) : la tension se stabilise à $10\,\text{V}$. Donc $I_p = \frac{u_{R,\text{max}}}{R} = \frac{10}{40} = 0{,}25\,\text{A}$.
    - Constante de temps $\tau$ : Déterminée graphiquement soit par la méthode de l'intersection de la tangente à l'origine avec l'asymptote horizontale, soit par l'ordonnée $0{,}63 \times 10\,\text{V} = 6{,}3\,\text{V}$ sur la courbe $C_2$.

--- [FIGURE / SCHÉMA DÉCODÉ : Figure 3 (Exercice III, Partie II - Réception d'une onde modulée en amplitude)] ---
- **Contexte de l'exercice** : Ondes - Modulation et démodulation d'amplitude (Chaîne de réception radio).
- **Description du dispositif ou montage** : Schéma bloc simplifié d'un récepteur radio divisé en trois parties :
  * Partie 1 : Circuit accordé (antenne, bobine $L_1$ et condensateur variable $C$ en parallèle) -> Sélection de l'onde.
  * Partie 2 : Détecteur d'enveloppe (diode $D$, condensateur $C_2$, résistor $R_2$) -> Démodulation (élimination de la haute fréquence).
  * Partie 3 : Filtre passe-haut ou éliminateur de composante continue ($C_3, R_3$) -> Restitution du signal modulant (basse fréquence).
