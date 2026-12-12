import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  BatteryCharging,
  Zap,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { MathView } from '../MathView';

type ElectroMode = 'pile' | 'electrolysis';

const FARADAY = 96500; // C/mol
const M_ZN = 65.4; // g/mol
const M_CU = 63.5; // g/mol
const V_HALF = 0.1; // 100 mL par demi-pile

export const ElectrochemistrySimulator: React.FC = () => {
  const [mode, setMode] = useState<ElectroMode>('pile');

  // Paramètres physiques
  const [currentMa, setCurrentMa] = useState<number>(200); // mA
  const [cuConc, setCuConc] = useState<number>(0.15); // mol/L
  const [znMass, setZnMass] = useState<number>(1.2); // g

  // Contrôles animation
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [simSpeed, setSimSpeed] = useState<number>(1.0);
  const [elapsedMin, setElapsedMin] = useState<number>(0); // minutes simulées

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const graphRef = useRef<HTMLCanvasElement | null>(null);

  const elapsedMinRef = useRef<number>(elapsedMin);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const simSpeedRef = useRef<number>(simSpeed);
  const phaseRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  elapsedMinRef.current = elapsedMin;
  isPlayingRef.current = isPlaying;
  simSpeedRef.current = simSpeed;

  // Calculs stœchiométriques (z = 2 électrons échangés)
  const I_amp = currentMa / 1000;
  const nCu0 = cuConc * V_HALF; // mol
  const nZn0 = znMass / M_ZN; // mol

  const limitingReactant = mode === 'pile'
    ? nCu0 <= nZn0 ? 'Cu²⁺' : 'Zn'
    : 'Cu²⁺';

  const xMaxMol = mode === 'pile' ? Math.min(nCu0, nZn0) : nCu0;
  const qMaxCoulomb = 2 * xMaxMol * FARADAY;
  const maxDurationMin = (qMaxCoulomb / I_amp) / 60; // minutes
  const graphMaxMin = Math.max(30, Math.ceil(maxDurationMin / 10) * 10);

  const clampedMin = Math.min(elapsedMin, maxDurationMin);
  const qTransferred = I_amp * (clampedMin * 60); // C
  const xNowMol = Math.min(xMaxMol, qTransferred / (2 * FARADAY));
  const progress = xMaxMol > 0 ? xNowMol / xMaxMol : 0;
  const isExhausted = elapsedMin >= maxDurationMin - 0.05;

  const cuDepositedG = xNowMol * M_CU;
  const znConsumedG = xNowMol * M_ZN;
  const cuConcNow = Math.max(0, (nCu0 - xNowMol) / V_HALF);

  const handleReset = useCallback(() => {
    setElapsedMin(0);
    elapsedMinRef.current = 0;
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    setElapsedMin(0);
    elapsedMinRef.current = 0;
  }, [mode, currentMa, cuConc, znMass]);

  // 60 FPS Apparatus Animation Loop
  useEffect(() => {
    let frameId: number;

    const tick = (now: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      if (isPlayingRef.current && elapsedMinRef.current < maxDurationMin) {
        const nextMin = Math.min(
          maxDurationMin,
          elapsedMinRef.current + dt * (maxDurationMin / 18) * simSpeedRef.current
        );
        elapsedMinRef.current = nextMin;
        setElapsedMin(nextMin);
        if (nextMin >= maxDurationMin) {
          setIsPlaying(false);
        }
      }

      const active = isPlayingRef.current && elapsedMinRef.current < maxDurationMin;
      if (active) {
        phaseRef.current = (phaseRef.current + dt * (0.45 + currentMa / 450) * simSpeedRef.current) % 1;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, '#090d16');
          bg.addColorStop(1, '#0f172a');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          const curProg = xMaxMol > 0
            ? Math.min(1, ((I_amp * elapsedMinRef.current * 60) / (2 * FARADAY)) / xMaxMol)
            : 0;
          const exhaustedNow = elapsedMinRef.current >= maxDurationMin - 0.05;

          if (mode === 'pile') {
            // --- PILE DANIELL ---
            const b1X = 56;
            const b2X = 334;
            const bY = 148;
            const bW = 140;
            const bH = 112;

            // Left solution (Zn2+ colourless/pale)
            ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
            ctx.fillRect(b1X + 2, bY + 20, bW - 4, bH - 22);

            // Right solution (Cu2+ blue fading as Cu2+ reduces)
            const blueAlpha = 0.08 + 0.36 * (1 - curProg);
            ctx.fillStyle = `rgba(56, 189, 248, ${blueAlpha.toFixed(2)})`;
            ctx.fillRect(b2X + 2, bY + 20, bW - 4, bH - 22);

            // Salt bridge (U-tube)
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 16;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(b1X + bW - 26, bY + 56);
            ctx.lineTo(b1X + bW - 26, bY - 16);
            ctx.lineTo(b2X + 26, bY - 16);
            ctx.lineTo(b2X + 26, bY + 56);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
            ctx.lineWidth = 11;
            ctx.stroke();

            // Animated ions inside salt bridge
            for (let k = 0; k < 4; k++) {
              const tIon = (phaseRef.current + k * 0.25) % 1;
              // K+ migrating right toward cathode (+)
              const kx = b1X + bW - 26 + tIon * (b2X + 26 - (b1X + bW - 26));
              ctx.fillStyle = '#38bdf8';
              ctx.beginPath();
              ctx.arc(kx, bY - 19, 3.2, 0, Math.PI * 2);
              ctx.fill();

              // NO3- migrating left toward anode (-)
              const ax = b2X + 26 - tIon * (b2X + 26 - (b1X + bW - 26));
              ctx.fillStyle = '#f59e0b';
              ctx.beginPath();
              ctx.arc(ax, bY - 13, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 9px sans-serif';
            ctx.fillText('Pont salin : K⁺ →   ← NO₃⁻', 194, bY - 30);

            // Electrodes: Zn shrinks, Cu thickens
            const znW = Math.max(6, 18 - curProg * 10);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(b1X + 34 - znW / 2, bY - 12, znW, 96);

            const cuW = 16 + curProg * 10;
            ctx.fillStyle = '#d97706';
            ctx.fillRect(b2X + bW - 34 - cuW / 2, bY - 12, cuW, 96);
            if (curProg > 0.05) {
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 2;
              ctx.strokeRect(b2X + bW - 34 - cuW / 2, bY - 12, cuW, 96);
            }

            // Animated Zn2+ detaching & Cu2+ depositing
            if (!exhaustedNow) {
              for (let j = 0; j < 3; j++) {
                const p = (phaseRef.current + j * 0.33) % 1;
                // Zn2+ moving from anode into solution
                ctx.fillStyle = `rgba(203, 213, 225, ${(1 - p).toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(b1X + 44 + p * 26, bY + 38 + j * 16, 3.5, 0, Math.PI * 2);
                ctx.fill();

                // Cu2+ moving from solution onto cathode
                ctx.fillStyle = `rgba(56, 189, 248, ${(1 - p * 0.4).toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(b2X + 68 + p * 34, bY + 38 + j * 16, 3.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }

            // Beaker outlines
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 2;
            [b1X, b2X].forEach((bx) => {
              ctx.beginPath();
              ctx.moveTo(bx, bY);
              ctx.lineTo(bx, bY + bH);
              ctx.lineTo(bx + bW, bY + bH);
              ctx.lineTo(bx + bW, bY);
              ctx.stroke();
            });

            // External circuit wire
            const leftTopX = b1X + 34;
            const rightTopX = b2X + bW - 34;
            const wireY = 46;
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(leftTopX, bY - 12);
            ctx.lineTo(leftTopX, wireY);
            ctx.lineTo(rightTopX, wireY);
            ctx.lineTo(rightTopX, bY - 12);
            ctx.stroke();

            // Electrons e- flowing Anode (-) -> Cathode (+)
            if (!exhaustedNow) {
              const pathLen = (bY - 12 - wireY) * 2 + (rightTopX - leftTopX);
              for (let e = 0; e < 7; e++) {
                const frac = (phaseRef.current + e / 7) % 1;
                const dist = frac * pathLen;
                let ex = leftTopX;
                let ey = wireY;
                const leg1 = bY - 12 - wireY;
                const leg2 = rightTopX - leftTopX;
                if (dist < leg1) {
                  ex = leftTopX;
                  ey = bY - 12 - dist;
                } else if (dist < leg1 + leg2) {
                  ex = leftTopX + (dist - leg1);
                  ey = wireY;
                } else {
                  ex = rightTopX;
                  ey = wireY + (dist - leg1 - leg2);
                }
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.font = 'bold 6.5px sans-serif';
                ctx.fillText('e⁻', ex - 3.5, ey + 2.2);
              }
            }

            // Digital Ammeter / Voltmeter box in center of top wire
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = exhaustedNow ? '#f43f5e' : '#34d399';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(216, 22, 98, 48, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#94a3b8';
            ctx.font = 'bold 8.5px sans-serif';
            ctx.fillText(exhaustedNow ? 'PILE USÉE' : 'AMPÈREMÈTRE', 231, 36);
            ctx.fillStyle = exhaustedNow ? '#fb7185' : '#34d399';
            ctx.font = 'bold 13px "Fira Code", monospace';
            ctx.fillText(exhaustedNow ? '0 mA' : `${currentMa} mA`, 235, 57);

            // Current I arrow (Cathode + -> Anode -)
            ctx.fillStyle = '#38bdf8';
            ctx.font = 'bold 10px sans-serif';
            ctx.fillText('← Sens du courant I', 102, 36);
            ctx.fillText('e⁻ →', 348, 36);

            // Polarity & Electrode Badges
            ctx.fillStyle = '#f43f5e';
            ctx.font = 'bold 11px sans-serif';
            ctx.fillText('ANODE (−) : Zn → Zn²⁺ + 2e⁻', b1X - 4, bY + bH + 18);
            ctx.fillStyle = '#34d399';
            ctx.fillText('CATHODE (+) : Cu²⁺ + 2e⁻ → Cu', b2X - 10, bY + bH + 18);
          } else {
            // --- ÉLECTROLYSE FORCÉE (Cu2+ + 2Br-) ---
            const bx = 136;
            const by = 136;
            const bw = 258;
            const bh = 122;

            // Solution CuBr2 (blue-green turning slightly amber near anode)
            ctx.fillStyle = 'rgba(20, 184, 166, 0.22)';
            ctx.fillRect(bx + 2, by + 18, bw - 4, bh - 20);

            // Bromine amber cloud around anode (+)
            if (curProg > 0.02) {
              const grad = ctx.createRadialGradient(bx + 54, by + 68, 4, bx + 54, by + 68, 42);
              grad.addColorStop(0, `rgba(217, 119, 6, ${(0.55 * Math.min(1, curProg * 1.4)).toFixed(2)})`);
              grad.addColorStop(1, 'rgba(217, 119, 6, 0)');
              ctx.fillStyle = grad;
              ctx.fillRect(bx + 6, by + 20, 96, bh - 24);
            }

            // Graphite Electrodes
            // Left = Anode (+)
            ctx.fillStyle = '#334155';
            ctx.fillRect(bx + 46, by - 14, 16, 98);
            // Right = Cathode (-) with Copper coating growing
            ctx.fillStyle = '#334155';
            ctx.fillRect(bx + bw - 62, by - 14, 16, 98);
            if (curProg > 0.01) {
              const coat = 2 + curProg * 7;
              ctx.fillStyle = '#d97706';
              ctx.fillRect(bx + bw - 62 - coat / 2, by + 20, 16 + coat, 64);
            }

            // Bubbles / ions migration
            if (!exhaustedNow) {
              for (let j = 0; j < 4; j++) {
                const p = (phaseRef.current + j * 0.25) % 1;
                // Br- migrating left to anode (+)
                ctx.fillStyle = '#f59e0b';
                ctx.beginPath();
                ctx.arc(bx + 125 - p * 54, by + 40 + j * 14, 3.5, 0, Math.PI * 2);
                ctx.fill();

                // Cu2+ migrating right to cathode (-)
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.arc(bx + 135 + p * 52, by + 40 + j * 14, 3.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }

            // Beaker
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx, by + bh);
            ctx.lineTo(bx + bw, by + bh);
            ctx.lineTo(bx + bw, by);
            ctx.stroke();

            // External wire + DC Generator
            const lX = bx + 54;
            const rX = bx + bw - 54;
            const wY = 44;
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(lX, by - 14);
            ctx.lineTo(lX, wY);
            ctx.lineTo(rX, wY);
            ctx.lineTo(rX, by - 14);
            ctx.stroke();

            // Electrons forced from Anode (+) -> Generator -> Cathode (-)
            if (!exhaustedNow) {
              const pathLen = (by - 14 - wY) * 2 + (rX - lX);
              for (let e = 0; e < 6; e++) {
                const frac = (phaseRef.current + e / 6) % 1;
                const dist = frac * pathLen;
                let ex = lX;
                let ey = wY;
                const leg1 = by - 14 - wY;
                const leg2 = rX - lX;
                if (dist < leg1) {
                  ex = lX;
                  ey = by - 14 - dist;
                } else if (dist < leg1 + leg2) {
                  ex = lX + (dist - leg1);
                  ey = wY;
                } else {
                  ex = rX;
                  ey = wY + (dist - leg1 - leg2);
                }
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.font = 'bold 6.5px sans-serif';
                ctx.fillText('e⁻', ex - 3.5, ey + 2.2);
              }
            }

            // DC Generator Box
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(204, 18, 122, 52, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 9px sans-serif';
            ctx.fillText('GÉNÉRATEUR CC', 224, 34);
            ctx.fillStyle = '#f43f5e';
            ctx.font = 'bold 12px monospace';
            ctx.fillText('+', 212, 48);
            ctx.fillStyle = '#38bdf8';
            ctx.fillText('−', 312, 48);
            ctx.fillStyle = '#c084fc';
            ctx.font = 'bold 12px "Fira Code", monospace';
            ctx.fillText(`I = ${currentMa} mA`, 228, 56);

            ctx.fillStyle = '#f43f5e';
            ctx.font = 'bold 11px sans-serif';
            ctx.fillText('ANODE (+) : 2Br⁻ → Br₂ + 2e⁻', 64, by + bh + 18);
            ctx.fillStyle = '#34d399';
            ctx.fillText('CATHODE (−) : Cu²⁺ + 2e⁻ → Cu', 280, by + bh + 18);
          }
        }
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [mode, currentMa, I_amp, xMaxMol, maxDurationMin]);

  // Draw m(Cu) = f(t) Graph
  useEffect(() => {
    const canvas = graphRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);

    const originX = 48;
    const originY = h - 30;
    const plotW = w - originX - 18;
    const plotH = originY - 18;
    const maxMass = Math.max(0.2, xMaxMol * M_CU * 1.15);

    const toX = (m: number) => originX + (m / graphMaxMin) * plotW;
    const toY = (g: number) => originY - (g / maxMass) * plotH;

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = originY - (i / 4) * plotH;
      ctx.beginPath();
      ctx.moveTo(originX, y);
      ctx.lineTo(w - 18, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(originX, 14);
    ctx.lineTo(originX, originY);
    ctx.lineTo(w - 14, originY);
    ctx.stroke();

    // Theoretical linear ramp up to maxDurationMin
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(maxDurationMin), toY(xMaxMol * M_CU));
    ctx.lineTo(toX(graphMaxMin), toY(xMaxMol * M_CU));
    ctx.stroke();

    // Active traced line
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(clampedMin), toY(cuDepositedG));
    ctx.stroke();

    // Live dot
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(toX(clampedMin), toY(cuDepositedG), 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px "Fira Code", monospace';
    ctx.fillText('m(Cu) g', 6, 15);
    ctx.fillText('Δt (min)', w - 58, originY + 20);
    ctx.fillStyle = '#34d399';
    ctx.fillText(`Δt_max = ${maxDurationMin.toFixed(1)} min`, toX(Math.min(graphMaxMin * 0.65, maxDurationMin)), 24);
  }, [clampedMin, cuDepositedG, maxDurationMin, graphMaxMin, xMaxMol]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-amber-500/10 text-amber-400 rounded-lg">
              <BatteryCharging className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-bold text-white">Laboratoire Chimie : Piles Électrochimiques & Électrolyse</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Flux d'électrons e⁻, migration des ions dans le pont salin, polarité anode/cathode et capacité maximale Q_max
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMode('pile')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              mode === 'pile'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
            }`}
          >
            Pile Daniell (Spontanée)
          </button>
          <button
            onClick={() => setMode('electrolysis')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              mode === 'electrolysis'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
            }`}
          >
            Électrolyse (Forcée)
          </button>
        </div>
      </div>

      {/* Main Animated Apparatus + Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
          <canvas ref={canvasRef} width={530} height={290} className="w-full h-72 block" />
        </div>

        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex flex-col justify-between">
          <canvas ref={graphRef} width={360} height={190} className="w-full h-48 block" />
          <div className="p-3 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Charge Q = I·Δt</div>
              <div className="font-mono text-sky-400 font-bold">{qTransferred.toFixed(0)} C / {qMaxCoulomb.toFixed(0)} C</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Cuivre déposé</div>
              <div className="font-mono text-amber-400 font-bold">{cuDepositedG.toFixed(3)} g</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">[Cu²⁺] restante</div>
              <div className="font-mono text-emerald-400 font-bold">{cuConcNow.toFixed(3)} mol/L</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">{mode === 'pile' ? 'Limitant' : 'Δm(Zn) / Durée'}</div>
              <div className="font-mono text-rose-400 font-bold">
                {mode === 'pile' ? `${limitingReactant} (${znConsumedG.toFixed(2)} g Zn)` : `${clampedMin.toFixed(1)} min`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Playback Controls */}
      <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (isExhausted) handleReset();
              else setIsPlaying(!isPlaying);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              isPlaying
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : isExhausted ? 'Recharger / Rejouer' : 'Démarrer'}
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
                simSpeed === s ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-1 min-w-[200px] max-w-sm">
          <span className="text-[11px] font-mono text-slate-400 shrink-0">Δt = {clampedMin.toFixed(1)} min</span>
          <input
            type="range"
            min={0}
            max={maxDurationMin}
            step={0.5}
            value={clampedMin}
            onChange={(e) => {
              setIsPlaying(false);
              setElapsedMin(Number(e.target.value));
            }}
            className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>
      </div>

      {/* Parameter Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-400" /> Intensité I :
            </span>
            <span className="font-mono text-amber-400 font-bold">{currentMa} mA</span>
          </div>
          <input
            type="range"
            min={50}
            max={400}
            step={25}
            value={currentMa}
            onChange={(e) => setCurrentMa(Number(e.target.value))}
            className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">[Cu²⁺]₀ (V = 100 mL) :</span>
            <span className="font-mono text-sky-400 font-bold">{cuConc.toFixed(2)} mol/L</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={0.4}
            step={0.05}
            value={cuConc}
            onChange={(e) => setCuConc(Number(e.target.value))}
            className="w-full accent-sky-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Masse initiale Zn :</span>
            <span className="font-mono text-emerald-400 font-bold">{znMass.toFixed(2)} g</span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.5}
            step={0.1}
            value={znMass}
            disabled={mode === 'electrolysis'}
            onChange={(e) => setZnMass(Number(e.target.value))}
            className="w-full accent-emerald-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer disabled:opacity-40"
          />
        </div>
      </div>

      {/* Exam Reference */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span>Lois de Faraday & Capacité maximale :</span>
          </div>
          <MathView content="$$Q = I \cdot \Delta t = n(e^-) \cdot F \quad \text{avec } F = 96500\text{ C}\cdot\text{mol}^{-1}$$" />
          <MathView content="$$n(e^-) = 2 \cdot x \implies m(\text{Cu}) = \frac{I \cdot \Delta t}{2 F} \cdot M(\text{Cu})$$" />
        </div>

        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-rose-300">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Moyen mnémotechnique & Piège du National :</span>
          </div>
          <ul className="text-[11px] text-slate-300 space-y-1.5 leading-relaxed">
            <li>
              • <strong>Anode ↔ Oxydation</strong> (voyelles), <strong>Cathode ↔ Réduction</strong> (consonnes) — valable en pile ET en électrolyse !
            </li>
            <li>
              • <strong>Polarité inversée :</strong> dans une <em>pile</em>, l'Anode est <strong className="text-rose-400">(−)</strong> ; dans une <em>électrolyse</em>, l'Anode est reliée au pôle <strong className="text-rose-400">(+)</strong> du générateur.
            </li>
            <li>
              • <strong>Unités :</strong> convertis toujours <MathView content="$\Delta t$" className="inline" /> en <strong>secondes</strong> dans <MathView content="$Q = I\cdot\Delta t$" className="inline" />.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
