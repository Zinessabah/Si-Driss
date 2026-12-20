import { Router } from 'express';
import { adminLimiter, requireAdmin } from '../security';
import {
  RagIndexError,
  getRagIndexStatus,
  startRagIndexBuild,
} from '../ragIndexer';

/**
 * Routes d'administration de l'index vectoriel du RAG.
 * - GET  /api/admin/rag/index/status : état de la configuration et de l'index
 * - POST /api/admin/rag/index        : lance (ou met à jour) l'indexation en arrière-plan
 */
export function createRagIndexRouter(): Router {
  const router = Router();

  router.get('/admin/rag/index/status', adminLimiter, requireAdmin, (_req, res) => {
    return res.json(getRagIndexStatus());
  });

  router.post('/admin/rag/index', adminLimiter, requireAdmin, (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const relativePath =
      typeof body.relativePath === 'string' && body.relativePath.trim()
        ? body.relativePath.trim()
        : undefined;
    const force = body.force === true;

    try {
      const result = startRagIndexBuild({ relativePath, force });
      return res.status(result.alreadyRunning ? 409 : 202).json(result);
    } catch (err: any) {
      if (err instanceof RagIndexError && err.code === 'NO_EMBEDDING_CONFIG') {
        return res.status(400).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({
        error: 'RAG_INDEX_ERROR',
        message: err?.message || "Erreur lors du démarrage de l'indexation.",
      });
    }
  });

  return router;
}
