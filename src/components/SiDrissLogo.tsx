import React, { useId } from 'react';

interface SiDrissLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-5 h-5',
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
};

/**
 * Sigle officiel Si Driss : associe un atome (Physique) et une fiole d'Erlenmeyer (Chimie).
 */
export const SiDrissLogo: React.FC<SiDrissLogoProps> = ({ size = 'sm', className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `sd-bg-${uid}`;
  const liqId = `sd-liq-${uid}`;

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full shrink-0 shadow-xs overflow-hidden ${SIZE_MAP[size]} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={bgId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="55%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
          <linearGradient id={liqId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>

        {/* Fond circulaire & anneau */}
        <circle cx="32" cy="32" r="31" fill={`url(#${bgId})`} stroke="#38bdf8" strokeWidth="2" />

        {/* Orbitales atomiques (Physique) */}
        <ellipse
          cx="32"
          cy="32"
          rx="23"
          ry="9"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.8"
          strokeOpacity="0.85"
          transform="rotate(-32 32 32)"
        />
        <ellipse
          cx="32"
          cy="32"
          rx="23"
          ry="9"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="1.8"
          strokeOpacity="0.85"
          transform="rotate(32 32 32)"
        />

        {/* Électrons sur orbitales */}
        <circle cx="51" cy="20" r="2.6" fill="#38bdf8" />
        <circle cx="13" cy="20" r="2.6" fill="#fbbf24" />

        {/* Fiole d'Erlenmeyer centrale (Chimie) */}
        <path
          d="M28 17 H36 V25 L44 41 C45 43.2 43.4 45.5 41 45.5 H23 C20.6 45.5 19 43.2 20 41 L28 25 Z"
          fill="#090d16"
          stroke="#f8fafc"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Solution colorée dans l'erlenmeyer */}
        <path
          d="M24.2 35.5 H39.8 L42.5 41 C43 42.2 42.1 43.5 40.8 43.5 H23.2 C21.9 43.5 21 42.2 21.5 41 Z"
          fill={`url(#${liqId})`}
        />
        {/* Petite bulle chimique */}
        <circle cx="32" cy="39.5" r="1.6" fill="#f8fafc" opacity="0.9" />
      </svg>
    </span>
  );
};
