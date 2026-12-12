import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  FlaskConical,
  CheckCircle2,
  XCircle,
  Info,
  Sparkles,
  BookOpen,
  Play,
  Pause,
  RotateCcw,
  Droplets,
} from 'lucide-react';
import { MathView } from '../MathView';

interface Indicator {
  name: string;
  pKa: number;
  minPh: number;
  maxPh: number;
  acidRgb: [number, number, number, number];
  baseRgb: [number, number, number, number];
  midRgb?: [number, number, number, number];
  acidLabel: string;
  baseLabel: string;
}

const INDICATORS: Indicator[] = [
  {
    name: 'Hélianthine (Méthylorange)',
    pKa: 3.7,
    minPh: 3.1,
    maxPh: 4.4,
    acidRgb: [239, 68, 68, 0.72],
    baseRgb: [245, 158, 11, 0.72],
    acidLabel: 'Rouge',
    baseLabel: 'Jaune-orangé',
  },
  {
    name: 'Rouge de Méthyle',
    pKa: 5.1,
    minPh: 4.2,
    maxPh: 6.2,
    acidRgb: [244, 63, 94, 0.72],
    baseRgb: [234, 179, 8, 0.72],
    acidLabel: 'Rouge',
    baseLabel: 'Jaune',
  },
  {
    name: 'Bleu de Bromothymol (BBT)',
    pKa: 7.0,
    minPh: 6.0,
    maxPh: 7.6,
    acidRgb: [234, 179, 8, 0.75],
    midRgb: [16, 185, 129, 0.75],
    baseRgb: [59, 130, 246, 0.78],
    acidLabel: 'Jaune',
    baseLabel: 'Bleu',
  },
  {
    name: 'Phénolphtaléine',
    pKa: 9.1,
    minPh: 8.2,
    maxPh: 10.0,
    acidRgb: [203, 213, 225, 0.22],
    baseRgb: [236, 72, 153, 0.80],
    acidLabel: 'Incolore',
    baseLabel: 'Rose violacé',
  },
];

/** Exact charge-balance pH solver for weak acid (Ca, Va, pKa) + strong base (Cb, Vb) at 25°C. */
function computeExactPh(vb: number, va: number, ca: number, cb: number, pKa: number): number {
  const Ka = Math.pow(10, -pKa);
  const Ke = 1e-14;
  const vt = va + Math.max(0, vb);
  const cNa = (cb * Math.max(0, vb)) / vt;
  const cAcid = (ca * va) / vt;

  let low = 0.0;
  let high = 14.0;
  for (let i = 0; i < 26; i++) {
    const mid = 0.5 * (low + high);
    const h = Math.pow(10, -mid);
    const val = h + cNa - Ke / h - (cAcid * Ka) / (h + Ka);
    if (val > 0) low = mid;
    else high = mid;
  }
  return 0.5 * (low + high);
}

function interpolateSolutionColor(ph: number, ind: Indicator): string {
  const t = Math.min(1, Math.max(0, (ph - ind.minPh) / (ind.maxPh - ind.minPh)));
  let c1 = ind.acidRgb;
  let c2 = ind.baseRgb;
  let localT = t;

  if (ind.midRgb) {
    if (t < 0.5) {
      c1 = ind.acidRgb;
      c2 = ind.midRgb;
      localT = t * 2;
    } else {
      c1 = ind.midRgb;
      c2 = ind.baseRgb;
      localT = (t - 0.5) * 2;
    }
  }

  const r = Math.round(c1[0] + (c2[0] - c1[0]) * localT);
  const g = Math.round(c1[1] + (c2[1] - c1[1]) * localT);
  const b = Math.round(c1[2] + (c2[2] - c1[2]) * localT);
  const a = c1[3] + (c2[3] - c1[3]) * localT;
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
}

export const TitrationSimulator: React.FC = () => {
  const [Va] = useState<number>(20.0); // mL
  const [Ca, setCa] = useState<number>(0.075); // mol/L
  const [Cb, setCb] = useState<number>(0.1); // mol/L
  const [pKa, setPKa] = useState<number>(4.8); // Acide éthanoïque
  const [selectedIndicator, setSelectedIndicator] = useState<string>('Phénolphtaléine');

  // Animation & apparatus state
  const [vb, setVb] = useState<number>(0);
  const [isPouring, setIsPouring] = useState<boolean>(true);
  const [simSpeed, setSimSpeed] = useState<number>(1.0);
  const [stirrerSpeed, setStirrerSpeed] = useState<number>(1.2); // 0 à 2
  const [showTangents, setShowTangents] = useState<boolean>(true);
  const [showDerivative, setShowDerivative] = useState<boolean>(true);

  const benchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const graphCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Refs for smooth 60 FPS loop
  const vbRef = useRef<number>(vb);
  const isPouringRef = useRef<boolean>(isPouring);
  const simSpeedRef = useRef<number>(simSpeed);
  const stirrerSpeedRef = useRef<number>(stirrerSpeed);
  const dropPhaseRef = useRef<number>(0);
  const rippleAlphaRef = useRef<number>(0);
  const localPlumeAlphaRef = useRef<number>(0);
  const stirAngleRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  vbRef.current = vb;
  isPouringRef.current = isPouring;
  simSpeedRef.current = simSpeed;
  stirrerSpeedRef.current = stirrerSpeed;

  const maxVb = 30.0;

  // Derived equivalence metrics
  const VbE = (Ca * Va) / Cb;
  const pHe = useMemo(() => computeExactPh(VbE, Va, Ca, Cb, pKa), [VbE, Va, Ca, Cb, pKa]);
  const VbHalf = VbE / 2;
  const currentPh = useMemo(() => computeExactPh(vb, Va, Ca, Cb, pKa), [vb, Va, Ca, Cb, pKa]);

  const ind = INDICATORS.find((i) => i.name === selectedIndicator) || INDICATORS[3];
  const isIndicatorValid = pHe >= ind.minPh && pHe <= ind.maxPh;

  const handleReset = useCallback(() => {
    setVb(0);
    vbRef.current = 0;
    dropPhaseRef.current = 0;
    rippleAlphaRef.current = 0;
    localPlumeAlphaRef.current = 0;
    setIsPouring(true);
  }, []);

  const handleAddDrop = useCallback(() => {
    setIsPouring(false);
    setVb((prev) => {
      const next = Math.min(maxVb, Number((prev + 0.1).toFixed(2)));
      rippleAlphaRef.current = 1.0;
      localPlumeAlphaRef.current = 1.0;
      dropPhaseRef.current = 0.2;
      return next;
    });
  }, []);

  const handleBenchClick = useCallback(() => {
    if (vbRef.current >= maxVb) {
      handleReset();
    } else {
      setIsPouring((prev) => !prev);
    }
  }, [handleReset]);

  // Precompute curve & derivative points
  const curveSamples = useMemo(() => {
    const pts: { v: number; ph: number; dph: number }[] = [];
    const n = 300;
    const dv = maxVb / n;
    for (let i = 0; i <= n; i++) {
      const v = i * dv;
      const ph = computeExactPh(v, Va, Ca, Cb, pKa);
      pts.push({ v, ph, dph: 0 });
    }
    for (let i = 1; i < n; i++) {
      pts[i].dph = (pts[i + 1].ph - pts[i - 1].ph) / (2 * dv);
    }
    pts[0].dph = pts[1].dph;
    pts[n].dph = pts[n - 1].dph;
    return pts;
  }, [Va, Ca, Cb, pKa]);

  // 60 FPS Laboratory Bench Animation Loop (Burette, Stopcock, Droplets, Beaker, Magnetic Stirrer, pH-meter)
  useEffect(() => {
    let frameId: number;

    const tick = (now: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      // Magnetic stir bar rotation & local plume dissipation
      stirAngleRef.current = (stirAngleRef.current + dt * (8.5 * stirrerSpeedRef.current)) % (Math.PI * 2);
      rippleAlphaRef.current = Math.max(0, rippleAlphaRef.current - dt * 2.1);
      const plumeDecay = 0.8 + stirrerSpeedRef.current * 1.4;
      localPlumeAlphaRef.current = Math.max(0, localPlumeAlphaRef.current - dt * plumeDecay);

      // Burette flow
      if (isPouringRef.current && vbRef.current < maxVb) {
        const distToEq = Math.abs(vbRef.current - VbE);
        const rateFactor = distToEq < 2.0 ? 0.35 : 1.0; // Goutte à goutte près de l'équivalence
        const dVb = dt * 1.85 * simSpeedRef.current * rateFactor;
        const nextVb = Math.min(maxVb, vbRef.current + dVb);

        dropPhaseRef.current += dt * (distToEq < 2.0 ? 2.4 : 4.2) * simSpeedRef.current;
        if (dropPhaseRef.current >= 1) {
          dropPhaseRef.current -= 1;
          rippleAlphaRef.current = 0.95;
          localPlumeAlphaRef.current = 0.9;
        }

        vbRef.current = nextVb;
        setVb(Number(nextVb.toFixed(2)));
        if (nextVb >= maxVb) setIsPouring(false);
      } else if (dropPhaseRef.current > 0 && dropPhaseRef.current < 1) {
        dropPhaseRef.current += dt * 3.5;
        if (dropPhaseRef.current >= 1) {
          dropPhaseRef.current = 0;
          rippleAlphaRef.current = 0.95;
          localPlumeAlphaRef.current = 0.9;
        }
      }

      // Draw High-Detail Bench
      const bench = benchCanvasRef.current;
      if (bench) {
        const ctx = bench.getContext('2d');
        if (ctx) {
          const w = bench.width;
          const h = bench.height;
          ctx.clearRect(0, 0, w, h);

          // Bench background
          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, '#090d16');
          bg.addColorStop(1, '#0f172a');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          // Lab table surface
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(0, h - 18, w, 18);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, h - 18);
          ctx.lineTo(w, h - 18);
          ctx.stroke();

          const currVb = vbRef.current;
          const currPh = computeExactPh(currVb, Va, Ca, Cb, pKa);
          const solColor = interpolateSolutionColor(currPh, ind);

          // 1. Retort Stand (Potence & Noix de serrage)
          ctx.fillStyle = '#475569';
          ctx.fillRect(28, 12, 7, h - 30);
          ctx.fillStyle = '#334155';
          ctx.fillRect(14, h - 24, 210, 7);
          // Burette clamp
          ctx.fillStyle = '#64748b';
          ctx.fillRect(35, 58, 76, 5);
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(31.5, 60.5, 5, 0, Math.PI * 2);
          ctx.fill();

          // 2. Magnetic Stirrer (Agitateur magnétique)
          const stirX = 64;
          const stirY = h - 54;
          const stirW = 152;
          const stirH = 34;
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(stirX, stirY, stirW, stirH, 6);
          ctx.fill();
          ctx.stroke();

          // Stirrer top white ceramic plate
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(stirX + 18, stirY - 3, stirW - 36, 3);

          // Stirrer LED + speed dial
          ctx.fillStyle = stirrerSpeedRef.current > 0.05 ? '#22c55e' : '#64748b';
          ctx.beginPath();
          ctx.arc(stirX + 18, stirY + 17, 3.5, 0, Math.PI * 2);
          ctx.fill();

          // Rotary knob
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(stirX + stirW - 22, stirY + 17, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          const knobAng = -2.2 + (stirrerSpeedRef.current / 2) * 4.4;
          ctx.beginPath();
          ctx.moveTo(stirX + stirW - 22, stirY + 17);
          ctx.lineTo(
            stirX + stirW - 22 + Math.cos(knobAng) * 6,
            stirY + 17 + Math.sin(knobAng) * 6
          );
          ctx.stroke();

          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 9px sans-serif';
          ctx.fillText('AGITATEUR', stirX + 30, stirY + 20);

          // 3. Graduated Beaker (Bécher)
          const bx = 86;
          const by = stirY - 102;
          const bw = 108;
          const bh = 99;
          const liqRatio = 0.38 + (currVb / maxVb) * 0.42;
          const liqH = bh * liqRatio;
          const liqY = by + bh - liqH;

          // Liquid body
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(bx + 2, liqY, bw - 4, liqH - 2, [2, 2, 8, 8]);
          ctx.clip();

          ctx.fillStyle = solColor;
          ctx.fillRect(bx, liqY, bw, liqH);

          // Ephemeral color plume when base droplet hits acid before mixing
          if (localPlumeAlphaRef.current > 0.05 && currPh < ind.maxPh) {
            const [br, bgC, bb] = ind.baseRgb;
            const plumeGrad = ctx.createRadialGradient(
              bx + bw / 2,
              liqY + 12,
              2,
              bx + bw / 2,
              liqY + 18,
              24
            );
            plumeGrad.addColorStop(
              0,
              `rgba(${br}, ${bgC}, ${bb}, ${(localPlumeAlphaRef.current * 0.65).toFixed(2)})`
            );
            plumeGrad.addColorStop(1, `rgba(${br}, ${bgC}, ${bb}, 0)`);
            ctx.fillStyle = plumeGrad;
            ctx.fillRect(bx + 12, liqY, bw - 24, 44);
          }

          // Vortex dip at surface when stirring
          const vortexDepth = stirrerSpeedRef.current * 4.5;
          if (vortexDepth > 0.4) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(bx + 6, liqY);
            ctx.quadraticCurveTo(bx + bw / 2, liqY + vortexDepth * 2, bx + bw - 6, liqY);
            ctx.stroke();
          }
          ctx.restore();

          // Liquid meniscus & surface ripple
          ctx.strokeStyle = 'rgba(255,255,255,0.38)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(bx + bw / 2, liqY, bw / 2 - 3, 3.2, 0, 0, Math.PI * 2);
          ctx.stroke();

          if (rippleAlphaRef.current > 0.05) {
            const rad = (1 - rippleAlphaRef.current) * 28 + 4;
            ctx.strokeStyle = `rgba(255,255,255,${(rippleAlphaRef.current * 0.72).toFixed(2)})`;
            ctx.beginPath();
            ctx.ellipse(bx + bw / 2, liqY, rad, rad * 0.28, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Magnetic stir bar (barreau aimanté) rotating at bottom
          const barHalf = 14 * Math.abs(Math.cos(stirAngleRef.current)) + 3.5;
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.roundRect(bx + bw / 2 - barHalf, by + bh - 10, barHalf * 2, 5.5, 2.5);
          ctx.fill();

          // Beaker graduations
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
          ctx.lineWidth = 1;
          [0.3, 0.55, 0.8].forEach((frac) => {
            const gy = by + bh * (1 - frac);
            ctx.beginPath();
            ctx.moveTo(bx + 4, gy);
            ctx.lineTo(bx + 14, gy);
            ctx.stroke();
          });

          // Beaker glass walls
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(bx - 5, by);
          ctx.lineTo(bx, by + 6);
          ctx.lineTo(bx, by + bh - 8);
          ctx.quadraticCurveTo(bx, by + bh, bx + 8, by + bh);
          ctx.lineTo(bx + bw - 8, by + bh);
          ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw, by + bh - 8);
          ctx.lineTo(bx + bw, by);
          ctx.stroke();

          // 4. pH Electrode + Digital pH-meter
          const probeX = bx + bw - 18;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(probeX, by + bh - 16);
          ctx.lineTo(probeX, by - 26);
          ctx.quadraticCurveTo(probeX, by - 46, probeX + 44, by - 46);
          ctx.lineTo(256, by - 46);
          ctx.lineTo(256, by - 16);
          ctx.stroke();

          // Electrode body & sensing bulb
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(probeX - 3.5, by + bh - 44, 7, 26);
          ctx.fillStyle = '#7dd3fc';
          ctx.beginPath();
          ctx.arc(probeX, by + bh - 16, 4, 0, Math.PI * 2);
          ctx.fill();

          // Digital pH-Meter Instrument Box
          const meterX = 212;
          const meterY = 124;
          const isAtEq = Math.abs(currVb - VbE) <= 0.2;
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = isAtEq ? '#34d399' : '#38bdf8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(meterX, meterY, 96, 76, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#94a3b8';
          ctx.font = 'bold 9px sans-serif';
          ctx.fillText('pH-MÈTRE', meterX + 10, meterY + 16);

          // LCD screen
          ctx.fillStyle = '#090d16';
          ctx.fillRect(meterX + 8, meterY + 22, 80, 32);
          ctx.fillStyle = isAtEq ? '#34d399' : '#38bdf8';
          ctx.font = 'bold 18px "Fira Code", monospace';
          ctx.fillText(currPh.toFixed(2), meterX + 16, meterY + 45);

          ctx.fillStyle = isAtEq ? '#34d399' : '#cbd5e1';
          ctx.font = 'bold 8.5px monospace';
          ctx.fillText(
            isAtEq ? 'ÉQUIVALENCE !' : currVb > VbE ? 'Milieu basique' : '25.0 °C • OK',
            meterX + 12,
            meterY + 67
          );

          // 5. Graduated Burette (0 to 30 mL)
          const burX = bx + bw / 2 - 10;
          const burW = 20;
          const burTop = 14;
          const burH = 114;
          const fillFrac = 1 - currVb / maxVb;
          const usableH = burH - 12;
          const bLiqH = Math.max(0, usableH * fillFrac);
          const meniscusY = burTop + (usableH - bLiqH);

          // Base solution inside burette
          ctx.fillStyle = 'rgba(186, 230, 253, 0.36)';
          ctx.fillRect(burX + 2, meniscusY, burW - 4, bLiqH + 10);

          // Meniscus highlight
          if (bLiqH > 2) {
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(burX + 2, meniscusY);
            ctx.quadraticCurveTo(burX + burW / 2, meniscusY + 2.5, burX + burW - 2, meniscusY);
            ctx.stroke();
          }

          // Burette glass tube
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.8;
          ctx.strokeRect(burX, burTop, burW, burH);

          // Fine graduations (0, 10, 20, 30 mL)
          ctx.strokeStyle = '#94a3b8';
          ctx.fillStyle = '#94a3b8';
          ctx.font = '8px "Fira Code", monospace';
          for (let ml = 0; ml <= 30; ml += 5) {
            const gy = burTop + (ml / 30) * usableH;
            const isMajor = ml % 10 === 0;
            ctx.lineWidth = isMajor ? 1.2 : 0.8;
            ctx.beginPath();
            ctx.moveTo(burX + burW - (isMajor ? 7 : 4), gy);
            ctx.lineTo(burX + burW, gy);
            ctx.stroke();
            if (isMajor) {
              ctx.fillText(`${ml}`, burX + burW + 4, gy + 3);
            }
          }

          // Burette nozzle & Stopcock (Robinet cliquable)
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(burX + 5, burTop + burH);
          ctx.lineTo(burX + 7.5, burTop + burH + 20);
          ctx.lineTo(burX + burW - 7.5, burTop + burH + 20);
          ctx.lineTo(burX + burW - 5, burTop + burH);
          ctx.stroke();

          const isOpen = isPouringRef.current && currVb < maxVb;
          ctx.save();
          ctx.translate(burX + burW / 2, burTop + burH + 8);
          ctx.rotate(isOpen ? Math.PI / 2 : 0);
          ctx.fillStyle = isOpen ? '#34d399' : '#f43f5e';
          ctx.beginPath();
          ctx.roundRect(-11, -3, 22, 6, 3);
          ctx.fill();
          ctx.restore();

          // Stopcock label
          ctx.fillStyle = isOpen ? '#34d399' : '#fb7185';
          ctx.font = 'bold 8.5px sans-serif';
          ctx.fillText(isOpen ? 'Robinet ouvert' : 'Robinet fermé', burX + 26, burTop + burH + 11);

          // Falling droplet
          if (dropPhaseRef.current > 0) {
            const startY = burTop + burH + 21;
            const endY = liqY;
            const dropY = startY + dropPhaseRef.current * (endY - startY);
            ctx.fillStyle = '#bae6fd';
            ctx.beginPath();
            ctx.arc(burX + burW / 2, dropY, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(burX + burW / 2 - 2.6, dropY - 1);
            ctx.lineTo(burX + burW / 2, dropY - 7.5);
            ctx.lineTo(burX + burW / 2 + 2.6, dropY - 1);
            ctx.fill();
          }

          // Readouts & apparatus labels
          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 11px "Fira Code", monospace';
          ctx.fillText(`Vb = ${currVb.toFixed(1)} mL`, 182, 34);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '9px sans-serif';
          ctx.fillText('Burette : Na⁺ + HO⁻', 182, 48);
          ctx.fillText(`Bécher : AH (${Va} mL)`, bx + 10, by + bh + 50);
        }
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [Va, Ca, Cb, pKa, VbE, ind]);

  // Draw pH = f(Vb) Graph Canvas
  useEffect(() => {
    const canvas = graphCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, width, height);

    const originX = 46;
    const originY = height - 32;
    const plotW = width - originX - 20;
    const plotH = originY - 18;
    const maxPh = 14;

    const toX = (v: number) => originX + (v / maxVb) * plotW;
    const toY = (p: number) => originY - (p / maxPh) * plotH;

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let v = 0; v <= maxVb; v += 5) {
      const gx = toX(v);
      ctx.beginPath();
      ctx.moveTo(gx, 18);
      ctx.lineTo(gx, originY);
      ctx.stroke();
    }
    for (let p = 0; p <= 14; p += 2) {
      const gy = toY(p);
      ctx.beginPath();
      ctx.moveTo(originX, gy);
      ctx.lineTo(width - 20, gy);
      ctx.stroke();
    }

    // Indicator virage zone overlay
    const yTop = toY(ind.maxPh);
    const yBottom = toY(ind.minPh);
    ctx.fillStyle = isIndicatorValid ? 'rgba(52, 211, 153, 0.14)' : 'rgba(244, 63, 94, 0.14)';
    ctx.fillRect(originX, yTop, plotW, yBottom - yTop);
    ctx.fillStyle = isIndicatorValid ? '#34d399' : '#fb7185';
    ctx.font = '10px "Fira Code", monospace';
    ctx.fillText(`Virage [${ind.minPh}–${ind.maxPh}]`, width - 148, Math.max(28, yTop + 12));

    // Axes
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(originX, 14);
    ctx.lineTo(originX, originY);
    ctx.lineTo(width - 14, originY);
    ctx.stroke();

    // Ticks
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px "Fira Code", monospace';
    [0, 2, 4, 7, 10, 14].forEach((p) => {
      ctx.fillText(`${p}`, originX - 24, toY(p) + 3);
    });
    [0, 5, 10, 15, 20, 25, 30].forEach((v) => {
      ctx.fillText(`${v}`, toX(v) - 6, originY + 14);
    });

    // Faint theoretical curve preview
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    curveSamples.forEach((pt, idx) => {
      const x = toX(pt.v);
      const y = toY(pt.ph);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Derivative curve dpH/dVb if enabled
    if (showDerivative) {
      const maxDeriv = Math.max(1, ...curveSamples.map((p) => p.dph));
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      let started = false;
      for (const pt of curveSamples) {
        if (pt.v > vb) break;
        const x = toX(pt.v);
        const y = originY - (pt.dph / maxDeriv) * (plotH * 0.72);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }

    // Active traced pH curve up to vb
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    let started = false;
    for (const pt of curveSamples) {
      if (pt.v > vb) break;
      const x = toX(pt.v);
      const y = toY(pt.ph);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.lineTo(toX(vb), toY(currentPh));
    ctx.stroke();

    // Tangents & Equivalence markers
    if (showTangents) {
      const xE = toX(VbE);
      const yE = toY(pHe);

      if (vb >= VbE) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.2;
        const slopePx = -0.35;
        const offsetV = 1.4;
        const phLow = computeExactPh(Math.max(0.5, VbE - offsetV), Va, Ca, Cb, pKa);
        const phHigh = computeExactPh(Math.min(maxVb - 0.5, VbE + offsetV), Va, Ca, Cb, pKa);

        [
          { x0: toX(VbE - offsetV), y0: toY(phLow) },
          { x0: toX(VbE + offsetV), y0: toY(phHigh) },
        ].forEach(({ x0, y0 }) => {
          ctx.beginPath();
          ctx.moveTo(x0 - 50, y0 - 50 * slopePx);
          ctx.lineTo(x0 + 50, y0 + 50 * slopePx);
          ctx.stroke();
        });
        ctx.restore();
      }

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = vb >= VbE ? '#34d399' : 'rgba(52, 211, 153, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(xE, originY);
      ctx.lineTo(xE, yE);
      ctx.lineTo(originX, yE);
      ctx.stroke();

      const xHalf = toX(VbHalf);
      const yHalf = toY(pKa);
      ctx.strokeStyle = vb >= VbHalf ? '#f59e0b' : 'rgba(245, 158, 11, 0.3)';
      ctx.beginPath();
      ctx.moveTo(xHalf, originY);
      ctx.lineTo(xHalf, yHalf);
      ctx.lineTo(originX, yHalf);
      ctx.stroke();
      ctx.setLineDash([]);

      if (vb >= VbHalf) {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(xHalf, yHalf, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText(`pK_A = ${pKa.toFixed(1)}`, xHalf + 6, yHalf - 5);
      }

      if (vb >= VbE) {
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(xE, yE, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText(`E (${VbE.toFixed(1)} mL ; ${pHe.toFixed(2)})`, Math.min(width - 140, xE + 8), yE + 4);
      }
    }

    // Current live point
    const cx = toX(vb);
    const cy = toY(currentPh);
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Axis titles
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px "Fira Code", monospace';
    ctx.fillText('Vb (mL)', width - 58, originY + 25);
    ctx.fillText('pH', originX - 32, 16);
  }, [vb, currentPh, curveSamples, VbE, pHe, VbHalf, pKa, Va, Ca, Cb, ind, isIndicatorValid, showTangents, showDerivative]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-purple-500/10 text-purple-400 rounded-lg">
              <FlaskConical className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-bold text-white">Laboratoire Chimie : Titrage Acido-Basique & Indicateurs</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Burette graduée, bécher, agitateur magnétique, pH-mètre numérique, virage coloré et méthode des tangentes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowTangents(!showTangents)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
              showTangents
                ? 'bg-purple-600/20 border-purple-500/40 text-purple-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            {showTangents ? 'Tangentes : ON' : 'Tangentes : OFF'}
          </button>
          <button
            onClick={() => setShowDerivative(!showDerivative)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
              showDerivative
                ? 'bg-sky-600/20 border-sky-500/40 text-sky-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            {showDerivative ? 'dpH/dVb : ON' : 'dpH/dVb : OFF'}
          </button>
        </div>
      </div>

      {/* Live Bench Apparatus + Live Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex flex-col">
          <canvas
            ref={benchCanvasRef}
            width={320}
            height={295}
            onClick={handleBenchClick}
            title="Cliquez pour ouvrir/fermer le robinet de la burette"
            className="w-full h-72 block cursor-pointer"
          />
          <div className="px-3 py-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              Teinte :{' '}
              <strong className="text-slate-200">
                {currentPh < ind.minPh ? ind.acidLabel : currentPh > ind.maxPh ? ind.baseLabel : 'Zone de virage !'}
              </strong>
            </span>
            <span className="font-mono text-purple-300">
              {Math.abs(vb - VbE) <= 0.2 ? 'Équivalence atteinte !' : vb > VbE ? 'Excès de HO⁻' : 'Avant équivalence'}
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex flex-col justify-between">
          <canvas ref={graphCanvasRef} width={520} height={295} className="w-full h-72 block" />
          <div className="px-3 py-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Cliquez sur la paillasse ou utilisez le bouton ci-dessous pour régler le robinet.</span>
            <span className="font-mono text-sky-400">pH = {currentPh.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Playback & Apparatus Controls */}
      <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleBenchClick}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              isPouring
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}
          >
            {isPouring ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPouring ? 'Fermer robinet' : vb >= maxVb ? 'Recommencer' : 'Ouvrir robinet'}
          </button>

          <button
            onClick={handleAddDrop}
            disabled={vb >= maxVb}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 disabled:opacity-40 flex items-center gap-1.5 transition cursor-pointer"
          >
            <Droplets className="w-3.5 h-3.5" />
            +1 goutte (0,1 mL)
          </button>

          <button
            onClick={handleReset}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 hover:text-white border border-slate-700 flex items-center gap-1 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Vider / Reset
          </button>
        </div>

        <div className="flex items-center gap-3 flex-1 min-w-[200px] max-w-xs">
          <span className="text-[11px] font-mono text-slate-400 shrink-0">Vb = {vb.toFixed(1)} mL</span>
          <input
            type="range"
            min={0}
            max={maxVb}
            step={0.1}
            value={vb}
            onChange={(e) => {
              setIsPouring(false);
              setVb(Number(e.target.value));
            }}
            className="w-full accent-purple-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <span className="text-slate-400">Agitation :</span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.2}
            value={stirrerSpeed}
            onChange={(e) => setStirrerSpeed(Number(e.target.value))}
            className="w-16 accent-emerald-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
          <div className="flex items-center gap-1 ml-1">
            {[0.5, 1, 2].map((s) => (
              <button
                key={s}
                onClick={() => setSimSpeed(s)}
                className={`px-2 py-1 rounded font-mono transition cursor-pointer ${
                  simSpeed === s ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Indicator Selection */}
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-300">
            Choisir un indicateur coloré pour le titrage :
          </span>
          <div className="text-[11px] text-slate-400 flex items-center gap-1.5 flex-wrap">
            <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Critère officiel : la zone de virage doit encadrer</span>
            <MathView content={`$pH_E = ${pHe.toFixed(2)}$`} className="inline text-emerald-400 font-bold" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {INDICATORS.map((indicator) => {
            const isSelected = selectedIndicator === indicator.name;
            const valid = pHe >= indicator.minPh && pHe <= indicator.maxPh;
            return (
              <button
                key={indicator.name}
                onClick={() => setSelectedIndicator(indicator.name)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? valid
                      ? 'bg-emerald-950/60 border-emerald-500/50 shadow-md ring-1 ring-emerald-500'
                      : 'bg-rose-950/60 border-rose-500/50 shadow-md ring-1 ring-rose-500'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold text-slate-200 truncate">{indicator.name}</div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                  [{indicator.minPh} - {indicator.maxPh}]
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-[11px]">
                  {valid ? (
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Convenable
                    </span>
                  ) : (
                    <span className="text-rose-400 font-semibold flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5" /> Inadapté
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              Concentration acide <MathView content="$C_A$" className="inline" /> :
            </span>
            <span className="font-mono text-purple-400 font-bold">{Ca.toFixed(3)} mol/L</span>
          </div>
          <input
            type="range"
            min={0.02}
            max={0.14}
            step={0.005}
            value={Ca}
            onChange={(e) => setCa(Number(e.target.value))}
            className="w-full accent-purple-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              Concentration base <MathView content="$C_B$" className="inline" /> :
            </span>
            <span className="font-mono text-purple-400 font-bold">{Cb.toFixed(2)} mol/L</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={0.2}
            step={0.01}
            value={Cb}
            onChange={(e) => setCb(Number(e.target.value))}
            className="w-full accent-purple-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <MathView content="$pK_A$" className="inline" /> de l'acide faible :
            </span>
            <span className="font-mono text-purple-400 font-bold">{pKa.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={3.0}
            max={6.5}
            step={0.1}
            value={pKa}
            onChange={(e) => setPKa(Number(e.target.value))}
            className="w-full accent-purple-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>
      </div>

      {/* Official Exam Criteria & Theoretical Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-purple-300">
            <BookOpen className="w-4 h-4 text-purple-400" />
            <span>1. Relation à l'équivalence & Demi-équivalence :</span>
          </div>
          <div className="text-slate-300 space-y-1.5">
            <MathView content="$$C_A \cdot V_A = C_B \cdot V_{bE} \implies V_{bE} = \frac{C_A \cdot V_A}{C_B}$$" />
            <div className="text-[11px] text-slate-400">
              Valeur calculée : <span className="font-mono text-emerald-400 font-bold">V_bE = {VbE.toFixed(1)} mL</span>, avec{' '}
              <MathView content={`$pH_E = ${pHe.toFixed(2)}$`} className="inline" /> (milieu basique car présence de la base conjuguée{' '}
              <MathView content="$A^-$" className="inline" />).
            </div>
            <div className="pt-1 border-t border-slate-800/80">
              <span className="text-amber-300 font-medium">À la demi-équivalence :</span>
              <MathView content="$$V_b = \frac{V_{bE}}{2} \implies [AH] = [A^-] \implies pH = pK_A$$" />
            </div>
          </div>
        </div>

        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-purple-300">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>2. Règle d'or de Si Driss pour le National :</span>
          </div>
          <div className="text-slate-300 space-y-2 text-[11px] leading-relaxed">
            <p>
              • <strong>Choix de l'indicateur coloré :</strong> La zone de virage{' '}
              <MathView content="$[pH_{\min}\,;\,pH_{\max}]$" className="inline" /> doit <strong>impérativement contenir</strong>{' '}
              <MathView content="$pH_E$" className="inline" />.
            </p>
            <p>• <strong>Équation de la réaction de dosage :</strong></p>
            <MathView content="$$AH_{(aq)} + HO^-_{(aq)} \longrightarrow A^-_{(aq)} + H_2O_{(l)}$$" />
            <p className="text-slate-400">
              Constante d'équilibre : <MathView content="$$K = \frac{K_A}{K_e} \gg 10^4$$" />
              La réaction est <strong>rapide, univoque et totale</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
