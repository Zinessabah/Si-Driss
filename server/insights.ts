/**
 * Insights précalculés par document officiel.
 *
 * Un insight est la sortie d'une « transformation » (prompt sauvegardé)
 * exécutée sur un document : résumé dense, points clés, pièges du barème.
 * Stockage : sidecar `<document>.insights.json` à côté de `<document>.extracted.txt`,
 * invalidé automatiquement dès que le hash SHA-256 du texte source change.
 */

import fs from 'fs';
import crypto from 'crypto';
import type { DocumentCategory } from './rag';
import { truncateToTokenBudget } from './tokenBudget';

export const INSIGHTS_VERSION = 1;
export const INSIGHTS_SIDECAR_SUFFIX = '.insights.json';

export type InsightKind = 'resume_dense' | 'points_cles' | 'pieges_bareme';

export const ALL_INSIGHT_KINDS: InsightKind[] = ['resume_dense', 'points_cles', 'pieges_bareme'];

export interface InsightEntry {
  text: string;
  generatedAt: string;
  model: string;
  provider?: string;
}

export interface DocumentInsights {
  version: number;
  sourceHash: string;
  updatedAt: string;
  insights: Partial<Record<InsightKind, InsightEntry>>;
}

export function isInsightKind(value: unknown): value is InsightKind {
  return typeof value === 'string' && (ALL_INSIGHT_KINDS as string[]).includes(value);
}

/** Types d'insights pertinents selon la catégorie du document. */
export function getInsightKindsForCategory(category: DocumentCategory): InsightKind[] {
  if (category === 'examens' || category === 'series') {
    return ['resume_dense', 'points_cles', 'pieges_bareme'];
  }
  return ['resume_dense', 'points_cles'];
}

export function getInsightsSidecarPath(docAbsolutePath: string): string {
  return `${docAbsolutePath}${INSIGHTS_SIDECAR_SUFFIX}`;
}

export function computeSourceHash(text: string): string {
  return crypto.createHash('sha256').update(String(text ?? ''), 'utf8').digest('hex');
}

function sanitizeEntry(raw: any): InsightEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const text = typeof raw.text === 'string' ? raw.text.trim() : '';
  if (!text) return null;
  return {
    text,
    generatedAt: typeof raw.generatedAt === 'string' ? raw.generatedAt : new Date(0).toISOString(),
    model: typeof raw.model === 'string' ? raw.model : '',
    ...(typeof raw.provider === 'string' && raw.provider ? { provider: raw.provider } : {}),
  };
}

export function readInsightsFile(docAbsolutePath: string): DocumentInsights | null {
  try {
    const sidecar = getInsightsSidecarPath(docAbsolutePath);
    if (!fs.existsSync(sidecar)) return null;
    const parsed = JSON.parse(fs.readFileSync(sidecar, 'utf-8'));
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.version !== INSIGHTS_VERSION) return null;
    if (typeof parsed.sourceHash !== 'string' || !parsed.sourceHash) return null;
    const insights: Partial<Record<InsightKind, InsightEntry>> = {};
    const rawInsights = parsed.insights && typeof parsed.insights === 'object' ? parsed.insights : {};
    for (const kind of ALL_INSIGHT_KINDS) {
      const entry = sanitizeEntry(rawInsights[kind]);
      if (entry) insights[kind] = entry;
    }
    return {
      version: INSIGHTS_VERSION,
      sourceHash: parsed.sourceHash,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      insights,
    };
  } catch {
    return null;
  }
}

/**
 * Retourne les insights encore valides pour ce texte source, sinon null.
 */
export function getFreshInsights(
  docAbsolutePath: string,
  sourceHash: string
): Partial<Record<InsightKind, InsightEntry>> | null {
  const file = readInsightsFile(docAbsolutePath);
  if (!file || file.sourceHash !== sourceHash) return null;
  return Object.keys(file.insights).length > 0 ? file.insights : null;
}

/**
 * Enregistre (ou met à jour) un insight pour un document, de façon atomique.
 * Si le hash source a changé, les anciens insights sont remplacés.
 */
export function writeInsight(
  docAbsolutePath: string,
  sourceHash: string,
  kind: InsightKind,
  entry: InsightEntry
): DocumentInsights {
  const cleanText = truncateToTokenBudget(String(entry.text || ''), 3000).text.trim();
  if (!cleanText) {
    throw new Error("Impossible d'enregistrer un insight vide.");
  }

  let file = readInsightsFile(docAbsolutePath);
  if (!file || file.sourceHash !== sourceHash) {
    file = {
      version: INSIGHTS_VERSION,
      sourceHash,
      updatedAt: new Date().toISOString(),
      insights: {},
    };
  }

  file.insights[kind] = {
    text: cleanText,
    generatedAt: entry.generatedAt || new Date().toISOString(),
    model: entry.model || '',
    ...(entry.provider ? { provider: entry.provider } : {}),
  };
  file.updatedAt = new Date().toISOString();

  const sidecar = getInsightsSidecarPath(docAbsolutePath);
  const tmp = `${sidecar}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(file, null, 2), 'utf-8');
  fs.renameSync(tmp, sidecar);
  return file;
}
