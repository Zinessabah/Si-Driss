import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Filet de sécurité global : une exception de rendu (ou un chunk lazy qui ne
 * charge pas) affiche un écran de secours au lieu de laisser une page blanche.
 */
export class ErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : String(error),
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('[ErrorBoundary] Erreur de rendu :', error, info?.componentStack);
  }

  render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#131314] text-[#e3e3e3] p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#3c4043] bg-[#1e1f20] p-6 text-center shadow-2xl">
          <h1 className="text-lg font-semibold text-white">Une erreur est survenue</h1>
          <p className="mt-2 text-sm text-[#9aa0a6]">
            L'application n'a pas pu afficher cette partie. Tes données locales restent intactes.
          </p>
          <p className="mt-3 break-words rounded-lg bg-[#131314] px-3 py-2 text-left text-[11px] font-mono text-[#c4c7c5]">
            {this.state.message || 'Erreur inconnue'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-full bg-[#8ab4f8] px-5 py-2 text-sm font-semibold text-[#131314] hover:bg-[#aecbfa] transition"
          >
            Recharger l'application
          </button>
        </div>
      </div>
    );
  }
}
