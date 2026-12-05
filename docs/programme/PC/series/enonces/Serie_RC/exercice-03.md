---
document: Serie_RC
branche: PC
categorie: series
exercice: 3
titre: "Pour déterminer la capacité d’un condensateur"
pages: [1,2]
source_pdf: Serie_RC.pdf
---
Exercice 3 :
Pour déterminer la capacité d’un condensateur
on réalise le montage de la figure 1 qui est
formé des éléments suivants :
• Un générateur idéal de tension de force
électromotrice E.
• Un conducteur ohmique de résistance R.
• Un condensateur déchargé de capacité C
et un interrupteur K et des fils de
connexions.

2
D. Zinessabah
A l’instant t=0 on ferme l’interrupteur K et on suit par un dispositif convenable les variations de la
tension appliquée aux bornes du condensateur en fonction du temps et on obtient la figure 2.
1. Représenter sur la figure 1 dans la convention récepteur les tensions 𝒖C et 𝒖𝑹.
2. Déterminer l’équation différentielle vérifié par la tension aux bornes du condensateur .
3. Trouver les expressions de A et τ pour que l’expression 𝑢𝐶 = 𝐴 (1 − 𝑒−𝑡
𝜏) soit solution de
l’équation différentielle.
4. Déterminer l’expression de la charge
q et de l’intensité du courant i
5. Par l’analyse dimensionnelle montrer que τ a une dimension temporelle.
6. Trouver τ graphiquement et montrer que C=1mF.
7. Calculer l’énergie électrique Ee stockée dans le condensateur dans le régime permanent.

## Figures

--- [FIGURE / SCHÉMA DÉCODÉ : Exercice 3 - Schéma du montage et Graphe uc(t)] ---
- **Contexte de l'exercice** : Électricité (Dipôle RC - Charge sous tension constante $E$)
- **Description du dispositif ou montage** :
  * Composants & notations : Figure 1 : Générateur idéal de tension $E$, interrupteur K, conducteur ohmique $R$, condensateur $C$.
  * Branchements & oscilloscope : Circuit série classique pour la charge d'un condensateur.
- **Analyse détaillée du graphe / de la courbe (si applicable)** :
  * Grandeur en ordonnée (Axe vertical Y) : Tension $u_C$, en Volts ($\text{V}$). Échelle : 2 V par division (graduations 0, 2, 4, 6, 8, 10, 12).
  * Grandeur en abscisse (Axe horizontal X) : Temps $t$, en secondes ($\text{s}$). Échelle : 1 seconde par division (graduations de 0 à 6 s).
  * Allure de la courbe : Exponentielle croissante tendant vers une asymptote horizontale.
  * Valeurs remarquables & points clés :
    - Valeur initiale à t=0 : $u_C(0) = 0\,\text{V}$
    - Asymptote / Valeur finale en régime permanent : $E = 12\,\text{V}$ (valeur maximale lue sur le graphe).
    - Constante de temps $\tau$ : Déterminée par la méthode de la tangente à l'origine ou par l'intersection avec l'asymptote $E$ ($u_C(\tau) = 0,63 \times 12 \approx 7,56\,\text{V}$).
- **Formules et équations exploitables déduites de la figure** :
  * $u_C(t) = E \cdot (1 - e^{-\frac{t}{\tau}})$
  * Équation différentielle : $u_C + \tau \frac{du_C}{dt} = E$ avec $\tau = R \cdot C$

---
