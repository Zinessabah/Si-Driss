import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp,
  computeCircuitMetrics,
  computeCircuitState,
  formatEngineering,
  formatTimeSeconds,
  type CircuitParams,
} from './circuitPhysics';

const RL: CircuitParams = { mode: 'RL', R: 20, L: 0.1, C_uF: 5, E: 6 };
const RC: CircuitParams = { mode: 'RC', R: 500, L: 0.1, C_uF: 5, E: 6 };
const RLC: CircuitParams = { mode: 'RLC', R: 20, L: 0.1, C_uF: 5, E: 6 };

test('RL : établissement du courant, tau = L/R, uL(0) = E et i(∞) = E/R', () => {
  const m = computeCircuitMetrics(RL);
  assert.ok(Math.abs(m.tauRL - 0.1 / 20) < 1e-12);
  assert.ok(Math.abs(m.duration - 5 * m.tauRL) < 1e-12);

  const s0 = computeCircuitState(RL, 0, m);
  assert.ok(Math.abs(s0.i) < 1e-9);
  assert.ok(Math.abs(s0.uL - 6) < 1e-9);
  assert.ok(Math.abs(s0.uR) < 1e-9);

  const sTau = computeCircuitState(RL, m.tauRL, m);
  assert.ok(Math.abs(sTau.i - (6 / 20) * (1 - Math.exp(-1))) < 1e-9);
  assert.ok(Math.abs(sTau.uL - 6 / Math.E) < 1e-9);
  assert.ok(Math.abs(sTau.uR + sTau.uL - 6) < 1e-9);
  const EmExpected = 0.5 * 0.1 * sTau.i * sTau.i;
  assert.ok(Math.abs(sTau.Em - EmExpected) < 1e-12);

  const sInf = computeCircuitState(RL, 10, m);
  assert.ok(Math.abs(sInf.i - 6 / 20) < 1e-3);
  assert.ok(Math.abs(sInf.uL) < 1e-3);

  // Bilan énergétique : énergie fournie = énergie stockée + énergie dissipée
  const sEnd = computeCircuitState(RL, m.duration, m);
  assert.ok(sEnd.Esource > 0);
  assert.ok(sEnd.Ediss > 0);
  assert.ok(Math.abs(sEnd.Esource - sEnd.Em - sEnd.Ediss) < 1e-12);
});

test('RC : charge du condensateur, uC(tau) = 0,63 E, i décroît', () => {
  const m = computeCircuitMetrics(RC);
  assert.ok(Math.abs(m.tauRC - 500 * 5e-6) < 1e-12);
  const s0 = computeCircuitState(RC, 0, m);
  assert.ok(Math.abs(s0.uC) < 1e-9);
  assert.ok(Math.abs(s0.i - 6 / 500) < 1e-9);
  const sTau = computeCircuitState(RC, m.tauRC, m);
  assert.ok(Math.abs(sTau.uC - 6 * (1 - Math.exp(-1))) < 1e-9);
  assert.ok(Math.abs(sTau.uR - 500 * sTau.i) < 1e-9);
  assert.ok(Math.abs(sTau.Ee - 0.5 * m.C_F * sTau.uC * sTau.uC) < 1e-12);
  const sInf = computeCircuitState(RC, 20 * m.tauRC, m);
  assert.ok(Math.abs(sInf.uC - 6) < 1e-3);
  const r0 = computeCircuitState(RC, 0, m);
  assert.ok(Math.abs(r0.Esource) < 1e-12);
  // Énergie fournie par le générateur = énergie stockée + énergie dissipée
  const rTau = computeCircuitState(RC, m.tauRC, m);
  assert.ok(Math.abs(rTau.Esource - rTau.Ee - rTau.Ediss) < 1e-12);
  // À régime permanent : la moitié de l'énergie fournie est dissipée dans R
  const rInf = computeCircuitState(RC, 30 * m.tauRC, m);
  assert.ok(Math.abs(rInf.Esource - m.C_F * 36) < 1e-4);
  assert.ok(Math.abs(rInf.Ediss - 0.5 * m.C_F * 36) < 1e-4);
});

test('RLC : conditions initiales uC(0)=E, i(0)=0 et conservation de l’énergie si R=0', () => {
  const ideal: CircuitParams = { ...RLC, R: 0 };
  const mIdeal = computeCircuitMetrics(ideal);
  assert.equal(mIdeal.regime, 'ideal');
  const s0 = computeCircuitState(ideal, 0, mIdeal);
  assert.ok(Math.abs(s0.uC - 6) < 1e-9);
  assert.ok(Math.abs(s0.i) < 1e-9);
  for (const t of [0, mIdeal.T0 / 4, mIdeal.T0 / 2, mIdeal.T0]) {
    const s = computeCircuitState(ideal, t, mIdeal);
    assert.ok(Math.abs(s.Etot - mIdeal.E0) < 1e-6, `énergie non conservée à t=${t}: ${s.Etot} vs ${mIdeal.E0}`);
  }
});

test('RLC : régimes pseudo-périodique, critique et apériodique', () => {
  const mPseudo = computeCircuitMetrics(RLC);
  assert.equal(mPseudo.regime, 'pseudo');
  const mCrit = computeCircuitMetrics({ ...RLC, R: mPseudo.Rc });
  assert.equal(mCrit.regime, 'critique');
  const mAper = computeCircuitMetrics({ ...RLC, R: 300 });
  assert.equal(mAper.regime, 'aperiodique');

  // Le courant s'inverse en pseudo-périodique, pas en apériodique.
  let sawNegative = false;
  for (let i = 0; i <= 200; i++) {
    const t = (i / 200) * mPseudo.duration;
    if (computeCircuitState(RLC, t, mPseudo).i < -1e-6) sawNegative = true;
  }
  assert.equal(sawNegative, true);

  let sawNegativeAper = false;
  for (let i = 0; i <= 200; i++) {
    const t = (i / 200) * mAper.duration;
    if (computeCircuitState({ ...RLC, R: 300 }, t, mAper).i < -1e-8) sawNegativeAper = true;
  }
  assert.equal(sawNegativeAper, false);

  // L'énergie dissipée augmente et reste bornée par E0.
  const early = computeCircuitState(RLC, mPseudo.duration * 0.1, mPseudo);
  const late = computeCircuitState(RLC, mPseudo.duration * 0.9, mPseudo);
  assert.ok(late.Ediss > early.Ediss);
  assert.ok(late.Ediss >= 0 && late.Ediss <= mPseudo.E0 + 1e-9);
});

test('formatage : temps et grandeurs avec préfixes', () => {
  assert.equal(formatTimeSeconds(0.005), '5.00 ms');
  assert.equal(formatTimeSeconds(1.5), '1.50 s');
  assert.match(formatTimeSeconds(2e-5), /µs$/);
  assert.equal(formatEngineering(0.012, 'A'), '12.00 mA');
  assert.equal(formatEngineering(1500, 'Ω'), '1.50 kΩ');
  assert.equal(formatEngineering(5e-6, 'F'), '5.00 µF');
  assert.equal(clamp(5, 0, 1), 1);
  assert.equal(clamp(-2, 0, 1), 0);
});
