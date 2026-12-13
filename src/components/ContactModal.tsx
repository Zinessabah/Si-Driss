import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Mail,
  MessageSquare,
  Send,
  User,
  X,
} from 'lucide-react';
import { getAccessToken } from '../hooks/useApiKey';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ContactStatus = 'idle' | 'sending' | 'success' | 'error';

const CATEGORIES = [
  { value: 'bug', label: 'Signaler un bug' },
  { value: 'contenu', label: 'Erreur de contenu / document' },
  { value: 'suggestion', label: 'Suggestion d’amélioration' },
  { value: 'autre', label: 'Autre demande' },
];

export const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('bug');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<ContactStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [delivery, setDelivery] = useState<'telegram' | 'stored' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setStatus('idle');
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const telegramUrl = (import.meta as any).env?.VITE_CONTACT_TELEGRAM_URL as string | undefined;
  const whatsappUrl = (import.meta as any).env?.VITE_CONTACT_WHATSAPP_URL as string | undefined;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === 'sending') return;
    setError(null);

    if (message.trim().length < 10) {
      setError('Le message doit contenir au moins 10 caractères.');
      return;
    }
    if (!consent) {
      setError('Merci d’accepter l’utilisation de ton message pour pouvoir répondre.');
      return;
    }

    setStatus('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-access-token': getAccessToken(),
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          category,
          message: message.trim(),
          consent,
          website,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || data?.error || 'Envoi impossible pour le moment.');
      }
      setStatus('success');
      setDelivery(data?.delivery === 'telegram' ? 'telegram' : 'stored');
      setMessage('');
      setConsent(false);
    } catch (err: any) {
      setStatus('error');
      setError(err?.message || 'Envoi impossible. Réessaie dans quelques instants.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#1e1f20] border border-[#3c4043] shadow-2xl overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2d2f31]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-sky-400" />
            </span>
            <div>
              <h2 id="contact-modal-title" className="text-sm font-semibold text-white">
                Contacter le professeur
              </h2>
              <p className="text-[11px] text-[#9aa0a6]">
                Bug, contenu, suggestion — réponse par email si nécessaire.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9aa0a6] hover:text-white hover:bg-[#282a2c] transition"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {status === 'success' ? (
          <div className="p-6 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <p className="text-sm font-semibold text-white">
              {delivery === 'telegram' ? 'Message transmis au professeur.' : 'Message enregistré.'}
            </p>
            <p className="text-xs text-[#9aa0a6]">
              {delivery === 'telegram'
                ? 'Merci pour ton retour. Si tu as laissé un email, une réponse pourra t’être adressée.'
                : 'Le message est bien enregistré sur le serveur. La notification instantanée n’est pas encore configurée ; il sera visible dans la boîte admin.'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-4 py-2 rounded-xl bg-[#282a2c] hover:bg-[#323537] text-xs text-white transition"
            >
              Fermer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs text-[#c4c7c5]">
                <span className="flex items-center gap-1.5 mb-1">
                  <User className="w-3.5 h-3.5 text-[#8ab4f8]" /> Nom / prénom
                </span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  className="w-full rounded-xl bg-[#131314] border border-[#3c4043] px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
                  placeholder="Optionnel"
                />
              </label>
              <label className="block text-xs text-[#c4c7c5]">
                <span className="flex items-center gap-1.5 mb-1">
                  <Mail className="w-3.5 h-3.5 text-amber-400" /> Email de réponse
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={200}
                  className="w-full rounded-xl bg-[#131314] border border-[#3c4043] px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
                  placeholder="Optionnel"
                />
              </label>
            </div>

            <label className="block text-xs text-[#c4c7c5]">
              <span className="mb-1 block">Sujet</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="w-full rounded-xl bg-[#131314] border border-[#3c4043] px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
              >
                {CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs text-[#c4c7c5]">
              <span className="mb-1 block">Message</span>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={5}
                maxLength={2000}
                required
                className="w-full rounded-xl bg-[#131314] border border-[#3c4043] px-3 py-2 text-sm text-white outline-none focus:border-sky-500 resize-y"
                placeholder="Décris précisément le problème ou ta suggestion…"
              />
              <span className="mt-1 block text-right text-[10px] text-[#8e918f]">
                {message.length}/2000
              </span>
            </label>

            {/* Honeypot anti-spam : invisible pour les humains. */}
            <div className="absolute -left-[9999px] opacity-0 pointer-events-none" aria-hidden="true">
              <label>
                Site web
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                />
              </label>
            </div>

            <label className="flex items-start gap-2 text-[11px] text-[#9aa0a6]">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                className="mt-0.5 accent-sky-500"
              />
              <span>
                J’accepte que ce message soit transmis au professeur. Mon email, s’il est renseigné,
                ne servira qu’à me répondre.
              </span>
            </label>

            {error && (
              <p className="flex items-start gap-2 text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                {error}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-[10px]">
                {telegramUrl && (
                  <a
                    href={telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                  >
                    Telegram <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                  >
                    WhatsApp <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <button
                type="submit"
                disabled={status === 'sending'}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-xs font-semibold text-white transition"
              >
                <Send className="w-3.5 h-3.5" />
                {status === 'sending' ? 'Envoi…' : 'Envoyer'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
