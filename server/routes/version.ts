import { Router, Request, Response } from 'express';
import { getLocalVersionInfo, checkCloudVersion, performLocalUpdate, isCloudEnvironment } from '../version';
import { requireAdmin, isLoopbackConnection, socketAddress } from '../security';

export function createVersionRouter(): Router {
  const router = Router();

  /**
   * Statut et métadonnées de version de l'instance locale ou cloud.
   */
  router.get('/version', (_req: Request, res: Response) => {
    try {
      const info = getLocalVersionInfo();
      return res.json(info);
    } catch (err: any) {
      return res.status(500).json({ error: 'Impossible de lire les informations de version.' });
    }
  });

  /**
   * Compare le code local avec le serveur cloud de référence (si-driss.onrender.com).
   */
  router.get('/version/check', async (_req: Request, res: Response) => {
    try {
      const result = await checkCloudVersion();
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({
        error: 'Erreur lors de la vérification de version avec le cloud.',
        details: err?.message || String(err),
      });
    }
  });

  /**
   * Déclenche une mise à jour locale directe (git pull origin main).
   *
   * Double verrou, car cette route exécute `git pull` puis `npm install` :
   *  1. la connexion TCP doit venir réellement de la machine hôte — test sur
   *     `req.socket.remoteAddress`, jamais sur `req.ip` (falsifiable via
   *     X-Forwarded-For puisque `trust proxy` est actif) ni sur `req.hostname` ;
   *  2. le jeton administrateur est exigé dès que ADMIN_TOKEN est configuré.
   *
   * `SI_DRISS_ALLOW_SELF_UPDATE=false` désactive complètement la route.
   */
  router.post('/version/update', requireAdmin, async (req: Request, res: Response) => {
    if (isCloudEnvironment()) {
      return res.status(403).json({
        error: 'FORBIDDEN',
        message: "La mise à jour directe est désactivée sur l'instance Cloud.",
      });
    }

    if (!isLoopbackConnection(req)) {
      console.warn(`[Version] Mise à jour refusée depuis ${socketAddress(req) || 'adresse inconnue'}.`);
      return res.status(403).json({
        error: 'FORBIDDEN',
        message: 'La mise à jour du code ne peut être déclenchée que localement sur la machine hôte.',
      });
    }

    if (process.env.SI_DRISS_ALLOW_SELF_UPDATE === 'false') {
      return res.status(403).json({
        error: 'FORBIDDEN',
        message: 'La mise à jour automatique est désactivée (SI_DRISS_ALLOW_SELF_UPDATE=false).',
      });
    }

    try {
      const result = await performLocalUpdate();
      if (!result.success) {
        return res.status(400).json(result);
      }
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({
        error: 'UPDATE_FAILED',
        message: err?.message || 'Échec de la mise à jour locale.',
      });
    }
  });

  return router;
}
