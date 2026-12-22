/**
 * Copier/coller propre des formules rendues par KaTeX.
 *
 * Lorsqu'un élève sélectionne une formule affichée dans le chat, le presse-papiers
 * du navigateur contient le DOM KaTeX (MathML + rendu visuel), pas le code
 * LaTeX d'origine : collé tel quel dans une note, cela produit un texte
 * dupliqué/illisible. Les helpers ci-dessous récupèrent l'annotation TeX
 * (`<annotation encoding="application/x-tex">`) et la restaurent sous forme
 * `$…$` (inline) ou `$$…$$` (bloc).
 */

interface CopyEventLike {
  preventDefault(): void;
  clipboardData: DataTransfer | null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function elementDepth(el: Element): number {
  let depth = 0;
  let cur: Element | null = el;
  while (cur?.parentElement) {
    depth++;
    cur = cur.parentElement;
  }
  return depth;
}

/**
 * Convertit un fragment HTML contenant du rendu KaTeX/MathML en Markdown
 * avec formules `$…$` / `$$…$$`. Retourne null si aucun rendu mathématique
 * n'est détecté (le collage natif du texte doit alors être conservé).
 */
export function katexHtmlToMarkdown(html: string): string | null {
  if (!html || typeof DOMParser === 'undefined') return null;
  const hasMath = /katex|<math[\s>]/i.test(html);
  const hasGraphic = /data-graphic-spec|data-graphic-svg/i.test(html);
  if (!hasMath && !hasGraphic) return null;

  const doc = new DOMParser().parseFromString(html, 'text/html');
  let converted = 0;

  // Graphiques rendus (courbe, carte mentale, SVG) : on restitue le bloc
  // Markdown clôturé que MathView sait réafficher dans les notes.
  const graphicEls = Array.from(
    doc.querySelectorAll('[data-graphic-spec], [data-graphic-svg]')
  ).sort((a, b) => elementDepth(b) - elementDepth(a));
  for (const el of graphicEls) {
    if (!el.isConnected) continue;
    const spec = el.getAttribute('data-graphic-spec');
    const svg = el.getAttribute('data-graphic-svg');
    if (spec) {
      el.replaceWith(doc.createTextNode(`\n\`\`\`json\n${spec}\n\`\`\`\n`));
      converted++;
    } else if (svg) {
      el.replaceWith(doc.createTextNode(`\n\`\`\`svg\n${svg}\n\`\`\`\n`));
      converted++;
    }
  }

  const katexEls = Array.from(doc.querySelectorAll('.katex')).sort(
    (a, b) => elementDepth(b) - elementDepth(a)
  );

  for (const el of katexEls) {
    if (!el.isConnected) continue;
    // 1) source LaTeX conservée par MathView (DOMPurify retire <annotation>)
    // 2) sinon annotation MathML d'un rendu KaTeX non sanitisé
    const dataTex = (el.getAttribute('data-katex-tex') || '').trim();
    const annotation =
      el.querySelector('annotation[encoding="application/x-tex"]') ||
      el.querySelector('annotation');
    const tex = dataTex || (annotation?.textContent || '').trim();
    if (!tex) continue;
    const display = Boolean(el.closest('.katex-display'));
    el.replaceWith(doc.createTextNode(display ? `\n$$${tex}$$\n` : `$${tex}$`));
    converted++;
  }

  // Fragment collé sans wrapper .katex mais avec l'attribut data-katex-tex
  if (converted === 0) {
    const attrEls = Array.from(doc.querySelectorAll('[data-katex-tex]')).sort(
      (a, b) => elementDepth(b) - elementDepth(a)
    );
    for (const el of attrEls) {
      if (!el.isConnected) continue;
      const tex = (el.getAttribute('data-katex-tex') || '').trim();
      if (!tex) continue;
      const display = Boolean(el.closest('.katex-display'));
      el.replaceWith(doc.createTextNode(display ? `\n$$${tex}$$\n` : `$${tex}$`));
      converted++;
    }
  }

  // Fallback MathML nu (sans wrapper .katex)
  if (converted === 0) {
    const mathEls = Array.from(doc.querySelectorAll('math')).sort(
      (a, b) => elementDepth(b) - elementDepth(a)
    );
    for (const math of mathEls) {
      if (!math.isConnected) continue;
      const annotation = math.querySelector('annotation');
      const tex = (annotation?.textContent || '').trim();
      if (!tex) continue;
      const display = math.getAttribute('display') === 'block';
      math.replaceWith(doc.createTextNode(display ? `\n$$${tex}$$\n` : `$${tex}$`));
      converted++;
    }
  }

  if (converted === 0) return null;

  doc.querySelectorAll('br').forEach((br) => br.replaceWith(doc.createTextNode('\n')));
  doc
    .querySelectorAll('p, div, li, tr, h1, h2, h3, h4, h5, h6, blockquote')
    .forEach((el) => el.append(doc.createTextNode('\n')));

  const text = (doc.body.textContent || '')
    .replace(/ /g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Un collage qui ne contient qu'une formule ne doit pas être vide.
  return text || null;
}

/**
 * Étend une sélection aux formules KaTeX qu'elle touche partiellement.
 *
 * Quand l'utilisateur sélectionne une formule à la souris, les bornes de la
 * sélection tombent souvent À L'INTÉRIEUR de `.katex-html` (voire au milieu
 * d'un symbole) : le fragment cloné ne contient alors ni le wrapper `.katex`
 * ni l'annotation TeX, et la copie native renvoie un rendu visuel dupliqué.
 * On élargit donc la sélection à la formule complète (ou au bloc
 * `.katex-display` parent pour conserver le mode bloc).
 */
function expandRangeToFullKatex(range: Range): Range {
  const expanded = range.cloneRange();
  const targets = new Set<Element>();
  document.querySelectorAll('.katex').forEach((katexEl) => {
    if (!range.intersectsNode(katexEl)) return;
    const displayBlock = katexEl.closest('.katex-display');
    targets.add(displayBlock || katexEl);
  });
  document.querySelectorAll('[data-graphic-spec], [data-graphic-svg]').forEach((card) => {
    if (range.intersectsNode(card)) targets.add(card);
  });

  for (const target of targets) {
    try {
      const startInside =
        target === range.startContainer || target.contains(range.startContainer);
      const endInside = target === range.endContainer || target.contains(range.endContainer);
      if (startInside) expanded.setStartBefore(target);
      if (endInside) expanded.setEndAfter(target);
    } catch {
      /* sélection exotique : on garde la borne existante */
    }
  }
  return expanded;
}

/**
 * Gestionnaire `onCopy` à poser sur un conteneur rendant du MathView :
 * si la sélection contient une formule KaTeX, copie du LaTeX propre dans le
 * presse-papiers au lieu du DOM rendu. Sinon laisse le comportement natif.
 */
export function handleRichMathCopy(event: CopyEventLike): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;

  const range = selection.getRangeAt(0);
  const expandedRange = expandRangeToFullKatex(range);
  const container = document.createElement('div');
  container.appendChild(expandedRange.cloneContents());
  const html = container.innerHTML;
  if (!/katex|<math[\s>]|data-graphic-spec|data-graphic-svg/i.test(html)) return;

  const markdown = katexHtmlToMarkdown(html);
  if (!markdown) return;

  event.preventDefault();
  if (event.clipboardData) {
    event.clipboardData.setData('text/plain', markdown);
    event.clipboardData.setData(
      'text/html',
      `<div>${escapeHtml(markdown).replace(/\n/g, '<br>')}</div>`
    );
  }
}

/**
 * Nettoie le contenu HTML du presse-papiers lors d'un collage dans une note.
 * Retourne le Markdown corrigé si un rendu KaTeX/MathML a été détecté,
 * sinon null (laisser le collage natif du texte brut).
 */
export function cleanPastedContent(html: string | null | undefined, _plain?: string): string | null {
  if (!html) return null;
  return katexHtmlToMarkdown(html);
}

let globalCopyHandlerInstalled = false;

/**
 * Installe un écouteur `copy` au niveau du document (phase de capture).
 *
 * Indispensable : selon le navigateur et l'élément qui a le focus, l'événement
 * `copy` peut être émis sur `body` et ne jamais traverser le conteneur du
 * MathView (donc un `onCopy` posé sur un wrapper React peut ne pas se déclencher).
 * L'écouteur global intercepte toute sélection contenant une formule KaTeX.
 */
export function installRichMathCopyHandler(): void {
  if (globalCopyHandlerInstalled || typeof document === 'undefined') return;
  globalCopyHandlerInstalled = true;
  document.addEventListener(
    'copy',
    (event) => {
      handleRichMathCopy(event);
    },
    true
  );
}

if (typeof document !== 'undefined') {
  installRichMathCopyHandler();
}
