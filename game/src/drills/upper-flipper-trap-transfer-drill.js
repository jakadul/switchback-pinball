// Drill 27 — UPPER FLIPPER TRAP & TRANSFER: trains using the upper-right Express Flipper to
// control descending feeds and thread clean cross-playfield shots into the Stone Viaduct ramp.
import { clamp } from '../core/math-and-constants.js';

export const UPPER_TRAP_TARGET = Object.freeze({
  shotId: 'viaduct',
  upperFlipper: Object.freeze({ x: 42.4, y: 68.0 }),
  targetRamp: 'viaduct',
});

export const UPPER_TRAP_TIMING = Object.freeze({
  flipper: 'right',
  batContactRatioMin: 0.4,
  batContactRatioMax: 0.72,
  idealWindowMs: 40,
  feedRollTimeMs: 310,
  targetExitAngleDeg: 138,
  angleToleranceDeg: 6.0,
});

export const UPPER_TRAP_COACHING = Object.freeze({
  setup: 'Ball descends into the upper-right Express Flipper pocket above the right drop deck.',
  aimCue: 'Hold or feather Right Flipper to redirect the ball cleanly into the Stone Viaduct ramp mouth.',
  recoveryTip: 'If you miss the upper deflection, cradle on the lower right flipper and shoot Viaduct forehand.',
  commonMistakes: Object.freeze([
    'Wildly spamming Right Flipper causes uncontrolled rebounds toward the center drain.',
    'Releasing too early drops the ball onto the top edge of the right slingshot.',
  ]),
});

export const UPPER_FLIPPER_TRAP_TRANSFER_DRILL = Object.freeze({
  id: 'upper-flipper-trap-transfer',
  index: 26,
  title: 'UPPER FLIPPER TRAP TRANSFER',
  difficulty: 'Pro',
  category: 'Upper Playfield',
  hint: 'Control upper-deck feeds off the Express Flipper and sink 2 Stone Viaduct climbs.',
  litShot: 'viaduct',
  startSteamBars: 2,
  spawn: Object.freeze({ x: 39.2, y: 74.5, vx: 10, vy: -50 }),
  goal: Object.freeze({ type: 'ramp', target: 'viaduct', count: 2 }),
  timeLimitSec: 40,
  parTimeSec: 15,
  parScore: 205_000,
  targetZone: UPPER_TRAP_TARGET,
  timingWindow: UPPER_TRAP_TIMING,
  coaching: UPPER_TRAP_COACHING,
});

export function evaluateUpperFlipperTrapTransfer({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, UPPER_FLIPPER_TRAP_TRANSFER_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, UPPER_FLIPPER_TRAP_TRANSFER_DRILL.timeLimitSec) * 3_500);
  const score = passed ? Math.max(40_000, 125_000 + timeBonus - Math.max(0, attempts - 1) * 16_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= UPPER_FLIPPER_TRAP_TRANSFER_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 25 ? 2 : 1;
  return {
    drillId: UPPER_FLIPPER_TRAP_TRANSFER_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: UPPER_FLIPPER_TRAP_TRANSFER_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - UPPER_FLIPPER_TRAP_TRANSFER_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Composed upper-deck control and transfer!' : 'Feather the Express Flipper smoothly rather than slapping early.',
  };
}
