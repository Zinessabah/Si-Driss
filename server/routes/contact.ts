import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { ROOT_DIR } from '../config';
import { contactLimiter, requireAdmin } from '../security';

const CATEGORIES = new Set(['bug', 'contenu', 'suggestion', 'autre']);
const CONTACT_DIR = path.join(ROOT_DIR, 'data');
const CONTACT_FILE = path.join(CONTACT_DIR, 'contact-messages.jsonl');

function clean(value: unknown, maxLength: number): string {
  return String(value || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .trim()
    .slice(0, maxLength);
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

async function notifyTelegram(entry: {
  name: string;
  email: string;
  category: string;
  message: string;
}): Promise<void> {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (!token || !chatId) return;

  const text = [
    'Nouveau message Si Driss',
    `Catégorie : ${entry.category}`,
    entry.name ? `Nom : ${entry.name}` : 'Nom : non renseigné',
    entry.email ? `Email : ${entry.email}` : 'Email : non renseigné',
    '',
    entry.message.slice(0, 2500),
  ].join('\n');

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    });
  } catch (err) {
    console.warn('[Contact] Notification Telegram impossible:', err);
  }
}

export function createContactRouter(): Router {
  const router = Router();

  router.post('/contact', contactLimiter, async (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    // Honeypot : réponse neutre pour ne pas informer les robots.
    if (clean(body.website, 200)) {
      return res.json({ ok: true });
    }

    const name = clean(body.name, 100);
    const email = clean(body.email, 200);
    const category = clean(body.category, 30).toLowerCase();
    const message = clean(body.message, 2000);
    const consent = body.consent === true;

    if (message.length < 10) {
      return res.status(400).json({
        error: 'MESSAGE_TROP_COURT',
        message: 'Le message doit contenir au moins 10 caractères.',
      });
    }
    if (email && !isValidEmail(email)) {
      return res.status(400).json({
        error: 'EMAIL_INVALIDE',
        message: 'L’adresse email de réponse n’est pas valide.',
      });
    }
    if (!CATEGORIES.has(category)) {
      return res.status(400).json({
        error: 'CATEGORIE_INVALIDE',
        message: 'Catégorie de message invalide.',
      });
    }
    if (!consent) {
      return res.status(400).json({
        error: 'CONSENTEMENT_REQUIS',
        message: 'Le consentement est requis pour transmettre le message.',
      });
    }

    const entry = {
      id: crypto.randomUUID(),
      receivedAt: new Date().toISOString(),
      name,
      email,
      category,
      message,
    };

    try {
      await fs.promises.mkdir(CONTACT_DIR, { recursive: true, mode: 0o700 });
      await fs.promises.appendFile(CONTACT_FILE, `${JSON.stringify(entry)}\n`, {
        encoding: 'utf-8',
        mode: 0o600,
      });
    } catch (err) {
      console.error('[Contact] Impossible d’enregistrer le message:', err);
      return res.status(500).json({
        error: 'CONTACT_STORAGE_ERROR',
        message: 'Impossible d’enregistrer le message pour le moment.',
      });
    }

    const delivery =
      (process.env.TELEGRAM_BOT_TOKEN || '').trim() && (process.env.TELEGRAM_CHAT_ID || '').trim()
        ? 'telegram'
        : 'stored';
    void notifyTelegram(entry);
    return res.status(201).json({ ok: true, id: entry.id, delivery });
  });

  /**
   * Boîte de réception administrateur : derniers messages du formulaire.
   * Conservée dans data/contact-messages.jsonl (stockage local).
   */
  router.get('/admin/contact-messages', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const raw = await fs.promises.readFile(CONTACT_FILE, 'utf-8').catch((err: any) => {
        if (err?.code === 'ENOENT') return '';
        throw err;
      });
      const messages = raw
        .split('\n')
        .filter(Boolean)
        .slice(-50)
        .reverse()
        .map((line) => {
          try {
            return JSON.parse(line);
          } catch {
            return null;
          }
        })
        .filter(Boolean);
      return res.json({ ok: true, messages });
    } catch (err) {
      console.error('[Contact] Lecture des messages impossible:', err);
      return res.status(500).json({
        error: 'CONTACT_READ_ERROR',
        message: 'Impossible de lire les messages de contact.',
      });
    }
  });

  return router;
}
