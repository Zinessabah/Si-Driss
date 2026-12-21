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
  if (!/katex|<math[\s>]/i.test(html)) return null;

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const katexEls = Array.from(doc.querySelectorAll('.katex')).sort(
    (a, b) => elementDepth(b) - elementDepth(a)
  );

  let converted = 0;
  for (const el of katexEls) {
    if (!el.isConnected) continue;
    const annotation =
      el.querySelector('annotation[encoding="application/x-tex"]') ||
      el.querySelector('annotation');
    const tex = (annotation?.textContent || '').trim();
    if (!tex) continue;
    const display = Boolean(el.closest('.katex-display'));
    el.replaceWith(doc.createTextNode(display ? `\n$$${tex}$$\n` : `$${tex}$`));
    converted++;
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
 * Gestionnaire `onCopy` à poser sur un conteneur rendant du MathView :
 * si la sélection contient une formule KaTeX, copie du LaTeX propre dans le
 * presse-papiers au lieu du DOM rendu. Sinon laisse le comportement natif.
 */
export function handleRichMathCopy(event: CopyEventLike): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;

  const range = selection.getRangeAt(0);
  const container = document.createElement('div');
  container.appendChild(range.cloneContents());
  const html = container.innerHTML;
  if (!/katex|<math[\s>]/i.test(html)) return;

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
