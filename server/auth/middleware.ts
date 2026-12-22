import type { Request, Response, NextFunction } from 'express';
import { hasValidAdminToken } from '../security';
import { getSessionTokenFromRequest } from './cookies';
import { getAuthStore } from './instance';
import type { AuthStore, PublicUser } from './store';

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

/** Routes accessibles sans session (authentification, sonde de statut, contact). */
function isPublicPath(path: string): boolean {
  if (path.startsWith('/auth/')) return true;
  if (path === '/ai-status' || path === '/contact') return true;
  return false;
}

/**
 * Middleware d'authentification obligatoire sur /api/*.
 * - Laisse passer les routes /auth/*, /ai-status et /contact.
 * - Laisse passer /admin/* avec un jeton administrateur valide (scripts et
 *   dashboard analytics externe).
 * - Exige sinon une session valide (cookie HttpOnly ou Bearer).
 */
export function createRequireAuth(store: AuthStore = getAuthStore()) {
  return async function requireAuth(req: Request, res: Response, next: NextFunction) {
    if (req.method === 'OPTIONS') return next();
    if (isPublicPath(req.path)) return next();
    if (req.path.startsWith('/admin') && hasValidAdminToken(req)) return next();

    const token = getSessionTokenFromRequest(req);
    if (!token) {
      return res.status(401).json({
        error: 'AUTH_REQUIRED',
        message: 'Connecte-toi ou crée un compte pour utiliser Si Driss.',
      });
    }

    try {
      const user = await store.getUserBySessionToken(token);
      if (!user) {
        return res.status(401).json({
          error: 'AUTH_REQUIRED',
          message: 'Session expirée ou invalide. Reconnecte-toi.',
        });
      }
      req.user = user;
      return next();
    } catch (err: any) {
      console.error('[Auth] Erreur de vérification de session :', err?.message || err);
      return res.status(500).json({
        error: 'AUTH_ERROR',
        message: 'Erreur interne d’authentification.',
      });
    }
  };
}
