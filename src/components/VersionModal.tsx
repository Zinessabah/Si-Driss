import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Cloud,
  GitCommit,
  Mail,
  MessageSquare,
  RefreshCw,
  Server,
  User,
  X,
} from 'lucide-react';
import { getAccessToken } from '../hooks/useApiKey';
import { SiDrissLogo } from './SiDrissLogo';
import { ContactModal } from './ContactModal';

interface VersionInfo {
  version?: string;
  commit?: string;
  commitDate?: string;
  commitMessage?: string;
  buildTime?: string;
  isCloud?: boolean;
  environment?: string;
}

interface VersionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const formatDate = (value?: string): string => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Fenêtre affichée en cliquant sur le sigle « Si Driss ».
 * Elle expose la version réellement servie par l'instance locale ou cloud :
 * version applicative, commit Git, date de build et environnement.
 */
export const VersionModal: React.FC<VersionModalProps> = ({ isOpen, onClose }) => {
  const [info, setInfo] = useState<VersionInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isContactOpen, setIsContactOpen] = useState(false);

  const loadVersion = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const accessToken = getAccessToken();
      const res = await fetch('/api/version', {
        headers: {
          Accept: 'application/json',
          ...(accessToken ? { 'x-access-token': accessToken } : {}),
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as VersionInfo;
      setInfo(data);
    } catch {
      setError('Impossible de récupérer la version du serveur.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    void loadVersion();
  }, [isOpen, loadVersion]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const environmentLabel = info?.isCloud
    ? 'Cloud (Render)'
    : info?.environment
      ? info.environment
      : 'Locale';

  return (
    <>
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#3c4043] bg-[#1e1f20] text-[#e3e3e3] shadow-2xl overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2d2f31]">
          <div className="flex items-center gap-2.5">
            <SiDrissLogo size="md" />
            <div>
              <h2 id="version-modal-title" className="text-sm font-semibold text-white">
                Si Driss — Physique-Chimie 2BAC
              </h2>
              <p className="text-[11px] text-[#9aa0a6]">À propos & Version de l'application</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void loadVersion()}
              className="p-2 rounded-full text-[#c4c7c5] hover:text-white hover:bg-[#2d2f31] transition disabled:opacity-50"
              title="Actualiser"
              aria-label="Actualiser la version"
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-[#c4c7c5] hover:text-white hover:bg-[#2d2f31] transition"
              title="Fermer"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-4 space-y-3 text-xs">
          {error && (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-red-200">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9aa0a6]">Version</span>
            <span className="font-mono font-semibold text-white">
              v{info?.version || '…'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9aa0a6] flex items-center gap-1.5">
              <GitCommit className="w-3.5 h-3.5" /> Commit
            </span>
            <span className="font-mono text-[#e3e3e3]" title={info?.commit}>
              {info?.commit ? info.commit.slice(0, 7) : '…'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9aa0a6] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> Build
            </span>
            <span className="text-right text-[#e3e3e3]">{formatDate(info?.buildTime)}</span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9aa0a6] flex items-center gap-1.5">
              {info?.isCloud ? <Cloud className="w-3.5 h-3.5" /> : <Server className="w-3.5 h-3.5" />}
              Environnement
            </span>
            <span className="text-[#e3e3e3]">{environmentLabel}</span>
          </div>

          {info?.commitMessage && (
            <div className="pt-2 border-t border-[#2d2f31]">
              <p className="text-[10px] uppercase tracking-wider text-[#9aa0a6] mb-1">Dernier commit</p>
              <p className="text-[11px] text-[#c4c7c5] leading-snug">{info.commitMessage}</p>
            </div>
          )}

          <div className="pt-3 border-t border-[#2d2f31] space-y-2">
            <p className="text-[10px] uppercase tracking-wider text-[#9aa0a6]">Développeur</p>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#9aa0a6] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#38bdf8]" /> Nom
              </span>
              <span className="font-semibold text-white">Zinessabah Driss</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#9aa0a6] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#f59e0b]" /> Email
              </span>
              <a
                href="mailto:zinessabah60@gmail.com"
                className="font-mono text-[#8ab4f8] hover:underline"
              >
                zinessabah60@gmail.com
              </a>
            </div>
            <button
              type="button"
              onClick={() => setIsContactOpen(true)}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white transition"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Contacter le professeur
            </button>
          </div>
        </div>
      </div>
    </div>
    <ContactModal isOpen={isContactOpen} onClose={() => setIsContactOpen(false)} />
    </>
  );
};
