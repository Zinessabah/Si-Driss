/**
 * Modèle physique des circuits RL, RC et RLC série (programme 2BAC BIOF).
 * Fonctions pures utilisées par le laboratoire virtuel animé.
 */

export type CircuitMode = 'RL' | 'RC' | 'RLC';

export interface CircuitParams {
  mode: CircuitMode;
  /** Résistance totale en ohms. */
  R: number;
  /** Inductance en henrys. */
  L: number;
  /** Capacité en microfarads. */
  C_uF: number;
  /** Tension du générateur (ou tension initiale du condensateur pour RLC) en volts. */
  E: number;
}

export type RlcRegime = 'ideal' | 'pseudo' | 'critique' | 'aperiodique';

export interface CircuitMetrics {
  C_F: number;
  R: number;
  L: number;
  E: number;
  /** Constante de temps RC = R·C (s). */
  tauRC: number;
  /** Constante de temps RL = L/R (s). */
  tauRL: number;
  omega0: number;
  T0: number;
  Rc: number;
  lambda: number;
  regime: RlcRegime | null;
  /** Durée totale affichée sur l'oscilloscope (s). */
  duration: number;
  /** Courant de référence pour normaliser l'animation. */
  Iref: number;
  /** Énergie initiale (RLC) ou énergie de référence (RL) en joules. */
  E0: number;
}

export interface CircuitState {
  /** Courant instantané (A). */
  i: number;
  /** Tension aux bornes de la résistance (V). */
  uR: number;
  /** Tension aux bornes de la bobine (V). */
  uL: number;
  /** Tension aux bornes du condensateur (V). */
  uC: number;
  /** Énergie électrique du condensateur (J). */
  Ee: number;
  /** Énergie magnétique de la bobine (J). */
  Em: number;
  /** Énergie totale stockée (J). */
  Etot: number;
  /** Énergie fournie par le générateur depuis t = 0 (J) — RL et RC. */
  Esource: number;
  /** Énergie dissipée par effet Joule depuis t = 0 (J). */
  Ediss: number;
}

const EPS = 1e-9;

export function computeCircuitMetrics(params: CircuitParams): CircuitMetrics {
  const R = Math.max(params.R, 1e-6);
  const L = Math.max(params.L, 1e-6);
  const C_F = Math.max(params.C_uF, 1e-4) * 1e-6;
  const E = Math.max(params.E, 0);

  const tauRC = R * C_F;
  const tauRL = L / R;
  const omega0 = 1 / Math.sqrt(L * C_F);
  const T0 = (2 * Math.PI) / omega0;
  const Rc = 2 * Math.sqrt(L / C_F);
  const lambda = R / (2 * L);

  let regime: RlcRegime | null = null;
  let duration = 5 * tauRC;
  let Iref = E / R;

  if (params.mode === 'RL') {
    duration = 5 * tauRL;
    Iref = E / R;
  } else if (params.mode === 'RC') {
    duration = 5 * tauRC;
    Iref = E / R;
  } else {
    const disc = lambda * lambda - omega0 * omega0;
    if (params.R <= 1e-6) {
      regime = 'ideal';
      duration = 4 * T0;
    } else if (Math.abs(disc) <= 1e-4 * omega0 * omega0) {
      regime = 'critique';
      duration = Math.max(5 * T0, Math.min(6 / Math.max(lambda, EPS), 20 * T0));
    } else if (disc < 0) {
      regime = 'pseudo';
      const omega = Math.sqrt(omega0 * omega0 - lambda * lambda);
      const T = (2 * Math.PI) / omega;
      duration = Math.max(5 * T0, Math.min(5 / Math.max(lambda, EPS), 12 * T));
    } else {
      regime = 'aperiodique';
      const alpha = Math.sqrt(disc);
      const slowDecayRate = Math.max(lambda - alpha, EPS);
      duration = Math.max(5 * T0, Math.min(6 / slowDecayRate, 25 * T0));
    }
    Iref = E * Math.sqrt(C_F / L);
    if (!Number.isFinite(duration) || duration <= 0) duration = 5 * T0;
  }

  const E0 = 0.5 * C_F * E * E;
  const emMax = 0.5 * L * Iref * Iref;

  return {
    C_F,
    R,
    L,
    E,
    tauRC,
    tauRL,
    omega0,
    T0,
    Rc,
    lambda,
    regime,
    duration,
    Iref,
    E0: params.mode === 'RL' ? emMax : E0,
  };
}

export function computeCircuitState(
  params: CircuitParams,
  t: number,
  metrics?: CircuitMetrics
): CircuitState {
  const m = metrics || computeCircuitMetrics(params);
  const time = Math.max(0, Number.isFinite(t) ? t : 0);
  const { R, L, C_F, E } = m;

  if (params.mode === 'RL') {
    const tau = Math.max(m.tauRL, EPS);
    const exp = Math.exp(-time / tau);
    const i = (E / R) * (1 - exp);
    const uL = E * exp;
    const uR = R * i;
    const Em = 0.5 * L * i * i;
    // Énergie fournie par le générateur : ∫ E·i dt
    const Esource = (E * E / R) * (time - tau * (1 - exp));
    const Ediss = Math.max(0, Esource - Em);
    return { i, uR, uL, uC: 0, Ee: 0, Em, Etot: Em, Esource, Ediss };
  }

  if (params.mode === 'RC') {
    const tau = Math.max(m.tauRC, EPS);
    const exp = Math.exp(-time / tau);
    const uC = E * (1 - exp);
    const i = (E / R) * exp;
    const uR = R * i;
    const Ee = 0.5 * C_F * uC * uC;
    // Énergie fournie par le générateur : ∫ E·i dt = E·q = E·C·u_C
    const Esource = E * C_F * uC;
    const Ediss = Math.max(0, Esource - Ee);
    return { i, uR, uL: 0, uC, Ee, Em: 0, Etot: Ee, Esource, Ediss };
  }

  // RLC série libre : condensateur chargé à u_C(0) = E, i(0) = 0.
  const omega0 = m.omega0;
  const lambda = m.lambda;
  const disc = lambda * lambda - omega0 * omega0;
  let uC: number;
  let i: number;

  if (params.R <= 1e-6) {
    // Circuit idéal non amorti
    uC = E * Math.cos(omega0 * time);
    i = C_F * E * omega0 * Math.sin(omega0 * time);
  } else if (Math.abs(disc) <= 1e-4 * omega0 * omega0) {
    // Régime critique : u_C(t) = E(1 + λt)e^{-λt}
    const exp = Math.exp(-lambda * time);
    uC = E * exp * (1 + lambda * time);
    i = (E / L) * time * exp;
  } else if (disc < 0) {
    // Pseudo-périodique
    const omega = Math.sqrt(omega0 * omega0 - lambda * lambda);
    const exp = Math.exp(-lambda * time);
    uC = E * exp * (Math.cos(omega * time) + (lambda / omega) * Math.sin(omega * time));
    i = C_F * E * (omega0 * omega0 / omega) * exp * Math.sin(omega * time);
  } else {
    // Apériodique
    const alpha = Math.sqrt(disc);
    const r1 = -lambda + alpha;
    const r2 = -lambda - alpha;
    uC = (E / (r1 - r2)) * (r1 * Math.exp(r2 * time) - r2 * Math.exp(r1 * time));
    i = (E / (L * (r1 - r2))) * (Math.exp(r1 * time) - Math.exp(r2 * time));
  }

  const uR = R * i;
  const uL = -(uR + uC);
  const Ee = 0.5 * C_F * uC * uC;
  const Em = 0.5 * L * i * i;
  const Etot = Ee + Em;
  const Ediss = Math.max(0, m.E0 - Etot);

  return { i, uR, uL, uC, Ee, Em, Etot, Esource: 0, Ediss };
}

/** Formate une durée en s / ms / µs de façon lisible. */
export function formatTimeSeconds(seconds: number): string {
  const v = Number.isFinite(seconds) ? seconds : 0;
  const abs = Math.abs(v);
  if (abs >= 1) return `${v.toFixed(2)} s`;
  if (abs >= 1e-3) return `${(v * 1e3).toFixed(2)} ms`;
  return `${(v * 1e6).toFixed(1)} µs`;
}

/** Formate une grandeur avec un préfixe d'ingénierie (m, µ, k…). */
export function formatEngineering(value: number, unit: string, digits = 2): string {
  const v = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(v);
  if (abs === 0) return `0 ${unit}`;
  if (abs >= 1e6) return `${(v / 1e6).toFixed(digits)} M${unit}`;
  if (abs >= 1e3) return `${(v / 1e3).toFixed(digits)} k${unit}`;
  if (abs >= 1) return `${v.toFixed(digits)} ${unit}`;
  if (abs >= 1e-3) return `${(v * 1e3).toFixed(digits)} m${unit}`;
  if (abs >= 1e-6) return `${(v * 1e6).toFixed(digits)} µ${unit}`;
  return `${(v * 1e9).toFixed(digits)} n${unit}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
