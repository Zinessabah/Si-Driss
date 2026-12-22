import React, { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import {
  ScientificGraphicsRenderer,
  ScientificSvgCard,
  GraphicSpec,
  MindMapSpec,
  MindMapNode,
} from './ScientificGraphicsRenderer';
import { enforceMoroccanVectorNotation } from '../utils/vectorNotation';
import { inspectAndHealMathDom, renderKatexWithWatchdog } from '../utils/mathWatchdog';
import { findLatexTables, type LatexTableAlign, type LatexTableBlock } from '../utils/latexTables';
import {
  findMarkdownTables,
  splitMarkdownTableRow,
  type MarkdownTableBlock,
  type TableAlignment,
} from '../utils/markdownTables';
import { splitPageCitations } from '../utils/pageCitations';

interface MathViewProps {
  content: string;
  className?: string;
  block?: boolean;
  preserveRawNotation?: boolean;
  /** Clic sur une citation de page [p.N] (document officiel PDF affiché). */
  onPageCitationClick?: (page: number) => void;
  /** Page maximale du document affiché : au-delà, la citation n'est pas cliquable. */
  maxCitationPage?: number;
}

interface PageCitationContextValue {
  onPageCitationClick?: (page: number) => void;
  maxPage?: number;
}

const PageCitationContext = createContext<PageCitationContextValue>({});

/**
 * Texte courant avec citations [p.N] cliquables lorsqu'un gestionnaire est fourni.
 * Les blocs de code et les formules sont déjà isolés en amont par le parseur.
 */
const PlainTextSpan: React.FC<{ text: string }> = ({ text }) => {
  const { onPageCitationClick, maxPage } = useContext(PageCitationContext);

  if (!text) return null;
  if (!onPageCitationClick || !/\[p\.?\s*\d/i.test(text)) {
    return <span className="whitespace-pre-wrap">{text}</span>;
  }

  const segments = splitPageCitations(text);
  if (!segments.some((seg) => seg.type === 'citation')) {
    return <span className="whitespace-pre-wrap">{text}</span>;
  }

  return (
    <span className="whitespace-pre-wrap">
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return <React.Fragment key={`pt-${idx}`}>{seg.text}</React.Fragment>;
        }
        const valid = seg.page >= 1 && (maxPage == null || seg.page <= maxPage);
        if (!valid) {
          return <React.Fragment key={`pc-${idx}`}>{seg.raw}</React.Fragment>;
        }
        return (
          <button
            key={`pc-${idx}-${seg.page}`}
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onPageCitationClick(seg.page);
            }}
            title={`Ouvrir la page ${seg.page} du document officiel`}
            className="inline-flex items-baseline align-baseline mx-0.5 px-1 rounded font-semibold text-[0.78em] leading-tight bg-sky-500/20 text-sky-300 border border-sky-500/40 hover:bg-sky-500/35 transition cursor-pointer"
          >
            p.{seg.page}
          </button>
        );
      })}
    </span>
  );
};

/**
 * Supprime tout encadrement \boxed{...} en conservant l'expression mathématique complète
 */
function unwrapBoxedLatex(input: string): string {
  let result = input;
  let guard = 0;
  while (result.includes('\\boxed') && guard < 10) {
    guard++;
    const idx = result.indexOf('\\boxed');
    if (idx === -1) break;
    let cursor = idx + 6;
    while (cursor < result.length && /\s/.test(result[cursor])) cursor++;
    if (cursor < result.length && result[cursor] === '{') {
      let depth = 0;
      const startContent = cursor + 1;
      let endIdx = -1;
      for (let i = cursor; i < result.length; i++) {
        if (result[i] === '\\' && i + 1 < result.length) {
          i++;
          continue;
        }
        if (result[i] === '{') depth++;
        else if (result[i] === '}') {
          depth--;
          if (depth === 0) {
            endIdx = i;
            break;
          }
        }
      }
      if (endIdx !== -1) {
        const inner = result.slice(startContent, endIdx);
        result = result.slice(0, idx) + inner + result.slice(endIdx + 1);
      } else {
        result = result.replace('\\boxed', '');
      }
    } else {
      result = result.replace('\\boxed', '');
    }
  }
  return result;
}

/**
 * Nettoie et prépare une expression LaTeX avant de la confier à KaTeX
 */
function sanitizeLatexForKatex(
  rawMath: string,
  isDisplay: boolean,
  preserveRawNotation: boolean = false
): { code: string; forceDisplay: boolean } {
  let code = unwrapBoxedLatex(rawMath.trim());
  let forceDisplay = isDisplay;

  // Corrige les commandes LaTeX accidentellement double-échappées (ex: \\cdot, \\quad, \\text, \\frac...)
  code = code.replace(/\\\\([a-zA-Z]+)/g, '\\$1');

  // Répare automatiquement les séquences d'échappement JavaScript accidentelles (\f, \r, \b, \t)
  code = code.replace(/\x0c([a-zA-Z]+)/g, '\\f$1');
  code = code.replace(/\r([a-zA-Z]+)/g, '\\r$1');
  code = code.replace(/\x08([a-zA-Z]+)/g, '\\b$1');
  code = code.replace(/\t(au|heta|imes|ext|an)/g, '\\t$1');

  // Répare les commandes LaTeX mathématiques standards dont le backslash a été avalé par un littéral JS
  code = code.replace(/(^|[^\\])\b(cdot|implies|iff|mathrm|mathbf|mathit|sqrt|left|right|quad|qquad|approx|equiv)\b/g, '$1\\$2');

  // Filet de sécurité notation vectorielle marocaine (BIOF) :
  if (!preserveRawNotation) {
    code = enforceMoroccanVectorNotation(code);
  }

  // Convertit \begin{align} ou \begin{align*} en \begin{aligned} (compatible partout dans KaTeX)
  if (/\\begin\{align\*?\}/.test(code)) {
    code = code
      .replace(/\\begin\{align\*?\}/g, '\\begin{aligned}')
      .replace(/\\end\{align\*?\}/g, '\\end{aligned}');
    forceDisplay = true;
  }

  if (/\\begin\{equation\*?\}/.test(code)) {
    code = code
      .replace(/\\begin\{equation\*?\}/g, '')
      .replace(/\\end\{equation\*?\}/g, '')
      .trim();
    forceDisplay = true;
  }

  if (/\\begin\{(aligned|cases|matrix|pmatrix|bmatrix|vmatrix)\}/.test(code)) {
    forceDisplay = true;
  }

  return { code, forceDisplay };
}

/**
 * (M12) Rendu KaTeX unique et mémoïsé, passé au watchdog après chaque affichage.
 * Le rendu est validé en mode strict (`throwOnError: true`) : toute écriture
 * cassée est réparée automatiquement ou affichée en repli lisible, puis
 * revérifiée dans le DOM par `inspectAndHealMathDom`.
 */
const KatexContainer: React.FC<{
  math: string;
  displayMode: boolean;
  className?: string;
  preserveRawNotation?: boolean;
}> = React.memo(
  function KatexContainer({ math, displayMode, className = '', preserveRawNotation = false }) {
    const { code, forceDisplay } = sanitizeLatexForKatex(math, displayMode, preserveRawNotation);
    const effectiveDisplay = displayMode || forceDisplay;

    const rendered = useMemo(
      () => renderKatexWithWatchdog(code, effectiveDisplay),
      [code, effectiveDisplay]
    );

    return (
      <span
        data-latex={code}
        data-display-mode={effectiveDisplay ? 'true' : 'false'}
        data-math-status={rendered.status}
        className={`katex-container katex-render font-bold ${
          effectiveDisplay
            ? 'block my-3 py-2.5 px-1 text-center leading-relaxed'
            : 'inline mx-1 py-0.5 align-baseline leading-normal'
        } ${className}`}
        dangerouslySetInnerHTML={{ __html: rendered.html }}
      />
    );
  }
);

/**
 * Détecte et enveloppe automatiquement les formules LaTeX brutes qui auraient été écrites
 * sans délimiteurs $...$ dans un segment de texte, sans jamais engloutir de mots français.
 */
function autoWrapBareLatexInText(text: string): string {
  if (!text) return text;

  const hasBackslashCmd = /\\(ce|pu|frac|dfrac|tfrac|sqrt|vec|overrightarrow|dot|ddot|bar|overline|underline|underbrace|overbrace|hat|boxed|text|textrm|mathrm|mathbf|mathit|mathbb|mathcal|displaystyle|binom|sum|prod|int|oint|tau|lambda|Lambda|omega|Omega|Delta|delta|theta|Theta|varphi|phi|Phi|psi|Psi|alpha|beta|gamma|Gamma|pi|Pi|mu|nu|rho|sigma|Sigma|epsilon|varepsilon|eta|zeta|chi|cdot|times|div|pm|mp|approx|simeq|cong|equiv|neq|ne|leq|le|geq|ge|ll|gg|propto|infty|partial|nabla|rightarrow|to|leftarrow|longrightarrow|Rightarrow|Leftrightarrow|iff|rightleftharpoons|leftrightarrows|circ|degree|perp|parallel|angle|sin|cos|tan|ln|log|exp|lim)\b/.test(
    text
  );
  const hasSubOrSup = /\b[A-Za-z0-9]+_(\{[^{}\n]+\}|[a-zA-Z0-9]+)|\b[A-Za-z0-9]+\^(\{[^{}\n]+\}|[0-9+\-]+)/.test(text);

  if (!hasBackslashCmd && !hasSubOrSup) {
    return text;
  }

  // Atome mathématique LaTeX (commande \cmd{...} ou variable scientifique avec indice/exposant)
  const atomPattern =
    '(?:\\\\[a-zA-Z]+(?:\\s*\\[[^\\]\\n]*\\])?(?:\\s*\\{[^{}\\n]*(?:\\{[^{}\\n]*\\}[^{}\\n]*)*\\})*(?:\\s*(?:_\\{[^{}\\n]+\\}|_[a-zA-Z0-9]+|\\^\\{[^{}\\n]+\\}|\\^[0-9a-zA-Z+\\-]+))*|\\b[A-Za-z0-9]+(?:_\\{[^{}\\n]+\\}|_[a-zA-Z0-9]+|\\^\\{[^{}\\n]+\\}|\\^[0-9a-zA-Z+\\-]+)+)';

  const regex = new RegExp(atomPattern, 'g');
  let wrapped = text.replace(regex, (m) => `$${m}$`);

  // Fusionne SEULEMENT les atomes mathématiques adjacents séparés par des opérateurs mathématiques purs
  // Ne JAMAIS engloutir de chiffres précédents (ex: "Figure 1 $u_C$") ni de mots français suivants (ex: "$u_C$ = tension")
  let prev = '';
  let guard = 0;
  while (wrapped !== prev && guard < 6) {
    prev = wrapped;
    guard++;
    // Fusionne $a$ + $b$ -> $a + b$
    wrapped = wrapped.replace(
      /\$([^$\n]+)\$\s*([=+\-*/<>]\s*|-?\b[0-9]+(?:\.[0-9]+)?\s*)\$([^$\n]+)\$/g,
      (_m, p1, op, p2) => `$${p1} ${op.trim()} ${p2}$`
    );
    // Fusionne $a$ = 0 (valeur numérique ou unité strictement mathématique) -> $a = 0$
    wrapped = wrapped.replace(
      /\$([^$\n]+)\$(\s*[=~<>]=?\s*-?[0-9]+(?:\.[0-9]+)?(?:\s*(?:ms|V|A|Hz|rad\/s|s|m|kg|J|F|H|ohm|Ω)\b)?)(?=[.,;:\s)\]]|$)/g,
      (_m, p1, rhs) => `$${p1}${rhs}$`
    );
  }

  return wrapped;
}

/**
 * Pré-normalise toutes les variantes de délimiteurs LaTeX dans un texte :
 * - Blocs ```latex ... ``` ou ```math ... ``` -> $$ ... $$
 * - \[ ... \] -> $$ ... $$
 * - \( ... \) -> $ ... $
 * - \begin{equation|align|aligned|cases|...} hors $$ -> $$ ... $$
 * - Formules entourées de backticks `$...$` ou `\frac...` -> $...$
 */
function normalizeAllMathDelimiters(raw: string, preserveRawNotation: boolean = false): string {
  if (!raw) return '';

  let normalized = raw
    // Normalise les doubles antislashs accidentels avant une commande LaTeX (ex: \\cdot, \\frac...)
    .replace(/\\\\([a-zA-Z]+)/g, '\\$1')
    // Déballe les blocs markdown/text génériques s'ils encadrent un énoncé ou du texte pédagogique
    .replace(/```(?:markdown|md|text|txt)\s*([\s\S]*?)```/gi, (_m, inner) => `\n${inner.trim()}\n`)
    // Blocs ```latex / ```math / ```tex : si c'est une formule pure, passer en $$...$$ ;
    // si c'est un énoncé mixte (prose + $...$ + \textbf...), déballer sans casser KaTeX.
    .replace(/```(?:latex|math|tex)\s*([\s\S]*?)```/gi, (_m, inner) => {
      const clean = inner.trim();
      const isMixedDocument =
        /\$\$|\$(?:\\.|[^$\\\n])+\$|\\documentclass|\\begin\{(?:document|tikzpicture|circuitikz|enumerate|itemize)\}|\\section|\n\n/i.test(
          clean
        ) || (/\\textbf|\\textit/.test(clean) && clean.length > 140);
      if (!isMixedDocument) {
        return `\n$$${clean}$$\n`;
      }
      return `\n${clean
        .replace(/\\textbf\{([^}]*)\}/g, '**$1**')
        .replace(/\\textit\{([^}]*)\}/g, '$1')
        .replace(/\\section\*?\{([^}]*)\}/g, '\n**$1**\n')}\n`;
    })
    // Délimiteurs \[ ... \] (attention: utilisation d'une fonction de remplacement pour éviter le piège JS de '$$')
    .replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner) => `$$${inner.trim()}$$`)
    // Délimiteurs \( ... \)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner) => `$${inner.trim()}$`)
    // Backticks autour de formules déjà délimitées : `$\tau = RC$` -> $\tau = RC$
    .replace(/`(\$\$?[^`]+?\$\$?)`/g, (_m, inner) => inner)
    // Backticks autour de commandes LaTeX : `\tau = RC` -> $\tau = RC$
    .replace(/`([^`\n]*\\[a-zA-Z]+[^`\n]*)`/g, (_m, inner) => `$${inner.trim()}$`);

  // Enveloppe les environnements \begin{...}...\end{...} qui ne sont pas déjà dans $$...$$
  normalized = normalized.replace(
    /(^|[^$])(\\begin\{(aligned|align\*?|equation\*?|cases|matrix|pmatrix|bmatrix|vmatrix)\}[\s\S]*?\\end\{\3\})(?!\$)/g,
    (_m, prefix, envBlock) => `${prefix}$$${envBlock}$$`
  );

  // Convertit les sommes Unicode brutes hors délimiteurs (ex: ∑ F_ext = m a_G) vers LaTeX vectoriel
  if (!preserveRawNotation) {
    normalized = normalized.replace(
      /(^|[^$\n])([∑Σ]\s*F(?:_(?:\{[^{}\n]+\}|[A-Za-z0-9]+))?(?:\s*=\s*[^\n.,;)]+)?)/g,
      (_m, prefix: string, expr: string) => {
        const asLatex = expr.replace(/^[∑Σ]\s*/, '\\sum ').replace(/·/g, ' \\cdot ');
        return `${prefix}$${enforceMoroccanVectorNotation(asLatex)}$`;
      }
    );
  }

  return normalized;
}

/**
 * Formate le texte inline (gras **...**, blocs de code ```...```, code `...`) hors formules mathématiques
 */
function renderFormattedPlainText(text: string, keyPrefix: string): React.ReactNode[] {
  if (!text) return [];

  const tokenRegex = /(```[a-zA-Z0-9_+-]*[ \t]*\r?\n[\s\S]*?```|\*\*[\s\S]+?\*\*|`[^`\n]+`)/g;
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(
        <PlainTextSpan key={`${keyPrefix}-txt-${lastIdx}`} text={text.slice(lastIdx, match.index)} />
      );
    }

    const token = match[0];
    if (token.startsWith('```') && token.endsWith('```')) {
      const codeBody = token.replace(/^```[a-zA-Z0-9_+-]*[ \t]*\r?\n?/, '').replace(/```$/, '').trimEnd();
      parts.push(
        <pre
          key={`${keyPrefix}-pre-${match.index}`}
          className="my-2 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs font-mono text-amber-300 overflow-x-auto"
        >
          <code>{codeBody}</code>
        </pre>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${match.index}`} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${match.index}`}
          className="px-1.5 py-0.5 rounded bg-slate-800/90 text-amber-300 font-mono text-[0.92em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }

    lastIdx = tokenRegex.lastIndex;
  }

  if (lastIdx < text.length) {
    parts.push(
      <PlainTextSpan key={`${keyPrefix}-end-${lastIdx}`} text={text.slice(lastIdx)} />
    );
  }

  return parts;
}

/** Hash rapide (djb2) : clés React stables par contenu pendant le streaming (M12). */
function stableHash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}

/**
 * Rend une chaîne contenant des formules ($...$ et $$...$$) ainsi que du texte enrichi
 */
function renderMathAndTextNodesCore(
  input: string,
  forceBlock: boolean,
  keyPrefix: string,
  preserveRawNotation: boolean = false
): React.ReactNode[] {
  // 1. Découpe d'abord sur les délimiteurs explicites $$...$$ et $...$ (inline mono-ligne pour éviter qu'un $ isolé n'avale le texte)
  const explicitMathRegex = /(\$\$[\s\S]*?\$\$|\$(?:\\.|[^$\\\n])+?\$)/g;
  const preliminarySegments: { type: 'math' | 'text'; value: string; display: boolean }[] = [];

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = explicitMathRegex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      preliminarySegments.push({
        type: 'text',
        value: input.slice(lastIndex, match.index),
        display: false,
      });
    }

    const rawToken = match[0];
    const isDisplay = rawToken.startsWith('$$');
    const mathInner = isDisplay ? rawToken.slice(2, -2) : rawToken.slice(1, -1);

    preliminarySegments.push({
      type: 'math',
      value: mathInner,
      display: isDisplay || forceBlock,
    });

    lastIndex = explicitMathRegex.lastIndex;
  }

  if (lastIndex < input.length) {
    preliminarySegments.push({
      type: 'text',
      value: input.slice(lastIndex),
      display: false,
    });
  }

  // 2. Dans chaque segment 'text', détecte d'éventuelles formules LaTeX sans $ (ex: \frac{a}{b}, \tau)
  const finalNodes: React.ReactNode[] = [];

  preliminarySegments.forEach((seg, idx) => {
    if (seg.type === 'math') {
      finalNodes.push(
        <KatexContainer
          key={`${keyPrefix}-m-${idx}-${stableHash(seg.value)}`}
          math={seg.value}
          displayMode={seg.display}
          preserveRawNotation={preserveRawNotation}
        />
      );
      return;
    }

    // Détection automatique de LaTeX brut oublié hors délimiteurs $
    const autoWrapped = autoWrapBareLatexInText(seg.value);
    if (autoWrapped === seg.value) {
      finalNodes.push(...renderFormattedPlainText(seg.value, `${keyPrefix}-p-${idx}`));
      return;
    }

    // Re-découpe le segment après auto-enveloppement des formules brutes
    const subRegex = /\$([^$\n]+?)\$/g;
    let subLast = 0;
    let subCount = 0;
    let subMatch: RegExpExecArray | null;

    while ((subMatch = subRegex.exec(autoWrapped)) !== null) {
      if (subMatch.index > subLast) {
        finalNodes.push(
          ...renderFormattedPlainText(
            autoWrapped.slice(subLast, subMatch.index),
            `${keyPrefix}-st-${idx}-${subCount}-${subLast}`
          )
        );
      }
      finalNodes.push(
        <KatexContainer
          key={`${keyPrefix}-ak-${idx}-${subCount}-${stableHash(subMatch[1])}`}
          math={subMatch[1]}
          displayMode={false}
          preserveRawNotation={preserveRawNotation}
        />
      );
      subLast = subRegex.lastIndex;
      subCount++;
    }

    if (subLast < autoWrapped.length) {
      finalNodes.push(
        ...renderFormattedPlainText(
          autoWrapped.slice(subLast),
          `${keyPrefix}-st-end-${idx}-${subLast}`
        )
      );
    }
  });

  return finalNodes;
}

const MarkdownTable: React.FC<{
  block: MarkdownTableBlock;
  keyPrefix: string;
  preserveRawNotation: boolean;
}> = ({ block, keyPrefix, preserveRawNotation }) => {
  const alignClass = (alignment: TableAlignment) =>
    alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left';

  return (
    <div className="my-3 w-full overflow-x-auto rounded-xl border border-slate-700/80 bg-slate-900/40">
      <table className="min-w-full border-collapse text-sm text-slate-200">
        <thead>
          <tr className="bg-slate-800/90">
            {block.header.map((cell, index) => (
              <th
                key={`${keyPrefix}-h-${index}`}
                className={`border-b border-slate-700 px-3 py-2 font-semibold text-white ${alignClass(
                  block.align[index] || 'left'
                )}`}
              >
                {renderMathAndTextNodesCore(cell, false, `${keyPrefix}-hc-${index}`, preserveRawNotation)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr
              key={`${keyPrefix}-r-${rowIndex}`}
              className={rowIndex % 2 === 0 ? 'bg-slate-900/20' : 'bg-slate-900/50'}
            >
              {row.map((cell, cellIndex) => (
                <td
                  key={`${keyPrefix}-c-${rowIndex}-${cellIndex}`}
                  className={`border-b border-slate-800 px-3 py-2 align-top ${alignClass(
                    block.align[cellIndex] || 'left'
                  )}`}
                >
                  {renderMathAndTextNodesCore(
                    cell,
                    false,
                    `${keyPrefix}-cc-${rowIndex}-${cellIndex}`,
                    preserveRawNotation
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/**
 * Rend une cellule de tableau LaTeX : formule KaTeX si la cellule contient du
 * LaTeX (indices, commandes chimiques, \text...), texte enrichi sinon.
 */
function renderLatexTableCellContent(
  content: string,
  keyPrefix: string,
  preserveRawNotation: boolean
): React.ReactNode {
  const trimmed = content.trim();
  if (!trimmed) return null;

  if (trimmed.includes('$')) {
    return renderMathAndTextNodesCore(trimmed, false, keyPrefix, preserveRawNotation);
  }

  const looksLikeMath = /\\[a-zA-Z]+|[_^]/.test(trimmed);
  if (looksLikeMath) {
    return (
      <KatexContainer
        math={trimmed}
        displayMode={false}
        preserveRawNotation={preserveRawNotation}
      />
    );
  }

  return renderFormattedPlainText(trimmed, keyPrefix);
}

/**
 * Tableau LaTeX (array/tabular) converti en HTML : supporte \multicolumn (colspan),
 * les alignements l/c/r et les filets \hline, ce que KaTeX ne sait pas faire.
 */
const LatexArrayTable: React.FC<{
  block: LatexTableBlock;
  keyPrefix: string;
  preserveRawNotation: boolean;
}> = ({ block, keyPrefix, preserveRawNotation }) => {
  const alignClass = (alignment: LatexTableAlign) =>
    alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left';

  return (
    <div className="my-3 w-full overflow-x-auto rounded-xl border border-slate-700/80 bg-slate-900/40">
      <table className="min-w-full border-collapse text-sm text-slate-200">
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr
              key={`${keyPrefix}-r-${rowIndex}`}
              className={rowIndex % 2 === 0 ? 'bg-slate-900/20' : 'bg-slate-900/50'}
            >
              {row.cells.map((cell, cellIndex) => (
                <td
                  key={`${keyPrefix}-c-${rowIndex}-${cellIndex}`}
                  colSpan={cell.colSpan > 1 ? cell.colSpan : undefined}
                  className={`border border-slate-700/70 px-3 py-2 align-middle ${alignClass(cell.align)}`}
                >
                  {renderLatexTableCellContent(
                    cell.content,
                    `${keyPrefix}-cell-${rowIndex}-${cellIndex}`,
                    preserveRawNotation
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/**
 * Rend le texte et les formules, en détectant d'abord les tableaux LaTeX
 * (array/tabular) puis les tableaux Markdown pour éviter leur affichage brut.
 */
function renderMathAndTextNodes(
  input: string,
  forceBlock: boolean,
  keyPrefix: string,
  preserveRawNotation: boolean = false
): React.ReactNode[] {
  const latexTables = findLatexTables(input);
  if (latexTables.length > 0) {
    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    latexTables.forEach((table, index) => {
      if (table.start > cursor) {
        nodes.push(
          ...renderMathAndTextNodes(
            input.slice(cursor, table.start),
            forceBlock,
            `${keyPrefix}-lt-pre-${index}`,
            preserveRawNotation
          )
        );
      }
      nodes.push(
        <LatexArrayTable
          key={`${keyPrefix}-latex-table-${index}-${stableHash(input.slice(table.start, table.end))}`}
          block={table}
          keyPrefix={`${keyPrefix}-lt-${index}`}
          preserveRawNotation={preserveRawNotation}
        />
      );
      cursor = table.end;
    });
    if (cursor < input.length) {
      nodes.push(
        ...renderMathAndTextNodes(
          input.slice(cursor),
          forceBlock,
          `${keyPrefix}-lt-end`,
          preserveRawNotation
        )
      );
    }
    return nodes;
  }

  const tables = findMarkdownTables(input);
  if (tables.length === 0) {
    return renderMathAndTextNodesCore(input, forceBlock, keyPrefix, preserveRawNotation);
  }

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  tables.forEach((table, index) => {
    if (table.start > cursor) {
      nodes.push(
        ...renderMathAndTextNodesCore(
          input.slice(cursor, table.start),
          forceBlock,
          `${keyPrefix}-tb-pre-${index}`,
          preserveRawNotation
        )
      );
    }
    nodes.push(
      <MarkdownTable
        key={`${keyPrefix}-table-${index}-${stableHash(input.slice(table.start, table.end))}`}
        block={table}
        keyPrefix={`${keyPrefix}-t-${index}`}
        preserveRawNotation={preserveRawNotation}
      />
    );
    cursor = table.end;
  });

  if (cursor < input.length) {
    nodes.push(
      ...renderMathAndTextNodesCore(
        input.slice(cursor),
        forceBlock,
        `${keyPrefix}-tb-end`,
        preserveRawNotation
      )
    );
  }

  return nodes;
}

/**
 * Composant interne : rendu universel KaTeX + Markdown scientifique.
 * (M12) Mémoïsé : un message non modifié (hors message en cours de streaming)
 * ne redéclenche AUCUN rendu KaTeX lors des re-rendus du chat.
 */
const MathViewCore: React.FC<MathViewProps> = React.memo(function MathViewCore({
  content,
  className = '',
  block = false,
  preserveRawNotation = false,
}) {
  if (!content) return null;

  const trimmed = content.trim();
  if (!trimmed) return null;

  // Un tableau LaTeX doit passer par le rendu HTML (KaTeX ne gère pas \multicolumn).
  const containsLatexTable = /\\begin\{(?:array|tabular)\}/.test(content);

  // Cas 0 : JSON de graphique collé sans fence (ex. bouton « Copier » d'une courbe/carte)
  if (trimmed.startsWith('{') && /"(root|type|function|curves)"/.test(trimmed)) {
    const rawSpec = tryParseGraphicSpec(trimmed);
    if (rawSpec) {
      return (
        <div className={`leading-relaxed ${className}`}>
          <ScientificGraphicsRenderer spec={rawSpec} />
        </div>
      );
    }
  }

  // Cas 1 : La chaîne entière est une formule unique encadrée par $...$ ou $$...$$
  if (
    !containsLatexTable &&
    trimmed.startsWith('$$') &&
    trimmed.endsWith('$$') &&
    trimmed.slice(2, -2).indexOf('$$') === -1
  ) {
    return (
      <KatexContainer
        math={trimmed.slice(2, -2)}
        displayMode={true}
        className={className}
        preserveRawNotation={preserveRawNotation}
      />
    );
  }

  if (
    !containsLatexTable &&
    trimmed.startsWith('$') &&
    trimmed.endsWith('$') &&
    !trimmed.startsWith('$$') &&
    trimmed.slice(1, -1).indexOf('$') === -1
  ) {
    return (
      <KatexContainer
        math={trimmed.slice(1, -1)}
        displayMode={block}
        className={className}
        preserveRawNotation={preserveRawNotation}
      />
    );
  }

  // Cas 2 : La chaîne entière est une formule LaTeX brute sans $ (ex: passée depuis un dictionnaire de formules)
  const hasDelimiters =
    trimmed.includes('$') || trimmed.includes('\\(') || trimmed.includes('\\[');
  const isPureSingleLineFormula =
    !containsLatexTable &&
    !hasDelimiters &&
    !trimmed.includes('\n') &&
    (block ||
      trimmed.startsWith('\\') ||
      /^([A-Za-z0-9_^{}\\]+\s*=\s*)/.test(trimmed));

  if (isPureSingleLineFormula) {
    return (
      <KatexContainer
        math={trimmed}
        displayMode={block}
        className={className}
        preserveRawNotation={preserveRawNotation}
      />
    );
  }

  // Cas 3 : Contenu mixte (texte + schémas SVG + graphiques scientifiques interactifs + formules LaTeX)
  const graphicBlockRegex =
    /```(svg(?:\+xml)?|xml|curve|mindmap|graph|chart|mermaid)\b[^\n]*\r?\n?([\s\S]*?)```|```(html?)?[ \t]*\r?\n?([\s\S]*?<svg\b[^>]*>[\s\S]*?<\/svg>[\s\S]*?)```|```(json)?[ \t]*\r?\n?(\{[\s\S]*?(?:"type"\s*:\s*"(?:curve|mindmap)"|"root"\s*:|"function"\s*:|"curves"\s*:)[\s\S]*?\})\s*```|(<svg\b[^>]*>[\s\S]*?<\/svg>)/gi;
  const openStreamingFenceRe =
    /(?:```(?:svg(?:\+xml)?|xml|curve|mindmap|graph|chart|mermaid|html?|json)\b|<svg\b(?![\s\S]*<\/svg>))(?![\s\S]*```)/i;
  const hasCompleteGraphic = graphicBlockRegex.test(content);
  graphicBlockRegex.lastIndex = 0;

  if (hasCompleteGraphic || openStreamingFenceRe.test(content)) {
    const elements: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = graphicBlockRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        const textChunk = content.slice(lastIndex, match.index);
        const normalizedChunk = normalizeAllMathDelimiters(textChunk, preserveRawNotation);
        elements.push(...renderMathAndTextNodes(normalizedChunk, block, `mv-txt-${lastIndex}`, preserveRawNotation));
      }

      const explicitLang = (match[1] || match[3] || match[5] || '').toLowerCase();
      const rawBlock = (match[2] || match[4] || match[6] || match[7] || '').trim();
      const isSvgBlock =
        Boolean(match[7]) ||
        Boolean(match[4]) ||
        explicitLang === 'svg' ||
        explicitLang === 'svg+xml' ||
        ((explicitLang === 'xml' || !explicitLang) && /<svg\b[\s>][\s\S]*<\/svg>/i.test(rawBlock));

      if (isSvgBlock) {
        elements.push(
          <div key={`mv-svg-${match.index}`} className="my-3 w-full">
            <ScientificSvgCard svgCode={rawBlock} />
          </div>
        );
      } else {
        const spec = tryParseGraphicSpec(rawBlock);
        if (spec) {
          elements.push(
            <div key={`mv-graphic-${match.index}`} className="my-3 w-full">
              <ScientificGraphicsRenderer spec={spec} />
            </div>
          );
        } else {
          elements.push(
            <pre
              key={`mv-raw-code-${match.index}`}
              className="my-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-amber-300 overflow-x-auto"
            >
              <code>{rawBlock || match[0]}</code>
            </pre>
          );
        }
      }

      lastIndex = graphicBlockRegex.lastIndex;
    }

    if (lastIndex < content.length) {
      const tailChunk = content.slice(lastIndex);
      const pendingFenceIdx = tailChunk.search(openStreamingFenceRe);
      if (pendingFenceIdx !== -1) {
        const visibleText = tailChunk.slice(0, pendingFenceIdx);
        const pendingBody = tailChunk.slice(pendingFenceIdx);
        const completeSvgInsidePending = pendingBody.match(/<svg\b[^>]*>[\s\S]*?<\/svg>/i);

        if (visibleText.trim()) {
          elements.push(
            ...renderMathAndTextNodes(normalizeAllMathDelimiters(visibleText, preserveRawNotation), block, `mv-txt-tail-${lastIndex}`, preserveRawNotation)
          );
        }

        if (completeSvgInsidePending) {
          elements.push(
            <div key={`mv-svg-tail-${lastIndex}`} className="my-3 w-full">
              <ScientificSvgCard svgCode={completeSvgInsidePending[0]} />
            </div>
          );
        } else {
          elements.push(
            <div
              key={`mv-pending-${lastIndex}`}
              className="my-2 px-3 py-2 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-sky-300 inline-flex items-center gap-2"
            >
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
              <span>Tracé du schéma scientifique en cours…</span>
            </div>
          );
        }
      } else {
        const normalizedChunk = normalizeAllMathDelimiters(tailChunk, preserveRawNotation);
        elements.push(...renderMathAndTextNodes(normalizedChunk, block, `mv-txt-end-${lastIndex}`, preserveRawNotation));
      }
    }

    return (
      <div className={`leading-relaxed ${className}`}>
        {elements}
      </div>
    );
  }

  // Contenu standard sans blocs graphiques
  const normalized = normalizeAllMathDelimiters(content, preserveRawNotation);
  const Container = block ? 'div' : 'span';

  return (
    <Container className={`leading-relaxed ${className}`}>
      {renderMathAndTextNodes(normalized, block, 'mv', preserveRawNotation)}
    </Container>
  );
});

/**
 * Enveloppe watchdog : après chaque affichage (y compris chaque chunk de
 * streaming), inspecte le DOM rendu et répare les formules KaTeX cassées.
 */
const MathWatchdogScope: React.FC<{ content: string; children: React.ReactNode }> = ({
  content,
  children,
}) => {
  const scopeRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = scopeRef.current;
    if (!el || typeof window === 'undefined') return;
    const raf = window.requestAnimationFrame(() => {
      inspectAndHealMathDom(el);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [content]);

  return (
    <span ref={scopeRef} data-math-watchdog="scope" className="contents">
      {children}
    </span>
  );
};

/**
 * Composant universel de rendu mathématique KaTeX + Markdown scientifique,
 * protégé par un watchdog post-affichage.
 */
export const MathView: React.FC<MathViewProps> = React.memo(function MathView(props) {
  if (!props.content) return null;
  const citationContext: PageCitationContextValue = {
    onPageCitationClick: props.onPageCitationClick,
    maxPage: props.maxCitationPage,
  };
  return (
    <PageCitationContext.Provider value={citationContext}>
      <MathWatchdogScope content={props.content}>
        <MathViewCore {...props} />
      </MathWatchdogScope>
    </PageCitationContext.Provider>
  );
});

/**
 * Supprime les commentaires // et /* ... *\/ uniquement HORS des chaînes JSON entre guillemets.
 */
function stripCommentsOutsideStrings(input: string): string {
  let out = '';
  let inString = false;
  let escaped = false;
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    const next = input[i + 1];

    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      i++;
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
      i++;
      continue;
    }

    if (ch === '/' && next === '/') {
      while (i < input.length && input[i] !== '\n') i++;
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < input.length && !(input[i] === '*' && input[i + 1] === '/')) i++;
      i += 2;
      continue;
    }

    out += ch;
    i++;
  }

  return out;
}

/**
 * Extrait la plus grande sous-chaîne JSON équilibrée {...} s'il y a du bruit autour.
 */
function extractBalancedJsonObject(str: string): string {
  const firstBrace = str.indexOf('{');
  if (firstBrace === -1) return str;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = firstBrace; i < str.length; i++) {
    const ch = str[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return str.slice(firstBrace, i + 1);
    }
  }
  return str.slice(firstBrace);
}

/**
 * Nettoie et répare une chaîne JSON générée par un LLM (LaTeX avec antislashs simples, virgules orphelines, commentaires).
 */
function cleanJsonString(str: string): string {
  let cleaned = extractBalancedJsonObject(str.trim());
  cleaned = stripCommentsOutsideStrings(cleaned);
  // Remplacer les antislashs simples invalides en JSON (ex: \lambda, \tau, \pi, \omega, \Delta, \approx, etc.) par des doubles \\
  // En JSON standard, les seuls échappements valides sont " \ / b f n r t u
  cleaned = cleaned.replace(/\\([^"\\\/bfnrtu]|u[0-9a-fA-F]{0,3}[^0-9a-fA-F])/g, '\\\\$1');
  // Constantes mathématiques non quotées dans les valeurs ou tableaux numériques (sans toucher aux chaînes "...")
  cleaned = cleaned.replace(/([:\[,]\s*(?:-\s*)?)Math\.PI\b/g, '$13.14159265');
  cleaned = cleaned.replace(/([:\[,]\s*(?:-\s*)?)Math\.E\b/g, '$12.71828183');
  // Enlever les virgules orphelines avant un crochet ou une accolade
  cleaned = cleaned.replace(/,\s*([\]}])/g, '$1');
  return cleaned;
}

/**
 * Convertit un graphe Mermaid de type `graph TD` / `flowchart LR` (`A[Label] --> B[Label]`)
 * en spécification MindMapSpec affichable visuellement.
 */
function parseMermaidFlowchartToMindmap(content: string): MindMapSpec | null {
  const lines = content.split('\n').map((l) => l.trim()).filter(Boolean);
  const labels = new Map<string, string>();
  const childrenMap = new Map<string, string[]>();
  const hasParent = new Set<string>();
  const orderedIds: string[] = [];

  const registerNode = (rawToken: string): string => {
    const clean = rawToken.replace(/\|[^|]*\|/g, '').trim();
    const m = clean.match(/^([A-Za-z0-9_-]+)\s*(?:\(\((.+?)\)\)|\[(.+?)\]|\((.+?)\)|\{(.+?)\})?/);
    if (!m) return '';
    const id = m[1];
    const lbl = (m[2] || m[3] || m[4] || m[5] || id).trim().replace(/^["']|["']$/g, '');
    if (!labels.has(id)) {
      labels.set(id, lbl);
      orderedIds.push(id);
    } else if (lbl && lbl !== id) {
      labels.set(id, lbl);
    }
    return id;
  };

  for (const line of lines) {
    if (/^(?:graph|flowchart)\s+/i.test(line) || line.startsWith('%%')) continue;
    const arrowParts = line.split(/\s*(?:--+>|==+>|-\.+->|-->)\s*(?:\|[^|]*\|\s*)?/);
    if (arrowParts.length < 2) continue;
    for (let i = 0; i < arrowParts.length - 1; i++) {
      const fromId = registerNode(arrowParts[i]);
      const toId = registerNode(arrowParts[i + 1]);
      if (!fromId || !toId) continue;
      const list = childrenMap.get(fromId) || [];
      if (!list.includes(toId)) list.push(toId);
      childrenMap.set(fromId, list);
      hasParent.add(toId);
    }
  }

  if (orderedIds.length === 0) return null;
  const rootId = orderedIds.find((id) => !hasParent.has(id)) || orderedIds[0];
  const visited = new Set<string>();

  const buildNode = (id: string): MindMapNode => {
    visited.add(id);
    const kids = (childrenMap.get(id) || [])
      .filter((kid) => !visited.has(kid))
      .map((kid) => buildNode(kid));
    return { label: labels.get(id) || id, children: kids };
  };

  const root = buildNode(rootId);
  return {
    type: 'mindmap',
    title: root.label || 'Schéma de synthèse',
    root,
  };
}

/**
 * Analyse une structure de carte mentale écrite sous forme Mermaid ou de liste indentée en Markdown.
 */
function parseIndentedTextMindmap(content: string): MindMapSpec | null {
  const lines = content.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return null;

  if (/^(?:graph|flowchart)\s+/im.test(content) || /-->/.test(content)) {
    const flow = parseMermaidFlowchartToMindmap(content);
    if (flow) return flow;
  }

  let title = 'Carte Mentale';
  let rootNode: any = null;
  const stack: { depth: number; node: any }[] = [];

  for (const line of lines) {
    let trimmed = line.trim();
    if (trimmed.toLowerCase() === 'mindmap') continue;
    if (trimmed.startsWith('%%')) continue;

    const indent = line.search(/\S/);

    // Supprimer les puces markdown éventuelles (- , * , + , # , 1. )
    trimmed = trimmed.replace(/^[-*+]\s+/, '');
    trimmed = trimmed.replace(/^#+\s+/, '');
    trimmed = trimmed.replace(/^[0-9]+[.)]\s+/, '');

    // Nettoyer les encapsulations Mermaid : root((...)), [ ... ], ( ... )
    const rootMatch = trimmed.match(/root\s*\(\(\s*(.*?)\s*\)\)/i) || trimmed.match(/\(\(\s*(.*?)\s*\)\)/);
    if (rootMatch) {
      trimmed = rootMatch[1];
      title = trimmed;
    } else {
      const squareMatch = trimmed.match(/^\[\s*(.*?)\s*\]$/);
      if (squareMatch) trimmed = squareMatch[1];
      const parenMatch = trimmed.match(/^\(\s*(.*?)\s*\)$/);
      if (parenMatch) trimmed = parenMatch[1];
    }

    let formula: string | undefined = undefined;
    const formMatch = trimmed.match(/(?:formule|formula)\s*:\s*(.+)$/i);
    if (formMatch) {
      formula = formMatch[1].trim();
      trimmed = trimmed.replace(/(?:formule|formula)\s*:\s*(.+)$/i, '').trim();
      if (!trimmed) trimmed = 'Formule';
    }

    const node: any = { label: trimmed, children: [] };
    if (formula) node.formula = formula;

    if (!rootNode) {
      rootNode = node;
      title = trimmed;
      stack.push({ depth: indent, node });
      continue;
    }

    while (stack.length > 0 && stack[stack.length - 1].depth >= indent) {
      stack.pop();
    }

    if (stack.length > 0) {
      const parent = stack[stack.length - 1].node;
      parent.children = parent.children || [];
      parent.children.push(node);
    } else {
      rootNode.children = rootNode.children || [];
      rootNode.children.push(node);
    }

    stack.push({ depth: indent, node });
  }

  if (!rootNode) return null;
  return {
    type: 'mindmap',
    title: title || 'Carte Mentale',
    root: rootNode,
  };
}

export function tryParseGraphicSpec(raw: string): GraphicSpec | null {
  if (!raw) return null;
  const trimmed = raw.trim();

  // 1. Essai JSON standard ou nettoyé si contient une accolade ouvrante ou des clés graphiques
  if (
    trimmed.startsWith('{') ||
    trimmed.includes('"root"') ||
    trimmed.includes('"function"') ||
    trimmed.includes('"curves"')
  ) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        if (parsed.root && !parsed.type) parsed.type = 'mindmap';
        if ((parsed.function || parsed.curves) && !parsed.type) parsed.type = 'curve';
        if (parsed.type === 'mindmap' || parsed.type === 'curve') return parsed as GraphicSpec;
      }
    } catch {
      try {
        const cleaned = cleanJsonString(trimmed);
        const parsed = JSON.parse(cleaned);
        if (parsed && typeof parsed === 'object') {
          if (parsed.root && !parsed.type) parsed.type = 'mindmap';
          if ((parsed.function || parsed.curves) && !parsed.type) parsed.type = 'curve';
          if (parsed.type === 'mindmap' || parsed.type === 'curve') return parsed as GraphicSpec;
        }
      } catch {
        // Non-bloquant si le bloc est en cours de streaming
      }
    }
  }

  // 2. Essai Mermaid ou Liste indentée
  if (
    /^(?:mindmap|graph|flowchart)\b/im.test(trimmed) ||
    trimmed.startsWith('- ') ||
    trimmed.startsWith('* ') ||
    trimmed.startsWith('#') ||
    trimmed.includes('root((') ||
    trimmed.includes('-->')
  ) {
    const mm = parseIndentedTextMindmap(trimmed);
    if (mm) return mm;
  }

  return null;
}
