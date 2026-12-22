import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Zap, Sparkles, BookOpen } from 'lucide-react';
import { MathView } from '../MathView';
import {
  clamp,
  computeCircuitMetrics,
  computeCircuitState,
  formatEngineering,
  formatTimeSeconds,
  type CircuitMetrics,
  type CircuitMode,
  type CircuitParams,
  type CircuitState,
} from '../../utils/circuitPhysics';

const MODE_LABELS: Record<CircuitMode, string> = {
  RL: 'Circuit RL',
  RC: 'Échelon RC',
  RLC: 'Oscillations RLC',
};

const DEFAULT_PARAMS: Record<CircuitMode, { R: number; L: number; C_uF: number; E: number }> = {
  RL: { R: 20, L: 0.1, C_uF: 5, E: 6 },
  RC: { R: 500, L: 0.1, C_uF: 5, E: 6 },
  RLC: { R: 20, L: 0.1, C_uF: 5, E: 6 },
};

const REGIME_LABELS: Record<string, string> = {
  ideal: 'Périodique non amorti (idéal)',
  pseudo: 'Pseudo-périodique',
  critique: 'Critique',
  aperiodique: 'Apériodique (forte résistance)',
};

/* -------------------------------------------------------------------------- */
/*  Oscilloscope canvas (courbes animées + curseur temps)                      */
/* -------------------------------------------------------------------------- */

interface CurveSpec {
  label: string;
  color: string;
  max: number;
  get: (state: CircuitState) => number;
}

function getCurves(mode: CircuitMode, metrics: CircuitMetrics): [CurveSpec, CurveSpec] {
  if (mode === 'RL') {
    return [
      { label: 'i(t) [A]', color: '#38bdf8', max: Math.max(metrics.Iref, 1e-9), get: (s) => s.i },
      { label: 'u_L(t) [V]', color: '#f59e0b', max: Math.max(metrics.E, 1e-9), get: (s) => s.uL },
    ];
  }
  if (mode === 'RC') {
    return [
      { label: 'u_C(t) [V]', color: '#38bdf8', max: Math.max(metrics.E, 1e-9), get: (s) => s.uC },
      { label: 'i(t) [A]', color: '#f59e0b', max: Math.max(metrics.Iref, 1e-9), get: (s) => s.i },
    ];
  }
  return [
    { label: 'u_C(t) [V]', color: '#38bdf8', max: Math.max(metrics.E, 1e-9), get: (s) => s.uC },
    { label: 'i(t) [A]', color: '#f59e0b', max: Math.max(metrics.Iref, 1e-9), get: (s) => s.i },
  ];
}

function drawOscilloscope(
  canvas: HTMLCanvasElement,
  mode: CircuitMode,
  params: CircuitParams,
  metrics: CircuitMetrics,
  progress: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const width = canvas.width;
  const height = canvas.height;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, width, height);

  // Grille type oscilloscope
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  const gridSize = 32;
  for (let x = 0; x < width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const padLeft = 58;
  const padRight = 58;
  const padTop = 32;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const centered = mode === 'RLC';
  const zeroY = centered ? padTop + plotH / 2 : padTop + plotH;

  const [primary, secondary] = getCurves(mode, metrics);
  const yFor = (value: number, max: number) => {
    const ratio = clamp(value / Math.max(max, 1e-9), -1.5, 1.5);
    return centered ? zeroY - ratio * (plotH / 2) : zeroY - ratio * plotH;
  };

  // Axe zéro
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padLeft, zeroY);
  ctx.lineTo(padLeft + plotW, zeroY);
  ctx.stroke();

  // Graduations temporelles
  ctx.fillStyle = '#64748b';
  ctx.font = '10px "Fira Code", monospace';
  ctx.textAlign = 'center';
  for (let k = 0; k <= 4; k++) {
    const x = padLeft + (plotW * k) / 4;
    ctx.fillText(formatTimeSeconds((metrics.duration * k) / 4), x, height - 8);
  }

  // Bornes des axes Y
  ctx.textAlign = 'right';
  ctx.fillStyle = primary.color;
  ctx.fillText(formatEngineering(primary.max, mode === 'RL' ? 'A' : 'V', 1), padLeft - 8, padTop + 10);
  ctx.fillText('0', padLeft - 8, zeroY - 4);
  if (centered) {
    ctx.fillText(`-${formatEngineering(primary.max, 'V', 1)}`, padLeft - 8, padTop + plotH - 2);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = secondary.color;
  ctx.fillText(formatEngineering(secondary.max, mode === 'RL' ? 'V' : 'A', 1), padLeft + plotW + 8, padTop + 10);

  // Légende
  ctx.font = '11px "Fira Code", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = primary.color;
  ctx.fillText(primary.label, padLeft + 4, 18);
  ctx.fillStyle = secondary.color;
  ctx.fillText(secondary.label, padLeft + 140, 18);

  const samples = 180;
  const drawCurve = (spec: CurveSpec, upToProgress: number, alpha: number, widthPx: number) => {
    const n = Math.max(1, Math.round(samples * clamp(upToProgress, 0, 1)));
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = widthPx;
    for (let idx = 0; idx <= n; idx++) {
      const ratio = n === 0 ? 0 : idx / n;
      const t = ratio * metrics.duration * clamp(upToProgress, 0, 1);
      const state = computeCircuitState(params, t, metrics);
      const x = padLeft + ratio * plotW * clamp(upToProgress, 0, 1);
      const y = yFor(spec.get(state), spec.max);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  // Courbes complètes en filigrane + tracé animé jusqu'à l'instant courant
  drawCurve(primary, 1, 0.16, 1.5);
  drawCurve(secondary, 1, 0.16, 1.5);
  if (progress > 0) {
    drawCurve(primary, progress, 1, 2.4);
    drawCurve(secondary, progress, 1, 1.8);
  }

  // Curseur temps + points de lecture
  const tCur = metrics.duration * clamp(progress, 0, 1);
  const cursorX = padLeft + plotW * clamp(progress, 0, 1);
  const stateCur = computeCircuitState(params, tCur, metrics);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(cursorX, padTop);
  ctx.lineTo(cursorX, padTop + plotH);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const spec of [primary, secondary]) {
    const y = yFor(spec.get(stateCur), spec.max);
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.arc(cursorX, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(cursorX, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/* -------------------------------------------------------------------------- */
/*  Schéma de circuit animé (SVG)                                              */
/* -------------------------------------------------------------------------- */

function zigzagPath(cx: number, y: number, halfW = 58, amp = 9, teeth = 6): string {
  let d = `M ${cx - halfW} ${y}`;
  const step = (2 * halfW) / (teeth * 2);
  for (let k = 0; k < teeth * 2; k++) {
    const x = cx - halfW + step * (k + 1);
    const dy = k % 2 === 0 ? -amp : amp;
    d += ` L ${x.toFixed(1)} ${y + dy}`;
  }
  d += ` L ${cx + halfW} ${y}`;
  return d;
}

function coilPath(cx: number, y: number, width = 108, bumps = 4, height = 26): string {
  const w = width / bumps;
  let d = `M ${cx - width / 2} ${y}`;
  for (let i = 0; i < bumps; i++) {
    d += ` q ${(w / 2).toFixed(1)} ${-height} ${w.toFixed(1)} 0`;
  }
  return d;
}

interface SchematicProps {
  mode: CircuitMode;
  params: CircuitParams;
  metrics: CircuitMetrics;
  state: CircuitState;
  flowOffset: number;
}

const CircuitSchematic: React.FC<SchematicProps> = ({ mode, params, metrics, state, flowOffset }) => {
  const topY = 55;
  const bottomY = 185;
  const leftX = 95;
  const rightX = 625;
  const midY = (topY + bottomY) / 2;

  const iNorm = clamp(state.i / Math.max(metrics.Iref, 1e-9), -1, 1);
  const currentMag = Math.min(1, Math.abs(iNorm));
  const heatNorm = currentMag * currentMag;
  const capNorm = clamp(Math.abs(state.uC) / Math.max(metrics.E, 1e-9), 0, 1);
  const emMax = Math.max(0.5 * metrics.L * metrics.Iref * metrics.Iref, 1e-12);
  const magNorm = clamp(state.Em / emMax, 0, 1);
  const flowOpacity = 0.12 + 0.8 * currentMag;
  const dashOffset = -(flowOffset % 28);
  const currentPositive = iNorm >= 0;

  const wirePath = `M ${leftX} ${topY} H ${rightX} V ${bottomY} H ${leftX} Z`;
  const resistorX = 360;
  const hasCapacitor = mode !== 'RL';
  const hasInductor = mode !== 'RC';
  const capX = mode === 'RC' ? 360 : 280;
  const indX = mode === 'RL' ? 360 : 480;
  const hasGenerator = mode !== 'RLC';

  const plusLeft = state.uC >= 0;

  return (
    <svg viewBox="0 0 720 230" className="w-full h-auto block" role="img" aria-label={`Schéma animé — ${MODE_LABELS[mode]}`}>
      <defs>
        <filter id="rlc-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Fils du circuit */}
      <path d={wirePath} fill="none" stroke="#334155" strokeWidth={3.2} strokeLinejoin="round" />

      {/* Courant animé (tirets défilants) */}
      <path
        d={wirePath}
        fill="none"
        stroke="#38bdf8"
        strokeWidth={3.8}
        strokeLinecap="round"
        strokeDasharray="10 18"
        strokeDashoffset={dashOffset}
        opacity={flowOpacity}
      />

      {/* Flèche de sens du courant */}
      <polygon
        points={
          currentPositive
            ? '565,55 547,48 547,62'
            : '555,55 573,48 573,62'
        }
        fill="#38bdf8"
        opacity={0.2 + 0.8 * currentMag}
      />
      <text x={560} y={38} textAnchor="middle" fill="#7dd3fc" fontSize={10} fontFamily="monospace">
        i
      </text>

      {/* Résistance (haut) */}
      <g>
        <rect x={resistorX - 82} y={topY - 24} width={164} height={48} rx={12} fill="#0b1220" stroke="#1e293b" />
        <path d={zigzagPath(resistorX, topY)} fill="none" stroke="#f59e0b" strokeWidth={2.6} strokeLinejoin="round" />
        {heatNorm > 0.02 && (
          <path
            d={zigzagPath(resistorX, topY)}
            fill="none"
            stroke="#ef4444"
            strokeWidth={8}
            opacity={heatNorm * 0.35}
            filter="url(#rlc-glow)"
          />
        )}
        <text x={resistorX} y={topY - 14} textAnchor="middle" fill="#fbbf24" fontSize={10.5} fontFamily="monospace">
          R = {formatEngineering(params.R, 'Ω', 1)}
        </text>
        <text x={resistorX} y={topY + 36} textAnchor="middle" fill="#94a3b8" fontSize={10} fontFamily="monospace">
          u_R = {state.uR.toFixed(2)} V
        </text>
      </g>

      {/* Générateur (RL / RC) */}
      {hasGenerator && (
        <g>
          <rect x={leftX - 28} y={midY - 34} width={56} height={68} rx={12} fill="#0b1220" stroke="#1e293b" />
          <circle cx={leftX} cy={midY} r={20} fill="#0f172a" stroke="#38bdf8" strokeWidth={2.4} />
          <text x={leftX} y={midY + 4} textAnchor="middle" fill="#e0f2fe" fontSize={13} fontWeight="bold" fontFamily="monospace">
            E
          </text>
          <text x={leftX} y={midY - 40} textAnchor="middle" fill="#7dd3fc" fontSize={10} fontFamily="monospace">
            {params.E.toFixed(1)} V
          </text>
        </g>
      )}

      {/* Interrupteur K (RLC libre) */}
      {!hasGenerator && (
        <g>
          <rect x={leftX - 26} y={midY - 26} width={52} height={52} rx={12} fill="#0b1220" stroke="#1e293b" />
          <circle cx={leftX} cy={midY - 13} r={3.5} fill="#e2e8f0" />
          <circle cx={leftX} cy={midY + 13} r={3.5} fill="#e2e8f0" />
          <line x1={leftX} y1={midY - 12} x2={leftX + 10} y2={midY + 11} stroke="#38bdf8" strokeWidth={2.6} strokeLinecap="round" />
          <text x={leftX + 32} y={midY + 4} fill="#94a3b8" fontSize={10} fontFamily="monospace">
            K fermé
          </text>
        </g>
      )}

      {/* Condensateur (RC / RLC) */}
      {hasCapacitor && (
        <g>
          <rect x={capX - 34} y={bottomY - 34} width={68} height={68} rx={12} fill="#0b1220" stroke="#1e293b" />
          <line
            x1={capX - 6}
            y1={bottomY - 20}
            x2={capX - 6}
            y2={bottomY + 20}
            stroke="#38bdf8"
            strokeWidth={4}
            opacity={0.35 + 0.65 * capNorm}
          />
          <line
            x1={capX + 6}
            y1={bottomY - 20}
            x2={capX + 6}
            y2={bottomY + 20}
            stroke="#38bdf8"
            strokeWidth={4}
            opacity={0.35 + 0.65 * capNorm}
          />
          {capNorm > 0.02 && (
            <rect
              x={capX - 6}
              y={bottomY - 20}
              width={12}
              height={40}
              fill="#38bdf8"
              opacity={capNorm * 0.22}
            />
          )}
          <text
            x={capX - 19}
            y={bottomY - 6}
            textAnchor="middle"
            fill={plusLeft ? '#7dd3fc' : '#64748b'}
            fontSize={11}
            fontWeight="bold"
            opacity={0.35 + 0.65 * capNorm}
          >
            {plusLeft ? '+' : '−'}
          </text>
          <text
            x={capX + 19}
            y={bottomY - 6}
            textAnchor="middle"
            fill={!plusLeft ? '#7dd3fc' : '#64748b'}
            fontSize={11}
            fontWeight="bold"
            opacity={0.35 + 0.65 * capNorm}
          >
            {plusLeft ? '−' : '+'}
          </text>
          <text x={capX} y={bottomY + 32} textAnchor="middle" fill="#94a3b8" fontSize={10} fontFamily="monospace">
            C = {params.C_uF.toFixed(1)} µF
          </text>
          <text x={capX} y={bottomY - 40} textAnchor="middle" fill="#7dd3fc" fontSize={10} fontFamily="monospace">
            u_C = {state.uC.toFixed(2)} V
          </text>
        </g>
      )}

      {/* Bobine (RL / RLC) */}
      {hasInductor && (
        <g>
          <rect x={indX - 72} y={bottomY - 46} width={144} height={64} rx={12} fill="#0b1220" stroke="#1e293b" />
          <ellipse
            cx={indX}
            cy={bottomY - 12}
            rx={66}
            ry={26}
            fill="none"
            stroke="#f59e0b"
            strokeWidth={1.2}
            strokeDasharray="4 6"
            opacity={0.15 + 0.55 * magNorm}
          />
          <path d={coilPath(indX, bottomY)} fill="none" stroke="#f59e0b" strokeWidth={2.8} strokeLinecap="round" />
          {magNorm > 0.02 && (
            <path
              d={coilPath(indX, bottomY)}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={8}
              opacity={magNorm * 0.28}
              filter="url(#rlc-glow)"
            />
          )}
          <text x={indX} y={bottomY - 36} textAnchor="middle" fill="#fbbf24" fontSize={10.5} fontFamily="monospace">
            L = {formatEngineering(params.L, 'H', 2)}
          </text>
          <text x={indX} y={bottomY + 32} textAnchor="middle" fill="#94a3b8" fontSize={10} fontFamily="monospace">
            {mode === 'RL' ? `u_L = ${state.uL.toFixed(2)} V` : `E_m = ${formatEngineering(state.Em, 'J', 1)}`}
          </text>
        </g>
      )}
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/*  Animation énergétique (réservoirs d'énergie + flux animés)                 */
/* -------------------------------------------------------------------------- */

interface EnergyFlowDiagramProps {
  mode: CircuitMode;
  params: CircuitParams;
  metrics: CircuitMetrics;
  state: CircuitState;
  endState: CircuitState;
  energyFlowOffset: number;
  lossFlowOffset: number;
}

const EnergyFlowDiagram: React.FC<EnergyFlowDiagramProps> = ({
  mode,
  metrics,
  state,
  endState,
  energyFlowOffset,
  lossFlowOffset,
}) => {
  const pref = Math.max(metrics.E * metrics.Iref, 1e-12);
  const pjNorm = clamp(Math.abs(metrics.R * state.i * state.i) / pref, 0, 1);
  const pStoreRaw =
    mode === 'RL'
      ? Math.abs(state.uL * state.i)
      : mode === 'RC'
      ? Math.abs(state.uC * state.i)
      : Math.abs(state.uC * state.i);
  const pStoreNorm = clamp(pStoreRaw / pref, 0, 1);
  const pct = (value: number, ref: number) => clamp((value / Math.max(ref, 1e-12)) * 100, 0, 100);

  const storageMax =
    mode === 'RL'
      ? Math.max(0.5 * metrics.L * metrics.Iref * metrics.Iref, 1e-12)
      : mode === 'RC'
      ? Math.max(0.5 * metrics.C_F * metrics.E * metrics.E, 1e-12)
      : Math.max(metrics.E0, 1e-12);

  interface EnergyNode {
    cx: number;
    title: string;
    sub: string;
    value: number;
    fill: number;
    color: string;
  }
  interface EnergyLink {
    x1: number;
    x2: number;
    y: number;
    opacity: number;
    offset: number;
    color: string;
    bidirectional?: boolean;
    label?: string;
  }

  let nodes: EnergyNode[];
  let links: EnergyLink[];

  if (mode === 'RLC') {
    const E0 = Math.max(metrics.E0, 1e-12);
    nodes = [
      { cx: 120, title: 'Condensateur', sub: 'E_e', value: state.Ee, fill: pct(state.Ee, E0), color: '#38bdf8' },
      { cx: 360, title: 'Bobine', sub: 'E_m', value: state.Em, fill: pct(state.Em, E0), color: '#f59e0b' },
      { cx: 600, title: 'Résistance', sub: 'E_J', value: state.Ediss, fill: pct(state.Ediss, E0), color: '#fb7185' },
    ];
    links = [
      {
        x1: 198,
        x2: 282,
        y: 66,
        opacity: 0.15 + 0.75 * pStoreNorm,
        offset: energyFlowOffset,
        color: '#38bdf8',
        bidirectional: true,
        label: 'échange E_e ⇄ E_m',
      },
      {
        x1: 438,
        x2: 522,
        y: 66,
        opacity: 0.15 + 0.75 * pjNorm,
        offset: lossFlowOffset,
        color: '#fb7185',
        label: 'pertes Joule',
      },
    ];
  } else {
    const storageValue = mode === 'RL' ? state.Em : state.Ee;
    const sourceEnd = Math.max(endState.Esource, 1e-12);
    nodes = [
      { cx: 120, title: 'Générateur', sub: 'E', value: state.Esource, fill: pct(state.Esource, sourceEnd), color: '#34d399' },
      {
        cx: 360,
        title: mode === 'RL' ? 'Bobine' : 'Condensateur',
        sub: mode === 'RL' ? 'E_m' : 'E_e',
        value: storageValue,
        fill: pct(storageValue, storageMax),
        color: mode === 'RL' ? '#f59e0b' : '#38bdf8',
      },
      { cx: 600, title: 'Résistance', sub: 'E_J', value: state.Ediss, fill: pct(state.Ediss, sourceEnd), color: '#fb7185' },
    ];
    links = [
      {
        x1: 198,
        x2: 282,
        y: 66,
        opacity: 0.15 + 0.75 * pStoreNorm,
        offset: energyFlowOffset,
        color: nodes[1].color,
        label: 'énergie stockée',
      },
      {
        x1: 438,
        x2: 522,
        y: 66,
        opacity: 0.15 + 0.75 * pjNorm,
        offset: lossFlowOffset,
        color: '#fb7185',
        label: 'pertes Joule',
      },
    ];
  }

  return (
    <svg
      viewBox="0 0 720 140"
      className="w-full h-auto block"
      role="img"
      aria-label="Animation énergétique du circuit"
    >
      {/* Liens animés entre réservoirs d'énergie */}
      {links.map((link, idx) => {
        const opacity = clamp(link.opacity, 0, 1);
        const dash = 18;
        return (
          <g key={idx}>
            <line x1={link.x1} y1={link.y} x2={link.x2} y2={link.y} stroke="#334155" strokeWidth={3} />
            <line
              x1={link.x1}
              y1={link.y}
              x2={link.x2}
              y2={link.y}
              stroke={link.color}
              strokeWidth={3.6}
              strokeLinecap="round"
              strokeDasharray="7 11"
              strokeDashoffset={-(((link.offset % dash) + dash) % dash)}
              opacity={opacity}
            />
            {!link.bidirectional && (
              <polygon
                points={`${link.x2 - 3},${link.y} ${link.x2 - 12},${link.y - 6} ${link.x2 - 12},${link.y + 6}`}
                fill={link.color}
                opacity={0.25 + 0.65 * opacity}
              />
            )}
            {link.label && (
              <text
                x={(link.x1 + link.x2) / 2}
                y={link.y - 10}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize={9}
                fontFamily="monospace"
              >
                {link.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Réservoirs d'énergie */}
      {nodes.map((node) => {
        const width = 156;
        const barWidth = 128;
        const fillWidth = Math.max(0, (barWidth * node.fill) / 100);
        return (
          <g key={node.title}>
            <rect x={node.cx - width / 2} y={30} width={width} height={98} rx={14} fill="#0b1220" stroke="#1e293b" />
            <text x={node.cx} y={49} textAnchor="middle" fill={node.color} fontSize={11} fontWeight="bold">
              {node.title}
            </text>
            <text x={node.cx} y={65} textAnchor="middle" fill="#cbd5e1" fontSize={9.5} fontFamily="monospace">
              {node.sub} = {formatEngineering(node.value, 'J', 2)}
            </text>
            <rect x={node.cx - barWidth / 2} y={76} width={barWidth} height={16} rx={8} fill="#1e293b" />
            {fillWidth > 0 && (
              <rect
                x={node.cx - barWidth / 2}
                y={76}
                width={fillWidth}
                height={16}
                rx={8}
                fill={node.color}
                opacity={0.85}
              />
            )}
            <text x={node.cx} y={112} textAnchor="middle" fill="#94a3b8" fontSize={9} fontFamily="monospace">
              {node.fill.toFixed(0)} %
            </text>
          </g>
        );
      })}
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/*  Scène animée (horloge, oscilloscope, schéma, mesures)                      */
/* -------------------------------------------------------------------------- */

interface StageProps {
  mode: CircuitMode;
  params: CircuitParams;
  metrics: CircuitMetrics;
}

const CircuitLabStage: React.FC<StageProps> = ({ mode, params, metrics }) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);
  const [progress, setProgress] = useState<number>(0);
  const [flowOffset, setFlowOffset] = useState<number>(0);
  const [energyFlowOffset, setEnergyFlowOffset] = useState<number>(0);
  const [lossFlowOffset, setLossFlowOffset] = useState<number>(0);

  const progressRef = useRef<number>(0);
  const flowRef = useRef<number>(0);
  const energyFlowRef = useRef<number>(0);
  const lossFlowRef = useRef<number>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ANIMATION_CYCLE_SECONDS = 7;

  // Réinitialise l'animation quand le mode ou un paramètre change
  useEffect(() => {
    progressRef.current = 0;
    flowRef.current = 0;
    energyFlowRef.current = 0;
    lossFlowRef.current = 0;
    setProgress(0);
    setFlowOffset(0);
    setEnergyFlowOffset(0);
    setLossFlowOffset(0);
    setIsPlaying(true);
  }, [mode, params.R, params.L, params.C_uF, params.E]);

  // Boucle d'animation (30 images/s pour l'interface, calcul fluide)
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let last = performance.now();
    let lastPaint = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (progressRef.current >= 1) {
        setIsPlaying(false);
        return;
      }

      const tNow = progressRef.current * metrics.duration;
      const st = computeCircuitState(params, tNow, metrics);
      const iNorm = clamp(st.i / Math.max(metrics.Iref, 1e-9), -1, 1);
      const pref = Math.max(metrics.E * metrics.Iref, 1e-12);
      const pJoule = Math.abs(metrics.R * st.i * st.i);
      const pStore = mode === 'RL' ? Math.abs(st.uL * st.i) : Math.abs(st.uC * st.i);

      progressRef.current = Math.min(1, progressRef.current + (dt * speed) / ANIMATION_CYCLE_SECONDS);
      flowRef.current += dt * speed * iNorm * 190;
      if (mode === 'RLC') {
        // Sens d'échange entre condensateur et bobine : dE_e/dt = -u_C·i
        const exchangeSign = st.uC * st.i >= 0 ? -1 : 1;
        energyFlowRef.current +=
          dt * speed * exchangeSign * clamp(pStore / pref, 0, 1) * 220;
      } else {
        energyFlowRef.current += dt * speed * clamp(pStore / pref, 0, 1) * 220;
      }
      lossFlowRef.current += dt * speed * clamp(pJoule / pref, 0, 1) * 220;

      if (now - lastPaint >= 32 || progressRef.current >= 1) {
        lastPaint = now;
        setProgress(progressRef.current);
        setFlowOffset(flowRef.current);
        setEnergyFlowOffset(energyFlowRef.current);
        setLossFlowOffset(lossFlowRef.current);
      }

      if (progressRef.current >= 1) {
        setIsPlaying(false);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed, mode, params, metrics]);

  // Dessin de l'oscilloscope
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawOscilloscope(canvas, mode, params, metrics, progress);
  }, [mode, params, metrics, progress]);

  const tCur = progress * metrics.duration;
  const state = computeCircuitState(params, tCur, metrics);
  const endState = computeCircuitState(params, metrics.duration, metrics);

  const regimeLabel =
    mode === 'RLC'
      ? REGIME_LABELS[metrics.regime || 'pseudo']
      : mode === 'RL'
      ? 'Établissement du courant'
      : 'Charge du condensateur';

  const restart = () => {
    progressRef.current = 0;
    flowRef.current = 0;
    energyFlowRef.current = 0;
    lossFlowRef.current = 0;
    setProgress(0);
    setFlowOffset(0);
    setEnergyFlowOffset(0);
    setLossFlowOffset(0);
    setIsPlaying(true);
  };

  return (
    <div className="space-y-4">
      {/* Barre de lecture + régime */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : progress >= 1 ? 'Rejouer' : 'Lecture'}
          </button>
          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser
          </button>
          <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[11px]">
            {[0.5, 1, 2].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`px-2 py-1 rounded-md font-mono transition ${
                  speed === s ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
          <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
          <span className="text-slate-300 font-mono">Régime : {regimeLabel}</span>
          <span className="text-slate-500">·</span>
          <span className="text-cyan-300 font-mono">t = {formatTimeSeconds(tCur)}</span>
        </div>
      </div>

      {/* Oscilloscope */}
      <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
        <canvas ref={canvasRef} width={800} height={260} className="w-full h-56 sm:h-64 block" />
        <div className="absolute bottom-2 right-3 text-[10px] font-mono text-slate-400 bg-slate-900/80 px-2 py-1 rounded-md border border-slate-800">
          {mode === 'RL'
            ? `τ = L/R = ${formatTimeSeconds(metrics.tauRL)}`
            : mode === 'RC'
            ? `τ = RC = ${formatTimeSeconds(metrics.tauRC)}`
            : `T₀ = 2π√(LC) = ${formatTimeSeconds(metrics.T0)}`}
        </div>
      </div>

      {/* Schéma animé */}
      <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#060a12] px-2 py-1">
        <CircuitSchematic mode={mode} params={params} metrics={metrics} state={state} flowOffset={flowOffset} />
      </div>

      {/* Animation énergétique */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Animation énergétique
          </span>
          <span className="text-[10px] font-mono text-slate-500">
            {mode === 'RLC'
              ? 'E_e ⇄ E_m → pertes Joule'
              : 'Générateur → énergie stockée / pertes Joule'}
          </span>
        </div>
        <EnergyFlowDiagram
          mode={mode}
          params={params}
          metrics={metrics}
          state={state}
          endState={endState}
          energyFlowOffset={energyFlowOffset}
          lossFlowOffset={lossFlowOffset}
        />
      </div>

      {/* Mesures instantanées */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-[11px] font-mono">
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
          <div className="text-slate-500">Temps</div>
          <div className="text-slate-200 font-semibold">{formatTimeSeconds(tCur)}</div>
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
          <div className="text-slate-500">Courant i(t)</div>
          <div className="text-sky-300 font-semibold">{formatEngineering(state.i, 'A', 2)}</div>
        </div>
        {mode === 'RL' && (
          <>
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
              <div className="text-slate-500">u_L(t) = L·di/dt</div>
              <div className="text-amber-300 font-semibold">{state.uL.toFixed(2)} V</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
              <div className="text-slate-500">u_R(t) = R·i</div>
              <div className="text-rose-300 font-semibold">{state.uR.toFixed(2)} V</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
              <div className="text-slate-500">E_m = ½·L·i²</div>
              <div className="text-fuchsia-300 font-semibold">{formatEngineering(state.Em, 'J', 1)}</div>
            </div>
          </>
        )}
        {mode === 'RC' && (
          <>
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
              <div className="text-slate-500">u_C(t)</div>
              <div className="text-sky-300 font-semibold">{state.uC.toFixed(2)} V</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
              <div className="text-slate-500">u_R(t)</div>
              <div className="text-rose-300 font-semibold">{state.uR.toFixed(2)} V</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
              <div className="text-slate-500">E_e = ½·C·u_C²</div>
              <div className="text-fuchsia-300 font-semibold">{formatEngineering(state.Ee, 'J', 1)}</div>
            </div>
          </>
        )}
        {mode === 'RLC' && (
          <>
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
              <div className="text-slate-500">u_C(t)</div>
              <div className="text-sky-300 font-semibold">{state.uC.toFixed(2)} V</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
              <div className="text-slate-500">E_e = ½·C·u_C²</div>
              <div className="text-sky-300 font-semibold">{formatEngineering(state.Ee, 'J', 1)}</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
              <div className="text-slate-500">E_m = ½·L·i²</div>
              <div className="text-amber-300 font-semibold">{formatEngineering(state.Em, 'J', 1)}</div>
            </div>
          </>
        )}
      </div>

    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Composant principal : sélecteur de mode, réglages, formules                */
/* -------------------------------------------------------------------------- */

export const RlcSimulator: React.FC = () => {
  const [mode, setMode] = useState<CircuitMode>('RLC');
  const [params, setParams] = useState<CircuitParams>({ mode: 'RLC', ...DEFAULT_PARAMS.RLC });

  const switchMode = (next: CircuitMode) => {
    setMode(next);
    setParams((prev) => ({ mode: next, ...DEFAULT_PARAMS[next], E: prev.E }));
  };

  const updateParam = (patch: Partial<CircuitParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const metrics = useMemo(() => computeCircuitMetrics(params), [params]);

  const rSlider =
    mode === 'RL'
      ? { min: 5, max: 200, step: 5 }
      : mode === 'RC'
      ? { min: 50, max: 2000, step: 10 }
      : { min: 0, max: 300, step: 5 };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg">
              <Zap className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-bold text-white">Laboratoire Virtuel : Circuits RL / RC / RLC Série</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Animation temps réel du circuit, de l'oscilloscope et des transferts d'énergie (Conforme 2 BAC BIOF PC &amp; SM)
          </p>
        </div>

        {/* Sélecteur de mode */}
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
          {(['RL', 'RC', 'RLC'] as CircuitMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                mode === m ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>
      </div>

      {/* Scène animée */}
      <CircuitLabStage mode={mode} params={params} metrics={metrics} />

      {/* Réglages */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
        {/* Résistance R */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 font-medium flex items-center gap-1">
              {mode === 'RLC' ? 'Résistance totale' : 'Résistance'}{' '}
              <MathView content={mode === 'RLC' ? '$R_T$' : '$R$'} className="inline" /> :
            </span>
            <span className="font-mono text-cyan-400 font-bold flex items-center gap-1">
              {params.R} <MathView content="$\Omega$" className="inline" />
            </span>
          </div>
          <input
            type="range"
            min={rSlider.min}
            max={rSlider.max}
            step={rSlider.step}
            value={params.R}
            onChange={(e) => updateParam({ R: Number(e.target.value) })}
            className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            aria-label="Résistance"
          />
          <div className="text-[10px] text-slate-500">
            {mode === 'RL' && (
              <MathView content={`$\\tau = \\frac{L}{R} = ${formatTimeSeconds(metrics.tauRL)}$`} />
            )}
            {mode === 'RC' && (
              <MathView content={`$\\tau = R C = ${formatTimeSeconds(metrics.tauRC)}$`} />
            )}
            {mode === 'RLC' && (
              <MathView content={`$R_c = 2\\sqrt{\\frac{L}{C}} = ${metrics.Rc.toFixed(1)}\\,\\Omega$`} />
            )}
          </div>
        </div>

        {/* Inductance L (RL & RLC) */}
        {mode !== 'RC' && (
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium flex items-center gap-1">
                Inductance <MathView content="$L$" className="inline" /> :
              </span>
              <span className="font-mono text-cyan-400 font-bold">{formatEngineering(params.L, 'H', 0)}</span>
            </div>
            <input
              type="range"
              min={0.01}
              max={0.5}
              step={0.01}
              value={params.L}
              onChange={(e) => updateParam({ L: Number(e.target.value) })}
              className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              aria-label="Inductance"
            />
            <div className="text-[10px] text-slate-500">
              {mode === 'RL' ? (
                <MathView content={`$\\tau = L/R = ${formatTimeSeconds(metrics.tauRL)}$`} />
              ) : (
                <MathView content={`$T_0 = 2\\pi\\sqrt{LC} = ${formatTimeSeconds(metrics.T0)}$`} />
              )}
            </div>
          </div>
        )}

        {/* Capacité C (RC & RLC) */}
        {mode !== 'RL' && (
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium flex items-center gap-1">
                Capacité <MathView content="$C$" className="inline" /> :
              </span>
              <span className="font-mono text-cyan-400 font-bold flex items-center gap-1">
                {params.C_uF.toFixed(1)}{' '}
                <MathView content="$\mu\mathrm{F}$" className="inline" />
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={20}
              step={0.5}
              value={params.C_uF}
              onChange={(e) => updateParam({ C_uF: Number(e.target.value) })}
              className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              aria-label="Capacité"
            />
            <div className="text-[10px] text-slate-500">
              {mode === 'RC' ? (
                <MathView content={`$\\tau = R C = ${formatTimeSeconds(metrics.tauRC)}$`} />
              ) : (
                <MathView content={`$E_{\\max} = \\frac{1}{2} C E^2 = ${formatEngineering(0.5 * metrics.C_F * params.E * params.E, 'J', 2)}$`} />
              )}
            </div>
          </div>
        )}

        {/* Tension E */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 font-medium flex items-center gap-1">
              {mode === 'RLC' ? 'Tension initiale' : 'Tension générateur'}{' '}
              <MathView content="$E$" className="inline" /> :
            </span>
            <span className="font-mono text-cyan-400 font-bold">{params.E.toFixed(1)} V</span>
          </div>
          <input
            type="range"
            min={2}
            max={12}
            step={0.5}
            value={params.E}
            onChange={(e) => updateParam({ E: Number(e.target.value) })}
            className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            aria-label="Tension E"
          />
          <div className="text-[10px] text-slate-500">
            {mode === 'RLC' ? 'Condensateur chargé à u_C(0) = E' : 'Échelon de tension à t = 0'}
          </div>
        </div>
      </div>

      {/* Fiches programme */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-blue-300">
            <BookOpen className="w-4 h-4 text-blue-400" />
            <span>
              {mode === 'RL' && '1. Équation différentielle & établissement du courant (RL) :'}
              {mode === 'RC' && '1. Équation différentielle & solution (RC) :'}
              {mode === 'RLC' && '1. Équation différentielle & régimes (RLC libre) :'}
            </span>
          </div>
          <div className="text-slate-300 space-y-1.5">
            {mode === 'RL' && (
              <>
                <MathView content="$$L\,\frac{\mathrm{d}i}{\mathrm{d}t} + R\,i = E \;\Longleftrightarrow\; \tau\,\frac{\mathrm{d}i}{\mathrm{d}t} + i = \frac{E}{R} \quad\text{avec}\quad \tau = \frac{L}{R}$$" />
                <div className="text-[11px] text-slate-400 space-y-1">
                  <div>
                    • Solution : <MathView content="$i(t) = \dfrac{E}{R}\left(1 - e^{-t/\tau}\right)$" className="inline" /> et{' '}
                    <MathView content="$u_L(t) = E\,e^{-t/\tau}$" className="inline" />.
                  </div>
                  <div>
                    • À <MathView content="$t = \tau$" className="inline" /> :{' '}
                    <MathView content="$i(\tau) \approx 0{,}63\,I_{\max}$" className="inline" /> et{' '}
                    <MathView content="$u_L(\tau) \approx 0{,}37\,E$" className="inline" />.
                  </div>
                  <div>
                    • À <MathView content="$t = 0$" className="inline" /> : la bobine s'oppose à l'établissement du courant,{' '}
                    <MathView content="$i(0) = 0$" className="inline" /> et <MathView content="$u_L(0) = E$" className="inline" />.
                  </div>
                </div>
              </>
            )}
            {mode === 'RC' && (
              <>
                <MathView content="$$\frac{\mathrm{d}u_C}{\mathrm{d}t} + \frac{1}{\tau}\,u_C = \frac{E}{\tau} \quad\text{avec}\quad \tau = R\,C$$" />
                <div className="text-[11px] text-slate-400 space-y-1">
                  <div>
                    • Charge : <MathView content="$u_C(t) = E\left(1 - e^{-t/\tau}\right)$" className="inline" /> et{' '}
                    <MathView content="$i(t) = \dfrac{E}{R}e^{-t/\tau}$" className="inline" />.
                  </div>
                  <div>
                    • À <MathView content="$t = \tau$" className="inline" /> :{' '}
                    <MathView content="$u_C(\tau) \approx 0{,}63\,E$" className="inline" />.
                  </div>
                  <div>
                    • Régime permanent atteint pour <MathView content="$t \ge 5\tau$" className="inline" />.
                  </div>
                </div>
              </>
            )}
            {mode === 'RLC' && (
              <>
                <MathView content="$$\frac{\mathrm{d}^2 u_C}{\mathrm{d}t^2} + \frac{R_T}{L}\,\frac{\mathrm{d}u_C}{\mathrm{d}t} + \frac{1}{LC}\,u_C = 0$$" />
                <div className="text-[11px] text-slate-400 space-y-1">
                  <div>
                    • Si <MathView content="$R_T = 0$" className="inline" /> : régime périodique idéal,{' '}
                    <MathView content="$T_0 = 2\pi\sqrt{LC}$" className="inline" />.
                  </div>
                  <div>
                    • Si <MathView content="$R_T < R_c = 2\sqrt{L/C}$" className="inline" /> : régime pseudo-périodique de pseudo-période{' '}
                    <MathView content="$T \approx T_0$" className="inline" />.
                  </div>
                  <div>
                    • Si <MathView content="$R_T \ge R_c$" className="inline" /> : régime critique puis apériodique (sans oscillations).
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-blue-300">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>2. Énergie &amp; pièges classiques du National :</span>
          </div>
          <div className="text-slate-300 space-y-1.5 text-[11px] leading-relaxed">
            {mode === 'RL' && (
              <>
                <MathView content="$$E_m = \frac{1}{2}\,L\,i^2 \quad ; \quad u_R + u_L = E$$" />
                <p>
                  • La bobine stocke de l'énergie magnétique <MathView content="$E_m = \frac{1}{2} L i^2$" className="inline" /> : elle est maximale en régime permanent (<MathView content="$i = E/R$" className="inline" />).
                </p>
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200">
                  <span className="font-bold text-amber-300">⚠️ Pièges fréquents :</span>
                  <div className="mt-1">
                    Le courant <MathView content="$i(t)$" className="inline" /> est <strong>continu</strong> : il ne peut pas subir de discontinuité (bobine idéale). En revanche, la tension{' '}
                    <MathView content="$u_L = L\,\frac{\mathrm{d}i}{\mathrm{d}t}$" className="inline" /> peut être discontinue (étincelle à la rupture du circuit).
                  </div>
                </div>
              </>
            )}
            {mode === 'RC' && (
              <>
                <MathView content="$$E_e(t) = \frac{1}{2}\,C\,u_C^2(t) \quad ; \quad E_{e,\max} = \frac{1}{2}\,C\,E^2$$" />
                <p>
                  • <strong>Détermination graphique de <MathView content="$\tau$" className="inline" /> :</strong> l'intersection de la tangente à l'origine avec l'asymptote{' '}
                  <MathView content="$u_C = E$" className="inline" /> donne l'abscisse <MathView content="$t = \tau$" className="inline" />.
                </p>
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200">
                  <span className="font-bold text-amber-300">⚠️ Piège fréquent :</span>
                  <div className="mt-1">
                    La tension <MathView content="$u_C$" className="inline" /> est <strong>continue</strong> (elle ne peut pas sauter), tandis que le courant{' '}
                    <MathView content="$i = C\,\frac{\mathrm{d}u_C}{\mathrm{d}t}$" className="inline" /> peut être discontinu au basculement de l'interrupteur.
                  </div>
                </div>
              </>
            )}
            {mode === 'RLC' && (
              <>
                <MathView content="$$E_T = E_e + E_m = \frac{1}{2}\,C\,u_C^2 + \frac{1}{2}\,L\,i^2$$" />
                <p>
                  • <strong>Décroissance de l'énergie :</strong>{' '}
                  <MathView content="$\frac{\mathrm{d}E_T}{\mathrm{d}t} = -R_T\,i^2 \le 0$" className="inline" /> (effet Joule).
                </p>
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200">
                  <span className="font-bold text-amber-300">⚠️ Piège fréquent au Bac National :</span>
                  <div className="mt-1">
                    Les courbes <MathView content="$E_e(t)$" className="inline" /> et <MathView content="$E_m(t)$" className="inline" /> oscillent à une fréquence <strong>double</strong> de celle de{' '}
                    <MathView content="$u_C(t)$" className="inline" /> :
                    <MathView content="$$\mathcal{T}_{\text{énergie}} = \frac{T}{2} \iff T = 2\,\mathcal{T}_{\text{énergie}}$$" />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
