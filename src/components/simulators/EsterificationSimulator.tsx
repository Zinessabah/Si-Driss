import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Flame,
  FlaskConical,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { MathView } from '../MathView';

type OrganicReactionMode = 'esterification' | 'anhydride' | 'saponification';
type AlcoholClass = 'primary' | 'secondary' | 'tertiary';

interface Bubble {
  x: number;
  y: number;
  vy: number;
  r: number;
}

interface Drop {
  x: number;
  y: number;
  vy: number;
}

export const EsterificationSimulator: React.FC = () => {
  const [reactionMode, setReactionMode] = useState<OrganicReactionMode>('esterification');
  const [alcoholClass, setAlcoholClass] = useState<AlcoholClass>('primary');
  const [temperatureC, setTemperatureC] = useState<number>(85); // °C
  const [hasCatalyst, setHasCatalyst] = useState<boolean>(true); // H2SO4
  const [excessRatio, setExcessRatio] = useState<number>(1.0); // n_acide / n_alcool (1 à 5)
  const [useDeanStark, setUseDeanStark] = useState<boolean>(false);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [simSpeed, setSimSpeed] = useState<number>(1.0);
  const [simTimeMin, setSimTimeMin] = useState<number>(0);

  const apparatusCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const graphCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const simTimeRef = useRef<number>(simTimeMin);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const simSpeedRef = useRef<number>(simSpeed);
  const lastTimeRef = useRef<number>(0);
  const bubblesRef = useRef<Bubble[]>([]);
  const dropsRef = useRef<Drop[]>([]);
  const waterFlowPhaseRef = useRef<number>(0);

  simTimeRef.current = simTimeMin;
  isPlayingRef.current = isPlaying;
  simSpeedRef.current = simSpeed;

  const n0 = 1.0; // 1.0 mol de réactif limitant de référence
  const maxTimeMin = 120;

  // Constante d'équilibre K selon la classe de l'alcool
  const K_eq = useMemo(() => {
    if (alcoholClass === 'primary') return 4.0; // r = 2/3 = 66.7%
    if (alcoholClass === 'secondary') return 2.25; // r = 60%
    return 0.00277; // r ≈ 5%
  }, [alcoholClass]);

  // Rendement limite théorique r_eq (entre 0 et 1)
  const yieldEq = useMemo(() => {
    if (reactionMode === 'anhydride' || reactionMode === 'saponification') {
      return 1.0;
    }
    if (useDeanStark) {
      return 0.99;
    }
    // Résolution de (K - 1) x² - K(a + 1) x + K*a = 0 (pour n0 = 1)
    const a = excessRatio;
    const K = K_eq;
    if (Math.abs(K - 1) < 1e-6) {
      return a / (a + 1);
    }
    const A = K - 1;
    const B = -K * (a + 1);
    const C = K * a;
    const disc = Math.max(0, B * B - 4 * A * C);
    const x1 = (-B - Math.sqrt(disc)) / (2 * A);
    const x2 = (-B + Math.sqrt(disc)) / (2 * A);
    const valid = [x1, x2].find((r) => r >= 0 && r <= 1.0001);
    return valid !== undefined ? Math.min(1, valid) : 0.67;
  }, [reactionMode, useDeanStark, excessRatio, K_eq]);

  // Constante cinétique apparente (min^-1)
  const kApp = useMemo(() => {
    const tempFactor = Math.exp(0.045 * (temperatureC - 60)); // plus chaud = plus rapide
    const catFactor = reactionMode === 'esterification' && hasCatalyst ? 2.4 : 1.0;
    if (reactionMode === 'anhydride') {
      return 0.32 * tempFactor; // Très rapide (quasi instantanée)
    }
    if (reactionMode === 'saponification') {
      return 0.055 * tempFactor; // Lente mais totale
    }
    return 0.032 * tempFactor * catFactor;
  }, [reactionMode, temperatureC, hasCatalyst]);

  const calcNProduct = useCallback(
    (tMin: number) => yieldEq * n0 * (1 - Math.exp(-kApp * tMin)),
    [yieldEq, kApp]
  );

  // Référence équimolaire standard sans catalyseur à 60°C (alcool I°: r = 67%)
  const calcRefStandard = useCallback((tMin: number) => 0.667 * (1 - Math.exp(-0.032 * tMin)), []);

  const currentN = calcNProduct(simTimeMin);
  const currentYieldPct = (currentN / n0) * 100;

  const handleReset = useCallback(() => {
    setSimTimeMin(0);
    simTimeRef.current = 0;
    bubblesRef.current = [];
    dropsRef.current = [];
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    setSimTimeMin(0);
    simTimeRef.current = 0;
  }, [reactionMode, alcoholClass, useDeanStark]);

  // 60 FPS Apparatus Animation (Heating Mantle, Reflux Condenser, Water Flow, Dean-Stark)
  useEffect(() => {
    let frameId: number;

    const tick = (now: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      if (isPlayingRef.current && simTimeRef.current < maxTimeMin) {
        const nextT = Math.min(maxTimeMin, simTimeRef.current + dt * 10 * simSpeedRef.current);
        simTimeRef.current = nextT;
        setSimTimeMin(nextT);
        if (nextT >= maxTimeMin) {
          setIsPlaying(false);
        }
      }

      waterFlowPhaseRef.current = (waterFlowPhaseRef.current + dt * 0.9) % 1;

      const isBoiling = temperatureC >= 70;
      const boilIntensity = Math.max(0, (temperatureC - 65) / 45);

      // Update boiling bubbles inside flask
      const bubbles = bubblesRef.current;
      if (isBoiling && Math.random() < 0.45 * boilIntensity && bubbles.length < 35) {
        bubbles.push({
          x: 130 + (Math.random() - 0.5) * 34,
          y: 222,
          vy: -(28 + Math.random() * 30 * boilIntensity),
          r: 1.5 + Math.random() * 2.2,
        });
      }
      for (let i = bubbles.length - 1; i >= 0; i--) {
        bubbles[i].y += bubbles[i].vy * dt;
        if (bubbles[i].y < 186) bubbles.splice(i, 1);
      }

      // Update condensed droplets falling down condenser
      const drops = dropsRef.current;
      if (isBoiling && Math.random() < 0.14 * boilIntensity && drops.length < 10) {
        drops.push({
          x: 130 + (Math.random() - 0.5) * 6,
          y: 62 + Math.random() * 40,
          vy: 55,
        });
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        drops[i].y += drops[i].vy * dt;
        if (drops[i].y > 184) drops.splice(i, 1);
      }

      const canvas = apparatusCanvasRef.current;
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

          const cx = 130;
          const curYield = yieldEq * (1 - Math.exp(-kApp * simTimeRef.current));

          // 1. Heating Mantle (Chauffe-ballon)
          const heatGlow = Math.max(0, (temperatureC - 25) / 85);
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(cx - 52, 206, 104, 42, [8, 8, 14, 14]);
          ctx.fill();
          ctx.stroke();

          // Red-orange heating glow
          if (heatGlow > 0.08) {
            const rad = ctx.createRadialGradient(cx, 214, 8, cx, 214, 44);
            rad.addColorStop(0, `rgba(249, 115, 22, ${(0.55 * heatGlow).toFixed(2)})`);
            rad.addColorStop(1, 'rgba(249, 115, 22, 0)');
            ctx.fillStyle = rad;
            ctx.fillRect(cx - 46, 178, 92, 54);
          }
          ctx.fillStyle = '#f97316';
          ctx.font = 'bold 10px "Fira Code", monospace';
          ctx.fillText(`θ = ${temperatureC} °C`, cx - 26, 238);

          // 2. Round-Bottom Flask (Ballon)
          const flaskR = 38;
          const flaskY = 196;

          // Liquid inside flask (tint shifts slightly golden as ester forms)
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, flaskY, flaskR - 2, 0, Math.PI * 2);
          ctx.clip();
          const amberAlpha = 0.16 + curYield * 0.42;
          ctx.fillStyle = reactionMode === 'saponification'
            ? `rgba(234, 179, 8, ${amberAlpha.toFixed(2)})`
            : `rgba(245, 158, 11, ${amberAlpha.toFixed(2)})`;
          ctx.fillRect(cx - flaskR, flaskY - 12, flaskR * 2, flaskR + 14);

          // Boiling chips (pierres ponces)
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(cx - 8, flaskY + 26, 5, 4);
          ctx.fillRect(cx + 4, flaskY + 27, 6, 4);

          // Rising bubbles
          for (const b of bubbles) {
            ctx.strokeStyle = 'rgba(255,255,255,0.75)';
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();

          // Flask glass outline + neck
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, flaskY, flaskR, -Math.PI / 2 + 0.25, Math.PI * 1.5 - 0.25);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - 9, flaskY - flaskR + 1);
          ctx.lineTo(cx - 9, 134);
          ctx.moveTo(cx + 9, flaskY - flaskR + 1);
          ctx.lineTo(cx + 9, 134);
          ctx.stroke();

          // 3. Reflux Condenser (Réfrigérant à boules)
          const showDeanTube = reactionMode === 'esterification' && useDeanStark;
          const condX = showDeanTube ? cx + 68 : cx;

          if (showDeanTube) {
            // Side arm from flask neck to Dean-Stark collector
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, 136);
            ctx.lineTo(cx, 118);
            ctx.lineTo(condX, 118);
            ctx.lineTo(condX, 134);
            ctx.stroke();

            // Graduated water trap below condenser
            ctx.strokeRect(condX - 10, 134, 20, 74);
            const waterH = Math.min(62, curYield * 60);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
            ctx.fillRect(condX - 8, 206 - waterH, 16, waterH);
            ctx.fillStyle = '#38bdf8';
            ctx.font = 'bold 9px sans-serif';
            ctx.fillText('H₂O piégée', condX - 24, 222);
          }

          // Condenser outer cooling jacket
          const condTop = 30;
          const condH = 92;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(condX - 16, condTop, 32, condH, 6);
          ctx.fill();
          ctx.stroke();

          // Inner bulbs (boules)
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.5;
          for (let b = 0; b < 3; b++) {
            ctx.beginPath();
            ctx.arc(condX, condTop + 20 + b * 26, 8, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Cooling water inlet (bottom) & outlet (top)
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          // Entrée eau froide (bas)
          ctx.beginPath();
          ctx.moveTo(condX - 38, condTop + condH - 14);
          ctx.lineTo(condX - 16, condTop + condH - 14);
          ctx.stroke();
          // Sortie eau tiède (haut)
          ctx.beginPath();
          ctx.moveTo(condX - 16, condTop + 14);
          ctx.lineTo(condX - 38, condTop + 14);
          ctx.stroke();

          // Animated water flow dots inside jacket
          for (let wDot = 0; wDot < 3; wDot++) {
            const p = (waterFlowPhaseRef.current + wDot / 3) % 1;
            const wy = condTop + condH - 10 - p * (condH - 20);
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(condX - 11, wy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = '#7dd3fc';
          ctx.font = '9px sans-serif';
          ctx.fillText('Eau →', condX - 68, condTop + condH - 11);
          ctx.fillText('← Sortie', condX - 72, condTop + 17);

          // Condensed falling drops
          if (!showDeanTube) {
            for (const d of drops) {
              ctx.fillStyle = '#fbbf24';
              ctx.beginPath();
              ctx.arc(d.x, d.y, 2.3, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Labels & badges
          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 10px sans-serif';
          ctx.fillText(showDeanTube ? 'Dean-Stark' : 'Chauffage à reflux', 14, 24);
          if (hasCatalyst && reactionMode === 'esterification') {
            ctx.fillStyle = '#fbbf24';
            ctx.fillText('+ H₂SO₄ (catalyseur)', 14, 40);
          }
        }
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [temperatureC, hasCatalyst, reactionMode, useDeanStark, yieldEq, kApp]);

  // Draw n_ester(t) Graph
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

    const toX = (t: number) => originX + (t / maxTimeMin) * plotW;
    const toY = (n: number) => originY - (n / 1.15) * plotH;

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let t = 0; t <= maxTimeMin; t += 20) {
      ctx.beginPath();
      ctx.moveTo(toX(t), 20);
      ctx.lineTo(toX(t), originY);
      ctx.stroke();
    }
    [0.25, 0.5, 0.67, 1.0].forEach((r) => {
      const y = toY(r);
      ctx.beginPath();
      ctx.moveTo(originX, y);
      ctx.lineTo(w - 20, y);
      ctx.stroke();
    });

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
    [0, 50, 67, 100].forEach((pct) => {
      ctx.fillText(`${pct}%`, 10, toY(pct / 100) + 3);
    });
    [0, 30, 60, 90, 120].forEach((t) => {
      ctx.fillText(`${t}`, toX(t) - 8, originY + 14);
    });
    ctx.fillText('t (min)', w - 52, originY + 25);

    // Reference standard equimolar curve (dashed amber)
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * maxTimeMin;
      const n = calcRefStandard(t);
      if (i === 0) ctx.moveTo(toX(t), toY(n));
      else ctx.lineTo(toX(t), toY(n));
    }
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.8)';
    ctx.font = '9.5px sans-serif';
    ctx.fillText('Réf : Alcool I° équimolaire (67%)', originX + 10, 26);

    // Yield asymptote
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
    ctx.beginPath();
    ctx.moveTo(originX, toY(yieldEq));
    ctx.lineTo(w - 20, toY(yieldEq));
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#34d399';
    ctx.font = '10px "Fira Code", monospace';
    ctx.fillText(`r_max = ${(yieldEq * 100).toFixed(0)}%`, w - 88, toY(yieldEq) - 5);

    // Full preview
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * maxTimeMin;
      const n = calcNProduct(t);
      if (i === 0) ctx.moveTo(toX(t), toY(n));
      else ctx.lineTo(toX(t), toY(n));
    }
    ctx.stroke();

    // Active traced curve
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i <= 150; i++) {
      const t = (i / 150) * simTimeMin;
      const n = calcNProduct(t);
      if (i === 0) ctx.moveTo(toX(t), toY(n));
      else ctx.lineTo(toX(t), toY(n));
    }
    ctx.stroke();

    // Live point
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(toX(simTimeMin), toY(currentN), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }, [simTimeMin, currentN, yieldEq, calcNProduct, calcRefStandard]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-pink-500/10 text-pink-400 rounded-lg">
              <FlaskConical className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-bold text-white">Laboratoire Chimie Organique : Estérification & Saponification</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Chauffage à reflux animé, montage Dean-Stark, classe d'alcool et distinction vitesse vs rendement
          </p>
        </div>
      </div>

      {/* Reaction Mode Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {[
          {
            id: 'esterification' as const,
            title: 'Estérification directe',
            sub: 'Acide + Alcool ⇌ Ester + H₂O (Lente, Limitée)',
          },
          {
            id: 'anhydride' as const,
            title: 'Anhydride d’acide',
            sub: 'Anhydride + Alcool → Ester + Acide (Rapide, 100%)',
          },
          {
            id: 'saponification' as const,
            title: 'Saponification',
            sub: 'Ester + HO⁻ → Carboxylate + Alcool (Lente, 100%)',
          },
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => setReactionMode(m.id)}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              reactionMode === m.id
                ? 'bg-pink-950/60 border-pink-500/50 ring-1 ring-pink-500'
                : 'bg-slate-950 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="text-xs font-bold text-white">{m.title}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">{m.sub}</div>
          </button>
        ))}
      </div>

      {/* Apparatus + Yield Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex flex-col">
          <canvas ref={apparatusCanvasRef} width={300} height={260} className="w-full h-64 block" />
          <div className="px-3 py-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>t = <strong className="font-mono text-white">{simTimeMin.toFixed(0)} min</strong></span>
            <span>Rendement actuel : <strong className="font-mono text-pink-400">{currentYieldPct.toFixed(1)}%</strong></span>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
          <canvas ref={graphCanvasRef} width={520} height={260} className="w-full h-64 block" />
        </div>
      </div>

      {/* Playback Bar */}
      <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (simTimeMin >= maxTimeMin) handleReset();
              else setIsPlaying(!isPlaying);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              isPlaying
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : simTimeMin >= maxTimeMin ? 'Rejouer' : 'Chauffer'}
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
                simSpeed === s ? 'bg-pink-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Alcohol class pills when in esterification */}
        {reactionMode === 'esterification' && (
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-slate-400 mr-1">Alcool :</span>
            {[
              { id: 'primary' as const, label: 'I° (67%)' },
              { id: 'secondary' as const, label: 'II° (60%)' },
              { id: 'tertiary' as const, label: 'III° (5%)' },
            ].map((cls) => (
              <button
                key={cls.id}
                onClick={() => setAlcoholClass(cls.id)}
                className={`px-2.5 py-1 rounded-full font-semibold transition cursor-pointer ${
                  alcoholClass === cls.id
                    ? 'bg-pink-500/25 text-pink-300 border border-pink-500/50'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {cls.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Kinetic vs Yield Control Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-orange-400" /> Température (Cinétique) :
            </span>
            <span className="font-mono text-orange-400 font-bold">{temperatureC} °C</span>
          </div>
          <input
            type="range"
            min={25}
            max={110}
            step={5}
            value={temperatureC}
            onChange={(e) => setTemperatureC(Number(e.target.value))}
            className="w-full accent-orange-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Excès acide (Rendement) :</span>
            <span className="font-mono text-emerald-400 font-bold">{excessRatio.toFixed(1)} : 1</span>
          </div>
          <input
            type="range"
            min={1}
            max={5}
            step={0.5}
            value={excessRatio}
            disabled={reactionMode !== 'esterification' || useDeanStark}
            onChange={(e) => setExcessRatio(Number(e.target.value))}
            className="w-full accent-emerald-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer disabled:opacity-40"
          />
        </div>

        <div className="flex items-center justify-between bg-slate-900 px-3 py-2 rounded-xl border border-slate-800">
          <div>
            <div className="text-xs font-semibold text-slate-200">Catalyseur H₂SO₄</div>
            <div className="text-[10px] text-slate-400">Accélère sans changer r</div>
          </div>
          <button
            disabled={reactionMode !== 'esterification'}
            onClick={() => setHasCatalyst(!hasCatalyst)}
            className={`px-2.5 py-1 rounded-full text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
              hasCatalyst && reactionMode === 'esterification'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {hasCatalyst ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="flex items-center justify-between bg-slate-900 px-3 py-2 rounded-xl border border-slate-800">
          <div>
            <div className="text-xs font-semibold text-slate-200">Dean-Stark</div>
            <div className="text-[10px] text-slate-400">Élimine l’eau → r ≈ 100%</div>
          </div>
          <button
            disabled={reactionMode !== 'esterification'}
            onClick={() => setUseDeanStark(!useDeanStark)}
            className={`px-2.5 py-1 rounded-full text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
              useDeanStark && reactionMode === 'esterification'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {useDeanStark ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Exam Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-pink-300">
            <BookOpen className="w-4 h-4 text-pink-400" />
            <span>Équation & Constante d'équilibre :</span>
          </div>
          {reactionMode === 'esterification' && (
            <>
              <MathView content="$$R\text{-COOH} + R'\text{-OH} \rightleftharpoons R\text{-COO-}R' + H_2O$$" />
              <MathView content="$$K = \frac{[\text{ester}]_{eq} [H_2O]_{eq}}{[\text{acide}]_{eq} [\text{alcool}]_{eq}} \quad \text{et} \quad r = \frac{n_{\text{exp}}(\text{ester})}{n_{\text{th}}(\text{ester})}$$" />
            </>
          )}
          {reactionMode === 'anhydride' && (
            <MathView content="$$(R\text{-CO})_2O + R'\text{-OH} \longrightarrow R\text{-COO-}R' + R\text{-COOH} \quad (r = 100\%)$$" />
          )}
          {reactionMode === 'saponification' && (
            <MathView content="$$R\text{-COO-}R' + HO^- \longrightarrow R\text{-COO}^- + R'\text{-OH} \quad (\text{Lente \& Totale})$$" />
          )}
        </div>

        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Piège n°1 de Chimie Organique au Bac :</span>
          </div>
          <ul className="text-[11px] text-slate-300 space-y-1.5 leading-relaxed">
            <li>
              • <strong>L'eau figure dans K :</strong> en estérification, <MathView content="$H_2O$" className="inline" /> n'est pas le solvant — elle doit impérativement apparaître dans le quotient de réaction !
            </li>
            <li>
              • <strong>Chauffage à reflux & Catalyseur</strong> augmentent uniquement la <strong>vitesse</strong> (atteinte plus rapide de l'équilibre), jamais le rendement !
            </li>
            <li>
              • <strong>Chauffage à reflux :</strong> évite les pertes de matière par vaporisation ; l'eau froide entre toujours par le <strong>bas</strong> du réfrigérant.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
