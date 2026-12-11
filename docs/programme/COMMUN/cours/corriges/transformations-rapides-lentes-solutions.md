---
title: "Corrigé détaillé — Les transformations rapides et les transformations lentes"
document_type: "solutions"
linked_statements_file: "transformations-rapides-lentes-rag.md"
level: "2PC / SVT"
language: fr
subject: "Chimie — Oxydoréduction, transformations rapides et lentes, facteurs cinétiques"
source: "transformations rapides et lentes.pdf"
---

# Corrigé détaillé : Les transformations rapides et les transformations lentes

Ce document contient les **solutions détaillées** des exercices d'application figurant dans le fichier **`transformations-rapides-lentes-rag.md`**. Chaque section est indexée par un identifiant unique (`TRL-EX-01` à `TRL-EX-04`) et renvoie vers l'énoncé correspondant pour faciliter l'appariement dans un pipeline **RAG**.

## Table d'indexation (Énoncés $\leftrightarrow$ Solutions)

| ID Exercice | Section dans `transformations-rapides-lentes-rag.md` | Thème principal |
| :--- | :--- | :--- |
| `TRL-EX-01` | `I.3 > Exercice d'application 1 : Permanganate et ions ferreux` | Oxydoréduction en milieu acide ($\text{MnO}_4^- / \text{Fe}^{2+}$) |
| `TRL-EX-02` | `II.2 > Application 2 : Oxydation des ions iodure` | Réaction lente ($\text{H}_2\text{O}_2 / \text{I}^-$), demi-équations et bilan |
| `TRL-EX-03` | `II.2 > Application 3 : Dismutation du thiosulfate` | Réaction lente, dismutation de $\text{S}_2\text{O}_3^{2-}$ en milieu acide |
| `TRL-EX-04` | `III.2 > Application 4 : Permanganate et acide oxalique` | Facteur cinétique (température), réaction $\text{MnO}_4^- / \text{C}_2\text{O}_4\text{H}_2$ |

---

## Solution — Exercice d'application 1 : Permanganate et ions ferreux [ID: TRL-EX-01]

- **Référence énoncé :** `transformations-rapides-lentes-rag.md` $\rightarrow$ `#### Exercice d'application 1 : Permanganate et ions ferreux [ID: TRL-EX-01]`
- **ID :** `TRL-EX-01`
- **Mots-clés :** oxydoréduction, milieu acide, ions permanganate, $\text{MnO}_4^-$, ions ferreux, $\text{Fe}^{2+}$, réaction rapide
- **Données rappelées :** Couples $\text{MnO}_4^-/\text{Mn}^{2+}$ et $\text{Fe}^{3+}/\text{Fe}^{2+}$.

### Établissement de l'équation bilan en milieu acide

Les réactifs mis en présence sont l'oxydant $\text{MnO}_4^-$ (du couple $\text{MnO}_4^-/\text{Mn}^{2+}$) et le réducteur $\text{Fe}^{2+}$ (du couple $\text{Fe}^{3+}/\text{Fe}^{2+}$).

1. **Demi-équation de réduction** (gain d'électrons par $\text{MnO}_4^-$ en milieu acide, équilibrage de l'oxygène par $\text{H}_2\text{O}$ et de l'hydrogène par $\text{H}^+$) :

$$\text{MnO}_4^- + 8\text{H}^+ + 5e^- \rightleftharpoons \text{Mn}^{2+} + 4\text{H}_2\text{O} \qquad (\times 1)$$

2. **Demi-équation d'oxydation** (perte d'électron par $\text{Fe}^{2+}$) :

$$\text{Fe}^{2+} \rightleftharpoons \text{Fe}^{3+} + 1e^- \qquad (\times 5)$$

3. **Équation bilan d'oxydoréduction** (le nombre d'électrons cédés par $\text{Fe}^{2+}$ est égal au nombre d'électrons captés par $\text{MnO}_4^-$, soit $5e^-$) :

$$\text{MnO}_4^-_{(aq)} + 5\text{Fe}^{2+}_{(aq)} + 8\text{H}^+_{(aq)} \longrightarrow \text{Mn}^{2+}_{(aq)} + 5\text{Fe}^{3+}_{(aq)} + 4\text{H}_2\text{O}_{(l)}$$

---

## Solution — Application 2 : Oxydation des ions iodure [ID: TRL-EX-02]

- **Référence énoncé :** `transformations-rapides-lentes-rag.md` $\rightarrow$ `##### Application 2 : Oxydation des ions iodure [ID: TRL-EX-02]`
- **ID :** `TRL-EX-02`
- **Mots-clés :** réaction lente, eau oxygénée, $\text{H}_2\text{O}_2$, ions iodure, $\text{I}^-$, diiode, $\text{I}_2$
- **Données rappelées :** Couples $\text{H}_2\text{O}_2/\text{H}_2\text{O}$ et $\text{I}_2/\text{I}^-$.

### Question 1 : Couples oxydant/réducteur participants

Les deux couples oxydant/réducteur mis en jeu sont :
- $\text{H}_2\text{O}_2 / \text{H}_2\text{O}$ (où $\text{H}_2\text{O}_2$ est l'oxydant) ;
- $\text{I}_2 / \text{I}^-$ (où $\text{I}^-$ est le réducteur).

### Question 2 : Demi-équations d'oxydoréduction

- **Demi-équation de réduction** de l'eau oxygénée en milieu acide :

$$\text{H}_2\text{O}_2 + 2\text{H}^+ + 2e^- \rightleftharpoons 2\text{H}_2\text{O}$$

- **Demi-équation d'oxydation** des ions iodure :

$$2\text{I}^- \rightleftharpoons \text{I}_2 + 2e^-$$

### Question 3 : Équation bilan de la réaction

Les deux demi-équations mettent chacune en jeu $2e^-$. On les additionne membre à membre :

$$\text{H}_2\text{O}_{2(aq)} + 2\text{I}^-_{(aq)} + 2\text{H}^+_{(aq)} \longrightarrow \text{I}_{2(aq)} + 2\text{H}_2\text{O}_{(l)}$$

---

## Solution — Application 3 : Dismutation du thiosulfate [ID: TRL-EX-03]

- **Référence énoncé :** `transformations-rapides-lentes-rag.md` $\rightarrow$ `##### Application 3 : Dismutation du thiosulfate [ID: TRL-EX-03]`
- **ID :** `TRL-EX-03`
- **Mots-clés :** réaction lente, dismutation, ions thiosulfate, $\text{S}_2\text{O}_3^{2-}$, soufre, $\text{SO}_2$
- **Données rappelées :** Couples $\text{S}_2\text{O}_3^{2-}/\text{S}$ et $\text{SO}_2/\text{S}_2\text{O}_3^{2-}$.

### Demi-équations et équation bilan de la dismutation

Dans cette réaction de dismutation, l'ion thiosulfate $\text{S}_2\text{O}_3^{2-}$ joue à la fois le rôle d'**oxydant** (dans le couple $\text{S}_2\text{O}_3^{2-}/\text{S}$) et de **réducteur** (dans le couple $\text{SO}_2/\text{S}_2\text{O}_3^{2-}$).

1. **Demi-équation de réduction** (couple $\text{S}_2\text{O}_3^{2-}/\text{S}$) :

$$\text{S}_2\text{O}_3^{2-} + 6\text{H}^+ + 4e^- \rightleftharpoons 2\text{S} + 3\text{H}_2\text{O}$$

2. **Demi-équation d'oxydation** (couple $\text{SO}_2/\text{S}_2\text{O}_3^{2-}$) :

$$\text{S}_2\text{O}_3^{2-} + \text{H}_2\text{O} \rightleftharpoons 2\text{SO}_2 + 2\text{H}^+ + 4e^-$$

3. **Équation bilan** :
Les deux demi-équations échangent $4e^-$. En les additionnant membre à membre, on obtient :

$$2\text{S}_2\text{O}_3^{2-} + 6\text{H}^+ + \text{H}_2\text{O} \longrightarrow 2\text{S} + 2\text{SO}_2 + 2\text{H}^+ + 3\text{H}_2\text{O}$$

En simplifiant les espèces communes ($\text{H}^+$ et $\text{H}_2\text{O}$) :

$$2\text{S}_2\text{O}_3^{2-} + 4\text{H}^+ \longrightarrow 2\text{S} + 2\text{SO}_2 + 2\text{H}_2\text{O}$$

En divisant tous les coefficients stœchiométriques par $2$, on retrouve l'équation donnée dans le cours :

$$\text{S}_2\text{O}_3^{2-}_{(aq)} + 2\text{H}^+_{(aq)} \longrightarrow \text{S}_{(s)} + \text{SO}_{2(g)} + \text{H}_2\text{O}_{(l)}$$

---

## Solution — Application 4 : Permanganate et acide oxalique [ID: TRL-EX-04]

- **Référence énoncé :** `transformations-rapides-lentes-rag.md` $\rightarrow$ `#### Application 4 : Permanganate et acide oxalique [ID: TRL-EX-04]`
- **ID :** `TRL-EX-04`
- **Mots-clés :** facteur cinétique, température, permanganate de potassium, $\text{MnO}_4^-$, acide oxalique, $\text{C}_2\text{O}_4\text{H}_2$
- **Données rappelées :** Couples $\text{MnO}_4^-/\text{Mn}^{2+}$ et $\text{CO}_2/\text{C}_2\text{O}_4\text{H}_2$.

### Demi-équations et équation bilan

Les réactifs sont les ions permanganate $\text{MnO}_4^-$ (oxydant) et l'acide oxalique $\text{C}_2\text{O}_4\text{H}_2$ (réducteur).

1. **Demi-équation de réduction** (couple $\text{MnO}_4^-/\text{Mn}^{2+}$) :

$$\text{MnO}_4^- + 8\text{H}^+ + 5e^- \rightleftharpoons \text{Mn}^{2+} + 4\text{H}_2\text{O} \qquad (\times 2)$$

2. **Demi-équation d'oxydation** (couple $\text{CO}_2/\text{C}_2\text{O}_4\text{H}_2$) :

$$\text{C}_2\text{O}_4\text{H}_2 \rightleftharpoons 2\text{CO}_2 + 2\text{H}^+ + 2e^- \qquad (\times 5)$$

3. **Équation bilan d'oxydoréduction** (le plus petit multiple commun du nombre d'électrons est $10e^-$) :

$$2\text{MnO}_4^- + 5\text{C}_2\text{O}_4\text{H}_2 + 16\text{H}^+ \longrightarrow 2\text{Mn}^{2+} + 10\text{CO}_2 + 8\text{H}_2\text{O} + 10\text{H}^+$$

Après simplification des ions $\text{H}^+$ ($16\text{H}^+ - 10\text{H}^+ = 6\text{H}^+$) :

$$2\text{MnO}_4^-_{(aq)} + 5\text{C}_2\text{O}_4\text{H}_{2(aq)} + 6\text{H}^+_{(aq)} \longrightarrow 2\text{Mn}^{2+}_{(aq)} + 10\text{CO}_{2(g)} + 8\text{H}_2\text{O}_{(l)}$$
