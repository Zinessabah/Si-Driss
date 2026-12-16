/**
 * Utilitaires purs de réparation LaTeX (sans DOM, testables sous Node).
 * Utilisés par le watchdog de rendu MathView pour corriger les écritures
 * fréquemment produites par les modèles (indices dans \text{...}, flèches
 * chimiques, délimiteurs \left/\right déséquilibrés, accolades manquantes).
 */

/** Vrai si le caractère termine un nom de commande LaTeX (fin ou non-lettre). */
function isCommandBoundary(ch: string | undefined): boolean {
  return !ch || !/[a-zA-Z]/.test(ch);
}

/** Trouve l'accolade fermante correspondant à `openIndex` (gère les échappements). */
function findMatchingBrace(input: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < input.length; i++) {
    const ch = input[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Réécrit le contenu d'un \text{...} contenant des indices/exposants.
 * Exemple : `\text{H_2O}` -> `\text{H}_2\text{O}`
 *           `\text{SO_4^{2-}}` -> `\text{SO}_4^{2-}`
 * Retourne null si le contenu ne contient aucun indice/exposant non échappé.
 */
function rewriteTextContentWithScripts(content: string): string | null {
  let output = '';
  let buffer = '';
  let changed = false;
  let i = 0;

  const flushBuffer = () => {
    if (buffer) {
      output += `\\text{${buffer}}`;
      buffer = '';
    }
  };

  while (i < content.length) {
    const ch = content[i];
    if (ch === '\\' && i + 1 < content.length) {
      buffer += content[i] + content[i + 1];
      i += 2;
      continue;
    }
    if (ch === '_' || ch === '^') {
      changed = true;
      flushBuffer();
      let script = ch;
      const next = i + 1;
      if (next < content.length && content[next] === '{') {
        const close = findMatchingBrace(content, next);
        if (close !== -1) {
          script += content.slice(next, close + 1);
          i = close + 1;
        } else {
          script += content.slice(next);
          i = content.length;
        }
      } else if (next < content.length) {
        const rest = content.slice(next);
        const numeric = rest.match(/^[+-]?\d+(?:[.,]\d+)?/);
        const taken = numeric ? numeric[0] : rest[0];
        script += taken;
        i = next + taken.length;
      } else {
        i = next;
      }
      output += script;
      continue;
    }
    buffer += ch;
    i++;
  }

  if (!changed) return null;
  flushBuffer();
  return output;
}

/**
 * Répare les indices/exposants écrits dans un bloc \text{...}
 * (cause d'erreur KaTeX très fréquente sur les formules de chimie générées par IA).
 */
export function repairTextModeScripts(code: string): string {
  if (!code || !code.includes('\\text')) return code;

  let output = '';
  let i = 0;
  while (i < code.length) {
    if (code.startsWith('\\text', i) && isCommandBoundary(code[i + 5])) {
      let j = i + 5;
      while (j < code.length && /\s/.test(code[j])) j++;
      if (code[j] === '{') {
        const close = findMatchingBrace(code, j);
        if (close === -1) {
          output += code.slice(i);
          break;
        }
        const content = code.slice(j + 1, close);
        const rewritten = rewriteTextContentWithScripts(content);
        output += rewritten !== null ? rewritten : code.slice(i, close + 1);
        i = close + 1;
        continue;
      }
    }
    if (code[i] === '\\' && i + 1 < code.length) {
      output += code[i] + code[i + 1];
      i += 2;
      continue;
    }
    output += code[i];
    i++;
  }
  return output;
}

/**
 * Convertit les flèches chimiques/TeX lisibles (`->`, `<-`, `<=>`) en commandes
 * KaTeX, sans toucher au contenu de \ce{...}, \pu{...} ni \text{...}.
 */
export function convertChemArrows(code: string): string {
  if (!code || !/->|<-|<=>/.test(code)) return code;

  const convertPlain = (plain: string) =>
    plain
      .replace(/<=>/g, '\\rightleftharpoons')
      .replace(/->/g, '\\rightarrow')
      .replace(/<-/g, '\\leftarrow');

  const protectedCommands = ['\\ce', '\\pu', '\\text'];
  let output = '';
  let plainStart = 0;
  let i = 0;

  while (i < code.length) {
    const command = protectedCommands.find(
      (cmd) => code.startsWith(cmd, i) && isCommandBoundary(code[i + cmd.length])
    );
    if (command) {
      let j = i + command.length;
      while (j < code.length && /\s/.test(code[j])) j++;
      if (code[j] === '{') {
        const close = findMatchingBrace(code, j);
        if (close !== -1) {
          if (i > plainStart) output += convertPlain(code.slice(plainStart, i));
          output += code.slice(i, close + 1);
          i = close + 1;
          plainStart = i;
          continue;
        }
      }
    }
    if (code[i] === '\\' && i + 1 < code.length) {
      i += 2;
      continue;
    }
    i++;
  }

  if (plainStart < code.length) output += convertPlain(code.slice(plainStart));
  return output;
}

/**
 * Retire les commandes \left / \right / \middle lorsque leurs paires sont
 * déséquilibrées (KaTeX exige des paires strictement appariées).
 */
export function stripLeftRight(code: string): string {
  if (!code || !/\\(?:left|right|middle)(?![a-zA-Z])/.test(code)) return code;
  return code
    .replace(/\\left\s*\./g, '')
    .replace(/\\right\s*\./g, '')
    .replace(/\\left(?![a-zA-Z])/g, '')
    .replace(/\\right(?![a-zA-Z])/g, '')
    .replace(/\\middle(?![a-zA-Z])/g, '');
}

/** Ajoute les accolades fermantes manquantes à la fin de l'expression. */
export function balanceMissingClosingBraces(code: string): string {
  let depth = 0;
  for (let i = 0; i < code.length; i++) {
    if (code[i] === '\\') {
      i++;
      continue;
    }
    if (code[i] === '{') depth++;
    else if (code[i] === '}') depth = Math.max(0, depth - 1);
  }
  return depth > 0 ? `${code}${'}'.repeat(depth)}` : code;
}

/** Supprime les accolades fermantes en trop (sans fermeture correspondante). */
export function removeExtraClosingBraces(code: string): string {
  let depth = 0;
  let output = '';
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (ch === '\\') {
      output += ch + (code[i + 1] || '');
      i++;
      continue;
    }
    if (ch === '{') {
      depth++;
      output += ch;
    } else if (ch === '}') {
      if (depth > 0) {
        depth--;
        output += ch;
      }
    } else {
      output += ch;
    }
  }
  return output;
}

/**
 * Génère, par ordre de priorité, des variantes réparées à essayer quand KaTeX
 * échoue sur l'écriture initiale. La première qui compile est utilisée.
 */
export function generateLatexRepairCandidates(code: string): string[] {
  const candidates: string[] = [];
  const add = (value: string | null | undefined) => {
    if (!value || value === code || candidates.includes(value)) return;
    candidates.push(value);
  };

  const textFixed = repairTextModeScripts(code);
  const arrowsFixed = convertChemArrows(textFixed);
  const delimitersFixed = stripLeftRight(arrowsFixed);

  add(textFixed);
  add(arrowsFixed);
  add(delimitersFixed);
  add(balanceMissingClosingBraces(delimitersFixed));
  add(removeExtraClosingBraces(delimitersFixed));
  add(balanceMissingClosingBraces(removeExtraClosingBraces(delimitersFixed)));

  // Variantes partant directement du code brut (si une étape intermédiaire a échoué)
  add(convertChemArrows(code));
  add(stripLeftRight(code));
  add(balanceMissingClosingBraces(code));
  add(removeExtraClosingBraces(code));

  return candidates.slice(0, 12);
}
