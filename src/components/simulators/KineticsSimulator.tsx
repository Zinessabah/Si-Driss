import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Timer,
  Flame,
  Sparkles,
  BookOpen,
  TrendingUp,
  Bookmark,
} from 'lucide-react';
import { MathView } from '../MathView';

type TrackingMethod = 'pressure' | 'volume' | 'conductimetry';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: 'bubble' | 'ionH' | 'ionCl' | 'molecule';
}

export const KineticsSimulator: React.FC = () => {
  // 3 méthodes officielles du Baccalauréat Marocain (jamais Beer-Lambert hors-programme)
  const [method, setMethod] = useState<TrackingMethod>('pressure');
  const [temperatureC, setTemperatureC] = useState<number>(25); // °C (15 à 60)
  const [concentration, setConcentration] = useState<number>(0.4); // mol/L (0.15 à 0.80)
  const [hasCatalyst, setHasCatalyst] = useState<boolean>(false);

  // Contrôles d'animation et exploitation Bac
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [simSpeed, setSimSpeed] = useState<number>(1.0);
  const [simTime, setSimTime] = useState<number>(0); // secondes (0 à 180 s)
  const [tangentTime, setTangentTime] = useState<number>(20); // instant t pour la tangente
  const [showHalfTime, setShowHalfTime] = useState<boolean>(true);
  const [showTangent, setShowTangent] = useState<boolean>(true);
  const [refCurve, setRefCurve] = useState<{ k: number; xMax: number; label: string } | null>(null);

  const labCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const graphCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const simTimeRef = useRef<number>(simTime);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const simSpeedRef = useRef<number>(simSpeed);
  const lastTimestampRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);

  simTimeRef.current = simTime;
  isPlayingRef.current = isPlaying;
  simSpeedRef.current = simSpeed;

  const maxTime = 180; // s
  const V_sol = 0.05; // L (50 mL)

  // Modèle cinétique Arrhenius + concentration + catalyseur
  // T_ref = 298.15 K
  const kRate = useMemo(() => {
    const T = temperatureC + 273.15;
    const Tref = 298.15;
    const arrhenius = Math.exp(3800 * (1 / Tref - 1 / T)); // double ~ tous les 10-15 °C
    const concFactor = 0.55 + 1.15 * concentration;
    const catFactor = hasCatalyst ? 1.85 : 1.0;
    return 0.022 * arrhenius * concFactor * catFactor; // s^-1
  }, [temperatureC, concentration, hasCatalyst]);

  // Avancement maximal en mmol (proportionnel à la concentration du réactif limitant)
  // Pour conductimétrie, xMax dépend du volume fixe d'halogénoalcane (ex: 5.0 mmol) ou de C
  const xMaxMmol = useMemo(() => {
    if (method === 'conductimetry') {
      return Number((12.5 * concentration).toFixed(2)); // mmol
    }
    // Zn en léger excès ou H3O+ limitant : n(H3O+) = C * V -> xMax = (C * V) / 2 en mol
    return Number((((concentration * V_sol) / 2) * 1000).toFixed(2)); // mmol
  }, [method, concentration]);

  const tHalf = Math.log(2) / kRate;

  // Avancement x(t) en mmol (cinétique d'ordre 1 effective pour lisibilité pédagogique)
  const calcX = useCallback(
    (t: number, k = kRate, xmax = xMaxMmol) => xmax * (1 - Math.exp(-k * t)),
    [kRate, xMaxMmol]
  );

  // Grandeur physique mesurée selon la méthode
  const calcObservable = useCallback(
    (xMmol: number) => {
      if (method === 'pressure') {
        // P0 = 1013 hPa, ΔP = (n_H2 * R * T) / V_gaz (V_gaz = 0.25 L)
        const T = temperatureC + 273.15;
        const nMol = xMmol * 1e-3;
        const deltaHPa = ((nMol * 8.314 * T) / 0.25e-3) / 100; // hPa
        return 1013 + deltaHPa;
      }
      if (method === 'volume') {
        // V_m = 24.0 L/mol (à ~20-25°C) -> V_H2 en mL = x_mmol * V_m
        const Vm = 22.4 * ((temperatureC + 273.15) / 273.15);
        return xMmol * Vm; // mL
      }
      // Conductimétrie : σ(t) = (λ_H3O+ + λ_Cl-) * [x(t) / V_sol]
      // λ_H3O+ = 35.0 mS·m²/mol, λ_Cl- = 7.6 mS·m²/mol => somme = 42.6 mS·m²/mol
      // [x] en mol/m³ = (xMmol * 1e-3) / (V_sol * 1e-3) = xMmol / V_sol (mol/m³ -> * 1e-3? Wait: 1 mmol / 0.05 L = 20 mmol/L = 20 mol/m³!)
      const concMolM3 = xMmol / (V_sol * 1000) * 1000; // xMmol / 0.05 = mol/m³? Wait: 1 mmol / 0.05 L = 0.02 mol/L = 20 mol/m³ -> xMmol / V_sol
      const sigmaMSm = 42.6 * (concMolM3 / 1000); // S/m (0.0426 * 20 = 0.852 S/m = 8.52 mS/cm)
      return sigmaMSm * 10; // mS/cm (courant au lycée marocain)
    },
    [method, temperatureC]
  );

  const currentX = calcX(simTime);
  const currentRateMmolPerLs = (kRate * (xMaxMmol - currentX)) / V_sol; // mmol/(L·s)
  const tangentX = calcX(tangentTime);
  const tangentRateMmolPerLs = (kRate * (xMaxMmol - tangentX)) / V_sol;

  const handleReset = useCallback(() => {
    setSimTime(0);
    simTimeRef.current = 0;
    particlesRef.current = [];
    setIsPlaying(true);
  }, []);

  const handleSaveRef = useCallback(() => {
    setRefCurve({
      k: kRate,
      xMax: xMaxMmol,
      label: `Réf (${temperatureC}°C, ${concentration.toFixed(2)}M${hasCatalyst ? '+Cat' : ''})`,
    });
  }, [kRate, xMaxMmol, temperatureC, concentration, hasCatalyst]);

  // Reset particles on method change
  useEffect(() => {
    particlesRef.current = [];
    setSimTime(0);
    simTimeRef.current = 0;
  }, [method]);

  // 60 FPS Animation Loop (bubbles, gas rise, ions motion, thermal agitation)
  useEffect(() => {
    let frameId: number;

    const tick = (now: number) => {
      if (!lastTimestampRef.current) lastTimestampRef.current = now;
      const dt = Math.min(0.05, (now - lastTimestampRef.current) / 1000);
      lastTimestampRef.current = now;

      if (isPlayingRef.current && simTimeRef.current < maxTime) {
        const nextT = Math.min(maxTime, simTimeRef.current + dt * 14 * simSpeedRef.current);
        simTimeRef.current = nextT;
        setSimTime(nextT);
        if (nextT >= maxTime) {
          setIsPlaying(false);
        }
      }

      const t = simTimeRef.current;
      const xNow = xMaxMmol * (1 - Math.exp(-kRate * t));
      const progress = xMaxMmol > 0 ? xNow / xMaxMmol : 0;
      const instRateFrac = Math.exp(-kRate * t); // 1 à t=0, décroît vers 0

      // Update particles
      const particles = particlesRef.current;
      const thermalSpeed = 1 + (temperatureC - 15) / 25;

      if (method === 'pressure' || method === 'volume') {
        // Spawn H2 bubbles from zinc ribbon proportional to instantaneous reaction rate
        const spawnProb = isPlayingRef.current && t < maxTime ? instRateFrac * 0.65 * Math.min(2, thermalSpeed) : 0;
        if (Math.random() < spawnProb && particles.length < 70) {
          particles.push({
            x: 112 + (Math.random() - 0.5) * 46,
            y: 196,
            vx: (Math.random() - 0.5) * 14,
            vy: -(38 + Math.random() * 45) * thermalSpeed,
            r: 1.8 + Math.random() * 2.6,
            kind: 'bubble',
          });
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < 138) particles.splice(i, 1);
        }
      } else {
        // Conductimetry: maintain ion pairs proportional to progress
        const targetIons = Math.round(progress * 36);
        while (particles.length < targetIons) {
          particles.push({
            x: 92 + Math.random() * 116,
            y: 120 + Math.random() * 90,
            vx: (Math.random() - 0.5) * 40 * thermalSpeed,
            vy: (Math.random() - 0.5) * 40 * thermalSpeed,
            r: 4.5,
            kind: particles.length % 2 === 0 ? 'ionH' : 'ionCl',
          });
        }
        if (particles.length > targetIons) {
          particles.length = targetIons;
        }
        for (const p of particles) {
          p.x += p.vx * dt * thermalSpeed;
          p.y += p.vy * dt * thermalSpeed;
          if (p.x < 92 || p.x > 208) p.vx *= -1;
          if (p.y < 120 || p.y > 210) p.vy *= -1;
          p.x = Math.min(208, Math.max(92, p.x));
          p.y = Math.min(210, Math.max(120, p.y));
        }
      }

      // Draw Laboratory Apparatus Canvas
      const lab = labCanvasRef.current;
      if (lab) {
        const ctx = lab.getContext('2d');
        if (ctx) {
          const w = lab.width;
          const h = lab.height;
          ctx.clearRect(0, 0, w, h);

          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, '#090d16');
          bg.addColorStop(1, '#0f172a');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          // Heating / Temperature plate at bottom
          const heatGlow = Math.max(0, (temperatureC - 20) / 40);
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(70, h - 42, 160, 22, 6);
          ctx.fill();
          ctx.stroke();

          if (heatGlow > 0.05) {
            ctx.fillStyle = `rgba(249, 115, 22, ${(0.25 + heatGlow * 0.65).toFixed(2)})`;
            ctx.fillRect(88, h - 45, 124, 4);
          }
          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 10px "Fira Code", monospace';
          ctx.fillText(`θ = ${temperatureC} °C`, 114, h - 27);

          if (method === 'pressure' || method === 'volume') {
            // Erlenmeyer flask
            const fx = 112;
            ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
            ctx.beginPath();
            ctx.moveTo(fx - 34, 152);
            ctx.lineTo(fx + 34, 152);
            ctx.lineTo(fx + 52, 208);
            ctx.lineTo(fx - 52, 208);
            ctx.closePath();
            ctx.fill();

            // Zinc ribbon shrinking as reaction progresses
            const znWidth = Math.max(4, 34 * (1 - 0.82 * progress));
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(fx - znWidth / 2, 198, znWidth, 7);

            // H2 Bubbles
            for (const p of particles) {
              ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
              ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }

            // Flask outline
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(fx - 14, 82);
            ctx.lineTo(fx - 14, 112);
            ctx.lineTo(fx - 54, 208);
            ctx.quadraticCurveTo(fx - 54, 216, fx - 44, 216);
            ctx.lineTo(fx + 44, 216);
            ctx.quadraticCurveTo(fx + 54, 216, fx + 54, 208);
            ctx.lineTo(fx + 14, 112);
            ctx.lineTo(fx + 14, 82);
            ctx.stroke();

            // Rubber stopper + gas tube
            ctx.fillStyle = '#475569';
            ctx.fillRect(fx - 16, 74, 32, 12);

            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(fx, 74);
            ctx.lineTo(fx, 44);
            ctx.lineTo(222, 44);

            if (method === 'pressure') {
              ctx.lineTo(222, 92);
              ctx.stroke();

              // Digital Manometer
              const Pnow = calcObservable(xNow);
              ctx.fillStyle = '#1e293b';
              ctx.strokeStyle = '#10b981';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.roundRect(184, 92, 108, 64, 8);
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = '#94a3b8';
              ctx.font = 'bold 9px sans-serif';
              ctx.fillText('CAPTEUR PRESSION', 194, 110);
              ctx.fillStyle = '#34d399';
              ctx.font = 'bold 16px "Fira Code", monospace';
              ctx.fillText(`${Pnow.toFixed(0)} hPa`, 196, 136);
            } else {
              // Inverted graduated cylinder in water trough
              ctx.lineTo(234, 44);
              ctx.lineTo(234, 184);
              ctx.stroke();

              // Water trough
              ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
              ctx.fillRect(194, 166, 92, 48);
              ctx.strokeStyle = '#64748b';
              ctx.lineWidth = 1.5;
              ctx.strokeRect(194, 166, 92, 48);

              // Inverted cylinder
              const cylX = 216;
              const cylY = 58;
              const cylW = 46;
              const cylH = 136;
              const Vnow = calcObservable(xNow);
              const Vmax = calcObservable(xMaxMmol);
              const gasFrac = Math.min(0.88, (Vnow / Math.max(1, Vmax)) * 0.78);
              const gasH = cylH * gasFrac;

              // Gas pocket at top
              ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
              ctx.fillRect(cylX + 2, cylY + 2, cylW - 4, gasH);
              // Water column below gas
              ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
              ctx.fillRect(cylX + 2, cylY + 2 + gasH, cylW - 4, cylH - gasH - 2);

              ctx.strokeStyle = '#cbd5e1';
              ctx.lineWidth = 1.8;
              ctx.strokeRect(cylX, cylY, cylW, cylH);

              ctx.fillStyle = '#fbbf24';
              ctx.font = 'bold 11px "Fira Code", monospace';
              ctx.fillText(`V(H₂)`, 220, 46);
              ctx.fillText(`${Vnow.toFixed(1)} mL`, 212, 210);
            }
          } else {
            // Conductimetry beaker + probe + moving ions
            const bx = 84;
            const by = 104;
            const bw = 132;
            const bh = 112;

            ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
            ctx.fillRect(bx + 2, by + 14, bw - 4, bh - 16);

            // Ions H3O+ (cyan) & Cl- (amber)
            for (const p of particles) {
              ctx.fillStyle = p.kind === 'ionH' ? '#38bdf8' : '#f59e0b';
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#0f172a';
              ctx.font = 'bold 7px sans-serif';
              ctx.fillText(p.kind === 'ionH' ? '+' : '-', p.x - 2.2, p.y + 2.5);
            }

            // Beaker
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx, by + bh);
            ctx.lineTo(bx + bw, by + bh);
            ctx.lineTo(bx + bw, by);
            ctx.stroke();

            // Conductivity cell probe
            ctx.fillStyle = '#334155';
            ctx.fillRect(bx + 20, by - 18, 12, 56);
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(bx + 26, by - 18);
            ctx.lineTo(bx + 26, 46);
            ctx.lineTo(222, 46);
            ctx.lineTo(222, 62);
            ctx.stroke();

            const sigmaNow = calcObservable(xNow);
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(184, 62, 110, 56, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#94a3b8';
            ctx.font = 'bold 8.5px sans-serif';
            ctx.fillText('CONDUCTIMÈTRE', 194, 79);
            ctx.fillStyle = '#34d399';
            ctx.font = 'bold 14px "Fira Code", monospace';
            ctx.fillText(`${sigmaNow.toFixed(2)} mS/cm`, 192, 104);
          }

          // Catalyst badge
          if (hasCatalyst) {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(14, 14, 96, 22, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 10px sans-serif';
            ctx.fillText('Catalyseur actif', 22, 29);
          }
        }
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [method, temperatureC, concentration, hasCatalyst, kRate, xMaxMmol, calcObservable]);

  // Draw x(t) kinetics curve
  useEffect(() => {
    const canvas = graphCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);

    const originX = 48;
    const originY = h - 32;
    const plotW = w - originX - 20;
    const plotH = originY - 22;

    const maxY = Math.max(xMaxMmol * 1.15, refCurve ? refCurve.xMax * 1.15 : 0, 1);
    const toX = (t: number) => originX + (t / maxTime) * plotW;
    const toY = (x: number) => originY - (x / maxY) * plotH;

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let t = 0; t <= maxTime; t += 30) {
      ctx.beginPath();
      ctx.moveTo(toX(t), 22);
      ctx.lineTo(toX(t), originY);
      ctx.stroke();
    }
    for (let i = 1; i <= 4; i++) {
      const y = originY - (i / 4) * plotH;
      ctx.beginPath();
      ctx.moveTo(originX, y);
      ctx.lineTo(w - 20, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(originX, 16);
    ctx.lineTo(originX, originY);
    ctx.lineTo(w - 14, originY);
    ctx.stroke();

    // Ticks
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px "Fira Code", monospace';
    [0, 30, 60, 90, 120, 150, 180].forEach((t) => {
      ctx.fillText(`${t}`, toX(t) - 8, originY + 14);
    });
    ctx.fillText('t (s)', w - 42, originY + 25);
    ctx.fillText('x (mmol)', 8, 16);

    // Reference ghost curve if saved
    if (refCurve) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i <= 150; i++) {
        const t = (i / 150) * maxTime;
        const x = calcX(t, refCurve.k, refCurve.xMax);
        if (i === 0) ctx.moveTo(toX(t), toY(x));
        else ctx.lineTo(toX(t), toY(x));
      }
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#fbbf24';
      ctx.font = '10px sans-serif';
      ctx.fillText(refCurve.label, originX + 10, 30);
    }

    // Asymptote x_max
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.beginPath();
    ctx.moveTo(originX, toY(xMaxMmol));
    ctx.lineTo(w - 20, toY(xMaxMmol));
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#34d399';
    ctx.font = '10px "Fira Code", monospace';
    ctx.fillText(`x_max = ${xMaxMmol.toFixed(1)} mmol`, w - 125, toY(xMaxMmol) - 5);

    // Faint preview of full current curve
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 150; i++) {
      const t = (i / 150) * maxTime;
      const x = calcX(t);
      if (i === 0) ctx.moveTo(toX(t), toY(x));
      else ctx.lineTo(toX(t), toY(x));
    }
    ctx.stroke();

    // Active traced curve up to simTime
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    const steps = 180;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * simTime;
      const x = calcX(t);
      if (i === 0) ctx.moveTo(toX(t), toY(x));
      else ctx.lineTo(toX(t), toY(x));
    }
    ctx.stroke();

    // Half-reaction time marker t1/2
    if (showHalfTime && tHalf <= maxTime) {
      const xH = toX(tHalf);
      const yH = toY(xMaxMmol / 2);
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = '#a855f7';
      ctx.beginPath();
      ctx.moveTo(originX, yH);
      ctx.lineTo(xH, yH);
      ctx.lineTo(xH, originY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(xH, yH, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '10px "Fira Code", monospace';
      ctx.fillText(`t₁/₂ = ${tHalf.toFixed(1)} s`, Math.min(w - 95, xH + 6), yH + 13);
    }

    // Tangent at tangentTime
    if (showTangent) {
      const x0 = calcX(tangentTime);
      const dxdt = kRate * (xMaxMmol - x0); // mmol/s
      const dtSpan = 28;
      const t1 = Math.max(0, tangentTime - dtSpan);
      const t2 = Math.min(maxTime, tangentTime + dtSpan);
      const y1 = x0 + dxdt * (t1 - tangentTime);
      const y2 = x0 + dxdt * (t2 - tangentTime);

      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(toX(t1), toY(y1));
      ctx.lineTo(toX(t2), toY(y2));
      ctx.stroke();

      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(toX(tangentTime), toY(x0), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Current live point
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(toX(simTime), toY(currentX), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }, [simTime, currentX, kRate, xMaxMmol, tHalf, tangentTime, showHalfTime, showTangent, refCurve, calcX]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <Timer className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-bold text-white">Laboratoire Chimie : Cinétique & Facteurs Cinétiques</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Suivi temporel officiel (Pression, Volume de gaz, Conductimétrie), vitesse volumique v(t) et temps de demi-réaction t₁/₂
          </p>
        </div>

        <button
          onClick={handleSaveRef}
          className="px-3 py-1.5 text-xs font-semibold rounded-lg border bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25 flex items-center gap-1.5 transition cursor-pointer"
        >
          <Bookmark className="w-3.5 h-3.5" />
          Figer courbe de référence
        </button>
      </div>

      {/* Method Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {[
          {
            id: 'pressure' as const,
            title: '1. Manométrie P(t)',
            sub: 'Zn + 2H₃O⁺ → Zn²⁺ + H₂(g)',
          },
          {
            id: 'volume' as const,
            title: '2. Volume de gaz V(H₂)',
            sub: 'Éprouvette renversée sur eau',
          },
          {
            id: 'conductimetry' as const,
            title: '3. Conductimétrie σ(t)',
            sub: 'Hydrolyse R-Cl → R-OH + H₃O⁺ + Cl⁻',
          },
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => setMethod(m.id)}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              method === m.id
                ? 'bg-emerald-950/60 border-emerald-500/50 ring-1 ring-emerald-500'
                : 'bg-slate-950 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="text-xs font-bold text-white">{m.title}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">{m.sub}</div>
          </button>
        ))}
      </div>

      {/* Canvas Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex flex-col">
          <canvas ref={labCanvasRef} width={310} height={260} className="w-full h-64 block" />
          <div className="px-3 py-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>t = <strong className="font-mono text-white">{simTime.toFixed(1)} s</strong></span>
            <span>x(t) = <strong className="font-mono text-sky-400">{currentX.toFixed(2)} mmol</strong></span>
            <span>v(t) = <strong className="font-mono text-rose-400">{currentRateMmolPerLs.toFixed(2)} mmol/L·s</strong></span>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex flex-col">
          <canvas ref={graphCanvasRef} width={520} height={260} className="w-full h-64 block" />
          <div className="px-3 py-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showTangent}
                  onChange={(e) => setShowTangent(e.target.checked)}
                  className="accent-rose-500"
                />
                Tangente à t = {tangentTime} s
              </label>
              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showHalfTime}
                  onChange={(e) => setShowHalfTime(e.target.checked)}
                  className="accent-purple-500"
                />
                Repère t₁/₂
              </label>
            </div>
            <span className="font-mono text-rose-400">
              v({tangentTime}s) = {tangentRateMmolPerLs.toFixed(2)} mmol·L⁻¹·s⁻¹
            </span>
          </div>
        </div>
      </div>

      {/* Playback & Tangent Slider */}
      <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (simTime >= maxTime) handleReset();
              else setIsPlaying(!isPlaying);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              isPlaying
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : simTime >= maxTime ? 'Rejouer' : 'Démarrer'}
          </button>

          <button
            onClick={handleReset}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 hover:text-white border border-slate-700 flex items-center gap-1 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          {[0.5, 1, 2].map((s) => (
            <button
              key={s}
              onClick={() => setSimSpeed(s)}
              className={`px-2 py-1 rounded text-[11px] font-mono transition cursor-pointer ${
                simSpeed === s ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-1 min-w-[200px] max-w-xs">
          <TrendingUp className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span className="text-[11px] text-slate-400 shrink-0">Tangente t :</span>
          <input
            type="range"
            min={0}
            max={120}
            step={5}
            value={tangentTime}
            onChange={(e) => setTangentTime(Number(e.target.value))}
            className="w-full accent-rose-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>
      </div>

      {/* Kinetic Factors Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-orange-400" /> Température θ :
            </span>
            <span className="font-mono text-orange-400 font-bold">{temperatureC} °C</span>
          </div>
          <input
            type="range"
            min={15}
            max={60}
            step={1}
            value={temperatureC}
            onChange={(e) => setTemperatureC(Number(e.target.value))}
            className="w-full accent-orange-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Concentration initiale C :</span>
            <span className="font-mono text-sky-400 font-bold">{concentration.toFixed(2)} mol/L</span>
          </div>
          <input
            type="range"
            min={0.15}
            max={0.8}
            step={0.05}
            value={concentration}
            onChange={(e) => setConcentration(Number(e.target.value))}
            className="w-full accent-sky-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between bg-slate-900 px-3.5 py-2.5 rounded-xl border border-slate-800">
          <div>
            <div className="text-xs font-semibold text-slate-200">Catalyseur</div>
            <div className="text-[10px] text-slate-400">Accélère sans changer x_max</div>
          </div>
          <button
            onClick={() => setHasCatalyst(!hasCatalyst)}
            className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
              hasCatalyst ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-400'
            }`}
          >
            {hasCatalyst ? 'Activé' : 'Désactivé'}
          </button>
        </div>
      </div>

      {/* National Formulas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-emerald-300">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>Relations officielles (Cadre de Référence Maroc) :</span>
          </div>
          <MathView content="$$v(t) = \frac{1}{V} \frac{dx}{dt} \quad \text{et} \quad x(t_{1/2}) = \frac{x_{\max}}{2}$$" />
          {method === 'pressure' && (
            <MathView content="$$x(t) = \frac{\Delta P(t) \cdot V_{\text{gaz}}}{R \cdot T} \implies v(t) = \frac{V_{\text{gaz}}}{V \cdot R \cdot T} \frac{dP}{dt}$$" />
          )}
          {method === 'volume' && (
            <MathView content="$$x(t) = \frac{V_{H_2}(t)}{V_m} \implies v(t) = \frac{1}{V \cdot V_m} \frac{dV_{H_2}}{dt}$$" />
          )}
          {method === 'conductimetry' && (
            <MathView content="$$\sigma(t) = (\lambda_{H_3O^+} + \lambda_{Cl^-}) \cdot \frac{x(t)}{V} \quad \text{(avec } [X_i] \text{ en } mol\cdot m^{-3}\text{)}$$" />
          )}
        </div>

        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Pièges classiques repérés par Si Driss :</span>
          </div>
          <ul className="text-[11px] text-slate-300 space-y-1.5 leading-relaxed">
            <li>
              • <strong>Conductimétrie :</strong> dans <MathView content="$\sigma = \sum \lambda_i [X_i]$" className="inline" />, convertis toujours les concentrations en <MathView content="$mol\cdot m^{-3}$" className="inline" /> (<MathView content="$1\ mol/L = 1000\ mol/m^3$" className="inline" />).
            </li>
            <li>
              • <strong>Facteurs cinétiques :</strong> augmenter θ ou ajouter un catalyseur diminue <MathView content="$t_{1/2}$" className="inline" /> mais laisse <MathView content="$x_{\max}$" className="inline" /> inchangé !
            </li>
            <li>
              • <strong>Évolution de v(t) :</strong> la vitesse diminue au cours du temps car la concentration des réactifs diminue.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
