// Drill 32 — VIADUCT ARCHWAY FLOW: trains repeatable left-flipper forehand climbs up the right
// Stone Viaduct ramp to master the 7-climb Stone Viaduct Archway 3-Ball Multiball cadence.
import { clamp } from '../core/math-and-constants.js';

export const VIADUCT_ARCHWAY_TARGET = Object.freeze({
  shotId: 'viaduct',
  climbsRequired: 4,
  multiballGoal: 7,
});

export const VIADUCT_ARCHWAY_TIMING = Object.freeze({
  flipper: 'left',
  batContactRatioMin: 0.42,
  batContactRatioMax: 0.64,
  idealWindowMs: 42,
  feedRollTimeMs: 410,
  targetExitAngleDeg: 68,
  angleToleranceDeg: 5.5,
});

export const VIADUCT_ARCHWAY_COACHING = Object.freeze({
  setup: 'Ball drops cleanly down the left predictable inlane onto the left flipper.',
  aimCue: 'Strike the center of the left flipper to fire across into the Stone Viaduct entrance, then transfer off the right return.',
  recoveryTip: 'Pairing clean Viaduct climbs with right-flipper Trestle shots builds the highest combo payouts on the table.',
  commonMistakes: Object.freeze([
    'Flipping too early pulls the ball across into the center Roundhouse pier.',
    'Flipping too late clips the right R-A-I-L / I-N-E wall instead of entering the archway.',
  ]),
});

export const VIADUCT_ARCHWAY_FLOW_DRILL = Object.freeze({
  id: 'viaduct-archway-flow',
  index: 31,
  title: 'VIADUCT ARCHWAY FLOW',
  difficulty: 'Pro',
  category: 'Ramp Precision',
  hint: 'Climb the elevated Stone Viaduct ramp 4 times with controlled rhythm.',
  litShot: 'viaduct',
  startSteamBars: 3,
  spawn: Object.freeze({ x: 7.9, y: 27.5, vx: 0, vy: -74 }),
  goal: Object.freeze({ type: 'ramp', target: 'viaduct', count: 4 }),
  timeLimitSec: 48,
  parTimeSec: 20,
  parScore: 235_000,
  targetZone: VIADUCT_ARCHWAY_TARGET,
  timingWindow: VIADUCT_ARCHWAY_TIMING,
  coaching: VIADUCT_ARCHWAY_COACHING,
});

export function evaluateViaductArchwayFlow({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, VIADUCT_ARCHWAY_FLOW_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, VIADUCT_ARCHWAY_FLOW_DRILL.timeLimitSec) * 3_800);
  const score = passed ? Math.max(45_000, 140_000 + timeBonus - Math.max(0, attempts - 1) * 18_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= VIADUCT_ARCHWAY_FLOW_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 32 ? 2 : 1;
  return {
    drillId: VIADUCT_ARCHWAY_FLOW_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: VIADUCT_ARCHWAY_FLOW_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - VIADUCT_ARCHWAY_FLOW_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Effortless Stone Viaduct flow! Ready to unlock Viaduct Archway 3-Ball.' : 'Aim right down the keystone centerline of the Viaduct ramp.',
  };
}
