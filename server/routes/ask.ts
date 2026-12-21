import { Router } from 'express';
import { resolveAIConfig } from '../ai/providers';
import { trimUpstreamError } from '../ai/completion';
import { classifyProviderError } from '../ai/errors';
import { sseWrite } from '../ai/sse';
import { normalizeBranchParam } from '../prompts';
import { isVectorRagAvailable } from '../ragVector';
import { AskError, runAskPipeline } from '../askPipeline';

/**
 * Mode « Ask » : recherche transversale multi-étapes en SSE.
 * POST /api/ask/stream  { question, branch }
 * Événements : strategy → answer… → final_answer → complete | error.
 */
export function createAskRouter(): Router {
  const router = Router();

  router.post('/ask/stream', async (req, res) => {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (!question) {
      return res.status(400).json({ error: 'QUESTION_REQUIRED', message: 'Pose une question à rechercher.' });
    }
    if (question.length > 2000) {
      return res.status(400).json({ error: 'QUESTION_TOO_LONG', message: 'Question trop longue (2000 caractères max).' });
    }
    const branch = normalizeBranchParam(req.body?.branch) as 'PC' | 'SM';

    let aiConfig;
    try {
      aiConfig = await resolveAIConfig(req);
    } catch (keyErr: any) {
      return res.status(Number(keyErr?.statusCode) || 401).json({
        error: keyErr?.code || 'API_KEY_REQUIRED',
        message: keyErr?.message || 'Clé API requise pour la recherche transversale.',
      });
    }

    if (!isVectorRagAvailable(true)) {
      return res.status(503).json({
        error: 'VECTOR_RAG_UNAVAILABLE',
        message:
          "Recherche transversale indisponible : configuration d'embedding ou index vectoriel manquant. " +
          'Configure EMBEDDING_PROVIDER / EMBEDDING_MODEL puis lance « npm run rag:index ».',
      });
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    res.write(': ping\n\n');

    const heartbeat = setInterval(() => {
      try {
        if (!res.writableEnded && !res.destroyed) res.write(': keepalive\n\n');
      } catch {}
    }, 10_000);

    try {
      await runAskPipeline({
        question,
        branch,
        aiConfig,
        onEvent: (event) => sseWrite(res, event),
      });
    } catch (err: any) {
      console.warn('[Ask] Erreur pipeline :', err?.message || err);
      if (err instanceof AskError) {
        sseWrite(res, { type: 'error', error: err.message, errorCode: err.code });
      } else {
        const classified = classifyProviderError(err, aiConfig?.provider);
        if (classified.isAuthError && classified.userMessage) {
          sseWrite(res, {
            type: 'error',
            error: classified.userMessage,
            errorCode: 'API_KEY_INVALID',
            canSaveAnyway: false,
          });
        } else {
          sseWrite(res, {
            type: 'error',
            error: trimUpstreamError(err?.message || 'Erreur lors de la recherche transversale.'),
            errorCode: 'ASK_ERROR',
          });
        }
      }
    } finally {
      clearInterval(heartbeat);
      if (!res.writableEnded && !res.destroyed) res.end();
    }
  });

  return router;
}
