---
title: "Corrigé détaillé — Série 2 : Suivi temporel d'une transformation chimique"
document_type: "solutions"
linked_statements_file: "serie2-suivi-temporel-rag.md"
language: fr
subject: "Chimie — Cinétique chimique, suivi temporel (courbe x(t), conductimétrie, dosage/spectrophotométrie, mesure de volume de gaz)"
source: "série2_suivi temporel.pdf"
---

# Corrigé détaillé : Série 2 — Suivi temporel d'une transformation chimique

Ce document contient les **solutions détaillées** des quatre exercices figurant dans le fichier **`serie2-suivi-temporel-rag.md`**. Chaque corrigé est indexé par un identifiant unique (`S2-EX-01` à `S2-EX-04`) et relié à la section correspondante de l'énoncé pour faciliter l'appariement dans un système **RAG**.

## Table d'indexation (Énoncés $\leftrightarrow$ Solutions)

| ID Exercice | Section dans `serie2-suivi-temporel-rag.md` | Thème principal |
| :--- | :--- | :--- |
| `S2-EX-01` | `Exercice 1 : Oxydation des ions iodure par les ions peroxodisulfate [ID: S2-EX-01]` | Équation redox, réactif limitant, $x_f$, $t_{1/2}$, composition finale |
| `S2-EX-02` | `Exercice 2 : Hydrolyse du 2-chloro-2-méthylpropane par conductimétrie [ID: S2-EX-02]` | Conductivité $\sigma(t)$, vitesse volumique, $t_{1/2}$ |
| `S2-EX-03` | `Exercice 3 : Action du diiode sur le zinc [ID: S2-EX-03]` | Courbe $[\text{I}_2] = f(t)$, vitesse initiale $v(0)$, $[\text{I}_2]_{1/2}$ |
| `S2-EX-04` | `Exercice 4 : Attaque du carbonate de calcium par l'acide chlorhydrique [ID: S2-EX-04]` | Volume de $\text{CO}_2$, gaz parfaits, $v(0)$, $t_{1/2}$, $[\text{Ca}^{2+}]_f$ |

---

## Solution — Exercice 1 : Oxydation des ions iodure par les ions peroxodisulfate [ID: S2-EX-01]

- **Référence énoncé :** `serie2-suivi-temporel-rag.md` $\rightarrow$ `## Exercice 1 : Oxydation des ions iodure par les ions peroxodisulfate [ID: S2-EX-01]`
- **ID :** `S2-EX-01`
- **Mots-clés :** peroxodisulfate, $\text{S}_2\text{O}_8^{2-}$, iodure, $\text{I}^-$, diiode, $\text{I}_2$, réactif limitant, $t_{1/2}$
- **Données rappelées :** $V_1 = 40\ \text{mL}$, $C_1 = 0{,}5\ \text{mol}\cdot\text{L}^{-1}$, $V_2 = 10\ \text{mL}$, $C_2 = 0{,}05\ \text{mol}\cdot\text{L}^{-1}$.

### 1. Équation chimique de la réaction
- Demi-équation d'oxydation : $2\text{I}^-_{(aq)} \rightleftharpoons \text{I}_{2(aq)} + 2e^-$
- Demi-équation de réduction : $\text{S}_2\text{O}_{8(aq)}^{2-} + 2e^- \rightleftharpoons 2\text{SO}_{4(aq)}^{2-}$
- **Équation bilan** :

$$\text{S}_2\text{O}_{8(aq)}^{2-} + 2\text{I}^-_{(aq)} \longrightarrow 2\text{SO}_{4(aq)}^{2-} + \text{I}_{2(aq)}$$

### 2. Quantités de matière initiales des réactifs
- $n_i(\text{S}_2\text{O}_8^{2-}) = C_2 \cdot V_2 = 0{,}05 \times 10 \times 10^{-3} = 5{,}0 \times 10^{-4}\ \text{mol} = 0{,}50\ \text{mmol}$
- $n_i(\text{I}^-) = C_1 \cdot V_1 = 0{,}5 \times 40 \times 10^{-3} = 2{,}0 \times 10^{-2}\ \text{mol} = 20{,}0\ \text{mmol}$

### 3. Tableau descriptif d'évolution du système

| État | Avancement | $\text{S}_2\text{O}_{8(aq)}^{2-}$ | $+$ | $2\text{I}^-_{(aq)}$ | $\longrightarrow$ | $2\text{SO}_{4(aq)}^{2-}$ | $+$ | $\text{I}_{2(aq)}$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Initial** | $0$ | $5{,}0 \times 10^{-4}$ | | $2{,}0 \times 10^{-2}$ | | $0$ | | $0$ |
| **Intermédiaire** | $x$ | $5{,}0 \times 10^{-4} - x$ | | $2{,}0 \times 10^{-2} - 2x$ | | $2x$ | | $x$ |
| **Final (totale)** | $x_{\max}$ | $5{,}0 \times 10^{-4} - x_{\max}$ | | $2{,}0 \times 10^{-2} - 2x_{\max}$ | | $2x_{\max}$ | | $x_{\max}$ |

*(Quantités exprimées en $\text{mol}$.)*

### 4. Exploitation de la courbe $x = f(t)$
- **4.1.** Lecture graphique :
  - L'asymptote horizontale donne l'avancement final : **$x_f = 5{,}0 \times 10^{-4}\ \text{mol}$** ($0{,}50\ \text{mmol}$).
  - Pour $x(t_{1/2}) = \dfrac{x_f}{2} = 2{,}5 \times 10^{-4}\ \text{mol}$, on lit sur le graphe : **$t_{1/2} = 6\ \text{min}$**.
- **4.2.** Réactif limitant et composition finale :
  - Comme $n_f(\text{S}_2\text{O}_8^{2-}) = 5{,}0 \times 10^{-4} - 5{,}0 \times 10^{-4} = 0$, l'ion peroxodisulfate **$\text{S}_2\text{O}_8^{2-}$ est le réactif limitant** (et $x_{\max} = x_f = 5{,}0 \times 10^{-4}\ \text{mol}$).
  - **Composition à l'état final** :
    - $n_f(\text{S}_2\text{O}_8^{2-}) = 0\ \text{mol}$
    - $n_f(\text{I}^-) = 2{,}0 \times 10^{-2} - 2(5{,}0 \times 10^{-4}) = 1{,}9 \times 10^{-2}\ \text{mol} = 19{,}0\ \text{mmol}$
    - $n_f(\text{I}_2) = x_f = 5{,}0 \times 10^{-4}\ \text{mol} = 0{,}50\ \text{mmol}$
    - $n_f(\text{SO}_4^{2-}) = 2x_f = 1{,}0 \times 10^{-3}\ \text{mol} = 1{,}00\ \text{mmol}$
    - Ion spectateur : $n_f(\text{K}^+) = C_1 V_1 + 2 C_2 V_2 = 2{,}0 \times 10^{-2} + 1{,}0 \times 10^{-3} = 2{,}1 \times 10^{-2}\ \text{mol}$.

---

## Solution — Exercice 2 : Hydrolyse du 2-chloro-2-méthylpropane par conductimétrie [ID: S2-EX-02]

- **Référence énoncé :** `serie2-suivi-temporel-rag.md` $\rightarrow$ `## Exercice 2 : Hydrolyse du 2-chloro-2-méthylpropane par conductimétrie [ID: S2-EX-02]`
- **ID :** `S2-EX-02`
- **Mots-clés :** conductimétrie, conductivité, $\sigma(t)$, 2-chloro-2-méthylpropane, $\text{C}_4\text{H}_9\text{Cl}$, vitesse volumique, $t_{1/2}$
- **Données rappelées :** $n_0 = 0{,}1\ \text{mol}$, volume $V_S$, $\sigma_F = 4{,}2\ \text{S}\cdot\text{m}^{-1}$.

### 1. Entités chimiques influençant la conductivité
Les entités chargées (ions) présentes dans le milieu réactionnel sont les ions oxonium **$\text{H}_3\text{O}^+_{(aq)}$** et les ions chlorure **$\text{Cl}^-_{(aq)}$**.

### 2. Tableau d'avancement et avancement maximal

| État | Avancement | $\text{C}_4\text{H}_9\text{Cl}_{(l)}$ | $+$ | $2\text{H}_2\text{O}_{(l)}$ | $\longrightarrow$ | $\text{C}_4\text{H}_9\text{OH}_{(l)}$ | $+$ | $\text{H}_3\text{O}^+_{(aq)}$ | $+$ | $\text{Cl}^-_{(aq)}$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Initial** | $0$ | $0{,}1$ | | Excès | | $0$ | | $0$ | | $0$ |
| **Intermédiaire** | $x$ | $0{,}1 - x$ | | Excès | | $x$ | | $x$ | | $x$ |
| **Final** | $x_{\max}$ | $0{,}1 - x_{\max} = 0$ | | Excès | | $x_{\max}$ | | $x_{\max}$ | | $x_{\max}$ |

L'eau étant en excès, $\text{C}_4\text{H}_9\text{Cl}$ est le réactif limitant, donc :

$$x_{\max} = n_0 = 0{,}1\ \text{mol}$$

### 3. Expression de la conductivité $\sigma$
D'après la loi de Kohlrausch et l'égalité $[\text{H}_3\text{O}^+] = [\text{Cl}^-] = \dfrac{x(t)}{V_S}$ :

$$\sigma(t) = \lambda_{\text{H}_3\text{O}^+} [\text{H}_3\text{O}^+] + \lambda_{\text{Cl}^-} [\text{Cl}^-] = \left(\lambda_{\text{H}_3\text{O}^+} + \lambda_{\text{Cl}^-}\right) [\text{H}_3\text{O}^+]$$

### 4. Conductivité finale $\sigma_F$
À la fin de la réaction ($x = x_{\max}$), $[\text{H}_3\text{O}^+]_F = \dfrac{x_{\max}}{V_S}$, d'où :

$$\sigma_F = \left(\lambda_{\text{H}_3\text{O}^+} + \lambda_{\text{Cl}^-}\right) \frac{x_{\max}}{V_S}$$

### 5. Relation entre $\sigma(t)$ et $x(t)$
Comme $\sigma(t) = \left(\lambda_{\text{H}_3\text{O}^+} + \lambda_{\text{Cl}^-}\right) \dfrac{x(t)}{V_S}$, en divisant par $\sigma_F$ :

$$\frac{\sigma(t)}{\sigma_F} = \frac{x(t)}{x_{\max}} \implies \sigma(t) = \sigma_F \cdot \frac{x(t)}{x_{\max}}$$

### 6. Conductivité à $t = 13\ \text{s}$
Par lecture graphique sur la courbe $\sigma = f(t)$ à $t = 13\ \text{s}$ :

$$\sigma(13\ \text{s}) \approx 4{,}0\ \text{S}\cdot\text{m}^{-1}$$

### 7. Temps de demi-réaction $t_{1/2}$
- **Définition** : durée au bout de laquelle l'avancement atteint la moitié de sa valeur finale ($x(t_{1/2}) = \dfrac{x_f}{2} = \dfrac{x_{\max}}{2}$).
- **Calcul** : $\sigma(t_{1/2}) = \dfrac{\sigma_F}{2} = \dfrac{4{,}2}{2} = 2{,}1\ \text{S}\cdot\text{m}^{-1}$. Par lecture graphique :

$$t_{1/2} \approx 3{,}3\ \text{s}$$

### 8. Expression de la vitesse volumique
La vitesse volumique est définie par $v(t) = \dfrac{1}{V_S} \dfrac{dx}{dt}$. Or $x(t) = \dfrac{x_{\max}}{\sigma_F}\,\sigma(t)$, donc en dérivant par rapport au temps :

$$v(t) = \frac{1}{V_S} \cdot \frac{d}{dt}\left(\frac{x_{\max}}{\sigma_F}\,\sigma(t)\right) = \frac{x_{\max}}{V_S \cdot \sigma_F} \cdot \frac{d\sigma(t)}{dt}$$

### 9. Variation de la vitesse et cause
La pente de la tangente $\dfrac{d\sigma(t)}{dt}$ diminue au cours du temps jusqu'à s'annuler : **la vitesse volumique diminue au cours du temps**, car la concentration du réactif ($\text{C}_4\text{H}_9\text{Cl}$) diminue au fil de sa consommation.

---

## Solution — Exercice 3 : Action du diiode sur le zinc [ID: S2-EX-03]

- **Référence énoncé :** `serie2-suivi-temporel-rag.md` $\rightarrow$ `## Exercice 3 : Action du diiode sur le zinc [ID: S2-EX-03]`
- **ID :** `S2-EX-03`
- **Mots-clés :** diiode, $\text{I}_2$, zinc, $\text{Zn}$, concentration molaire, vitesse volumique, $t_{1/2}$
- **Données rappelées :** $m = 327\ \text{mg} = 0{,}327\ \text{g}$, $M(\text{Zn}) = 65{,}4\ \text{g}\cdot\text{mol}^{-1}$, $V_0 = 100\ \text{mL} = 0{,}10\ \text{L}$, $C_0 = 2 \times 10^{-2}\ \text{mol}\cdot\text{L}^{-1}$.

### 1. Demi-équations et équation bilan
- Demi-équation de réduction : $\text{I}_{2(aq)} + 2e^- \rightleftharpoons 2\text{I}^-_{(aq)}$
- Demi-équation d'oxydation : $\text{Zn}_{(s)} \rightleftharpoons \text{Zn}^{2+}_{(aq)} + 2e^-$
- **Équation bilan** :

$$\text{I}_{2(aq)} + \text{Zn}_{(s)} \longrightarrow 2\text{I}^-_{(aq)} + \text{Zn}^{2+}_{(aq)}$$

### 2. Tableau d'avancement et avancement maximal
Quantités de matière initiales :
- $n_i(\text{Zn}) = \dfrac{m}{M(\text{Zn})} = \dfrac{0{,}327}{65{,}4} = 5{,}00 \times 10^{-3}\ \text{mol} = 5{,}00\ \text{mmol}$
- $n_i(\text{I}_2) = C_0 \cdot V_0 = 2 \times 10^{-2} \times 0{,}10 = 2{,}00 \times 10^{-3}\ \text{mol} = 2{,}00\ \text{mmol}$

| État | Avancement | $\text{I}_{2(aq)}$ | $+$ | $\text{Zn}_{(s)}$ | $\longrightarrow$ | $2\text{I}^-_{(aq)}$ | $+$ | $\text{Zn}^{2+}_{(aq)}$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Initial** | $0$ | $C_0 V_0$ | | $n_i(\text{Zn})$ | | $0$ | | $0$ |
| **Intermédiaire** | $x$ | $C_0 V_0 - x$ | | $n_i(\text{Zn}) - x$ | | $2x$ | | $x$ |
| **Final** | $x_{\max}$ | $C_0 V_0 - x_{\max}$ | | $n_i(\text{Zn}) - x_{\max}$ | | $2x_{\max}$ | | $x_{\max}$ |

Comme $n_i(\text{I}_2) = 2{,}00\ \text{mmol} < n_i(\text{Zn}) = 5{,}00\ \text{mmol}$, le **diiode $\text{I}_2$ est le réactif limitant** et :

$$x_{\max} = 2{,}00\ \text{mmol} = 2{,}00 \times 10^{-3}\ \text{mol}$$

### 3. Expression de la vitesse volumique en fonction de $[\text{I}_2]$
À l'instant $t$, $n(\text{I}_2) = C_0 V_0 - x(t)$, d'où $[\text{I}_2](t) = C_0 - \dfrac{x(t)}{V_0}$, soit :

$$x(t) = V_0 \left(C_0 - [\text{I}_2](t)\right)$$

En dérivant par rapport au temps dans $v(t) = \dfrac{1}{V_0}\dfrac{dx}{dt}$ :

$$v(t) = \frac{1}{V_0} \cdot V_0 \left(-\frac{d[\text{I}_2]}{dt}\right) = -\frac{d[\text{I}_2]}{dt}$$

### 4. Vitesse volumique à $t = 0$
La tangente à la courbe $[\text{I}_2] = f(t)$ à $t = 0$ passe par $(0\ \text{s},\ 20\ \text{mmol}\cdot\text{L}^{-1})$ et $(200\ \text{s},\ 0\ \text{mmol}\cdot\text{L}^{-1})$ :

$$v(0) = -\left(\frac{0 - 20}{200 - 0}\right) = 0{,}10\ \text{mmol}\cdot\text{L}^{-1}\cdot\text{s}^{-1} = 1{,}0 \times 10^{-4}\ \text{mol}\cdot\text{L}^{-1}\cdot\text{s}^{-1}$$

### 5. Concentration du diiode $[\text{I}_2]_{1/2}$ à $t = t_{1/2}$
À $t = t_{1/2}$, $x(t_{1/2}) = \dfrac{x_{\max}}{2} = \dfrac{C_0 V_0}{2}$, d'où :

$$[\text{I}_2]_{1/2} = C_0 - \frac{x(t_{1/2})}{V_0} = C_0 - \frac{C_0}{2} = \frac{C_0}{2} = \frac{20}{2} = 10\ \text{mmol}\cdot\text{L}^{-1} = 1{,}0 \times 10^{-2}\ \text{mol}\cdot\text{L}^{-1}$$

---

## Solution — Exercice 4 : Attaque du carbonate de calcium par l'acide chlorhydrique [ID: S2-EX-04]

- **Référence énoncé :** `serie2-suivi-temporel-rag.md` $\rightarrow$ `## Exercice 4 : Attaque du carbonate de calcium par l'acide chlorhydrique [ID: S2-EX-04]`
- **ID :** `S2-EX-04`
- **Mots-clés :** carbonate de calcium, $\text{CaCO}_3$, dioxyde de carbone, $\text{CO}_2$, gaz parfaits, vitesse volumique, $t_{1/2}$
- **Données rappelées :** $m = 2\ \text{g}$, $M(\text{CaCO}_3) = 100\ \text{g}\cdot\text{mol}^{-1}$, $V_S = 100\ \text{mL} = 0{,}10\ \text{L}$, $C = 100\ \text{mmol}\cdot\text{L}^{-1} = 0{,}10\ \text{mol}\cdot\text{L}^{-1}$, $T = 20\,^\circ\text{C} = 293{,}15\ \text{K}$, $P = 1013\ \text{hPa} = 1{,}013 \times 10^5\ \text{Pa}$, $R = 8{,}314\ \text{J}\cdot\text{mol}^{-1}\cdot\text{K}^{-1}$.

### 1. Quantités de matière initiales
- $n_i(\text{H}_3\text{O}^+) = C \cdot V_S = 0{,}10 \times 0{,}10 = 1{,}0 \times 10^{-2}\ \text{mol} = 10{,}0\ \text{mmol}$
- $n_i(\text{CaCO}_3) = \dfrac{m}{M(\text{CaCO}_3)} = \dfrac{2}{100} = 2{,}0 \times 10^{-2}\ \text{mol} = 20{,}0\ \text{mmol}$

### 2. Tableau d'avancement et avancement maximal

| État | Avancement | $\text{CaCO}_{3(s)}$ | $+$ | $2\text{H}_3\text{O}^+_{(aq)}$ | $\longrightarrow$ | $\text{Ca}^{2+}_{(aq)}$ | $+$ | $\text{CO}_{2(g)}$ | $+$ | $3\text{H}_2\text{O}_{(l)}$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Initial** | $0$ | $20{,}0\ \text{mmol}$ | | $10{,}0\ \text{mmol}$ | | $0$ | | $0$ | | Excès |
| **Intermédiaire** | $x$ | $20{,}0 - x$ | | $10{,}0 - 2x$ | | $x$ | | $x$ | | Excès |
| **Final** | $x_{\max}$ | $20{,}0 - x_{\max}$ | | $10{,}0 - 2x_{\max}$ | | $x_{\max}$ | | $x_{\max}$ | | Excès |

Comparaison :
- $\text{CaCO}_3$ limitant $\Rightarrow x_{\max,1} = 20{,}0\ \text{mmol}$
- $\text{H}_3\text{O}^+$ limitant $\Rightarrow x_{\max,2} = \dfrac{10{,}0}{2} = 5{,}0\ \text{mmol}$

Donc **$\text{H}_3\text{O}^+$ est le réactif limitant** et :

$$x_{\max} = 5{,}0\ \text{mmol} = 5{,}0 \times 10^{-3}\ \text{mol}$$

### 3. Expression de $V(\text{CO}_2)$ en fonction de $x(t)$
D'après le tableau d'avancement, $n(\text{CO}_2) = x(t)$. En appliquant la loi des gaz parfaits $P \cdot V(\text{CO}_2) = n(\text{CO}_2) \cdot R \cdot T$ :

$$V(\text{CO}_2) = \frac{R \cdot T}{P} \cdot x(t)$$

### 4. Vitesse volumique en fonction de $V(\text{CO}_2)$ et valeur à $t = 0$
On isole $x(t) = \dfrac{P}{R \cdot T}\,V(\text{CO}_2)$, puis on remplace dans $v(t) = \dfrac{1}{V_S}\dfrac{dx}{dt}$ :

$$v(t) = \frac{P}{V_S \cdot R \cdot T} \cdot \frac{dV(\text{CO}_2)}{dt}$$

À $t = 0$, la tangente passe par $(0\ \text{s},\ 0\ \text{mL})$ et $(15\ \text{s},\ 55\ \text{mL})$, soit $\dfrac{dV(\text{CO}_2)}{dt} \approx \dfrac{55 \times 10^{-6}\ \text{m}^3}{15\ \text{s}} \approx 3{,}67 \times 10^{-6}\ \text{m}^3\cdot\text{s}^{-1}$ :

$$v(0) = \frac{1{,}013 \times 10^5}{0{,}10 \times 8{,}314 \times 293{,}15} \times \frac{55 \times 10^{-6}}{15} \approx 1{,}52 \times 10^{-3}\ \text{mol}\cdot\text{L}^{-1}\cdot\text{s}^{-1} = 1{,}52\ \text{mmol}\cdot\text{L}^{-1}\cdot\text{s}^{-1}$$

### 5. Temps de demi-réaction $t_{1/2}$
Le volume maximal théorique de dioxyde de carbone produit est :

$$V_{\max}(\text{CO}_2) = \frac{x_{\max} \cdot R \cdot T}{P} = \frac{5{,}0 \times 10^{-3} \times 8{,}314 \times 293{,}15}{1{,}013 \times 10^5} \approx 1{,}203 \times 10^{-4}\ \text{m}^3 = 120{,}3\ \text{mL}$$

À $t = t_{1/2}$, $V(\text{CO}_2, t_{1/2}) = \dfrac{V_{\max}(\text{CO}_2)}{2} \approx 60{,}1\ \text{mL}$. Par lecture graphique sur la courbe :

$$t_{1/2} \approx 70\ \text{s}$$

### 6. Concentration finale des ions $\text{Ca}^{2+}_{(aq)}$
À la fin de la réaction, $n_f(\text{Ca}^{2+}) = x_{\max} = 5{,}0 \times 10^{-3}\ \text{mol}$, d'où :

$$[\text{Ca}^{2+}]_f = \frac{x_{\max}}{V_S} = \frac{5{,}0 \times 10^{-3}}{0{,}10} = 5{,}0 \times 10^{-2}\ \text{mol}\cdot\text{L}^{-1} = 50\ \text{mmol}\cdot\text{L}^{-1}$$
