// Drill 28 — DROP-CATCH RECOVERY: spawns high-speed center returns so players master deadening
// kinetic energy with 480Hz live catches, drop catches, cradles, and post passes under pressure.
import { clamp } from '../core/math-and-constants.js';

export const DROP_CATCH_RECOVERY_TARGET = Object.freeze({
  shotId: 'control-recovery',
  techniques: Object.freeze(['live-catch', 'drop-catch', 'cradle', 'post-pass']),
  targetCount: 3,
});

export const DROP_CATCH_RECOVERY_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.15,
  batContactRatioMax: 0.55,
  idealWindowMs: 48,
  feedRollTimeMs: 320,
  targetExitAngleDeg: 0,
  angleToleranceDeg: 14.0,
});

export const DROP_CATCH_RECOVERY_COACHING = Object.freeze({
  setup: 'Fast ball descends out of the upper playfield directly toward the lower flipper deck.',
  aimCue: 'Drop the raised flipper just as the ball impacts to absorb momentum into a calm cradle, or execute a live catch.',
  recoveryTip: 'Once deadened in a cradle, transfer across via post-pass to line up any lit Switchback shot.',
  commonMistakes: Object.freeze([
    'Holding a rigid upward bat bounces fast returns straight into the slingshots.',
    'Panicking with rapid double flips gives away ball control.',
  ]),
});

export const DROP_CATCH_RECOVERY_DRILL = Object.freeze({
  id: 'drop-catch-recovery',
  index: 27,
  title: 'DROP-CATCH RECOVERY',
  difficulty: 'Pro',
  category: 'Ball Control',
  hint: 'Execute 3 controlled ball saves (Drop Catch, Live Catch, Cradle, or Post Pass) from fast feeds.',
  litShot: 'roundhouse',
  startSteamBars: 2,
  spawn: Object.freeze({ x: 18.5, y: 54.0, vx: -10, vy: -92 }),
  goal: Object.freeze({ type: 'control', target: 'any', count: 3 }),
  timeLimitSec: 38,
  parTimeSec: 14,
  parScore: 185_000,
  targetZone: DROP_CATCH_RECOVERY_TARGET,
  timingWindow: DROP_CATCH_RECOVERY_TIMING,
  coaching: DROP_CATCH_RECOVERY_COACHING,
});

export function evaluateDropCatchRecovery({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, DROP_CATCH_RECOVERY_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, DROP_CATCH_RECOVERY_DRILL.timeLimitSec) * 3_400);
  const score = passed ? Math.max(35_000, 115_000 + timeBonus - Math.max(0, attempts - 1) * 15_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= DROP_CATCH_RECOVERY_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 24 ? 2 : 1;
  return {
    drillId: DROP_CATCH_RECOVERY_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: DROP_CATCH_RECOVERY_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - DROP_CATCH_RECOVERY_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Velvet flipper touch! Fast dome exits cannot rattle you.' : 'Release the raised bat just before impact to bleed kinetic energy cleanly.',
  };
}
