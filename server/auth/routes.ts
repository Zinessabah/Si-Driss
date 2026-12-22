import { Router } from 'express';
import { authLimiter } from '../security';
import {
  AuthStoreError,
  normalizeEmail,
  toPublicUser,
  type AuthStore,
  type UserRole,
} from './store';
import { getAuthStore } from './instance';
import { hashPassword, validatePassword, verifyPassword } from './passwords';
import { clearSessionCookie, getSessionTokenFromRequest, setSessionCookie } from './cookies';
import { recordAuthEvent, type AuthEventPayload } from '../metrics';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_EMAIL_LENGTH = 254;
const MAX_LYCE_LENGTH = 120;
const MAX_VILLE_LENGTH = 80;

interface RegistrationData {
  role: UserRole;
  email: string;
  lycee: string;
  ville: string;
  password: string;
}

function validateRegistration(body: any): { ok: true; value: RegistrationData } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Données d’inscription manquantes.' };
  }
  const role = String(body.role || '').trim().toLowerCase();
  if (role !== 'student' && role !== 'teacher') {
    return { ok: false, error: 'Choisis un rôle valide : élève ou professeur.' };
  }
  const email = normalizeEmail(typeof body.email === 'string' ? body.email : '');
  if (!email || email.length > MAX_EMAIL_LENGTH || !EMAIL_RE.test(email)) {
    return { ok: false, error: 'Adresse email invalide.' };
  }
  const lycee = typeof body.lycee === 'string' ? body.lycee.trim() : '';
  if (lycee.length < 2 || lycee.length > MAX_LYCE_LENGTH) {
    return { ok: false, error: 'Le lycée est obligatoire (2 à 120 caractères).' };
  }
  const ville = typeof body.ville === 'string' ? body.ville.trim() : '';
  if (ville.length < 2 || ville.length > MAX_VILLE_LENGTH) {
    return { ok: false, error: 'La ville est obligatoire (2 à 80 caractères).' };
  }
  const password = typeof body.password === 'string' ? body.password : '';
  const passwordCheck = validatePassword(password);
  if (!passwordCheck.ok) {
    return { ok: false, error: passwordCheck.error || 'Mot de passe invalide.' };
  }
  return {
    ok: true,
    value: { role: role as UserRole, email, lycee, ville, password },
  };
}

let dummyHashPromise: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword('dummy-password-timing-equalization');
  }
  return dummyHashPromise;
}

export interface AuthRouterOptions {
  /** Hook d'observabilité (par défaut : enregistrement dans les métriques). */
  onAuthEvent?: (req: any, payload: AuthEventPayload) => void;
}

/**
 * Routes d'inscription / connexion (élèves et professeurs).
 * POST /api/auth/register, /api/auth/login, /api/auth/logout ; GET /api/auth/me.
 */
export function createAuthRouter(
  store: AuthStore = getAuthStore(),
  options: AuthRouterOptions = {}
): Router {
  const router = Router();
  const notifyAuthEvent = options.onAuthEvent || recordAuthEvent;
  const emitAuthEvent = (req: any, payload: AuthEventPayload) => {
    try {
      notifyAuthEvent(req, payload);
    } catch (err: any) {
      console.warn('[Auth] Impossible d’enregistrer l’événement de compte :', err?.message || err);
    }
  };

  const noStore = (_req: any, res: any, next: any) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  };

  router.post('/auth/register', authLimiter, noStore, async (req, res) => {
    const validation = validateRegistration(req.body);
    if (!validation.ok) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: validation.error });
    }
    const { role, email, lycee, ville, password } = validation.value;

    try {
      const passwordHash = await hashPassword(password);
      const user = await store.createUser({ email, passwordHash, role, lycee, ville });
      const session = await store.createSession(user.id);
      setSessionCookie(res, session.token, session.expiresAt);
      emitAuthEvent(req, {
        action: 'register',
        user: { id: user.id, role: user.role, lycee: user.lycee, ville: user.ville },
      });
      return res.status(201).json({ user });
    } catch (err: any) {
      if (err instanceof AuthStoreError && err.code === 'EMAIL_TAKEN') {
        return res.status(409).json({
          error: 'EMAIL_TAKEN',
          message: 'Cet email est déjà enregistré. Connecte-toi avec ton mot de passe.',
        });
      }
      if (err instanceof AuthStoreError && err.code === 'INVALID_DATA') {
        return res.status(400).json({ error: 'INVALID_INPUT', message: err.message });
      }
      console.error('[Auth] Erreur inscription :', err?.message || err);
      return res.status(500).json({ error: 'AUTH_ERROR', message: 'Impossible de créer le compte pour le moment.' });
    }
  });

  router.post('/auth/login', authLimiter, noStore, async (req, res) => {
    const email = normalizeEmail(typeof req.body?.email === 'string' ? req.body.email : '');
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'Email et mot de passe obligatoires.' });
    }

    try {
      const userRecord = await store.findUserByEmail(email);
      const storedHash = userRecord?.passwordHash || (await getDummyHash());
      const passwordOk = await verifyPassword(password, storedHash);
      if (!userRecord || !passwordOk) {
        return res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: 'Email ou mot de passe incorrect.',
        });
      }

      const session = await store.createSession(userRecord.id);
      setSessionCookie(res, session.token, session.expiresAt);
      const publicUser = toPublicUser(userRecord);
      emitAuthEvent(req, {
        action: 'login',
        user: {
          id: publicUser.id,
          role: publicUser.role,
          lycee: publicUser.lycee,
          ville: publicUser.ville,
        },
      });
      return res.json({ user: publicUser });
    } catch (err: any) {
      console.error('[Auth] Erreur connexion :', err?.message || err);
      return res.status(500).json({ error: 'AUTH_ERROR', message: 'Erreur lors de la connexion.' });
    }
  });

  router.post('/auth/logout', noStore, async (req, res) => {
    try {
      const token = getSessionTokenFromRequest(req);
      if (token) await store.revokeSession(token);
      clearSessionCookie(res);
      return res.json({ ok: true });
    } catch (err: any) {
      console.error('[Auth] Erreur déconnexion :', err?.message || err);
      clearSessionCookie(res);
      return res.json({ ok: true });
    }
  });

  router.get('/auth/me', noStore, async (req, res) => {
    try {
      const token = getSessionTokenFromRequest(req);
      const user = token ? await store.getUserBySessionToken(token) : null;
      if (!user) {
        return res.status(401).json({ error: 'AUTH_REQUIRED', message: 'Non connecté.' });
      }
      return res.json({ user });
    } catch (err: any) {
      console.error('[Auth] Erreur /auth/me :', err?.message || err);
      return res.status(500).json({ error: 'AUTH_ERROR', message: 'Erreur interne.' });
    }
  });

  return router;
}
