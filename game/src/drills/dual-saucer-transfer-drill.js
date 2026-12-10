// Drill 33 — DUAL SAUCER TRANSFER: drills sinking both real SWITCHBACK kickout saucers
// (center Roundhouse Scoop & upper-right Coal Bunker Saucer) while controlling saucer kickouts.
import { clamp } from '../core/math-and-constants.js';

export const DUAL_SAUCER_TARGET = Object.freeze({
  shotId: 'saucer-or-scoop',
  saucers: Object.freeze(['roundhouse', 'coal-bunker']),
  targetHits: 2,
});

export const DUAL_SAUCER_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.3,
  batContactRatioMax: 0.62,
  idealWindowMs: 44,
  feedRollTimeMs: 410,
  targetExitAngleDeg: 85,
  angleToleranceDeg: 6.5,
});

export const DUAL_SAUCER_COACHING = Object.freeze({
  setup: 'Ball drops to the left inlane lined up for both center Roundhouse Scoop and upper-right Coal Bunker Saucer.',
  aimCue: 'Catch the predictable kickout off Roundhouse or Coal Bunker and immediately counter-shoot into either saucer.',
  recoveryTip: 'Coal Bunker ejects downward-left toward the left flipper — hold Left Flipper for an instant cradle.',
  commonMistakes: Object.freeze([
    'Failing to anticipate the 162 cm/s Coal Bunker kickout angle after the 0.55 s saucer pause.',
    'Flipping wildly during the saucer hold delay.',
  ]),
});

export const DUAL_SAUCER_TRANSFER_DRILL = Object.freeze({
  id: 'dual-saucer-transfer',
  index: 32,
  title: 'DUAL SAUCER TRANSFER',
  difficulty: 'Pro',
  category: 'Saucer Precision',
  hint: 'Sink 2 clean shots into the Roundhouse Scoop and/or Coal Bunker Saucer.',
  litShot: 'roundhouse',
  startSteamBars: 3,
  spawn: Object.freeze({ x: 7.9, y: 27.5, vx: 0, vy: -74 }),
  goal: Object.freeze({ type: 'saucer-or-scoop', target: 'any', count: 2 }),
  timeLimitSec: 42,
  parTimeSec: 16,
  parScore: 210_000,
  targetZone: DUAL_SAUCER_TARGET,
  timingWindow: DUAL_SAUCER_TIMING,
  coaching: DUAL_SAUCER_COACHING,
});

export function evaluateDualSaucerTransfer({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, DUAL_SAUCER_TRANSFER_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, DUAL_SAUCER_TRANSFER_DRILL.timeLimitSec) * 3_600);
  const score = passed ? Math.max(40_000, 130_000 + timeBonus - Math.max(0, attempts - 1) * 16_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= DUAL_SAUCER_TRANSFER_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 26 ? 2 : 1;
  return {
    drillId: DUAL_SAUCER_TRANSFER_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: DUAL_SAUCER_TRANSFER_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - DUAL_SAUCER_TRANSFER_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Pinpoint dual-saucer command! Locks and Stoker Multiballs are yours.' : 'Prepare a calm flipper trap right as the 0.55 s saucer kickout fires.',
  };
}
