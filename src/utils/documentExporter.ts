import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { enforceMoroccanVectorNotation } from './vectorNotation';
import {
  Document as DocxDocument,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  Math as DocxMath,
  MathRun,
  MathFraction,
  MathRadical,
  MathSubScript,
  MathSuperScript,
  MathSubSuperScript,
  ShadingType,
  BorderStyle,
  ImageRun,
} from 'docx';
import { findMarkdownTables, type MarkdownTableBlock } from './markdownTables';
import { findLatexTables, type LatexTableAlign, type LatexTableBlock } from './latexTables';
import { convertChemArrows } from './latexRepair';
import { renderKatexWithWatchdog } from './mathWatchdog';
import {
  findGraphicFenceBlocks,
  findGraphicFenceBlocksWithLines,
  renderGraphicBlockToPng,
  type RenderedGraphicImage,
} from './exportGraphics';

export interface ExportOptions {
  title?: string;
  content: string;
  branch?: string;
  source?: string;
  date?: string;
  /** (M16) Progression du rendu PDF page par page, pour indicateur UI. */
  onProgress?: (pagesDone: number, totalPages: number) => void;
}

// =============================================================================
// DICTIONNAIRE COMPLET DES SYMBOLES LATEX -> UNICODE MATHÉMATIQUE (PHYSIQUE-CHIMIE)
// =============================================================================
const LATEX_SYMBOLS: Record<string, string> = {
  // Lettres grecques minuscules
  '\\alpha': 'α',
  '\\beta': 'β',
  '\\gamma': 'γ',
  '\\delta': 'δ',
  '\\epsilon': 'ε',
  '\\varepsilon': 'ε',
  '\\zeta': 'ζ',
  '\\eta': 'η',
  '\\theta': 'θ',
  '\\vartheta': 'θ',
  '\\iota': 'ι',
  '\\kappa': 'κ',
  '\\lambda': 'λ',
  '\\mu': 'μ',
  '\\nu': 'ν',
  '\\xi': 'ξ',
  '\\pi': 'π',
  '\\varpi': 'π',
  '\\rho': 'ρ',
  '\\varrho': 'ρ',
  '\\sigma': 'σ',
  '\\varsigma': 'ς',
  '\\tau': 'τ',
  '\\upsilon': 'υ',
  '\\phi': 'φ',
  '\\varphi': 'φ',
  '\\chi': 'χ',
  '\\psi': 'ψ',
  '\\omega': 'ω',

  // Lettres grecques majuscules
  '\\Gamma': 'Γ',
  '\\Delta': 'Δ',
  '\\Theta': 'Θ',
  '\\Lambda': 'Λ',
  '\\Xi': 'Ξ',
  '\\Pi': 'Π',
  '\\Sigma': 'Σ',
  '\\Upsilon': 'Υ',
  '\\Phi': 'Φ',
  '\\Psi': 'Ψ',
  '\\Omega': 'Ω',

  // Opérateurs et relations physiques / mathématiques
  '\\cdot': '·',
  '\\times': '×',
  '\\div': '÷',
  '\\pm': '±',
  '\\mp': '∓',
  '\\approx': '≈',
  '\\simeq': '≃',
  '\\cong': '≅',
  '\\equiv': '≡',
  '\\neq': '≠',
  '\\ne': '≠',
  '\\leq': '≤',
  '\\le': '≤',
  '\\geq': '≥',
  '\\ge': '≥',
  '\\ll': '≪',
  '\\gg': '≫',
  '\\propto': '∝',
  '\\infty': '∞',
  '\\partial': '∂',
  '\\nabla': '∇',
  '\\forall': '∀',
  '\\exists': '∃',
  '\\in': '∈',
  '\\notin': '∉',
  '\\subset': '⊂',
  '\\cup': '∪',
  '\\cap': '∩',
  '\\emptyset': '∅',
  '\\perp': '⊥',
  '\\parallel': '∥',
  '\\angle': '∠',
  '\\circ': '°',
  '\\degree': '°',
  '\\prime': '′',
  '\\dots': '…',
  '\\ldots': '…',
  '\\cdots': '⋯',

  // Grands opérateurs
  '\\sum': '∑',
  '\\prod': '∏',
  '\\int': '∫',
  '\\oint': '∮',

  // Flèches (Mécanique, Chimie, Équilibres acido-basiques & rédox)
  '\\rightarrow': '→',
  '\\to': '→',
  '\\leftarrow': '←',
  '\\longrightarrow': '⟶',
  '\\longleftarrow': '⟵',
  '\\leftrightarrow': '↔',
  '\\Rightarrow': '⇒',
  '\\Leftarrow': '⇐',
  '\\Longrightarrow': '⟹',
  '\\Leftrightarrow': '⇔',
  '\\iff': '⇔',
  '\\rightleftharpoons': '⇌',
  '\\leftrightarrows': '⇄',
  '\\uparrow': '↑',
  '\\downarrow': '↓',
  '\\mapsto': '↦',

  // Fonctions usuelles
  '\\sin': 'sin',
  '\\cos': 'cos',
  '\\tan': 'tan',
  '\\cot': 'cot',
  '\\ln': 'ln',
  '\\log': 'log',
  '\\exp': 'exp',
  '\\lim': 'lim',
  '\\max': 'max',
  '\\min': 'min',
};

/**
 * Extrait le contenu entre accolades { ... } en respectant l'imbrication
 */
function extractBracedGroup(input: string, startIndex: number): { content: string; nextIndex: number } | null {
  let i = startIndex;
  while (i < input.length && /\s/.test(input[i])) i++;
  if (i >= input.length || input[i] !== '{') return null;

  let depth = 0;
  const contentStart = i + 1;
  for (; i < input.length; i++) {
    if (input[i] === '\\' && i + 1 < input.length) {
      i++; // Ignore escaped character
      continue;
    }
    if (input[i] === '{') depth++;
    else if (input[i] === '}') {
      depth--;
      if (depth === 0) {
        return {
          content: input.slice(contentStart, i),
          nextIndex: i + 1,
        };
      }
    }
  }
  // Si accolade non fermée, prend jusqu'à la fin
  return {
    content: input.slice(contentStart),
    nextIndex: input.length,
  };
}

/**
 * Supprime tout encadrement \boxed{...} en conservant la formule complète
 */
function unwrapBoxedLatex(input: string): string {
  if (!input) return '';
  let result = input;
  let guard = 0;
  while (result.includes('\\boxed') && guard < 10) {
    guard++;
    const idx = result.indexOf('\\boxed');
    if (idx === -1) break;
    const group = extractBracedGroup(result, idx + 6);
    if (group) {
      result = result.slice(0, idx) + group.content + result.slice(group.nextIndex);
    } else {
      result = result.replace('\\boxed', '');
    }
  }
  return result;
}

/**
 * Extrait un argument optionnel entre crochets [ ... ] (ex: \sqrt[3]{x})
 */
function extractBracketGroup(input: string, startIndex: number): { content: string; nextIndex: number } | null {
  let i = startIndex;
  while (i < input.length && /\s/.test(input[i])) i++;
  if (i >= input.length || input[i] !== '[') return null;

  let depth = 0;
  const contentStart = i + 1;
  for (; i < input.length; i++) {
    if (input[i] === '[') depth++;
    else if (input[i] === ']') {
      depth--;
      if (depth === 0) {
        return {
          content: input.slice(contentStart, i),
          nextIndex: i + 1,
        };
      }
    }
  }
  return null;
}

/**
 * Pré-normalise le contenu Markdown + LaTeX pour que les blocs multi-lignes $$...$$
 * et les environnements \[...\], \(...\), \begin{aligned} soient uniformisés.
 * Les tableaux LaTeX (array/tabular) sont protégés pendant la normalisation puis
 * restaurés sur leurs propres lignes (le normaliseur d'équations ne doit pas les aplatir).
 */
export function normalizeMathInMarkdown(rawContent: string): string {
  if (!rawContent) return '';

  const latexTables = findLatexTables(rawContent);
  const tablePlaceholders: string[] = [];
  let text = rawContent;

  if (latexTables.length > 0) {
    // Remplace de la fin vers le début pour conserver les positions.
    for (let idx = latexTables.length - 1; idx >= 0; idx--) {
      const table = latexTables[idx];
      const token = `@@SIDRISS_LATEX_TABLE_${idx}@@`;
      tablePlaceholders[idx] = text.slice(table.start, table.end);
      text = `${text.slice(0, table.start)}\n${token}\n${text.slice(table.end)}`;
    }
  }

  // Protège aussi les blocs graphiques (```curve, ```svg, ```mindmap...) de la
  // normalisation mathématique et les isole sur leurs propres lignes.
  const graphicBlocks = findGraphicFenceBlocks(text);
  const graphicPlaceholders: string[] = [];
  if (graphicBlocks.length > 0) {
    for (let idx = graphicBlocks.length - 1; idx >= 0; idx--) {
      const block = graphicBlocks[idx];
      const token = `@@SIDRISS_GRAPHIC_BLOCK_${idx}@@`;
      graphicPlaceholders[idx] = text.slice(block.start, block.end);
      text = `${text.slice(0, block.start)}\n${token}\n${text.slice(block.end)}`;
    }
  }

  text = text
    // Normalise \[ ... \] en $$ ... $$
    .replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner) => `\n$$${inner.trim()}$$\n`)
    // Normalise \( ... \) en $ ... $
    .replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner) => `$${inner.trim()}$`);

  // Regroupe les blocs $$ ... $$ multi-lignes en une ou plusieurs lignes $$ ... $$ propres
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_m, inner) => {
    const cleanedInner = inner
      .replace(/\\begin\{(aligned|align\*?|cases|array|matrix|pmatrix|bmatrix)\}/g, '')
      .replace(/\\end\{(aligned|align\*?|cases|array|matrix|pmatrix|bmatrix)\}/g, '')
      .replace(/&/g, ' ')
      .trim();

    // Si le bloc contient des sauts de ligne LaTeX (\\), on crée un bloc $$ par ligne d'équation
    const subEquations = cleanedInner
      .split(/\\\\|\n+/)
      .map((s: string) => s.trim())
      .filter(Boolean);

    if (subEquations.length <= 1) {
      return `\n$$${cleanedInner.replace(/\s+/g, ' ')}$$\n`;
    }
    return '\n' + subEquations.map((eq: string) => `$$${eq}$$`).join('\n') + '\n';
  });

  // Restaure les tableaux LaTeX intacts, chacun isolé sur ses propres lignes.
  for (let idx = 0; idx < tablePlaceholders.length; idx++) {
    const token = `@@SIDRISS_LATEX_TABLE_${idx}@@`;
    const restored = tablePlaceholders[idx] || '';
    text = text.replace(token, () => `\n${restored}\n`);
  }

  // Restaure les blocs graphiques intacts.
  for (let idx = 0; idx < graphicPlaceholders.length; idx++) {
    const token = `@@SIDRISS_GRAPHIC_BLOCK_${idx}@@`;
    const restored = graphicPlaceholders[idx] || '';
    text = text.replace(token, () => `\n${restored}\n`);
  }

  return text;
}

interface ExportLatexTableEntry {
  block: LatexTableBlock;
  startLine: number;
  endLine: number;
}

function lineIndexAt(content: string, index: number): number {
  let line = 0;
  const limit = Math.min(Math.max(0, index), content.length);
  for (let i = 0; i < limit; i++) {
    if (content[i] === '\n') line++;
  }
  return line;
}

/** Associe chaque tableau LaTeX à sa ligne de début dans le contenu normalisé. */
function findLatexTablesWithLines(content: string): Map<number, ExportLatexTableEntry> {
  const map = new Map<number, ExportLatexTableEntry>();
  for (const block of findLatexTables(content)) {
    const startLine = lineIndexAt(content, block.start);
    const endLine = lineIndexAt(content, Math.max(block.start, block.end - 1));
    map.set(startLine, { block, startLine, endLine });
  }
  return map;
}

/** Convertit un contenu mhchem simple (H2O, SO4^{2-}, ->) en notation lisible. */
function readableChemicalContent(raw: string): string {
  let s = convertChemArrows(raw);
  s = s.replace(/([A-Za-z)\]}])(\d+)/g, '$1_$2');
  return s;
}

/** Remplace \ce{...} et \pu{...} par leur contenu lisible (pour Word/fallback texte). */
function expandChemCommands(input: string): string {
  if (!input.includes('\\ce') && !input.includes('\\pu')) return input;

  let output = '';
  let i = 0;
  while (i < input.length) {
    const match = input.slice(i).match(/^\\(ce|pu)(?![a-zA-Z])\s*\{/);
    if (match) {
      const openIndex = i + match[0].length - 1;
      let depth = 0;
      let j = openIndex;
      for (; j < input.length; j++) {
        if (input[j] === '\\') {
          j++;
          continue;
        }
        if (input[j] === '{') depth++;
        else if (input[j] === '}') {
          depth--;
          if (depth === 0) break;
        }
      }
      if (j < input.length) {
        output += readableChemicalContent(input.slice(openIndex + 1, j));
        i = j + 1;
        continue;
      }
    }
    output += input[i];
    i++;
  }
  return output;
}

/**
 * Convertit une expression LaTeX en texte mathématique Unicode lisible (pour titres ou fallback)
 */
export function latexToReadableMath(latex: string): string {
  if (!latex) return '';
  let s = latex.trim();

  // Supprime les délimiteurs $ éventuels
  if (s.startsWith('$$') && s.endsWith('$$')) s = s.slice(2, -2).trim();
  else if (s.startsWith('$') && s.endsWith('$')) s = s.slice(1, -1).trim();

  // Déballe \ce{...}, \pu{...}, \boxed{...}, \text{...}, \mathrm{...}, \mathbf{...}
  s = expandChemCommands(s);
  s = enforceMoroccanVectorNotation(s);
  let prev = '';
  let guard = 0;
  while (s !== prev && guard < 12) {
    prev = s;
    guard++;
    s = s
      .replace(/\\boxed\s*\{([^{}]*)\}/g, '$1')
      .replace(/\\(?:text|mathrm|mathbf|textbf|textit|mathit|mathsf|operatorname|unit)\s*\{([^{}]*)\}/g, '$1')
      .replace(/\\(?:vec|overrightarrow)\s*\{([^{}]*)\}/g, '$1\u20D7')
      .replace(/\\dot\s*\{([^{}]*)\}/g, '$1\u0307')
      .replace(/\\ddot\s*\{([^{}]*)\}/g, '$1\u0308')
      .replace(/\\bar\s*\{([^{}]*)\}/g, '$1\u0304')
      .replace(/\\hat\s*\{([^{}]*)\}/g, '$1\u0302')
      .replace(/\\(?:d|t)?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_m, n, d) => {
        const num = n.trim();
        const den = d.trim();
        const numStr = /[+\-]/.test(num) ? `(${num})` : num;
        const denStr = /[+\-·×/\s]/.test(den) ? `(${den})` : den;
        return `${numStr}/${denStr}`;
      })
      .replace(/\\sqrt\s*\[([^\[\]]*)\]\s*\{([^{}]*)\}/g, '($2)^(1/$1)')
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, '√($1)');
  }

  // Remplace \left et \right
  s = s
    .replace(/\\left\s*([()[\]{}|.])/g, (_m, ch) => (ch === '.' ? '' : ch))
    .replace(/\\right\s*([()[\]{}|.])/g, (_m, ch) => (ch === '.' ? '' : ch))
    .replace(/\\,/g, ' ')
    .replace(/\\;/g, ' ')
    .replace(/\\:/g, ' ')
    .replace(/\\!/g, '')
    .replace(/\\quad/g, '  ')
    .replace(/\\qquad/g, '    ')
    .replace(/\\\{/g, '{')
    .replace(/\\\}/g, '}')
    .replace(/\\_/g, '_')
    .replace(/\\%/g, '%');

  // Remplace les commandes LaTeX par leurs symboles Unicode (triées par longueur décroissante)
  const sortedKeys = Object.keys(LATEX_SYMBOLS).sort((a, b) => b.length - a.length);
  for (const key of sortedKeys) {
    s = s.split(key).join(LATEX_SYMBOLS[key]);
  }

  // Convertit les exposants et indices simples en Unicode ou notation propre
  const supMap: Record<string, string> = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', 'n': 'ⁿ',
  };
  const subMap: Record<string, string> = {
    '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
    '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
    '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
    'a': 'ₐ', 'e': 'ₑ', 'o': 'ₒ', 'x': 'ₓ', 'i': 'ᵢ', 'r': 'ᵣ', 'u': 'ᵤ', 'v': 'ᵥ',
  };

  s = s.replace(/\^\{([^{}]+)\}/g, (_m, exp) => {
    const chars = exp.trim().split('');
    if (chars.every((c: string) => supMap[c])) {
      return chars.map((c: string) => supMap[c]).join('');
    }
    return `^(${exp.trim()})`;
  });

  s = s.replace(/\^([0-9+\-n])/g, (_m, exp) => supMap[exp] || `^${exp}`);

  s = s.replace(/_\{([^{}]+)\}/g, (_m, sub) => {
    const chars = sub.trim().split('');
    if (chars.every((c: string) => subMap[c])) {
      return chars.map((c: string) => subMap[c]).join('');
    }
    return `_${sub.trim()}`;
  });

  s = s.replace(/_([0-9a-zA-Z])/g, (_m, sub) => subMap[sub] || `_${sub}`);

  // Nettoie les accolades résiduelles et commandes inconnues éventuelles
  s = s
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}

// =============================================================================
// COMPILATEUR LATEX -> ÉQUATIONS WORD NATIVES (OMML / docx.Math)
// =============================================================================

type DocxMathComponent =
  | MathRun
  | MathFraction
  | MathRadical
  | MathSubScript
  | MathSuperScript
  | MathSubSuperScript;

/**
 * Crée un MathRun Word natif en gras (style: 'bold')
 */
function createBoldMathRun(text: string): MathRun {
  return new MathRun({ text, style: 'bold' });
}

/**
 * Parse un groupe ou atome unique (pour indice, exposant, numérateur, etc.)
 */
function parseNextMathAtom(input: string, startIndex: number): { nodes: DocxMathComponent[]; nextIndex: number } {
  let i = startIndex;
  while (i < input.length && /\s/.test(input[i])) i++;
  if (i >= input.length) return { nodes: [], nextIndex: i };

  // Groupe entre accolades { ... }
  if (input[i] === '{') {
    const group = extractBracedGroup(input, i);
    if (group) {
      return {
        nodes: parseLatexToDocxMathNodes(group.content),
        nextIndex: group.nextIndex,
      };
    }
  }

  // Commande LaTeX \...
  if (input[i] === '\\') {
    // Cas d'échappement ponctuel (\{, \}, \_, \%, \, , \; , \:)
    const nextChar = input[i + 1] || '';
    if (['{', '}', '_', '%', '#', '&'].includes(nextChar)) {
      return { nodes: [createBoldMathRun(nextChar)], nextIndex: i + 2 };
    }
    if ([',', ';', ':', ' '].includes(nextChar)) {
      return { nodes: [createBoldMathRun(' ')], nextIndex: i + 2 };
    }
    if (nextChar === '!') {
      return { nodes: [], nextIndex: i + 2 };
    }

    const cmdMatch = input.slice(i).match(/^\\([a-zA-Z]+)/);
    if (cmdMatch) {
      const fullCmd = cmdMatch[0];
      const cmdName = cmdMatch[1];
      let cursor = i + fullCmd.length;

      // \left et \right
      if (cmdName === 'left' || cmdName === 'right') {
        while (cursor < input.length && /\s/.test(input[cursor])) cursor++;
        if (input.slice(cursor).startsWith('\\{')) {
          return { nodes: [createBoldMathRun('{')], nextIndex: cursor + 2 };
        }
        if (input.slice(cursor).startsWith('\\}')) {
          return { nodes: [createBoldMathRun('}')], nextIndex: cursor + 2 };
        }
        const delim = input[cursor] || '';
        if (delim === '.') return { nodes: [], nextIndex: cursor + 1 };
        return { nodes: [createBoldMathRun(delim)], nextIndex: cursor + 1 };
      }

      // Fractions : \frac{num}{den}, \dfrac{num}{den}, \tfrac{num}{den}
      if (cmdName === 'frac' || cmdName === 'dfrac' || cmdName === 'tfrac') {
        const numGroup = extractBracedGroup(input, cursor);
        if (numGroup) {
          const denGroup = extractBracedGroup(input, numGroup.nextIndex);
          if (denGroup) {
            const numNodes = parseLatexToDocxMathNodes(numGroup.content);
            const denNodes = parseLatexToDocxMathNodes(denGroup.content);
            return {
              nodes: [
                new MathFraction({
                  numerator: numNodes.length > 0 ? numNodes : [createBoldMathRun('1')],
                  denominator: denNodes.length > 0 ? denNodes : [createBoldMathRun('1')],
                }),
              ],
              nextIndex: denGroup.nextIndex,
            };
          }
        }
      }

      // Racine carrée ou n-ième : \sqrt[n]{x} ou \sqrt{x}
      if (cmdName === 'sqrt') {
        const degGroup = extractBracketGroup(input, cursor);
        const radStart = degGroup ? degGroup.nextIndex : cursor;
        const radGroup = extractBracedGroup(input, radStart);
        if (radGroup) {
          const radNodes = parseLatexToDocxMathNodes(radGroup.content);
          const degNodes = degGroup ? parseLatexToDocxMathNodes(degGroup.content) : undefined;
          return {
            nodes: [
              new MathRadical({
                children: radNodes.length > 0 ? radNodes : [createBoldMathRun(' ')],
                degree: degNodes && degNodes.length > 0 ? degNodes : undefined,
              }),
            ],
            nextIndex: radGroup.nextIndex,
          };
        }
      }

      // Vecteurs et accents : \vec{F}, \overrightarrow{AB}, \dot{\theta}, \ddot{\theta}, \bar{x}, \hat{u}
      if (cmdName === 'vec' || cmdName === 'overrightarrow') {
        const argGroup = extractBracedGroup(input, cursor);
        if (argGroup) {
          const innerText = latexToReadableMath(argGroup.content);
          return {
            nodes: [createBoldMathRun(`${innerText}\u20D7`)],
            nextIndex: argGroup.nextIndex,
          };
        }
      }
      if (cmdName === 'dot') {
        const argGroup = extractBracedGroup(input, cursor);
        if (argGroup) {
          const innerText = latexToReadableMath(argGroup.content);
          return {
            nodes: [createBoldMathRun(`${innerText}\u0307`)],
            nextIndex: argGroup.nextIndex,
          };
        }
      }
      if (cmdName === 'ddot') {
        const argGroup = extractBracedGroup(input, cursor);
        if (argGroup) {
          const innerText = latexToReadableMath(argGroup.content);
          return {
            nodes: [createBoldMathRun(`${innerText}\u0308`)],
            nextIndex: argGroup.nextIndex,
          };
        }
      }
      if (cmdName === 'bar' || cmdName === 'overline') {
        const argGroup = extractBracedGroup(input, cursor);
        if (argGroup) {
          const innerText = latexToReadableMath(argGroup.content);
          return {
            nodes: [createBoldMathRun(`${innerText}\u0304`)],
            nextIndex: argGroup.nextIndex,
          };
        }
      }
      if (cmdName === 'hat') {
        const argGroup = extractBracedGroup(input, cursor);
        if (argGroup) {
          const innerText = latexToReadableMath(argGroup.content);
          return {
            nodes: [createBoldMathRun(`${innerText}\u0302`)],
            nextIndex: argGroup.nextIndex,
          };
        }
      }

      // Conteneurs de texte ou d'encadrement : \text{...}, \mathrm{...}, \mathbf{...}, \boxed{...}
      if (
        ['text', 'mathrm', 'mathbf', 'textbf', 'textit', 'mathit', 'mathsf', 'operatorname', 'unit', 'boxed'].includes(
          cmdName
        )
      ) {
        const argGroup = extractBracedGroup(input, cursor);
        if (argGroup) {
          if (cmdName === 'boxed') {
            return {
              nodes: parseLatexToDocxMathNodes(argGroup.content),
              nextIndex: argGroup.nextIndex,
            };
          }
          const cleanStr = latexToReadableMath(argGroup.content);
          return {
            nodes: [createBoldMathRun(cleanStr)],
            nextIndex: argGroup.nextIndex,
          };
        }
      }

      // Équations et unités chimiques mhchem : \ce{...}, \pu{...}
      if (cmdName === 'ce' || cmdName === 'pu') {
        const argGroup = extractBracedGroup(input, cursor);
        if (argGroup) {
          const readable = latexToReadableMath(`\\${cmdName}{${argGroup.content}}`);
          return {
            nodes: [createBoldMathRun(readable)],
            nextIndex: argGroup.nextIndex,
          };
        }
      }

      // Espacements : \quad, \qquad
      if (cmdName === 'quad') return { nodes: [createBoldMathRun('  ')], nextIndex: cursor };
      if (cmdName === 'qquad') return { nodes: [createBoldMathRun('    ')], nextIndex: cursor };

      // Symbole connu dans LATEX_SYMBOLS
      if (LATEX_SYMBOLS[fullCmd]) {
        return {
          nodes: [createBoldMathRun(LATEX_SYMBOLS[fullCmd])],
          nextIndex: cursor,
        };
      }

      // Commande non reconnue : on garde le nom propre si pertinent ou on l'ignore
      return {
        nodes: [],
        nextIndex: cursor,
      };
    }
  }

  // Caractère ordinaire (chiffre, lettre, signe +, -, =, parenthèse)
  const ch = input[i];
  return {
    nodes: [createBoldMathRun(ch)],
    nextIndex: i + 1,
  };
}

/**
 * Convertit une chaîne LaTeX complète en tableau de composants natifs docx.Math en gras
 */
function parseLatexToDocxMathNodes(latex: string): DocxMathComponent[] {
  const result: DocxMathComponent[] = [];
  const trimmed = unwrapBoxedLatex(latex.trim());
  let i = 0;

  while (i < trimmed.length) {
    // Préserve un espace lisible autour des opérateurs si nécessaire
    if (/\s/.test(trimmed[i])) {
      while (i < trimmed.length && /\s/.test(trimmed[i])) i++;
      continue;
    }

    const atom = parseNextMathAtom(trimmed, i);
    i = atom.nextIndex;
    if (atom.nodes.length === 0) continue;

    // Vérifie si cet atome est immédiatement suivi d'un indice (_) et/ou d'un exposant (^)
    while (i < trimmed.length && /\s/.test(trimmed[i])) i++;

    let subNodes: DocxMathComponent[] | null = null;
    let supNodes: DocxMathComponent[] | null = null;

    // Lecture en boucle de _ et ^ (dans n'importe quel ordre : x_a^b ou x^b_a)
    for (let pass = 0; pass < 2; pass++) {
      while (i < trimmed.length && /\s/.test(trimmed[i])) i++;
      if (i < trimmed.length && trimmed[i] === '_' && !subNodes) {
        const subAtom = parseNextMathAtom(trimmed, i + 1);
        subNodes = subAtom.nodes.length > 0 ? subAtom.nodes : [createBoldMathRun(' ')];
        i = subAtom.nextIndex;
      } else if (i < trimmed.length && trimmed[i] === '^' && !supNodes) {
        const supAtom = parseNextMathAtom(trimmed, i + 1);
        supNodes = supAtom.nodes.length > 0 ? supAtom.nodes : [createBoldMathRun(' ')];
        i = supAtom.nextIndex;
      }
    }

    if (subNodes && supNodes) {
      result.push(
        new MathSubSuperScript({
          children: atom.nodes,
          subScript: subNodes,
          superScript: supNodes,
        })
      );
    } else if (subNodes) {
      result.push(
        new MathSubScript({
          children: atom.nodes,
          subScript: subNodes,
        })
      );
    } else if (supNodes) {
      result.push(
        new MathSuperScript({
          children: atom.nodes,
          superScript: supNodes,
        })
      );
    } else {
      result.push(...atom.nodes);
    }
  }

  return result.length > 0 ? result : [createBoldMathRun(latexToReadableMath(latex))];
}

/**
 * Construit un objet natif Word `DocxMath` en gras à partir d'une chaîne LaTeX
 */
function buildDocxMath(latex: string): DocxMath {
  const safeLatex = enforceMoroccanVectorNotation(latex);
  try {
    const nodes = parseLatexToDocxMathNodes(safeLatex);
    return new DocxMath({
      children: nodes,
    });
  } catch {
    return new DocxMath({
      children: [createBoldMathRun(latexToReadableMath(safeLatex))],
    });
  }
}

/**
 * Déclenche le téléchargement d'un Blob dans le navigateur
 */
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// =============================================================================
// 1. EXPORTATION EN DOCUMENT WORD (.DOCX) AVEC ÉQUATIONS OMML NATIVES
// =============================================================================

/**
 * Analyse une ligne contenant du texte, du gras (**...**), de l'italique (*...*)
 * et des formules mathématiques ($...$) pour produire des TextRun et DocxMath natifs.
 */
function parseDocxParagraphChildren(rawText: string): (TextRun | DocxMath)[] {
  const children: (TextRun | DocxMath)[] = [];
  // Découpe les formules $...$ d'abord
  const mathRegex = /(\$\$[\s\S]*?\$\$|\$[^$]+?\$)/g;
  const segments = rawText.split(mathRegex);

  for (const segment of segments) {
    if (!segment) continue;

    if (
      (segment.startsWith('$$') && segment.endsWith('$$') && segment.length > 4) ||
      (segment.startsWith('$') && segment.endsWith('$') && segment.length > 2)
    ) {
      const rawLatex = segment.startsWith('$$') ? segment.slice(2, -2).trim() : segment.slice(1, -1).trim();
      children.push(buildDocxMath(rawLatex));
      continue;
    }

    // Sinon, c'est du texte Markdown : on gère **gras** et `code`
    const formatRegex = /(\*\*.*?\*\*|`[^`]+`)/g;
    const textParts = segment.split(formatRegex);

    for (const part of textParts) {
      if (!part) continue;
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        const inner = part.slice(2, -2);
        children.push(
          new TextRun({
            text: inner.includes('\\') ? latexToReadableMath(inner) : inner,
            bold: true,
            font: 'Calibri',
            size: 22,
          })
        );
      } else if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        const inner = part.slice(1, -1);
        children.push(
          new TextRun({
            text: inner.includes('\\') ? latexToReadableMath(inner) : inner,
            bold: true,
            color: '0369A1',
            font: 'Cambria Math',
            size: 22,
          })
        );
      } else {
        // Si un fragment de texte contient des commandes LaTeX orphelines sans $, on les convertit proprement
        const cleanText = /\\[a-zA-Z]{2,}/.test(part) ? latexToReadableMath(part) : part;
        children.push(
          new TextRun({
            text: cleanText,
            font: 'Calibri',
            size: 22,
          })
        );
      }
    }
  }

  return children.length > 0 ? children : [new TextRun({ text: latexToReadableMath(rawText), font: 'Calibri', size: 22 })];
}

/**
 * Convertit un tableau Markdown en véritable tableau Word (vectoriel et éditable).
 */
function buildDocxTable(block: MarkdownTableBlock): Table {
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' };
  const alignmentFor = (index: number) => {
    const alignment = block.align[index] || 'left';
    return alignment === 'center'
      ? AlignmentType.CENTER
      : alignment === 'right'
      ? AlignmentType.RIGHT
      : AlignmentType.LEFT;
  };
  const columnWidth = Math.max(1, Math.floor(100 / Math.max(1, block.header.length)));

  const headerRow = new TableRow({
    tableHeader: true,
    children: block.header.map(
      (cell, index) =>
        new TableCell({
          width: { size: columnWidth, type: WidthType.PERCENTAGE },
          shading: { fill: '1E3A8A', type: ShadingType.CLEAR, color: 'auto' },
          margins: { top: 80, bottom: 80, left: 100, right: 100 },
          children: [
            new Paragraph({
              alignment: alignmentFor(index),
              children: [
                new TextRun({
                  text: latexToReadableMath(cell),
                  bold: true,
                  size: 20,
                  color: 'FFFFFF',
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        })
    ),
  });

  const bodyRows = block.rows.map(
    (row, rowIndex) =>
      new TableRow({
        children: row.map(
          (cell, cellIndex) =>
            new TableCell({
              width: { size: columnWidth, type: WidthType.PERCENTAGE },
              shading: {
                fill: rowIndex % 2 === 0 ? 'F8FAFC' : 'FFFFFF',
                type: ShadingType.CLEAR,
                color: 'auto',
              },
              margins: { top: 70, bottom: 70, left: 100, right: 100 },
              children: [
                new Paragraph({
                  alignment: alignmentFor(cellIndex),
                  children: parseDocxParagraphChildren(cell),
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: border,
      bottom: border,
      left: border,
      right: border,
      insideHorizontal: border,
      insideVertical: border,
    },
    rows: [headerRow, ...bodyRows],
  });
}

function docxLatexAlignment(align: LatexTableAlign) {
  return align === 'center'
    ? AlignmentType.CENTER
    : align === 'right'
    ? AlignmentType.RIGHT
    : AlignmentType.LEFT;
}

function buildDocxLatexCellChildren(content: string): (TextRun | DocxMath)[] {
  const trimmed = content.trim();
  if (!trimmed) return [new TextRun({ text: '', size: 20, font: 'Calibri' })];
  if (trimmed.includes('$')) return parseDocxParagraphChildren(trimmed);
  const looksLikeMath = /\\[a-zA-Z]+|[_^]/.test(trimmed);
  if (looksLikeMath) return [buildDocxMath(trimmed)];
  return parseDocxParagraphChildren(trimmed);
}

/**
 * Convertit un tableau LaTeX (array/tabular, avec \multicolumn) en véritable
 * tableau Word vectoriel et éditable (columnSpan, alignements, bordures).
 */
export function buildDocxLatexTable(block: LatexTableBlock): Table {
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' };
  const totalColumns = Math.max(
    1,
    ...block.rows.map((row) => row.cells.reduce((sum, cell) => sum + (cell.colSpan || 1), 0))
  );
  const cellWidthPercent = (colSpan: number) =>
    Math.max(1, Math.round(((colSpan || 1) / totalColumns) * 100));

  const rows = block.rows.map(
    (row, rowIndex) =>
      new TableRow({
        children: row.cells.map(
          (cell) =>
            new TableCell({
              columnSpan: cell.colSpan > 1 ? cell.colSpan : undefined,
              width: { size: cellWidthPercent(cell.colSpan), type: WidthType.PERCENTAGE },
              shading: {
                fill: rowIndex % 2 === 0 ? 'F8FAFC' : 'FFFFFF',
                type: ShadingType.CLEAR,
                color: 'auto',
              },
              margins: { top: 70, bottom: 70, left: 100, right: 100 },
              children: [
                new Paragraph({
                  alignment: docxLatexAlignment(cell.align),
                  children: buildDocxLatexCellChildren(cell.content),
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: border,
      bottom: border,
      left: border,
      right: border,
      insideHorizontal: border,
      insideVertical: border,
    },
    rows,
  });
}

/**
 * Génère un document Word (.docx) structuré avec de véritables équations Word (OMML)
 */
export async function exportToDocx(options: ExportOptions): Promise<void> {
  const branchName = options.branch === 'SM' ? 'Sciences Mathématiques (SM)' : 'Sciences Physiques (PC)';
  const dateStr =
    options.date ||
    new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  const docTitle = latexToReadableMath(
    options.title || `Résolution Physique-Chimie 2ème Bac ${options.branch || 'PC'}`
  );

  const paragraphs: (Paragraph | Table)[] = [];

  // En-tête officiel
  paragraphs.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: "ROYAUME DU MAROC — MINISTÈRE DE L'ÉDUCATION NATIONALE",
          size: 18,
          color: '64748B',
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: `BACCALAURÉAT NATIONAL (BIOF) — FILIÈRE 2ÈME BAC ${options.branch === 'SM' ? 'SM' : 'PC'}`,
          bold: true,
          size: 21,
          color: '1E3A8A',
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 280 },
      children: [
        new TextRun({
          text: docTitle,
          bold: true,
          size: 30,
          color: '0F172A',
          font: 'Calibri',
        }),
      ],
    })
  );

  // Cartouche d'informations
  const infoTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            shading: { fill: 'F8FAFC', type: ShadingType.CLEAR, color: 'auto' },
            children: [
              new Paragraph({
                spacing: { before: 60, after: 40 },
                children: [
                  new TextRun({ text: 'Professeur / Coach : ', bold: true, size: 20, font: 'Calibri' }),
                  new TextRun({ text: 'Si Driss (BIOF Maroc)', size: 20, font: 'Calibri' }),
                ],
              }),
              new Paragraph({
                spacing: { after: 60 },
                children: [
                  new TextRun({ text: 'Filière : ', bold: true, size: 20, font: 'Calibri' }),
                  new TextRun({ text: branchName, size: 20, font: 'Calibri' }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            shading: { fill: 'F8FAFC', type: ShadingType.CLEAR, color: 'auto' },
            children: [
              new Paragraph({
                spacing: { before: 60, after: 40 },
                children: [
                  new TextRun({ text: 'Date : ', bold: true, size: 20, font: 'Calibri' }),
                  new TextRun({ text: dateStr, size: 20, font: 'Calibri' }),
                ],
              }),
              new Paragraph({
                spacing: { after: 60 },
                children: [
                  new TextRun({ text: 'Cadre de référence : ', bold: true, size: 20, font: 'Calibri' }),
                  new TextRun({ text: 'Session Officielle 2ème Bac', size: 20, font: 'Calibri' }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
  paragraphs.push(infoTable);
  paragraphs.push(new Paragraph({ spacing: { after: 260 }, children: [] }));

  // Normalisation préalable des blocs mathématiques multi-lignes
  const normalizedContent = normalizeMathInMarkdown(options.content);
  const rawLines = normalizedContent.split('\n');
  const docxTables = new Map(
    findMarkdownTables(normalizedContent).map((table) => [table.startLine, table] as const)
  );
  const docxLatexTables = findLatexTablesWithLines(normalizedContent);
  const docxGraphics = findGraphicFenceBlocksWithLines(normalizedContent);
  const renderedDocxGraphics = new Map<number, RenderedGraphicImage>();
  for (const [startLine, entry] of docxGraphics) {
    const image = await renderGraphicBlockToPng(entry.block, 1400);
    if (image) renderedDocxGraphics.set(startLine, image);
  }

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim();
    if (!line || line === '---' || line === '***') {
      paragraphs.push(new Paragraph({ spacing: { after: 100 }, children: [] }));
      continue;
    }

    const graphicEntry = docxGraphics.get(i);
    if (graphicEntry) {
      const image = renderedDocxGraphics.get(i);
      if (image) {
        const displayWidth = 600;
        const displayHeight = Math.round(displayWidth * (image.height / image.width));
        paragraphs.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 120 },
            children: [
              new ImageRun({
                type: 'png',
                data: image.bytes,
                transformation: { width: displayWidth, height: displayHeight },
              }),
            ],
          })
        );
      } else {
        paragraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: '[Graphique scientifique non exportable pour ce bloc]',
                italics: true,
                size: 18,
                color: '64748B',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
      i = graphicEntry.endLine;
      continue;
    }

    const latexTableEntry = docxLatexTables.get(i);
    if (latexTableEntry) {
      paragraphs.push(buildDocxLatexTable(latexTableEntry.block));
      paragraphs.push(new Paragraph({ spacing: { after: 140 }, children: [] }));
      i = latexTableEntry.endLine;
      continue;
    }

    const markdownTable = docxTables.get(i);
    if (markdownTable) {
      paragraphs.push(buildDocxTable(markdownTable));
      paragraphs.push(new Paragraph({ spacing: { after: 140 }, children: [] }));
      i = markdownTable.endLine;
      continue;
    }

    // Titres Markdown (avec support des formules dans les titres !)
    if (line.startsWith('# ')) {
      paragraphs.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 260, after: 120 },
          children: parseDocxParagraphChildren(line.replace(/^#\s+/, '').trim()),
        })
      );
    } else if (line.startsWith('## ')) {
      paragraphs.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 220, after: 100 },
          children: parseDocxParagraphChildren(line.replace(/^##\s+/, '').trim()),
        })
      );
    } else if (line.startsWith('### ') || line.startsWith('#### ')) {
      paragraphs.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 180, after: 80 },
          children: parseDocxParagraphChildren(line.replace(/^#{3,4}\s+/, '').trim()),
        })
      );
    } else if (line.startsWith('$$') && line.endsWith('$$') && line.length > 4) {
      // Bloc d'équation majeure centrée en gras SANS cadre contraignant
      const eqLatex = unwrapBoxedLatex(line.slice(2, -2).trim());
      paragraphs.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 240, after: 240 },
          children: [buildDocxMath(eqLatex)],
        })
      );
    } else if (line.startsWith('- ') || line.startsWith('* ') || line.startsWith('• ')) {
      // Liste à puces
      const bulletText = line.replace(/^([-*•])\s+/, '').trim();
      paragraphs.push(
        new Paragraph({
          bullet: { level: 0 },
          children: parseDocxParagraphChildren(bulletText),
          spacing: { after: 100 },
        })
      );
    } else if (/^\d+\.\s/.test(line)) {
      // Liste numérotée
      const textWithoutNum = line.replace(/^\d+\.\s*/, '').trim();
      const numMatch = line.match(/^\d+/);
      const num = numMatch ? numMatch[0] : '1';
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${num}. `, bold: true, color: '1E3A8A', font: 'Calibri', size: 22 }),
            ...parseDocxParagraphChildren(textWithoutNum),
          ],
          spacing: { after: 110 },
        })
      );
    } else {
      // Paragraphe classique avec formules mathématiques natives intégrées
      paragraphs.push(
        new Paragraph({
          children: parseDocxParagraphChildren(line),
          spacing: { after: 130 },
          alignment: AlignmentType.JUSTIFIED,
        })
      );
    }
  }

  // Pied de page / signature de Si Driss
  paragraphs.push(
    new Paragraph({ spacing: { before: 360 }, children: [] }),
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      children: [
        new TextRun({
          text: '— Corrigé officiel généré par Si Driss (2ème Bac BIOF Maroc)',
          italics: true,
          size: 18,
          color: '64748B',
          font: 'Calibri',
        }),
      ],
    })
  );

  const doc = new DocxDocument({
    sections: [
      {
        properties: {},
        children: paragraphs,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const cleanFilename = (options.title || 'corrigé_si_driss')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 40);
  downloadBlob(blob, `${cleanFilename}.docx`);
}

// =============================================================================
// 2. EXPORTATION EN DOCUMENT PDF (.PDF) AVEC RENDU MATHÉMATIQUE KATEX HAUTE DÉFINITION
// =============================================================================

/**
 * html2canvas interprète mal les fractions KaTeX basées sur `.vlist` (hauteurs
 * nulles + décalages relatifs `top` en em) : la barre de fraction finit au niveau
 * du numérateur. On remplace donc chaque `.mfrac` par un empilement inline-block
 * classique (numérateur / barre 1px / dénominateur) que le rendu raster gère.
 */
function flattenKatexFractionsForPdf(root: HTMLElement, doc: Document): void {
  const fractions = Array.from(root.querySelectorAll<HTMLElement>('.mfrac')).reverse();

  for (const fraction of fractions) {
    if (!fraction.isConnected) continue;
    const fracLine = fraction.querySelector<HTMLElement>('.frac-line');
    if (!fracLine) continue;
    const lineWrapper = fracLine.parentElement;
    const vlist = lineWrapper?.parentElement;
    if (!vlist) continue;

    const entries: { top: number; html: string }[] = [];
    for (const child of Array.from(vlist.children) as HTMLElement[]) {
      if (child === lineWrapper) continue;
      const content = Array.from(child.children).find(
        (grandChild) => !grandChild.classList.contains('pstrut')
      );
      if (!content) continue;
      entries.push({
        top: Number.parseFloat(child.style.top || '0') || 0,
        html: content.innerHTML,
      });
    }
    if (entries.length < 2) continue;

    // Dans KaTeX, le numérateur a le `top` le plus négatif, le dénominateur le moins négatif.
    entries.sort((a, b) => a.top - b.top);
    const numeratorHtml = entries[0].html;
    const denominatorHtml = entries[entries.length - 1].html;

    const replacement = doc.createElement('span');
    replacement.className = 'katex-mfrac-export';
    replacement.setAttribute(
      'style',
      'display:inline-block;vertical-align:middle;text-align:center;margin:0 0.14em;line-height:1.15;'
    );
    replacement.innerHTML =
      `<span style="display:block;text-align:center;padding:0 0.14em 1px;">${numeratorHtml}</span>` +
      `<span style="display:block;height:1px;min-height:1px;background-color:#0f172a;width:100%;"></span>` +
      `<span style="display:block;text-align:center;padding:1px 0.14em 0;">${denominatorHtml}</span>`;

    fraction.replaceWith(replacement);
  }
}

/**
 * Échappe les caractères HTML spéciaux
 */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Convertit un segment contenant du Markdown (**gras**, *italique*, `code`) et des formules `$...$`
 * en HTML avec rendu mathématique KaTeX authentique.
 */
function renderInlineMarkdownAndMathToHtml(rawText: string): string {
  if (!rawText) return '';

  const mathRegex = /(\$\$[\s\S]*?\$\$|\$[^$]+?\$)/g;
  const parts = rawText.split(mathRegex);

  return parts
    .map((part) => {
      if (!part) return '';

      if (
        (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) ||
        (part.startsWith('$') && part.endsWith('$') && part.length > 2)
      ) {
        const isDisplay = part.startsWith('$$');
        const latexCode = enforceMoroccanVectorNotation(
          unwrapBoxedLatex((isDisplay ? part.slice(2, -2) : part.slice(1, -1)).trim())
        );
        const result = renderKatexWithWatchdog(latexCode, isDisplay);
        if (result.status === 'fallback') {
          return `<strong class="math-fallback">${escapeHtml(latexToReadableMath(latexCode))}</strong>`;
        }
        return `<strong class="math-bold">${result.html}</strong>`;
      }

      // Si le texte hors $ contient malgré tout une formule LaTeX oubliée (ex: \tau, \frac{...})
      let processedText = part;
      if (/\\(frac|dfrac|sqrt|vec|sum|int|tau|omega|Omega|Delta|lambda|pi|theta|alpha|beta|cdot|times|rightleftharpoons|ce|pu|text|longrightarrow|mathrm)/.test(processedText)) {
        try {
          processedText = latexToReadableMath(processedText);
        } catch {
          // ignore
        }
      }

      let safe = escapeHtml(processedText);
      // Gras **...**
      safe = safe.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      // Italique *...*
      safe = safe.replace(/\*(.*?)\*/g, '<em>$1</em>');
      // Code inline `...`
      safe = safe.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
      return safe;
    })
    .join('');
}

/**
 * Tableau Markdown -> tableau HTML vectoriel (bordures, texte et KaTeX).
 * Utilisé dans l'iframe d'impression PDF avant la capture haute définition.
 */
function renderMarkdownTableToHtml(block: MarkdownTableBlock): string {
  const alignStyle = (index: number) => {
    const alignment = block.align[index] || 'left';
    return `text-align:${alignment};`;
  };
  const header = block.header
    .map(
      (cell, index) =>
        `<th style="${alignStyle(index)}">${renderInlineMarkdownAndMathToHtml(cell)}</th>`
    )
    .join('');
  const body = block.rows
    .map(
      (row, rowIndex) =>
        `<tr class="${rowIndex % 2 === 0 ? 'even' : 'odd'}">${row
          .map(
            (cell, index) =>
              `<td style="${alignStyle(index)}">${renderInlineMarkdownAndMathToHtml(cell)}</td>`
          )
          .join('')}</tr>`
    )
    .join('');
  return `<table class="pdf-vector-table"><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table>`;
}

/**
 * Rend une cellule de tableau LaTeX en HTML pour le PDF : formule KaTeX
 * (avec réparation watchdog/mhchem) si la cellule contient du LaTeX, texte sinon.
 */
function renderLatexCellToHtml(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) return '';

  if (trimmed.includes('$')) {
    return renderInlineMarkdownAndMathToHtml(trimmed);
  }

  const looksLikeMath = /\\[a-zA-Z]+|[_^]/.test(trimmed);
  if (looksLikeMath) {
    const latexCode = enforceMoroccanVectorNotation(unwrapBoxedLatex(trimmed));
    const result = renderKatexWithWatchdog(latexCode, false);
    if (result.status === 'fallback') {
      return `<strong class="math-fallback">${escapeHtml(latexToReadableMath(trimmed))}</strong>`;
    }
    return `<strong class="math-bold">${result.html}</strong>`;
  }

  return renderInlineMarkdownAndMathToHtml(trimmed);
}

/**
 * Tableau LaTeX (array/tabular) -> tableau HTML pour l'iframe d'impression PDF.
 * Supporte colspan (\multicolumn), alignements et cellules mathématiques KaTeX.
 */
function renderLatexArrayTableToHtml(block: LatexTableBlock): string {
  const alignStyle = (align: LatexTableAlign) => `text-align:${align};`;
  const body = block.rows
    .map(
      (row, rowIndex) =>
        `<tr class="${rowIndex % 2 === 0 ? 'even' : 'odd'}">${row.cells
          .map(
            (cell) =>
              `<td${cell.colSpan > 1 ? ` colspan="${cell.colSpan}"` : ''} style="${alignStyle(
                cell.align
              )}">${renderLatexCellToHtml(cell.content)}</td>`
          )
          .join('')}</tr>`
    )
    .join('');
  return `<table class="pdf-vector-table latex-array-table"><tbody>${body}</tbody></table>`;
}

/**
 * Dessine un tableau en vectoriel dans le PDF (texte + traits, sans raster).
 * Les formules sont converties en notation lisible ; le rendu Word conserve
 * quant à lui les équations natives.
 */
export function drawVectorTable(
  pdf: jsPDF,
  block: MarkdownTableBlock,
  xMm: number,
  yMm: number,
  widthMm: number,
  maxHeightMm: number
): void {
  const columns = Math.max(1, block.header.length);
  const columnWidth = widthMm / columns;
  const padding = 1.4;
  const fontSize = 8.2;
  const lineHeight = 3.5;
  const headerFill: [number, number, number] = [30, 58, 138];
  const evenFill: [number, number, number] = [248, 250, 252];
  const border: [number, number, number] = [203, 213, 225];
  const textColor: [number, number, number] = [30, 41, 59];

  const cleanCell = (cell: string) =>
    latexToReadableMath(cell)
      .replace(/\*\*/g, '')
      .replace(/`/g, '')
      .replace(/\$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(fontSize);

  const rows = [{ cells: block.header, header: true }, ...block.rows.map((cells) => ({ cells, header: false }))];
  const rowHeights = rows.map((row) => {
    let lines = 1;
    for (const cell of row.cells) {
      pdf.setFont('helvetica', row.header ? 'bold' : 'normal');
      const wrapped = pdf.splitTextToSize(cleanCell(cell), Math.max(6, columnWidth - padding * 2));
      lines = Math.max(lines, Array.isArray(wrapped) ? wrapped.length : 1);
    }
    return Math.max(7, lines * lineHeight + padding * 2);
  });

  const rawTotalHeight = rowHeights.reduce((sum, h) => sum + h, 0);
  const scale =
    rawTotalHeight > maxHeightMm && rawTotalHeight > 0
      ? Math.max(0.65, maxHeightMm / rawTotalHeight)
      : 1;
  const effectiveFontSize = fontSize * scale;
  const effectiveLineHeight = lineHeight * scale;
  const effectivePadding = padding * scale;

  let y = yMm;
  rows.forEach((row, rowIndex) => {
    const rowHeight = rowHeights[rowIndex] * scale;
    pdf.setFont('helvetica', row.header ? 'bold' : 'normal');
    pdf.setFontSize(effectiveFontSize);
    if (row.header) {
      pdf.setFillColor(...headerFill);
      pdf.rect(xMm, y, widthMm, rowHeight, 'F');
    } else if (rowIndex % 2 === 0) {
      pdf.setFillColor(...evenFill);
      pdf.rect(xMm, y, widthMm, rowHeight, 'F');
    }

    pdf.setDrawColor(...border);
    pdf.setLineWidth(0.2);
    pdf.rect(xMm, y, widthMm, rowHeight, 'S');

    row.cells.forEach((cell, columnIndex) => {
      const cellX = xMm + columnIndex * columnWidth;
      if (columnIndex > 0) pdf.line(cellX, y, cellX, y + rowHeight);

      const wrapped = pdf.splitTextToSize(
        cleanCell(cell),
        Math.max(6, columnWidth - padding * 2)
      ) as string[];
      const alignment = block.align[columnIndex] || 'left';
      const textX =
        alignment === 'center'
          ? cellX + columnWidth / 2
          : alignment === 'right'
          ? cellX + columnWidth - padding
          : cellX + padding;
      const cellColor: [number, number, number] = row.header ? [255, 255, 255] : textColor;
      pdf.setTextColor(cellColor[0], cellColor[1], cellColor[2]);
      wrapped.slice(0, 6).forEach((line, lineIndex) => {
        pdf.text(line, textX, y + effectivePadding + 2.6 * scale + lineIndex * effectiveLineHeight, {
          align: alignment === 'center' ? 'center' : alignment === 'right' ? 'right' : 'left',
        });
      });
    });

    y += rowHeight;
  });
}

/**
 * Génère un PDF A4 haute résolution où chaque formule mathématique est rendue avec KaTeX
 * dans un conteneur isolé (sans conflit CSS oklch) et découpé intelligemment bloc par bloc.
 */
export async function exportToPdf(options: ExportOptions): Promise<void> {
  const branchName =
    options.branch === 'SM' ? '2ème Bac SM (Sciences Mathématiques)' : '2ème Bac PC (Sciences Physiques)';
  const dateStr =
    options.date ||
    new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  const docTitle = latexToReadableMath(options.title || `Résolution Physique-Chimie — ${options.branch || 'PC'}`);
  const cleanFilename = (options.title || 'corrige_si_driss')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 40);

  const normalizedContent = normalizeMathInMarkdown(options.content);
  const rawLines = normalizedContent.split('\n');
  const pdfTables = new Map(
    findMarkdownTables(normalizedContent).map((table) => [table.startLine, table] as const)
  );
  const pdfLatexTables = findLatexTablesWithLines(normalizedContent);
  const pdfGraphics = findGraphicFenceBlocksWithLines(normalizedContent);
  const renderedPdfGraphics = new Map<number, RenderedGraphicImage>();
  for (const [startLine, entry] of pdfGraphics) {
    const image = await renderGraphicBlockToPng(entry.block, 1400);
    if (image) renderedPdfGraphics.set(startLine, image);
  }

  // Construction des blocs HTML individuels (.pdf-block) pour éviter toute coupure d'équation entre 2 pages
  const htmlBlocks: string[] = [];

  // Cartouche d'en-tête officiel sur la 1ère page
  htmlBlocks.push(`
    <div class="pdf-block header-banner">
      <div class="header-top">ROYAUME DU MAROC — MINISTÈRE DE L'ÉDUCATION NATIONALE — BACCALAURÉAT BIOF</div>
      <div class="header-title">${escapeHtml(docTitle)}</div>
      <div class="header-meta">
        <span><strong>Filière :</strong> ${escapeHtml(branchName)}</span>
        <span>•</span>
        <span><strong>Date :</strong> ${escapeHtml(dateStr)}</span>
        <span>•</span>
        <span><strong>Professeur :</strong> Si Driss</span>
      </div>
    </div>
  `);

  for (let i = 0; i < rawLines.length; i++) {
    const rawLine = rawLines[i].trim();
    if (!rawLine) continue;

    if (rawLine === '---' || rawLine === '***') {
      htmlBlocks.push(`<div class="pdf-block divider"></div>`);
      continue;
    }

    const graphicEntry = pdfGraphics.get(i);
    if (graphicEntry) {
      const image = renderedPdfGraphics.get(i);
      if (image) {
        htmlBlocks.push(
          `<div class="pdf-block graph-block"><img src="${image.dataUrl}" alt="Graphique scientifique" width="${image.width}" height="${image.height}" style="display:block;width:100%;max-width:660px;height:auto;margin:0 auto;border:1px solid #e2e8f0;border-radius:8px;background:#ffffff;" /></div>`
        );
      } else {
        htmlBlocks.push(
          `<div class="pdf-block p-block" style="color:#64748b;font-style:italic;">Graphique scientifique non exportable pour ce bloc.</div>`
        );
      }
      i = graphicEntry.endLine;
      continue;
    }

    const latexTableEntry = pdfLatexTables.get(i);
    if (latexTableEntry) {
      htmlBlocks.push(
        `<div class="pdf-block table-block latex-table-block">${renderLatexArrayTableToHtml(
          latexTableEntry.block
        )}</div>`
      );
      i = latexTableEntry.endLine;
      continue;
    }

    const markdownTable = pdfTables.get(i);
    if (markdownTable) {
      htmlBlocks.push(
        `<div class="pdf-block table-block" data-table-key="${markdownTable.startLine}">${renderMarkdownTableToHtml(markdownTable)}</div>`
      );
      i = markdownTable.endLine;
      continue;
    }

    if (rawLine.startsWith('# ')) {
      const inner = renderInlineMarkdownAndMathToHtml(rawLine.replace(/^#\s+/, '').trim());
      htmlBlocks.push(`<div class="pdf-block h1-block">${inner}</div>`);
      continue;
    }

    if (rawLine.startsWith('## ')) {
      const inner = renderInlineMarkdownAndMathToHtml(rawLine.replace(/^##\s+/, '').trim());
      htmlBlocks.push(`<div class="pdf-block h2-block">${inner}</div>`);
      continue;
    }

    if (rawLine.startsWith('### ') || rawLine.startsWith('#### ')) {
      const inner = renderInlineMarkdownAndMathToHtml(rawLine.replace(/^#{3,4}\s+/, '').trim());
      htmlBlocks.push(`<div class="pdf-block h3-block">${inner}</div>`);
      continue;
    }

    if (rawLine.startsWith('$$') && rawLine.endsWith('$$') && rawLine.length > 4) {
      const eqLatex = unwrapBoxedLatex(rawLine.slice(2, -2).trim());
      const eqResult = renderKatexWithWatchdog(eqLatex, true);
      const renderedEq =
        eqResult.status === 'fallback'
          ? `<div class="math-fallback"><strong>${escapeHtml(latexToReadableMath(eqLatex))}</strong></div>`
          : eqResult.html;
      htmlBlocks.push(`<div class="pdf-block eq-block">${renderedEq}</div>`);
      continue;
    }

    if (rawLine.startsWith('- ') || rawLine.startsWith('* ') || rawLine.startsWith('• ')) {
      const bulletContent = renderInlineMarkdownAndMathToHtml(rawLine.replace(/^([-*•])\s+/, '').trim());
      htmlBlocks.push(`
        <div class="pdf-block list-block">
          <span class="bullet-dot">•</span>
          <div class="list-text">${bulletContent}</div>
        </div>
      `);
      continue;
    }

    if (/^\d+\.\s/.test(rawLine)) {
      const match = rawLine.match(/^(\d+\.)\s*(.*)/);
      const numLabel = match ? match[1] : '1.';
      const itemContent = renderInlineMarkdownAndMathToHtml(match ? match[2] : rawLine);
      htmlBlocks.push(`
        <div class="pdf-block list-block">
          <span class="num-label">${escapeHtml(numLabel)}</span>
          <div class="list-text">${itemContent}</div>
        </div>
      `);
      continue;
    }

    const pContent = renderInlineMarkdownAndMathToHtml(rawLine);
    htmlBlocks.push(`<div class="pdf-block p-block">${pContent}</div>`);
  }

  // Signature de fin de document
  htmlBlocks.push(`
    <div class="pdf-block signature-block">
      — Corrigé officiel vérifié par <strong>Si Driss</strong> • Programme National 2ème Bac BIOF Maroc
    </div>
  `);

  // Récupère les règles CSS KaTeX et @font-face déjà chargées dans l'application (en filtrant oklch)
  let extractedKatexCss = '';
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        const rules = sheet.cssRules || [];
        for (const rule of Array.from(rules)) {
          const text = rule.cssText || '';
          if ((text.includes('katex') || text.includes('KaTeX')) && !text.includes('oklch')) {
            extractedKatexCss += text + '\n';
          }
        }
      } catch {
        // Ignore cross-origin stylesheet access errors
      }
    }
  } catch {
    // Ignore
  }

  // Création d'un iframe hors-écran isolé pour garantir un rendu KaTeX parfait sans interférence CSS oklch()
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-9999px';
  iframe.style.top = '0';
  iframe.style.width = '794px';
  iframe.style.height = '1123px';
  iframe.style.border = 'none';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  // html2canvas mesure les métriques de police avec une sonde <img> 1x1 insérée dans le
  // document principal. Les resets CSS modernes (Tailwind : `img { display: block }`)
  // cassent cette sonde et décalent verticalement le texte (barres de fraction
  // traversant le numérateur, exposants/sous-exposants décalés). On force la sonde
  // en inline le temps de la capture.
  const fontProbeFix = document.createElement('style');
  fontProbeFix.setAttribute('data-sidriss-pdf-font-probe-fix', 'true');
  fontProbeFix.textContent =
    'img[src^="data:image/gif;base64,R0lGODlhAQAB"]{display:inline !important;}';
  document.head.appendChild(fontProbeFix);

  try {
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) throw new Error('Impossible d initialiser le moteur de rendu PDF.');

    iframeDoc.open();
    iframeDoc.write(`
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8" />
        <style>
          ${extractedKatexCss}
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          body {
            width: 714px;
            margin: 0 auto;
            padding: 12px 0;
            background-color: #ffffff;
            color: #0f172a;
            font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
            font-size: 14px;
            line-height: 1.65;
          }
          .pdf-block {
            width: 100%;
            margin-bottom: 10px;
            background-color: #ffffff;
          }
          .header-banner {
            background-color: #0f172a;
            color: #ffffff;
            padding: 18px 22px;
            border-radius: 10px;
            border-left: 6px solid #f59e0b;
            margin-bottom: 18px;
          }
          .header-top {
            color: #f59e0b;
            font-size: 10.5px;
            font-weight: 700;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            margin-bottom: 6px;
          }
          .header-title {
            color: #ffffff;
            font-size: 19px;
            font-weight: 800;
            line-height: 1.3;
            margin-bottom: 8px;
          }
          .header-meta {
            color: #cbd5e1;
            font-size: 11.5px;
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .h1-block {
            font-size: 17px;
            font-weight: 800;
            color: #0f172a;
            padding-top: 10px;
            padding-bottom: 6px;
            border-bottom: 2px solid #f59e0b;
            margin-top: 8px;
            margin-bottom: 12px;
          }
          .h2-block {
            font-size: 15.5px;
            font-weight: 700;
            color: #1e3a8a;
            padding-top: 8px;
            padding-bottom: 4px;
            border-bottom: 1px solid #dbeafe;
            margin-top: 6px;
            margin-bottom: 10px;
          }
          .h3-block {
            font-size: 14.5px;
            font-weight: 700;
            color: #334155;
            padding-top: 6px;
            margin-bottom: 6px;
          }
          .p-block {
            color: #1e293b;
            text-align: justify;
            margin-bottom: 9px;
          }
          .list-block {
            display: flex;
            align-items: flex-start;
            gap: 8px;
            margin-bottom: 8px;
            padding-left: 4px;
          }
          .bullet-dot {
            color: #d97706;
            font-weight: 800;
            font-size: 16px;
            line-height: 1.4;
            flex-shrink: 0;
          }
          .num-label {
            color: #1e3a8a;
            font-weight: 700;
            min-width: 20px;
            flex-shrink: 0;
          }
          .list-text {
            flex: 1;
            color: #1e293b;
          }
          .eq-block {
            padding: 16px 8px;
            margin: 14px 0;
            text-align: center;
            overflow: visible !important;
            line-height: 2.2;
            font-weight: 700;
          }
          .math-bold,
          .math-fallback {
            font-weight: 700 !important;
          }
          .divider {
            height: 1px;
            background-color: #e2e8f0;
            margin: 14px 0;
          }
          .inline-code {
            font-family: monospace;
            background-color: #f1f5f9;
            color: #0369a1;
            padding: 1px 5px;
            border-radius: 4px;
            font-size: 0.92em;
          }
          .table-block {
            width: 100%;
            margin: 10px 0 14px;
          }
          .pdf-vector-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12.5px;
            color: #1e293b;
          }
          .pdf-vector-table th,
          .pdf-vector-table td {
            border: 1px solid #cbd5e1;
            padding: 6px 8px;
            vertical-align: top;
          }
          .pdf-vector-table th {
            background: #1e3a8a;
            color: #ffffff;
            font-weight: 700;
          }
          .pdf-vector-table tr.even td {
            background: #f8fafc;
          }
          .pdf-vector-table tr.odd td {
            background: #ffffff;
          }
          .pdf-vector-table .katex {
            font-size: 1em !important;
          }
          .latex-array-table td {
            vertical-align: middle;
            line-height: 1.5;
          }
          .graph-block {
            margin: 10px 0 14px;
            text-align: center;
          }
          .graph-block img {
            max-width: 100%;
          }
          .signature-block {
            margin-top: 22px;
            padding-top: 10px;
            border-top: 1px solid #e2e8f0;
            text-align: right;
            font-size: 11.5px;
            color: #64748b;
            font-style: italic;
          }
          /* Ajustements KaTeX sur fond blanc académique : en gras, sans aucun cadre, hauteur libre */
          .katex,
          .katex * {
            font-weight: 700 !important;
            color: #0f172a !important;
          }
          .katex {
            font-size: 1.1em !important;
            line-height: 1.8 !important;
          }
          .eq-block .katex {
            font-size: 1.22em !important;
            color: #0f172a !important;
          }
          .katex .fbox,
          .katex .boxed {
            border: none !important;
            padding: 0 !important;
            background: transparent !important;
          }
          /* html2canvas ne dessine pas toujours le border-bottom de .frac-line :
             on le remplace par un fond explicite de 1px pour éviter les barres manquantes. */
          .katex .mfrac .frac-line,
          .katex .frac-line {
            border-bottom: none !important;
            background-color: #0f172a !important;
            height: 1px !important;
            min-height: 1px !important;
            display: inline-block !important;
            width: 100% !important;
          }
          .katex-display {
            margin: 0 !important;
            padding: 10px 0 !important;
            overflow: visible !important;
          }
        </style>
      </head>
      <body>
        <div id="pdf-root">${htmlBlocks.join('\n')}</div>
        <div id="pdf-stage"></div>
      </body>
      </html>
    `);
    iframeDoc.close();

    // Corrige le rendu des fractions KaTeX avant la mesure et la capture html2canvas.
    const pdfRootForFractions = iframeDoc.getElementById('pdf-root');
    if (pdfRootForFractions) {
      flattenKatexFractionsForPdf(pdfRootForFractions, iframeDoc);
    }

    // Attend que la feuille de style KaTeX et les polices soient prêtes
    await new Promise<void>((resolve) => {
      const checkReady = () => {
        if (iframeDoc.fonts && iframeDoc.fonts.ready) {
          iframeDoc.fonts.ready.then(() => setTimeout(resolve, 120)).catch(() => setTimeout(resolve, 120));
        } else {
          setTimeout(resolve, 250);
        }
      };
      if (iframeDoc.readyState === 'complete') {
        checkReady();
      } else {
        iframe.onload = checkReady;
        setTimeout(checkReady, 400);
      }
    });

    // Attend le décodage des images (graphiques exportés en data URL PNG)
    const iframeImages = Array.from(iframeDoc.images || []);
    await Promise.all(
      iframeImages.map((image) =>
        image.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              image.onload = () => resolve();
              image.onerror = () => resolve();
            })
      )
    );

    const rootEl = iframeDoc.getElementById('pdf-root');
    const stageEl = iframeDoc.getElementById('pdf-stage');
    if (!rootEl || !stageEl) throw new Error('Conteneur PDF introuvable.');

    const blockEls = Array.from(rootEl.querySelectorAll('.pdf-block')) as HTMLElement[];

    // Dimensions A4 en mm : 210 x 297
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidthMm = 210;
    const pageHeightMm = 297;
    const marginX = 14;
    const headerHeightMm = 13;
    const footerHeightMm = 12;
    const usableWidthMm = pageWidthMm - marginX * 2; // 182 mm
    const usableHeightMm = pageHeightMm - headerHeightMm - footerHeightMm; // 272 mm

    // Regroupe les blocs HTML en pages afin qu'aucune formule ou ligne ne soit coupée en deux
    const containerWidthPx = 714;
    const pxPerMm = containerWidthPx / usableWidthMm;
    const maxPageHeightPx = Math.floor(usableHeightMm * pxPerMm);

    const pagesBlocks: HTMLElement[][] = [];
    let currentPage: HTMLElement[] = [];
    let currentHeightPx = 0;

    for (const blockEl of blockEls) {
      const blockHeight = Math.max(blockEl.offsetHeight, blockEl.scrollHeight) + 14;
      if (currentPage.length > 0 && currentHeightPx + blockHeight > maxPageHeightPx) {
        pagesBlocks.push(currentPage);
        currentPage = [blockEl];
        currentHeightPx = blockHeight;
      } else {
        currentPage.push(blockEl);
        currentHeightPx += blockHeight;
      }
    }
    if (currentPage.length > 0) {
      pagesBlocks.push(currentPage);
    }

    // Masque le conteneur de mesure initial pendant la capture des pages
    rootEl.style.display = 'none';

    const totalPages = pagesBlocks.length;

    // Rendu page par page à haute résolution (scale: 2)
    for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
      if (pageIdx > 0) {
        pdf.addPage();
      }

      // En-tête vectoriel de page
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(100, 116, 139);
      pdf.text('Si Driss — Professeur 2ème Bac BIOF Maroc', marginX, 8.5);
      pdf.text(branchName, pageWidthMm - marginX, 8.5, { align: 'right' });
      pdf.setDrawColor(226, 232, 240);
      pdf.setLineWidth(0.3);
      pdf.line(marginX, 10.5, pageWidthMm - marginX, 10.5);

      // Crée un conteneur de page dédié dans l'iframe
      const pageContainer = iframeDoc.createElement('div');
      pageContainer.style.width = '714px';
      pageContainer.style.backgroundColor = '#ffffff';
      pageContainer.style.padding = '4px 0';
      pageContainer.style.position = 'relative';

      for (const b of pagesBlocks[pageIdx]) {
        pageContainer.appendChild(b.cloneNode(true));
      }

      const vectorTableEls = Array.from(
        pageContainer.querySelectorAll<HTMLElement>('[data-table-key]')
      );
      // Le tableau est masqué dans la capture raster puis redessiné en vectoriel.
      for (const tableEl of vectorTableEls) {
        tableEl.style.visibility = 'hidden';
      }

      stageEl.innerHTML = '';
      stageEl.appendChild(pageContainer);

      const canvas = await html2canvas(pageContainer, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        windowWidth: 794,
      });

      // (M16) JPEG qualité 0.92 : fichier beaucoup plus léger que le PNG pour un
      // rendu de texte équivalent, et encodage nettement plus rapide.
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const renderedWidthMm = usableWidthMm;
      const renderedHeightMm = Math.min(
        usableHeightMm,
        (canvas.height / canvas.width) * renderedWidthMm
      );

      pdf.addImage(imgData, 'JPEG', marginX, headerHeightMm, renderedWidthMm, renderedHeightMm);

      // Redessine les tableaux en vectoriel par-dessus la zone laissée blanche.
      const pxToMm = renderedWidthMm / containerWidthPx;
      for (const tableEl of vectorTableEls) {
        const key = Number(tableEl.dataset.tableKey);
        const tableBlock = pdfTables.get(key);
        if (!tableBlock) continue;
        drawVectorTable(
          pdf,
          tableBlock,
          marginX,
          headerHeightMm + tableEl.offsetTop * pxToMm,
          usableWidthMm,
          tableEl.offsetHeight * pxToMm
        );
      }

      // (M16) Progression visible + rend la main au thread principal entre chaque
      // page pour ne pas geler l'interface pendant l'export.
      options.onProgress?.(pageIdx + 1, totalPages);
      await new Promise((resolve) => setTimeout(resolve, 0));

      // Pied de page vectoriel numéroté
      pdf.setDrawColor(226, 232, 240);
      pdf.setLineWidth(0.3);
      pdf.line(marginX, pageHeightMm - 10, pageWidthMm - marginX, pageHeightMm - 10);
      pdf.setFont('helvetica', 'italic');
      pdf.setFontSize(8);
      pdf.setTextColor(100, 116, 139);
      pdf.text('Conforme au Cadre de Référence Officiel — Physique-Chimie', marginX, pageHeightMm - 6);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`Page ${pageIdx + 1} / ${totalPages}`, pageWidthMm - marginX, pageHeightMm - 6, {
        align: 'right',
      });
    }

    pdf.save(`${cleanFilename}.pdf`);
  } finally {
    fontProbeFix.remove();
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}
