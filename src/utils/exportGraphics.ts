/**
 * Rendu des graphiques scientifiques (` ```curve `, ` ```mindmap `, ` ```svg `)
 * pour les exports PDF et Word. Les blocs sont convertis en SVG autonome puis
 * rasterisés en PNG via canvas (le PDF les embarque en image, Word en ImageRun).
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import html2canvas from 'html2canvas';
import {
  evaluateMathFunction,
  MindMapFormulaView,
  MindMapTextView,
  type CurveAsymptote,
  type CurveChartSpec,
  type CurvePoint,
  type CurveSeries,
  type CurveTangent,
  type MindMapNode,
  type MindMapSpec,
} from '../components/ScientificGraphicsRenderer';
import { tryParseGraphicSpec } from '../components/MathView';

export interface GraphicFenceBlock {
  start: number;
  end: number;
  lang: string;
  body: string;
  raw: string;
}

export interface ExportGraphicEntry {
  block: GraphicFenceBlock;
  startLine: number;
  endLine: number;
}

export interface RenderedGraphicImage {
  bytes: Uint8Array;
  dataUrl: string;
  width: number;
  height: number;
}

function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const GRAPHIC_FENCE_RE = /```([a-zA-Z0-9_+-]*)[ \t]*\r?\n([\s\S]*?)```/g;
const GRAPHIC_LANGS = new Set([
  'svg',
  'svg+xml',
  'xml',
  'curve',
  'mindmap',
  'graph',
  'chart',
  'mermaid',
  'json',
  'html',
  'html5',
  'htm',
]);

function looksLikeGraphicBody(lang: string, body: string): boolean {
  const lower = lang.toLowerCase();
  if (['svg', 'svg+xml', 'xml', 'curve', 'mindmap', 'graph', 'chart', 'mermaid'].includes(lower)) {
    return true;
  }
  if (/<svg\b/i.test(body)) return true;
  const trimmed = body.trim();
  if (lower === 'json' || trimmed.startsWith('{')) {
    return /"type"\s*:\s*"(?:curve|mindmap)"|"function"\s*:|"curves"\s*:|"root"\s*:/.test(trimmed);
  }
  return false;
}

/**
 * Repère les blocs de code graphiques complets (` ```curve `, ` ```svg `,
 * ` ```mindmap `, JSON de courbe…) dans un texte.
 */
export function findGraphicFenceBlocks(input: string): GraphicFenceBlock[] {
  const blocks: GraphicFenceBlock[] = [];
  if (!input || !input.includes('```')) return blocks;

  GRAPHIC_FENCE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = GRAPHIC_FENCE_RE.exec(input)) !== null) {
    const lang = match[1] || '';
    const body = match[2] || '';
    const lower = lang.toLowerCase();
    if (lower && !GRAPHIC_LANGS.has(lower) && !/<svg\b/i.test(body)) continue;
    if (!looksLikeGraphicBody(lang, body)) continue;
    blocks.push({
      start: match.index,
      end: match.index + match[0].length,
      lang,
      body,
      raw: match[0],
    });
  }
  return blocks;
}

function lineIndexAt(content: string, index: number): number {
  let line = 0;
  const limit = Math.min(Math.max(0, index), content.length);
  for (let i = 0; i < limit; i++) {
    if (content[i] === '\n') line++;
  }
  return line;
}

export function findGraphicFenceBlocksWithLines(content: string): Map<number, ExportGraphicEntry> {
  const map = new Map<number, ExportGraphicEntry>();
  for (const block of findGraphicFenceBlocks(content)) {
    const startLine = lineIndexAt(content, block.start);
    const endLine = lineIndexAt(content, Math.max(block.start, block.end - 1));
    map.set(startLine, { block, startLine, endLine });
  }
  return map;
}

function wrapSvgText(text: string, maxChars: number): string[] {
  if (!text || !text.trim()) return [];
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Génère un SVG autonome et lisible (fond blanc) pour un graphique de type courbe. */
export function buildCurveChartSvg(spec: CurveChartSpec): string {
  const title = spec.title || 'Courbe';
  const subtitle = spec.subtitle || '';
  const xLabel = spec.xLabel || 'x';
  const yLabel = spec.yLabel || 'y';
  const xMin = Number.isFinite(spec.xMin) ? Number(spec.xMin) : 0;
  const xMax = Number.isFinite(spec.xMax) && Number(spec.xMax) > xMin ? Number(spec.xMax) : 10;
  const yMin = Number.isFinite(spec.yMin) ? Number(spec.yMin) : 0;
  const yMax = Number.isFinite(spec.yMax) && Number(spec.yMax) > yMin ? Number(spec.yMax) : 10;

  const series: CurveSeries[] = [];
  if (spec.function) {
    series.push({
      id: 'main',
      name: spec.yLabel || yLabel || 'f(t)',
      color: spec.color || '#2563eb',
      fn: spec.function,
      strokeWidth: 3,
    });
  }
  (spec.curves || []).forEach((curve) => {
    if (!series.some((existing) => existing.id === curve.id)) series.push(curve);
  });

  const width = 760;
  const margin = { top: 68, right: 34, bottom: 58, left: 74 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = 330;
  const legendHeight = series.length > 1 ? 26 : 0;
  const noteLines = wrapSvgText(spec.notes || '', 98);
  const height =
    margin.top + plotHeight + margin.bottom + legendHeight + (noteLines.length ? noteLines.length * 16 + 12 : 0) + 12;

  const scaleX = (x: number) => margin.left + ((x - xMin) / (xMax - xMin)) * plotWidth;
  const scaleY = (y: number) => margin.top + plotHeight - ((y - yMin) / (yMax - yMin)) * plotHeight;
  const clampY = (py: number) => Math.max(margin.top, Math.min(margin.top + plotHeight, py));

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial, Helvetica, sans-serif">`
  );
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff"/>`);
  parts.push(
    `<text x="${margin.left}" y="28" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`
  );
  if (subtitle) {
    parts.push(
      `<text x="${margin.left}" y="47" font-size="11.5" fill="#475569">${escapeXml(subtitle)}</text>`
    );
  }

  // Zone de tracé
  parts.push(
    `<rect x="${margin.left}" y="${margin.top}" width="${plotWidth}" height="${plotHeight}" fill="#f8fafc" stroke="#94a3b8" stroke-width="1" rx="4"/>`
  );

  // Grille et graduations X (6 intervalles)
  const xTickCount = 6;
  for (let i = 0; i <= xTickCount; i++) {
    const val = xMin + ((xMax - xMin) * i) / xTickCount;
    const px = scaleX(val);
    parts.push(
      `<line x1="${px.toFixed(1)}" y1="${margin.top}" x2="${px.toFixed(1)}" y2="${margin.top + plotHeight}" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3 4"/>`
    );
    parts.push(
      `<text x="${px.toFixed(1)}" y="${margin.top + plotHeight + 17}" font-size="10.5" fill="#475569" text-anchor="middle">${escapeXml(Number(val.toFixed(2)).toString())}</text>`
    );
  }

  // Grille et graduations Y (5 intervalles)
  const yTickCount = 5;
  for (let i = 0; i <= yTickCount; i++) {
    const val = yMin + ((yMax - yMin) * i) / yTickCount;
    const py = scaleY(val);
    parts.push(
      `<line x1="${margin.left}" y1="${py.toFixed(1)}" x2="${margin.left + plotWidth}" y2="${py.toFixed(1)}" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3 4"/>`
    );
    parts.push(
      `<text x="${margin.left - 8}" y="${(py + 3.5).toFixed(1)}" font-size="10.5" fill="#475569" text-anchor="end">${escapeXml(Number(val.toFixed(2)).toString())}</text>`
    );
  }

  // Labels d'axes
  parts.push(
    `<text x="${margin.left + plotWidth}" y="${margin.top + plotHeight + 40}" font-size="12.5" font-weight="600" fill="#1d4ed8" text-anchor="end">${escapeXml(xLabel)} →</text>`
  );
  parts.push(
    `<text x="${margin.left}" y="${margin.top - 8}" font-size="12.5" font-weight="600" fill="#1d4ed8">↑ ${escapeXml(yLabel)}</text>`
  );

  // Asymptotes
  const asymptotes: CurveAsymptote[] = [];
  if (spec.asymptote) asymptotes.push(spec.asymptote);
  if (spec.asymptotes) asymptotes.push(...spec.asymptotes);
  asymptotes.forEach((asymp) => {
    const color = asymp.color || '#d97706';
    if (asymp.y !== undefined && asymp.y >= yMin && asymp.y <= yMax) {
      const py = scaleY(asymp.y);
      parts.push(
        `<line x1="${margin.left}" y1="${py.toFixed(1)}" x2="${margin.left + plotWidth}" y2="${py.toFixed(1)}" stroke="${escapeXml(color)}" stroke-width="1.5" stroke-dasharray="6 4"/>`
      );
      parts.push(
        `<text x="${margin.left + plotWidth - 8}" y="${(py - 6).toFixed(1)}" font-size="10.5" font-weight="600" fill="${escapeXml(color)}" text-anchor="end">${escapeXml(asymp.label || `Asymptote y = ${asymp.y}`)}</text>`
      );
    }
    if (asymp.x !== undefined && asymp.x >= xMin && asymp.x <= xMax) {
      const px = scaleX(asymp.x);
      parts.push(
        `<line x1="${px.toFixed(1)}" y1="${margin.top}" x2="${px.toFixed(1)}" y2="${margin.top + plotHeight}" stroke="${escapeXml(color)}" stroke-width="1.5" stroke-dasharray="6 4"/>`
      );
      parts.push(
        `<text x="${(px + 6).toFixed(1)}" y="${margin.top + 16}" font-size="10.5" font-weight="600" fill="${escapeXml(color)}">${escapeXml(asymp.label || `x = ${asymp.x}`)}</text>`
      );
    }
  });

  // Tangentes
  const tangents: CurveTangent[] = [];
  if (spec.tangent) tangents.push(spec.tangent);
  if (spec.tangents) tangents.push(...spec.tangents);
  const mainFn = series.find((s) => s.fn)?.fn;
  tangents.forEach((tg) => {
    const color = tg.color || '#db2777';
    const x0 = Number(tg.t0);
    let y0 = 0;
    try {
      y0 = mainFn ? evaluateMathFunction(mainFn, x0) : 0;
    } catch {
      y0 = 0;
    }
    const slope = Number(tg.slope);
    let xEnd = xMax;
    let yEnd = y0 + slope * (xEnd - x0);
    if (slope > 0) {
      const targetY = asymptotes[0]?.y ?? yMax;
      xEnd = Math.min(xMax, x0 + (targetY - y0) / slope);
      yEnd = y0 + slope * (xEnd - x0);
    } else if (slope < 0) {
      xEnd = Math.max(xMin, Math.min(xMax, x0 - y0 / slope));
      yEnd = y0 + slope * (xEnd - x0);
    }
    const px1 = scaleX(x0);
    const py1 = clampY(scaleY(y0));
    const px2 = scaleX(xEnd);
    const py2 = clampY(scaleY(yEnd));
    parts.push(
      `<line x1="${px1.toFixed(1)}" y1="${py1.toFixed(1)}" x2="${px2.toFixed(1)}" y2="${py2.toFixed(1)}" stroke="${escapeXml(color)}" stroke-width="1.8" stroke-dasharray="5 3"/>`
    );
    parts.push(`<circle cx="${px1.toFixed(1)}" cy="${py1.toFixed(1)}" r="3.5" fill="${escapeXml(color)}"/>`);
    if (tg.label) {
      parts.push(
        `<text x="${Math.max(margin.left + 6, px2 - 8).toFixed(1)}" y="${Math.max(margin.top + 16, py2 - 6).toFixed(1)}" font-size="10" font-weight="600" fill="${escapeXml(color)}" text-anchor="end">${escapeXml(tg.label)}</text>`
      );
    }
  });

  // Courbes
  const sampleSteps = 240;
  series.forEach((s) => {
    const color = s.color || '#2563eb';
    const strokeWidth = s.strokeWidth || 3;
    let pathD = '';
    if (s.data && s.data.length > 0) {
      const pts = s.data
        .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y) && pt.x >= xMin && pt.x <= xMax)
        .map((pt) => `${scaleX(pt.x).toFixed(1)},${clampY(scaleY(pt.y)).toFixed(1)}`);
      if (pts.length > 0) pathD = `M ${pts.join(' L ')}`;
    } else if (s.fn) {
      const step = (xMax - xMin) / sampleSteps;
      const pts: string[] = [];
      for (let i = 0; i <= sampleSteps; i++) {
        const x = xMin + i * step;
        let y: number;
        try {
          y = evaluateMathFunction(s.fn, x);
        } catch {
          continue;
        }
        if (typeof y === 'number' && Number.isFinite(y)) {
          pts.push(`${scaleX(x).toFixed(1)},${clampY(scaleY(y)).toFixed(1)}`);
        }
      }
      if (pts.length > 0) pathD = `M ${pts.join(' L ')}`;
    }
    if (!pathD) return;
    parts.push(
      `<path d="${pathD}" fill="none" stroke="${escapeXml(color)}" stroke-width="${strokeWidth + 4}" stroke-opacity="0.18" stroke-linecap="round" stroke-linejoin="round"/>`
    );
    parts.push(
      `<path d="${pathD}" fill="none" stroke="${escapeXml(color)}" stroke-width="${strokeWidth}" stroke-dasharray="${escapeXml(s.dashArray || 'none')}" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  });

  // Points remarquables
  const points: CurvePoint[] = spec.points || [];
  points.forEach((pt) => {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return;
    if (pt.x < xMin || pt.x > xMax || pt.y < yMin || pt.y > yMax) return;
    const color = pt.color || '#d97706';
    const px = scaleX(pt.x);
    const py = scaleY(pt.y);
    parts.push(
      `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${margin.top + plotHeight}" stroke="${escapeXml(color)}" stroke-width="1" stroke-dasharray="4 3" opacity="0.75"/>`
    );
    parts.push(
      `<line x1="${margin.left}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="${escapeXml(color)}" stroke-width="1" stroke-dasharray="4 3" opacity="0.75"/>`
    );
    parts.push(
      `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.5" fill="${escapeXml(color)}" stroke="#ffffff" stroke-width="1.5"/>`
    );
    if (pt.label) {
      const labelWidth = Math.min(plotWidth, Math.max(40, pt.label.length * 5.6 + 14));
      const labelX = Math.min(px + 8, margin.left + plotWidth - labelWidth - 4);
      const labelY = Math.max(py - 24, margin.top + 4);
      parts.push(
        `<rect x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" width="${labelWidth.toFixed(1)}" height="18" rx="4" fill="#ffffff" stroke="${escapeXml(color)}" stroke-width="1"/>`
      );
      parts.push(
        `<text x="${(labelX + 6).toFixed(1)}" y="${(labelY + 12.5).toFixed(1)}" font-size="9.5" font-weight="600" fill="#0f172a">${escapeXml(pt.label)}</text>`
      );
    }
  });

  let cursorY = margin.top + plotHeight + margin.bottom;

  // Légende multi-courbes
  if (series.length > 1) {
    let legendX = margin.left;
    const legendY = cursorY - 6;
    series.forEach((s) => {
      const color = s.color || '#2563eb';
      parts.push(
        `<line x1="${legendX.toFixed(1)}" y1="${legendY}" x2="${(legendX + 20).toFixed(1)}" y2="${legendY}" stroke="${escapeXml(color)}" stroke-width="3" stroke-linecap="round"/>`
      );
      parts.push(
        `<text x="${(legendX + 26).toFixed(1)}" y="${legendY + 4}" font-size="11" fill="#334155">${escapeXml(s.name)}</text>`
      );
      legendX += 34 + s.name.length * 6.4;
    });
    cursorY += legendHeight;
  }

  // Notes pédagogiques
  noteLines.forEach((line, index) => {
    parts.push(
      `<text x="${margin.left}" y="${(cursorY + index * 16).toFixed(1)}" font-size="11" fill="#475569">${escapeXml(
        index === 0 ? `Note : ${line}` : line
      )}</text>`
    );
  });

  parts.push('</svg>');
  return parts.join('\n');
}

function normalizeSvgForExport(svg: string): string {
  let out = svg.trim();
  const startIdx = out.search(/<svg\b/i);
  if (startIdx === -1) return '';
  out = out.slice(startIdx);

  const openEnd = out.indexOf('>');
  const openTag = openEnd !== -1 ? out.slice(0, openEnd + 1) : out;

  let width = 720;
  let height = 420;
  const viewBoxMatch = openTag.match(/viewBox\s*=\s*["']([^"']+)["']/i);
  if (viewBoxMatch) {
    const parts = viewBoxMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      width = parts[2];
      height = parts[3];
    }
  }

  const extraAttrs: string[] = [];
  if (!/\bxmlns\s*=/i.test(openTag)) extraAttrs.push('xmlns="http://www.w3.org/2000/svg"');
  if (!/\bwidth\s*=/i.test(openTag)) extraAttrs.push(`width="${width}"`);
  if (!/\bheight\s*=/i.test(openTag)) extraAttrs.push(`height="${height}"`);

  if (extraAttrs.length > 0) {
    out = out.replace(/<svg\b/i, `<svg ${extraAttrs.join(' ')}`);
  }
  return out;
}

/** Convertit un bloc de code graphique en SVG autonome prêt à être rasterisé. */
export function buildGraphicBlockSvg(block: GraphicFenceBlock): string | null {
  const body = block.body.trim();
  const lower = (block.lang || '').toLowerCase();

  if (['svg', 'svg+xml', 'xml', 'html', 'html5', 'htm'].includes(lower) || /<svg\b/i.test(body)) {
    const svgMatch = body.match(/<svg\b[\s\S]*?<\/svg>/i);
    if (svgMatch) return normalizeSvgForExport(svgMatch[0]);
  }

  const spec = tryParseGraphicSpec(body);
  if (spec) {
    // Les cartes mentales sont rendues en HTML + KaTeX (voir buildGraphicBlockHtml)
    if (spec.type === 'mindmap' || 'root' in spec) return null;
    return buildCurveChartSvg(spec as CurveChartSpec);
  }

  const svgMatch = body.match(/<svg\b[\s\S]*?<\/svg>/i);
  if (svgMatch) return normalizeSvgForExport(svgMatch[0]);
  return null;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Construit le HTML (style clair, imprimable) d'une carte mentale en réutilisant
 * les mêmes rendus de texte/formules que le chat (MindMapTextView / MindMapFormulaView),
 * afin que les formules LaTeX soient réellement rendues par KaTeX dans l'export.
 */
export function buildMindMapExportHtml(spec: MindMapSpec): string {
  const rows: string[] = [];

  const walk = (node: MindMapNode, depth: number, guard = 0) => {
    if (!node || guard > 50) return;
    const labelHtml = renderToStaticMarkup(
      React.createElement(MindMapTextView, { text: node.label || '' })
    );
    const badgeHtml = node.badge
      ? renderToStaticMarkup(React.createElement(MindMapTextView, { text: node.badge }))
      : '';
    const formulaHtml = node.formula
      ? renderToStaticMarkup(React.createElement(MindMapFormulaView, { formula: node.formula }))
      : '';

    const dotColor = depth === 0 ? '#1d4ed8' : depth === 1 ? '#0f766e' : '#64748b';
    const indent = depth * 24;
    const labelSize = depth === 0 ? 15 : 13;
    const labelWeight = depth === 0 ? 700 : 600;

    rows.push(
      `<div style="margin-left:${indent}px; margin-top:${depth === 0 ? 10 : 5}px; display:flex; align-items:flex-start; gap:8px;">` +
        `<span style="display:block; width:${depth === 0 ? 9 : 7}px; height:${depth === 0 ? 9 : 7}px; border-radius:50%; background:${dotColor}; margin-top:6px; flex-shrink:0;"></span>` +
        `<div style="flex:1; min-width:0;">` +
        `<div style="font-size:${labelSize}px; font-weight:${labelWeight}; color:#0f172a; line-height:1.45;">${labelHtml}` +
        (badgeHtml
          ? ` <span style="display:inline-block; font-size:10.5px; padding:1px 7px; border-radius:999px; background:#e2e8f0; color:#334155; font-weight:600; vertical-align:middle;">${badgeHtml}</span>`
          : '') +
        `</div>` +
        (formulaHtml
          ? `<div style="margin-top:4px; padding:4px 8px; border-radius:8px; background:#f8fafc; border:1px solid #e2e8f0; color:#0f172a;">${formulaHtml}</div>`
          : '') +
        `</div>` +
        `</div>`
    );

    (node.children || []).forEach((child) => walk(child, depth + 1, guard + 1));
  };

  walk(spec.root, 0);

  return (
    `<style>.sidriss-mindmap-export .katex,.sidriss-mindmap-export .katex *{color:#0f172a !important;font-weight:700 !important;}` +
    `.sidriss-mindmap-export .katex-display{margin:0 !important;padding:2px 0 !important;}` +
    `.sidriss-mindmap-export code{color:#92400e !important;}` +
    `.sidriss-mindmap-export .text-amber-200{color:inherit !important;}</style>` +
    `<div class="sidriss-mindmap-export" style="width:760px; background:#ffffff; color:#0f172a; font-family:'Segoe UI',Arial,Helvetica,sans-serif; padding:18px 20px; border:1px solid #e2e8f0; border-radius:10px;">` +
    `<div style="font-size:19px; font-weight:700; color:#0f172a; margin-bottom:${spec.subtitle ? 3 : 10}px;">${escapeHtml(spec.title || spec.root?.label || 'Carte mentale')}</div>` +
    (spec.subtitle
      ? `<div style="font-size:12px; color:#475569; margin-bottom:12px;">${escapeHtml(spec.subtitle)}</div>`
      : '') +
    rows.join('') +
    `</div>`
  );
}

/** Convertit un bloc de code graphique en HTML imprimable (cartes mentales). */
export function buildGraphicBlockHtml(block: GraphicFenceBlock): string | null {
  const body = block.body.trim();
  const spec = tryParseGraphicSpec(body);
  if (!spec) return null;
  if (spec.type === 'mindmap' || 'root' in spec) {
    return buildMindMapExportHtml(spec as MindMapSpec);
  }
  return null;
}

/**
 * Rasterise un fragment HTML (carte mentale rendue avec KaTeX) en PNG via html2canvas.
 * Le rendu se fait dans un iframe isolé avec le CSS KaTeX filtré (sans oklch, que
 * html2canvas ne sait pas parser), comme pour l'export PDF.
 */
export async function rasterizeHtmlToPng(
  html: string,
  targetWidth = 1400
): Promise<RenderedGraphicImage | null> {
  if (typeof document === 'undefined') return null;

  // Récupère les règles KaTeX déjà chargées (en filtrant oklch, non supporté par html2canvas)
  let katexCss = '';
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules || [])) {
          const text = rule.cssText || '';
          if ((text.includes('katex') || text.includes('KaTeX')) && !text.includes('oklch')) {
            katexCss += text + '\n';
          }
        }
      } catch {
        // Feuille cross-origin
      }
    }
  } catch {
    // Ignore
  }

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '794px';
  iframe.style.height = '1200px';
  iframe.style.border = 'none';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  // Neutralise le reset `img { display: block }` qui fausse la sonde de métriques d'html2canvas
  const probeFix = document.createElement('style');
  probeFix.textContent =
    'img[src^="data:image/gif;base64,R0lGODlhAQAB"]{display:inline !important;}';
  document.head.appendChild(probeFix);

  try {
    const idoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!idoc) return null;
    idoc.open();
    idoc.write(`<!doctype html><html><head><meta charset="utf-8"><style>
      ${katexCss}
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { width: 760px; background: #ffffff; color: #0f172a; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; }
      .katex, .katex * { color: #0f172a !important; font-weight: 700 !important; }
      .katex-display { margin: 0 !important; padding: 2px 0 !important; }
      code { color: #92400e !important; }
      .text-amber-200 { color: inherit !important; }
    </style></head><body><div id="graphic-root">${html}</div></body></html>`);
    idoc.close();

    const rootEl = idoc.getElementById('graphic-root');
    if (!rootEl) return null;
    const contentHeight = Math.max(200, rootEl.scrollHeight + 40);
    iframe.style.height = `${contentHeight}px`;

    if (idoc.fonts && idoc.fonts.ready) {
      await idoc.fonts.ready;
    }

    const canvas = await html2canvas(rootEl, {
      scale: Math.max(1, Math.min(3, targetWidth / 760)),
      backgroundColor: '#ffffff',
      logging: false,
      useCORS: true,
      windowWidth: 800,
    });
    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.split(',')[1] || '';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { bytes, dataUrl, width: canvas.width, height: canvas.height };
  } catch (err) {
    console.warn('[Export] Rasterisation HTML du graphique impossible:', err);
    return null;
  } finally {
    probeFix.remove();
    iframe.remove();
  }
}

/**
 * Rasterise un bloc graphique en PNG : SVG pour les courbes/schémas, HTML+KaTeX pour les cartes mentales.
 */
export async function renderGraphicBlockToPng(
  block: GraphicFenceBlock,
  targetWidth = 1400
): Promise<RenderedGraphicImage | null> {
  const svg = buildGraphicBlockSvg(block);
  if (svg) return rasterizeSvgToPng(svg, targetWidth);
  const html = buildGraphicBlockHtml(block);
  if (html) return rasterizeHtmlToPng(html, targetWidth);
  return null;
}

/**
 * Rasterise un SVG autonome en PNG via canvas (côté navigateur uniquement).
 * Retourne les octets PNG (pour Word), la data URL (pour le PDF) et les dimensions.
 */
export async function rasterizeSvgToPng(
  svg: string,
  targetWidth = 1400
): Promise<RenderedGraphicImage | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;

  try {
    const normalized = normalizeSvgForExport(svg);
    if (!normalized) return null;

    const openEnd = normalized.indexOf('>');
    const openTag = openEnd !== -1 ? normalized.slice(0, openEnd + 1) : normalized;
    let aspect = 420 / 720;
    const viewBoxMatch = openTag.match(/viewBox\s*=\s*["']([^"']+)["']/i);
    if (viewBoxMatch) {
      const parts = viewBoxMatch[1].trim().split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        aspect = parts[3] / parts[2];
      }
    } else {
      const wMatch = openTag.match(/\bwidth\s*=\s*["']?([0-9.]+)/i);
      const hMatch = openTag.match(/\bheight\s*=\s*["']?([0-9.]+)/i);
      const w = wMatch ? Number(wMatch[1]) : 0;
      const h = hMatch ? Number(hMatch[1]) : 0;
      if (w > 0 && h > 0) aspect = h / w;
    }

    const canvasWidth = Math.max(400, Math.min(2000, Math.round(targetWidth)));
    const canvasHeight = Math.max(200, Math.round(canvasWidth * aspect));

    const svgBlob = new Blob([normalized], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(svgBlob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Chargement SVG impossible'));
        image.src = objectUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);

      const dataUrl = canvas.toDataURL('image/png');
      const base64 = dataUrl.split(',')[1] || '';
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return { bytes, dataUrl, width: canvasWidth, height: canvasHeight };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch (err) {
    console.warn('[Export] Rasterisation du graphique SVG impossible:', err);
    return null;
  }
}
