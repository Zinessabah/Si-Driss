import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MapPin,
  UserPlus,
} from 'lucide-react';
import { SiDrissLogo } from './SiDrissLogo';
import { useAuth, type AuthRole } from '../hooks/useAuth';

/**
 * Écran d'inscription / connexion obligatoire (élèves et professeurs).
 * Champs d'inscription : rôle, email, lycée, ville, mot de passe.
 */
export const AuthScreen: React.FC = () => {
  const { login, register } = useAuth();
  const [tab, setTab] = useState<'register' | 'login'>('register');
  const [role, setRole] = useState<AuthRole>('student');
  const [email, setEmail] = useState<string>('');
  const [lycee, setLycee] = useState<string>('');
  const [ville, setVille] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const switchTab = (next: 'register' | 'login') => {
    setTab(next);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!email.trim() || !password) {
      setError('Email et mot de passe obligatoires.');
      return;
    }
    if (tab === 'register') {
      if (!lycee.trim() || !ville.trim()) {
        setError('Renseigne ton lycée et ta ville.');
        return;
      }
      if (password.length < 8) {
        setError('Le mot de passe doit contenir au moins 8 caractères.');
        return;
      }
    }

    setLoading(true);
    try {
      const result =
        tab === 'register'
          ? await register({ role, email, lycee, ville, password })
          : await login(email, password);
      if (!result.ok) {
        setError(result.message || (tab === 'register' ? 'Inscription impossible.' : 'Connexion impossible.'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full w-full overflow-y-auto bg-[#131314] text-[#e3e3e3] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5 py-6">
        {/* En-tête */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center gap-2.5">
            <SiDrissLogo size="lg" />
            <span className="text-2xl font-bold text-white tracking-tight">Si Driss</span>
          </div>
          <p className="text-xs text-[#8e918f]">
            Physique-Chimie 2ème Bac BIOF · Inscription obligatoire pour les élèves et professeurs
          </p>
        </div>

        <div className="bg-[#1e1f20] border border-[#282a2c] rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
          {/* Onglets */}
          <div className="grid grid-cols-2 gap-1 bg-[#131314] p-1 rounded-xl border border-[#282a2c] text-xs">
            <button
              type="button"
              onClick={() => switchTab('register')}
              className={`px-3 py-2 rounded-lg font-semibold transition ${
                tab === 'register' ? 'bg-[#282a2c] text-white shadow-xs' : 'text-[#8e918f] hover:text-white'
              }`}
              aria-pressed={tab === 'register'}
            >
              Créer un compte
            </button>
            <button
              type="button"
              onClick={() => switchTab('login')}
              className={`px-3 py-2 rounded-lg font-semibold transition ${
                tab === 'login' ? 'bg-[#282a2c] text-white shadow-xs' : 'text-[#8e918f] hover:text-white'
              }`}
              aria-pressed={tab === 'login'}
            >
              Se connecter
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {/* Rôle (inscription uniquement) */}
            {tab === 'register' && (
              <div>
                <span className="block text-xs font-semibold text-slate-300 mb-1.5">Je suis</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['student', 'teacher'] as AuthRole[]).map((r) => {
                    const active = role === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition ${
                          active
                            ? 'bg-[#8ab4f8]/15 border-[#8ab4f8]/50 text-[#8ab4f8]'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                        aria-pressed={active}
                      >
                        <GraduationCap className="w-4 h-4" />
                        {r === 'student' ? 'Élève' : 'Professeur'}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Email */}
            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-300 mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemple@mail.com"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-[#8ab4f8] focus:ring-1 focus:ring-[#8ab4f8] rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                  required
                />
              </div>
            </div>

            {tab === 'register' && (
              <>
                {/* Lycée */}
                <div>
                  <label htmlFor="auth-lycee" className="block text-xs font-semibold text-slate-300 mb-1">
                    Lycée
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-lycee"
                      type="text"
                      autoComplete="organization"
                      value={lycee}
                      onChange={(e) => setLycee(e.target.value)}
                      placeholder="Ex. : Lycée Ibn Sina"
                      className="w-full bg-slate-950 border border-slate-700 focus:border-[#8ab4f8] focus:ring-1 focus:ring-[#8ab4f8] rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                      required
                    />
                  </div>
                </div>

                {/* Ville */}
                <div>
                  <label htmlFor="auth-ville" className="block text-xs font-semibold text-slate-300 mb-1">
                    Ville
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-ville"
                      type="text"
                      autoComplete="address-level2"
                      value={ville}
                      onChange={(e) => setVille(e.target.value)}
                      placeholder="Ex. : Rabat"
                      className="w-full bg-slate-950 border border-slate-700 focus:border-[#8ab4f8] focus:ring-1 focus:ring-[#8ab4f8] rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            {/* Mot de passe */}
            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-300 mb-1">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tab === 'register' ? '8 caractères minimum' : 'Ton mot de passe'}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-[#8ab4f8] focus:ring-1 focus:ring-[#8ab4f8] rounded-xl pl-9 pr-10 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-white transition"
                  title={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {tab === 'register' && (
                <p className="text-[10px] text-slate-500 mt-1">8 caractères minimum.</p>
              )}
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#8ab4f8] hover:bg-[#a5c7ff] text-slate-950 text-sm font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : tab === 'register' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              <span>{loading ? 'Patientez…' : tab === 'register' ? 'Créer mon compte' : 'Se connecter'}</span>
            </button>
          </form>

          <p className="text-[10px] text-center text-[#8e918f] leading-relaxed">
            Tes informations (email, lycée, ville) servent à adapter Si Driss et à alimenter le tableau de bord pédagogique.
          </p>
        </div>
      </div>
    </div>
  );
};
