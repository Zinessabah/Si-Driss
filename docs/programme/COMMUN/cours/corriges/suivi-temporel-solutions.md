---
title: "Corrigé détaillé — Suivi temporel d'une transformation chimique"
document_type: "solutions"
linked_statements_file: "suivi-temporel-rag.md"
language: fr
subject: "Chimie — Cinétique chimique, suivi temporel (titrage, conductimétrie, pression), vitesse volumique et temps de demi-réaction"
source: "Suivi Temporel d'une réaction chimique.pdf"
---

# Corrigé détaillé : Suivi temporel d'une transformation chimique

Ce document contient les **solutions détaillées** des exercices figurant dans le fichier **`suivi-temporel-rag.md`**. Chaque corrigé est indexé par un identifiant unique (`ST-EX-01` à `ST-EX-03`) et relié à la section correspondante de l'énoncé pour faciliter l'appariement dans un système **RAG**.

## Table d'indexation (Énoncés $\leftrightarrow$ Solutions)

| ID Exercice | Section dans `suivi-temporel-rag.md` | Thème principal |
| :--- | :--- | :--- |
| `ST-EX-01` | `III. Suivi temporel par titrage : Oxydation des ions iodure par l'eau oxygénée` | Titrage, trempe chimique, tableau $x(t)$, $v(0)$ et $t_{1/2}$ |
| `ST-EX-02` | `IV. Suivi temporel par conductimétrie : Hydrolyse du 2-bromo-2-méthylpropane` | Conductance $G(t)$, $v(t) = \frac{x_{\max}}{V_S G_{\max}}\frac{dG}{dt}$, $t_{1/2}$ |
| `ST-EX-03` | `V. Suivi temporel par mesure de pression : Action de l'acide sulfurique sur le zinc` | Gaz parfaits, $\Delta P(t)$, $x(t)$ et $t_{1/2}$ |

---

## Solution — Suivi temporel par titrage [ID: ST-EX-01]

- **Référence énoncé :** `suivi-temporel-rag.md` $\rightarrow$ `## III. Suivi temporel par titrage : Oxydation des ions iodure par l'eau oxygénée [ID: ST-EX-01]`
- **ID :** `ST-EX-01`
- **Mots-clés :** titrage, trempe chimique, eau oxygénée, $\text{H}_2\text{O}_2$, thiosulfate, $\text{S}_2\text{O}_3^{2-}$, diiode, $\text{I}_2$, vitesse volumique, $t_{1/2}$
- **Données rappelées :** $V_1 = 50\ \text{mL}$, $C_1 = 5{,}4 \times 10^{-2}\ \text{mol}\cdot\text{L}^{-1}$, $V_2 = 50\ \text{mL}$, $C_2 = 0{,}1\ \text{mol}\cdot\text{L}^{-1}$, $V_{\text{total}} = 100\ \text{mL}$, $V_{\text{bécher}} = 10\ \text{mL}$, $C = 0{,}1\ \text{mol}\cdot\text{L}^{-1}$.

### 1. Rôle de l'eau glacée
L'ajout d'eau glacée réalise une **trempe chimique** : il abaisse la température et dilue le milieu réactionnel (deux facteurs cinétiques), ce qui bloque quasiment l'évolution de la réaction lente entre $\text{H}_2\text{O}_2$ et $\text{I}^-$ pendant la durée du titrage.

### 2. Tableau d'avancement de la réaction de titrage
Soit $x_{\text{eq}}$ l'avancement à l'équivalence dans un bécher de $10\ \text{mL}$ :

| État | Avancement | $2\text{S}_2\text{O}_{3(aq)}^{2-}$ | $+$ | $\text{I}_{2(aq)}$ | $\longrightarrow$ | $2\text{I}^-_{(aq)}$ | $+$ | $\text{S}_4\text{O}_{6(aq)}^{2-}$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Initial** | $0$ | $C \cdot V_{\text{eq}}$ | | $n(\text{I}_2)$ | | Excès | | $0$ |
| **Équivalence** | $x_{\text{eq}}$ | $C \cdot V_{\text{eq}} - 2x_{\text{eq}} = 0$ | | $n(\text{I}_2) - x_{\text{eq}} = 0$ | | Excès | | $x_{\text{eq}}$ |

### 3. Quantité de matière $n(\text{I}_2)$ dans chaque bécher à l'équivalence
À l'équivalence, les réactifs sont introduits dans les proportions stœchiométriques :

$$x_{\text{eq}} = \frac{C \cdot V_{\text{eq}}}{2} = n(\text{I}_2) \implies n(\text{I}_2) = \frac{C \cdot V_{\text{eq}}}{2}$$

### 4. Quantité de matière totale $n_{\text{tot}}(\text{I}_2)$ dans le mélange
Le mélange total de volume $V_{\text{total}} = V_1 + V_2 = 100\ \text{mL}$ est réparti en $10$ béchers identiques de $10\ \text{mL}$ chacun :

$$n_{\text{tot}}(\text{I}_2) = 10 \times n(\text{I}_2) = 10 \times \frac{C \cdot V_{\text{eq}}}{2} = 5\,C\,V_{\text{eq}}$$

### 5. Tableau d'avancement de la réaction étudiée et complétion du tableau
- **5.1.** Quantités initiales dans le mélange total ($V_{\text{total}} = 100\ \text{mL}$) :
  - $n_i(\text{H}_2\text{O}_2) = C_1 \cdot V_1 = 5{,}4 \times 10^{-2} \times 50 \times 10^{-3} = 2{,}70 \times 10^{-3}\ \text{mol} = 2{,}70\ \text{mmol}$
  - $n_i(\text{I}^-) = C_2 \cdot V_2 = 0{,}1 \times 50 \times 10^{-3} = 5{,}00 \times 10^{-3}\ \text{mol} = 5{,}00\ \text{mmol}$

| État | Avancement | $\text{H}_2\text{O}_{2(aq)}$ | $+$ | $2\text{H}_3\text{O}^+_{(aq)}$ | $+$ | $2\text{I}^-_{(aq)}$ | $\longrightarrow$ | $\text{I}_{2(aq)}$ | $+$ | $4\text{H}_2\text{O}_{(l)}$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Initial** | $0$ | $n_i(\text{H}_2\text{O}_2)$ | | Excès | | $n_i(\text{I}^-)$ | | $0$ | | Excès |
| **Intermédiaire** | $x$ | $n_i(\text{H}_2\text{O}_2) - x$ | | Excès | | $n_i(\text{I}^-) - 2x$ | | $x$ | | Excès |
| **Final** | $x_f$ | $n_i(\text{H}_2\text{O}_2) - x_f$ | | Excès | | $n_i(\text{I}^-) - 2x_f$ | | $x_f$ | | Excès |

- **5.2.** D'après le tableau d'avancement, à chaque instant $t$ :

$$x(t) = n_{\text{tot}}(\text{I}_2) = 5\,C\,V_{\text{eq}}$$

- **5.3.** Avec $C = 0{,}1\ \text{mol}\cdot\text{L}^{-1}$ et $V_{\text{eq}}$ en $\text{mL}$, on obtient $x(\text{mmol}) = 5 \times 0{,}1 \times V_{\text{eq}}(\text{mL}) = 0{,}5\,V_{\text{eq}}(\text{mL})$ :

| $t\ (\text{min})$ | $0$ | $2$ | $6$ | $10$ | $15$ | $20$ | $30$ | $40$ | $50$ | $60$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| $V_{\text{eq}}\ (\text{mL})$ | $0$ | $1{,}2$ | $2{,}7$ | $3{,}7$ | $4{,}4$ | $4{,}8$ | $5{,}2$ | $5{,}3$ | $5{,}4$ | $5{,}4$ |
| $x\ (\text{mmol})$ | $0$ | $0{,}60$ | $1{,}35$ | $1{,}85$ | $2{,}20$ | $2{,}40$ | $2{,}60$ | $2{,}65$ | $2{,}70$ | $2{,}70$ |

### 6. Évolution et calcul de la vitesse volumique initiale
- **6.1.** La pente de la tangente à la courbe $x = f(t)$ diminue au cours du temps jusqu'à s'annuler : la **vitesse volumique diminue** au cours du temps (car les concentrations des réactifs diminuent).
- **6.2.** À $t = 0$, la tangente passe par $(0\ \text{min},\ 0\ \text{mmol})$ et $(10\ \text{min},\ 2{,}9\ \text{mmol})$, avec $V_{\text{total}} = 0{,}10\ \text{L}$ :

$$v(0) = \frac{1}{V_{\text{total}}} \left(\frac{dx}{dt}\right)_{t=0} \approx \frac{1}{0{,}10} \times \frac{2{,}9 - 0}{10 - 0} = 2{,}9\ \text{mmol}\cdot\text{L}^{-1}\cdot\text{min}^{-1} = 2{,}9 \times 10^{-3}\ \text{mol}\cdot\text{L}^{-1}\cdot\text{min}^{-1}$$

### 7. Avancement maximal et temps de demi-réaction
- **7.1.** Calcul théorique : $\dfrac{n_i(\text{I}^-)}{2} = 2{,}50\ \text{mmol} < n_i(\text{H}_2\text{O}_2) = 2{,}70\ \text{mmol}$, ce qui donnerait théoriquement $x_{\max} = 2{,}50\ \text{mmol}$ ($\text{I}^-$ limitant). Toutefois, la courbe expérimentale atteint un palier à $x_f = 2{,}70\ \text{mmol}$ (correspondant à la consommation totale de $\text{H}_2\text{O}_2$, avec $\text{I}^-$ légèrement en excès dans l'expérience).
- **7.2.** En prenant le palier expérimental $x_f = 2{,}70\ \text{mmol}$ : $x(t_{1/2}) = \dfrac{2{,}70}{2} = 1{,}35\ \text{mmol}$, ce qui correspond exactement au point mesuré à **$t_{1/2} = 6\ \text{min}$** (avec $x_{\max} = 2{,}50\ \text{mmol}$, $x(t_{1/2}) = 1{,}25\ \text{mmol}$ donnerait $t_{1/2} \approx 5{,}5\ \text{min}$).

---

## Solution — Suivi temporel par conductimétrie [ID: ST-EX-02]

- **Référence énoncé :** `suivi-temporel-rag.md` $\rightarrow$ `## IV. Suivi temporel par conductimétrie : Hydrolyse du 2-bromo-2-méthylpropane [ID: ST-EX-02]`
- **ID :** `ST-EX-02`
- **Mots-clés :** conductimétrie, conductance, $G(t)$, 2-bromo-2-méthylpropane, $\text{RBr}$, vitesse volumique, $t_{1/2}$
- **Données rappelées :** $V_1 = 99\ \text{mL}$, $V_2 = 1\ \text{mL}$ ($V_S = 100\ \text{mL} = 0{,}1\ \text{L}$), $d = 0{,}87$, $M(\text{RBr}) = 137\ \text{g}\cdot\text{mol}^{-1}$, $\rho_{\text{eau}} = 1\ \text{g}\cdot\text{mL}^{-1}$, $K = 10^{-2}\ \text{m}$.

### 1. Quantité de matière initiale $n_0(\text{RBr})$
$$\rho(\text{RBr}) = d \cdot \rho_{\text{eau}} = 0{,}87 \times 1 = 0{,}87\ \text{g}\cdot\text{mL}^{-1}$$
$$m(\text{RBr}) = \rho(\text{RBr}) \cdot V_2 = 0{,}87 \times 1 = 0{,}87\ \text{g}$$
$$n_0(\text{RBr}) = \frac{m(\text{RBr})}{M(\text{RBr})} = \frac{0{,}87}{137} \approx 6{,}35 \times 10^{-3}\ \text{mol} = 6{,}35\ \text{mmol}$$

### 2. Avancement maximal $x_{\max}$
$\text{RBr}$ étant le réactif limitant et son coefficient stœchiométrique étant égal à $1$ :

$$x_{\max} = n_0(\text{RBr}) = 6{,}35\ \text{mmol} = 6{,}35 \times 10^{-3}\ \text{mol}$$

### 3. Valeur maximale de la conductance $G_{\max}$
Par lecture graphique sur le palier final de la courbe $G = f(t)$ :

$$G_{\max} = 640\ \text{mS}$$

### 4. Expression de la conductance $G(t)$
D'après le bilan de la réaction, à l'instant $t$, $n(\text{H}_3\text{O}^+) = n(\text{Br}^-) = x(t)$, d'où $[\text{H}_3\text{O}^+] = [\text{Br}^-] = \dfrac{x(t)}{V_S}$. La conductance s'écrit :

$$G(t) = K \cdot \sigma(t) = K \left(\lambda_{\text{H}_3\text{O}^+} [\text{H}_3\text{O}^+] + \lambda_{\text{Br}^-} [\text{Br}^-]\right) = \frac{K \left(\lambda_{\text{H}_3\text{O}^+} + \lambda_{\text{Br}^-}\right)}{V_S} \cdot x(t)$$

### 5. Relation entre $x(t)$ et $G(t)$
À l'état final (réaction totale, $x_f = x_{\max}$), la conductance maximale vaut :

$$G_{\max} = \frac{K \left(\lambda_{\text{H}_3\text{O}^+} + \lambda_{\text{Br}^-}\right)}{V_S} \cdot x_{\max}$$

En effectuant le rapport $\dfrac{G(t)}{G_{\max}}$, on obtient :

$$\frac{G(t)}{G_{\max}} = \frac{x(t)}{x_{\max}} \implies x(t) = x_{\max} \cdot \frac{G(t)}{G_{\max}}$$

### 6. Expression de la vitesse volumique en fonction de $\dfrac{dG(t)}{dt}$
$$v(t) = \frac{1}{V_S} \cdot \frac{dx}{dt} = \frac{x_{\max}}{V_S \cdot G_{\max}} \cdot \frac{dG(t)}{dt}$$

Application numérique avec $x_{\max} = 6{,}35\ \text{mmol}$, $V_S = 0{,}1\ \text{L}$ et $G_{\max} = 640\ \text{mS}$ :

$$\frac{x_{\max}}{V_S \cdot G_{\max}} = \frac{6{,}35}{0{,}1 \times 640} = 0{,}0992 \approx 9{,}9 \times 10^{-2}$$

D'où :

$$v(t) = 9{,}9 \times 10^{-2} \cdot \frac{dG(t)}{dt} \quad (\text{en } \text{mmol}\cdot\text{L}^{-1}\cdot\text{min}^{-1})$$

### 7. Vitesses volumiques à $t_0 = 0\ \text{min}$ et $t_1 = 40\ \text{min}$
- **À $t_0 = 0\ \text{min}$** (tangente passant par $(0,\ 0)$ et $(20\ \text{min},\ 650\ \text{mS})$) :

$$v(0) = 9{,}9 \times 10^{-2} \times \frac{650 - 0}{20 - 0} \approx 3{,}22\ \text{mmol}\cdot\text{L}^{-1}\cdot\text{min}^{-1}$$

- **À $t_1 = 40\ \text{min}$** (tangente passant par $(0,\ 375\ \text{mS})$ et $(60\ \text{min},\ 645\ \text{mS})$) :

$$v(40) = 9{,}9 \times 10^{-2} \times \frac{645 - 375}{60 - 0} = 9{,}9 \times 10^{-2} \times 4{,}5 \approx 0{,}45\ \text{mmol}\cdot\text{L}^{-1}\cdot\text{min}^{-1}$$

### 8. Temps de demi-réaction $t_{1/2}$
À $t = t_{1/2}$, $G(t_{1/2}) = \dfrac{G_{\max}}{2} = \dfrac{640}{2} = 320\ \text{mS}$. Par lecture graphique :

$$t_{1/2} \approx 15\ \text{min}$$

### 9. Raison de la variation de la vitesse volumique
La vitesse volumique diminue au cours du temps car la **concentration du réactif $\text{RBr}$ diminue** au fur et à mesure de sa consommation (la concentration des réactifs est un facteur cinétique).

---

## Solution — Suivi temporel par mesure de pression [ID: ST-EX-03]

- **Référence énoncé :** `suivi-temporel-rag.md` $\rightarrow$ `## V. Suivi temporel par mesure de pression : Action de l'acide sulfurique sur le zinc [ID: ST-EX-03]`
- **ID :** `ST-EX-03`
- **Mots-clés :** pression, gaz parfaits, zinc, $\text{Zn}$, dihydrogène, $\text{H}_2$, $\Delta P$, temps de demi-réaction
- **Données rappelées :** $V = 1\ \text{L}$, $m = 0{,}6\ \text{g}$, $M(\text{Zn}) = 65{,}4\ \text{g}\cdot\text{mol}^{-1}$, $V_a = 75\ \text{mL}$, $[\text{H}_3\text{O}^+] = 0{,}4\ \text{mol}\cdot\text{L}^{-1}$, $T = 25\,^\circ\text{C}$.

### 1. Quantités de matière initiales
- $n_i(\text{Zn}) = \dfrac{m}{M(\text{Zn})} = \dfrac{0{,}6}{65{,}4} \approx 9{,}17 \times 10^{-3}\ \text{mol} = 9{,}17\ \text{mmol}$
- $n_i(\text{H}_3\text{O}^+) = [\text{H}_3\text{O}^+] \cdot V_a = 0{,}4 \times 75 \times 10^{-3} = 3{,}00 \times 10^{-2}\ \text{mol} = 30{,}0\ \text{mmol}$

### 2. Tableau d'avancement et avancement maximal

| État | Avancement | $\text{Zn}_{(s)}$ | $+$ | $2\text{H}_3\text{O}^+_{(aq)}$ | $\longrightarrow$ | $\text{Zn}^{2+}_{(aq)}$ | $+$ | $\text{H}_{2(g)}$ | $+$ | $2\text{H}_2\text{O}_{(l)}$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Initial** | $0$ | $n_i(\text{Zn})$ | | $n_i(\text{H}_3\text{O}^+)$ | | $0$ | | $0$ | | Excès |
| **Intermédiaire** | $x$ | $n_i(\text{Zn}) - x$ | | $n_i(\text{H}_3\text{O}^+) - 2x$ | | $x$ | | $x$ | | Excès |
| **Final** | $x_{\max}$ | $n_i(\text{Zn}) - x_{\max}$ | | $n_i(\text{H}_3\text{O}^+) - 2x_{\max}$ | | $x_{\max}$ | | $x_{\max}$ | | Excès |

Comparaison des réactifs :
- Si $\text{Zn}$ est limitant : $x_{\max,1} = n_i(\text{Zn}) = 9{,}17\ \text{mmol}$.
- Si $\text{H}_3\text{O}^+$ est limitant : $x_{\max,2} = \dfrac{n_i(\text{H}_3\text{O}^+)}{2} = \dfrac{30{,}0}{2} = 15{,}0\ \text{mmol}$.

Comme $x_{\max,1} < x_{\max,2}$, le **zinc $\text{Zn}$ est le réactif limitant** et :

$$x_{\max} = 9{,}17\ \text{mmol} = 9{,}17 \times 10^{-3}\ \text{mol}$$

### 3. Expression de la pression $P(t)$
À l'instant $t$, la quantité totale de gaz dans le ballon (de volume gazeux assimilé à $V$) est la somme de l'air initial ($n_{\text{air}}$) et du dihydrogène formé ($n(\text{H}_2) = x(t)$) :

$$P(t) \cdot V = \left(n_{\text{air}} + x(t)\right) R \cdot T \implies P(t) = \frac{n_{\text{air}} R \cdot T}{V} + x(t) \cdot \frac{R \cdot T}{V}$$

À $t = 0$, $x(0) = 0$, donc $P(0) = P_{\text{atm}} = \dfrac{n_{\text{air}} R \cdot T}{V}$. On obtient ainsi :

$$P(t) = P_{\text{atm}} + x(t) \cdot \frac{R \cdot T}{V}$$

### 4. Expression de la pression maximale $P_{\max}$
À la fin de la réaction ($x = x_{\max}$) :

$$P_{\max} = P_{\text{atm}} + x_{\max} \cdot \frac{R \cdot T}{V}$$

### 5. Relation entre $x(t)$ et $\Delta P$
On a $\Delta P = P(t) - P_{\text{atm}} = x(t) \cdot \dfrac{R \cdot T}{V}$ et $\Delta P_{\max} = P_{\max} - P_{\text{atm}} = x_{\max} \cdot \dfrac{R \cdot T}{V}$. En divisant membre à membre :

$$\frac{\Delta P}{\Delta P_{\max}} = \frac{x(t)}{x_{\max}} \implies x(t) = x_{\max} \cdot \frac{\Delta P}{\Delta P_{\max}}$$

### 6. Temps de demi-réaction $t_{1/2}$
À $t = t_{1/2}$, $x(t_{1/2}) = \dfrac{x_{\max}}{2}$, soit $\Delta P(t_{1/2}) = \dfrac{\Delta P_{\max}}{2} = \dfrac{740}{2} = 370\ \text{hPa}$. Par lecture graphique sur la courbe $\Delta P = f(t)$ :

$$t_{1/2} \approx 41\ \text{min}$$
