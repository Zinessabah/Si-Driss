import { Router } from 'express';
import { adminLimiter, requireAdmin } from '../security';
import { isInsightKind, type InsightKind } from '../insights';
import {
  InsightsError,
  getInsightsStatus,
  startInsightsBuild,
} from '../insightsRunner';

/**
 * Routes d'administration des insights précalculés.
 * - GET  /api/admin/insights/status   : état de la configuration et des sidecars
 * - POST /api/admin/insights/generate : lance la génération en arrière-plan
 */
export function createInsightsRouter(): Router {
  const router = Router();

  router.get('/admin/insights/status', adminLimiter, requireAdmin, (_req, res) => {
    return res.json(getInsightsStatus());
  });

  router.post('/admin/insights/generate', adminLimiter, requireAdmin, (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const relativePath =
      typeof body.relativePath === 'string' && body.relativePath.trim()
        ? body.relativePath.trim()
        : undefined;
    const force = body.force === true;

    let kinds: InsightKind[] | undefined;
    if (Array.isArray(body.kinds)) {
      const invalid = body.kinds.filter((k: unknown) => !isInsightKind(k));
      if (invalid.length > 0) {
        return res.status(400).json({
          error: 'INVALID_KINDS',
          message: `Types d'insights invalides : ${invalid.join(', ')}.`,
        });
      }
      kinds = body.kinds as InsightKind[];
    }

    try {
      const result = startInsightsBuild({ relativePath, force, kinds });
      return res.status(result.alreadyRunning ? 409 : 202).json(result);
    } catch (err: any) {
      if (err instanceof InsightsError && err.code === 'NO_AI_CONFIG') {
        return res.status(400).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({
        error: 'INSIGHTS_ERROR',
        message: err?.message || "Erreur lors du démarrage de la génération des insights.",
      });
    }
  });

  return router;
}
