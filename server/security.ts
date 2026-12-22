import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { rateLimit } from 'express-rate-limit';
import { ACCESS_TOKEN, ADMIN_TOKEN } from './config';

/**
 * Comparaison en temps constant via empreintes SHA-256 pour éviter
 * toute fuite temporelle sur la longueur ou les caractères des jetons.
 */
export function safeTokenEqual(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

/** Nettoie un jeton fourni par un client (guillemets/espaces collés par erreur). */
function cleanProvidedToken(raw: unknown): string {
  return String(raw || '').trim().replace(/^["'`]+|["'`]+$/g, '');
}

/** Vrai si la requête porte un jeton administrateur valide. */
export function hasValidAdminToken(req: Request): boolean {
  if (!ADMIN_TOKEN) return false;
  return safeTokenEqual(cleanProvidedToken(req.headers['x-admin-token']), ADMIN_TOKEN);
}

/** Vrai si la requête porte le mot de passe de classe valide. */
function hasValidAccessToken(req: Request): boolean {
  if (!ACCESS_TOKEN) return false;
  return safeTokenEqual(String(req.headers['x-access-token'] || ''), ACCESS_TOKEN);
}

/**
 * Adresse de la connexion TCP réelle, non falsifiable par un en-tête.
 * À ne PAS confondre avec `req.ip`, qui tient compte de X-Forwarded-For dès que
 * `trust proxy` est actif : un client peut donc y écrire ce qu'il veut s'il
 * parle directement au serveur (réseau local, VPS sans proxy devant).
 */
export function socketAddress(req: Request): string {
  const addr = req.socket?.remoteAddress || '';
  // Normalise les formes IPv4 encapsulées en IPv6 (::ffff:192.168.0.31)
  return addr.startsWith('::ffff:') ? addr.slice(7) : addr;
}

/** Vrai si la connexion provient réellement de la machine hôte. */
export function isLoopbackConnection(req: Request): boolean {
  const addr = socketAddress(req);
  return addr === '127.0.0.1' || addr === '::1' || addr === 'localhost';
}

export const RATE_LIMIT_MSG = { error: 'Trop de requêtes. Réessaie dans quelques minutes, lah yerdi 3lik.' };

export const apiLimiter = rateLimit({
  windowMs: 5 * 60_000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    req.path === '/documents/sync/status' ||
    req.path === '/rag/status' ||
    req.path === '/ai-status' ||
    req.path.startsWith('/admin'),
  message: RATE_LIMIT_MSG,
});

export const validateKeyLimiter = rateLimit({
  windowMs: 10 * 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: RATE_LIMIT_MSG,
});

export const documentMutationLimiter = rateLimit({
  windowMs: 10 * 60_000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: RATE_LIMIT_MSG,
});

/** Limiteur du formulaire de contact public (anti-spam). */
export const contactLimiter = rateLimit({
  windowMs: 10 * 60_000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Trop de messages envoyés. Réessaie dans quelques minutes.',
    message: 'Trop de messages envoyés. Réessaie dans quelques minutes.',
  },
});

/** Limiteur dédié aux routes d'administration (métriques, maintenance). */
export const adminLimiter = rateLimit({
  windowMs: 10 * 60_000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: RATE_LIMIT_MSG,
});

/** Limiteur dédié à l'inscription et à la connexion (anti-bruteforce). */
export const authLimiter = rateLimit({
  windowMs: 10 * 60_000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'TOO_MANY_AUTH_ATTEMPTS',
    message: 'Trop de tentatives de connexion. Réessaie dans quelques minutes.',
  },
});

/**
 * Mot de passe de classe optionnel : toutes les routes /api/* exigent l'en-tête
 * x-access-token quand SI_DRISS_ACCESS_TOKEN est défini.
 *
 * Les routes d'administration ne sont plus exemptées en bloc : elles s'ouvrent
 * avec un jeton administrateur valide OU avec le mot de passe de classe. Sans
 * cela, `/api/admin/*` restait joignable par n'importe qui dès qu'un mot de passe
 * de classe était configuré.
 */
export function accessGate(req: Request, res: Response, next: NextFunction) {
  if (!ACCESS_TOKEN) return next();

  // Sonde publique de statut : seul point non protégé.
  if (req.path === '/ai-status') return next();

  if (req.path.startsWith('/admin') && hasValidAdminToken(req)) return next();

  if (hasValidAccessToken(req)) return next();

  return res.status(401).json({
    error: 'ACCESS_TOKEN_REQUIRED',
    message: "Mot de passe de classe requis. Renseigne-le dans l'application ou contacte ton professeur.",
  });
}

// Document mutation (upload/delete) requires ADMIN_TOKEN. In local development with no
// ADMIN_TOKEN configured, mutations stay open (single-user machine); in production they
// are refused until the admin configures a token.
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!ADMIN_TOKEN) {
    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({
        error: 'Gestion des documents désactivée : configurez la variable ADMIN_TOKEN côté serveur.',
      });
    }
    return next();
  }
  if (hasValidAdminToken(req)) return next();
  return res.status(401).json({ error: 'Jeton administrateur requis (en-tête x-admin-token).' });
}
