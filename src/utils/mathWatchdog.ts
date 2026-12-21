import katex from 'katex';
// Extension chimique officielle de KaTeX : active \ce{...}, \pu{...} et les
// équilibres réactionnels dans tous les rendus KaTeX de l'application.
import 'katex/contrib/mhchem';
import { sanitizeKatexHtml } from './vectorNotation';
import { generateLatexRepairCandidates } from './latexRepair';

/**
 * Macros LaTeX communes à tous les rendus.
 * NB : \pu et \ce sont fournis par mhchem — ne pas les redéfinir ici.
 */
export const MATH_KATEX_MACROS: Record<string, string> = {
  '\\unit': '\\text{#1}',
  '\\si': '\\text{#1}',
  '\\SI': '#1\\,\\text{#2}',
  '\\degree': '^\\circ',
  '\\d': '\\mathrm{d}',
  '\\dd': '\\mathrm{d}',
  '\\vect': '\\vec{#1}',
  '\\norm': '\\left\\|#1\\right\\|',
  '\\R': '\\mathbb{R}',
  '\\N': '\\mathbb{N}',
  '\\boxed': '#1',
};

export type KatexRenderStatus = 'ok' | 'repaired' | 'fallback';

export interface KatexRenderResult {
  html: string;
  status: KatexRenderStatus;
  /** Erreur KaTeX d'origine quand une réparation a été nécessaire. */
  error?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildFallbackHtml(raw: string): string {
  return sanitizeKatexHtml(
    `<code class="katex-fallback" title="Écriture LaTeX non standard affichée telle quelle">${escapeHtml(raw)}</code>`
  );
}

/**
 * Rendu KaTeX surveillé :
 * 1. tente le rendu strict (`throwOnError: true`) pour détecter toute écriture cassée ;
 * 2. en cas d'échec, essaie les variantes réparées (indices dans \text{...},
 *    flèches chimiques, \left/\right déséquilibrés, accolades manquantes) ;
 * 3. si rien ne compile, affiche la formule brute dans un encadré lisible
 *    au lieu d'un message d'erreur rouge.
 */
export function renderKatexWithWatchdog(rawCode: string, displayMode: boolean): KatexRenderResult {
  const code = String(rawCode ?? '');
  const attempts = [code, ...generateLatexRepairCandidates(code)];
  let lastError = '';

  for (let i = 0; i < attempts.length; i++) {
    const candidate = attempts[i];
    try {
      const html = katex.renderToString(candidate, {
        displayMode,
        throwOnError: true,
        strict: false,
        trust: false,
        macros: { ...MATH_KATEX_MACROS },
      });
      // DOMPurify retire <annotation> (MathML) du HTML KaTeX : on conserve donc
      // le code LaTeX d'origine dans un attribut data-* (autorisé par DOMPurify)
      // pour que la copie depuis le chat/les notes restitue le vrai LaTeX.
      const withSource = html.replace(
        '<span class="katex"',
        `<span class="katex" data-katex-tex="${escapeHtml(candidate)}"`
      );
      return {
        html: sanitizeKatexHtml(withSource),
        status: i === 0 ? 'ok' : 'repaired',
        ...(i > 0 && lastError ? { error: lastError } : {}),
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  return {
    html: buildFallbackHtml(code),
    status: 'fallback',
    error: lastError,
  };
}

export interface MathWatchdogReport {
  containers: number;
  healed: number;
  fallbacks: number;
  /** Extraits de LaTeX visible non rendu (hors balises <code>/<pre>/KaTeX). */
  rawLatexIssues: string[];
}

const ERROR_MARKERS = ['katex-error', 'color:#cc0000', 'mathcolor="#cc0000"'];

/** Détecte dans le HTML KaTeX déjà rendu les marqueurs d'erreur ou un rendu vide. */
function htmlLooksBroken(html: string): boolean {
  if (!html.trim()) return true;
  return ERROR_MARKERS.some((marker) => html.includes(marker));
}

/** Remplace un nœud DOM par le HTML fourni (déjà sanitisé par DOMPurify). */
function replaceNodeWithHtml(target: Element, html: string): void {
  const doc = target.ownerDocument || document;
  const holder = doc.createElement('span');
  holder.innerHTML = html;
  target.replaceWith(...Array.from(holder.childNodes));
}

/** Répare les rendus KaTeX orphelins (hors `.katex-container`) portant une erreur. */
function healOrphanKatex(root: Element, report: MathWatchdogReport): void {
  const candidates: Element[] = [];
  if (root.matches?.('.katex, .katex-error')) candidates.push(root);
  root.querySelectorAll?.('.katex, .katex-error').forEach((el) => candidates.push(el));

  for (const node of candidates) {
    if (!node.isConnected) continue;
    if (node.closest('.katex-container')) continue;
    const html = node.innerHTML || '';
    if (!htmlLooksBroken(html)) continue;

    // Le code LaTeX d'origine est conservé par KaTeX dans <annotation>.
    const annotation = node.querySelector?.('annotation[encoding="application/x-tex"]');
    const raw = (annotation?.textContent || (node.classList.contains('katex-error') ? node.textContent : '') || '').trim();
    if (!raw) continue;

    const displayMode = Boolean(node.closest('.katex-display')) || node.classList.contains('katex-display');
    const target = node.closest('.katex-display') || node;
    const result = renderKatexWithWatchdog(raw, displayMode);
    replaceNodeWithHtml(target, result.html);
    if (result.status === 'fallback') report.fallbacks++;
    else report.healed++;
  }
}

const RAW_LATEX_TOKEN_RE =
  /\\(?:ce|pu)\{[^{}\n]+\}|\\(?:frac|dfrac|tfrac)\{[^{}\n]*\}\{[^{}\n]*\}|\\(?:vec|overrightarrow|sqrt|text|mathrm|mathbf)\{[^{}\n]*\}|\$\$[^$\n]{2,}\$\$|\$[^$\n]{2,}\$/g;

/** Vérifie qu'aucune formule LaTeX complète ne reste affichée en texte brut. */
function collectRawLatex(root: Element): string[] {
  if (typeof document === 'undefined' || typeof NodeFilter === 'undefined') return [];
  const issues: string[] = [];
  const doc = root.ownerDocument || document;

  const walker = doc.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    {
      acceptNode(node: Node) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as Element;
          if (
            el.matches(
              '.katex, .katex-container, .katex-fallback, code, pre, script, style, svg, textarea, input, [contenteditable="true"]'
            )
          ) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    }
  );

  let current: Node | null = walker.nextNode();
  while (current) {
    const text = current.nodeValue || '';
    if (text.includes('\\') || text.includes('$')) {
      const matches = text.match(RAW_LATEX_TOKEN_RE);
      if (matches) {
        for (const match of matches) {
          if (issues.length >= 8) break;
          issues.push(match.slice(0, 120));
        }
      }
    }
    current = walker.nextNode();
  }

  return issues;
}

/**
 * Watchdog DOM : vérifie le rendu mathématique sous `root`, répare les
 * conteneurs KaTeX en erreur et signale les formules restées brutes.
 * Appelé après chaque affichage (effet React) et par l'observateur global.
 */
export function inspectAndHealMathDom(root: Element): MathWatchdogReport {
  const report: MathWatchdogReport = { containers: 0, healed: 0, fallbacks: 0, rawLatexIssues: [] };
  if (!root) return report;

  const containers: Element[] = [];
  if (root.matches?.('.katex-container')) containers.push(root);
  root.querySelectorAll?.('.katex-container').forEach((el) => containers.push(el));

  for (const container of containers) {
    const latex = container.getAttribute('data-latex');
    if (!latex) continue;
    report.containers++;

    const html = container.innerHTML || '';
    if (!htmlLooksBroken(html)) continue;

    const displayMode = container.getAttribute('data-display-mode') === 'true';
    const result = renderKatexWithWatchdog(latex, displayMode);
    container.innerHTML = result.html;
    container.setAttribute('data-math-status', result.status);
    if (result.status === 'fallback') report.fallbacks++;
    else report.healed++;
  }

  healOrphanKatex(root, report);
  report.rawLatexIssues = collectRawLatex(root);
  return report;
}

export interface MathWatchdogStats {
  scans: number;
  containers: number;
  healed: number;
  fallbacks: number;
  rawLatexIssues: number;
}

const stats: MathWatchdogStats = {
  scans: 0,
  containers: 0,
  healed: 0,
  fallbacks: 0,
  rawLatexIssues: 0,
};

export function getMathWatchdogStats(): MathWatchdogStats {
  return { ...stats };
}

let globalObserver: MutationObserver | null = null;
let globalInstalled = false;
let pendingRoots = new Set<Element>();
let scanScheduled = false;
let flushing = false;

function scheduleGlobalScan(root: Element): void {
  if (!root) return;
  pendingRoots.add(root);
  if (scanScheduled) return;
  scanScheduled = true;

  const run = () => {
    scanScheduled = false;
    if (flushing) return;
    flushing = true;
    const roots = Array.from(pendingRoots);
    pendingRoots.clear();

    for (const root of roots) {
      if (!root.isConnected) continue;
      const report = inspectAndHealMathDom(root);
      stats.scans++;
      stats.containers += report.containers;
      stats.healed += report.healed;
      stats.fallbacks += report.fallbacks;
      stats.rawLatexIssues += report.rawLatexIssues.length;

      if (report.healed > 0 || report.fallbacks > 0) {
        console.debug('[MathWatchdog] Rendu réparé après affichage :', {
          reparés: report.healed,
          fallbacks: report.fallbacks,
        });
      }
      if (report.rawLatexIssues.length > 0) {
        console.warn(
          '[MathWatchdog] Formule LaTeX restée brute dans le texte :',
          report.rawLatexIssues
        );
      }
    }

    // Ignore les mutations causées par nos propres réparations.
    globalObserver?.takeRecords();
    flushing = false;
  };

  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(run);
  } else {
    setTimeout(run, 0);
  }
}

/**
 * Installe un observateur global unique qui vérifie le DOM après chaque mise à
 * jour d'affichage (chat en streaming, modales, mémento, audit…).
 * Idempotent : un seul observateur est créé par page.
 */
export function installGlobalMathWatchdog(): () => void {
  if (globalInstalled || typeof window === 'undefined' || typeof MutationObserver === 'undefined') {
    return () => {};
  }
  if (!document.body) return () => {};
  globalInstalled = true;

  scheduleGlobalScan(document.body);

  globalObserver = new MutationObserver((mutations) => {
    if (flushing) return;
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            scheduleGlobalScan(node as Element);
          } else if (node.parentElement) {
            scheduleGlobalScan(node.parentElement);
          }
        });
      } else if (mutation.type === 'characterData' && mutation.target.parentElement) {
        scheduleGlobalScan(mutation.target.parentElement);
      }
    }
  });

  globalObserver.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  // Exposition utile pour diagnostiquer en console : __siDrissMathWatchdog.getStats()
  (window as any).__siDrissMathWatchdog = {
    getStats: getMathWatchdogStats,
    inspect: inspectAndHealMathDom,
  };

  return () => {
    globalObserver?.disconnect();
    globalObserver = null;
    globalInstalled = false;
    pendingRoots.clear();
    scanScheduled = false;
    flushing = false;
  };
}
