// Cabinet Tilt Damper: models SWITCHBACK's rubber leg-leveler floor isolation, plumb-bob
// pendulum kinetic+potential energy envelope, safe-nudge recovery countdown (`safeToNudgeInSec`),
// and danger hysteresis telemetry derived from `ballSaveTilt.snapshot().bob`.
import { clamp, hypot2 } from '../core/math-and-constants.js';
import { TILT_TUNING } from '../rules/ball-save-and-tilt.js';

export const CABINET_DAMPER_SPEC = Object.freeze({
  cabinetMassKg: 112,
  rubberLegDampingRatio: 0.28,
  naturalPendulumPeriodSec: Number(((2 * Math.PI) / Math.sqrt(TILT_TUNING.pendulumStiffness)).toFixed(2)),
  safeAmplitudeThreshold: 0.24,
  cautionAmplitudeThreshold: 0.62,
  criticalAmplitudeThreshold: 0.85,
  effectiveDecayRate: TILT_TUNING.pendulumDamping * 0.5, // amplitude envelope e^(-gamma*t/2)
});

/** Estimate seconds until the plumb-bob envelope decays below the safe nudge threshold. */
export function estimateSafeNudgeRecoverySec(amplitude) {
  if (amplitude <= CABINET_DAMPER_SPEC.safeAmplitudeThreshold) return 0;
  const ratio = amplitude / CABINET_DAMPER_SPEC.safeAmplitudeThreshold;
  const sec = Math.log(ratio) / CABINET_DAMPER_SPEC.effectiveDecayRate;
  return Number(clamp(sec, 0, 6).toFixed(2));
}

/**
 * Create the live cabinet-tilt damper and nudge-safety telemetry tracker.
 */
export function createCabinetTiltDamper() {
  const state = {
    peakDanger: 0,
    prevX: 0,
    prevY: 0,
    envelope: 0,
    status: 'settled', // 'settled' | 'caution' | 'danger' | 'tilted'
    safeToNudgeInSec: 0,
    totalShakesAbsorbed: 0,
    peakTiltEnergy: 0,
  };

  function recordNudge() {
    state.totalShakesAbsorbed += 1;
  }

  function update(dt, tiltSnap) {
    if (!tiltSnap) return;
    const bx = tiltSnap.bob?.x ?? 0;
    const by = tiltSnap.bob?.y ?? 0;
    const vx = dt > 0 ? (bx - state.prevX) / dt : 0;
    const vy = dt > 0 ? (by - state.prevY) / dt : 0;
    state.prevX = bx;
    state.prevY = by;

    // Normalized harmonic energy: E = r^2 + (v^2 / k) so envelope tracks peak swing radius smoothly
    const r2 = bx * bx + by * by;
    const v2 = vx * vx + vy * vy;
    const energy = r2 + v2 / TILT_TUNING.pendulumStiffness;
    const amp = clamp(Math.sqrt(Math.max(0, energy)), 0, 1.5);
    const danger = clamp(tiltSnap.bob?.danger ?? hypot2(bx, by), 0, 1);

    state.envelope = Number(amp.toFixed(3));
    if (danger > state.peakDanger) state.peakDanger = danger;
    if (energy > state.peakTiltEnergy) state.peakTiltEnergy = energy;
    state.safeToNudgeInSec = tiltSnap.tilted ? 99 : estimateSafeNudgeRecoverySec(amp);

    if (tiltSnap.tilted) state.status = 'tilted';
    else if (amp >= CABINET_DAMPER_SPEC.criticalAmplitudeThreshold) state.status = 'danger';
    else if (amp >= CABINET_DAMPER_SPEC.cautionAmplitudeThreshold) state.status = 'caution';
    else state.status = 'settled';
  }

  function resetForNewBall() {
    state.prevX = 0;
    state.prevY = 0;
    state.envelope = 0;
    state.status = 'settled';
    state.safeToNudgeInSec = 0;
  }

  function resetAll() {
    resetForNewBall();
    state.peakDanger = 0;
    state.totalShakesAbsorbed = 0;
    state.peakTiltEnergy = 0;
  }

  function snapshot() {
    return {
      status: state.status,
      swingEnvelope: state.envelope,
      peakDanger: Number(state.peakDanger.toFixed(2)),
      safeToNudge: state.status !== 'tilted' && state.safeToNudgeInSec <= 0.05,
      safeToNudgeInSec: state.safeToNudgeInSec,
      totalShakesAbsorbed: state.totalShakesAbsorbed,
      pendulumPeriodSec: CABINET_DAMPER_SPEC.naturalPendulumPeriodSec,
      peakTiltEnergy: Number(state.peakTiltEnergy.toFixed(2)),
    };
  }

  return {
    recordNudge,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
