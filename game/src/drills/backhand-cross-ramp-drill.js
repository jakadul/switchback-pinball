// Drill 18 — BACKHAND CROSS-RAMP: advanced reverse switchback drill starting from a left-inlane
// backhand up Timber Trestle immediately chained into Stone Viaduct (or reverse) within 5.5s.
import { clamp } from '../core/math-and-constants.js';

export const BACKHAND_CROSS_TARGET = Object.freeze({
  shotId: 'cross-ramp',
  ramps: Object.freeze(['trestle', 'viaduct']),
  windowSec: 5.5,
  requiredApexZCm: 11.2,
});

export const BACKHAND_CROSS_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.25,
  batContactRatioMax: 0.52,
  idealWindowMs: 44,
  feedRollTimeMs: 390,
  targetExitAngleDeg: 82,
  angleToleranceDeg: 6.5,
});

export const BACKHAND_CROSS_COACHING = Object.freeze({
  setup: 'Ball drops cleanly into the left inlane to begin an immediate backhand-to-forehand cross-ramp weave.',
  aimCue: 'Backhand Timber Trestle off the upper left bat, then immediately fire Stone Viaduct off the right wireform feed.',
  recoveryTip: 'Do not trap on the return if the 5.5s combo clock is flashing — shoot straight on the fly!',
  commonMistakes: Object.freeze([
    'Waiting too long to trap after the first ramp lets the cross-ramp window expire.',
    'Clipping the inner ramp post kills the climb velocity before the Stone Viaduct bridge.',
  ]),
});

export const BACKHAND_CROSS_RAMP_DRILL = Object.freeze({
  id: 'backhand-cross-ramp',
  index: 17,
  title: 'BACKHAND CROSS-RAMP',
  difficulty: 'Pro',
  category: 'Switchback Combos',
  hint: 'Link 2 back-to-back cross-ramp transfers (Trestle ↔ Viaduct) inside the combo window.',
  litShot: 'trestle',
  startSteamBars: 3,
  spawn: Object.freeze({ x: 5.5, y: 27.5, vx: 0, vy: -76 }),
  goal: Object.freeze({ type: 'cross-ramp', target: 'both', count: 2 }),
  timeLimitSec: 40,
  parTimeSec: 16,
  parScore: 210_000,
  targetZone: BACKHAND_CROSS_TARGET,
  timingWindow: BACKHAND_CROSS_TIMING,
  coaching: BACKHAND_CROSS_COACHING,
});

export function evaluateBackhandCrossRamp({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, BACKHAND_CROSS_RAMP_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, BACKHAND_CROSS_RAMP_DRILL.timeLimitSec) * 3_800);
  const score = passed ? Math.max(45_000, 130_000 + timeBonus - Math.max(0, attempts - 1) * 18_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= BACKHAND_CROSS_RAMP_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 26 ? 2 : 1;
  return {
    drillId: BACKHAND_CROSS_RAMP_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: BACKHAND_CROSS_RAMP_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - BACKHAND_CROSS_RAMP_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Elite cross-ramp flow! Double Jackpots during Multiball will feel effortless.' : 'Shoot straight off the wireform return to stay well inside the 5.5s link window.',
  };
}
