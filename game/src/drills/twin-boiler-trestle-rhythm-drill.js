// Drill 31 — TWIN-BOILER TRESTLE RHYTHM: trains repeatable forehand cadence up the left Timber
// Trestle ramp to build toward the 7-climb Timber Trestle Twin-Boiler 2-Ball Multiball.
import { clamp } from '../core/math-and-constants.js';

export const TWIN_BOILER_TARGET = Object.freeze({
  shotId: 'trestle',
  climbsRequired: 4,
  multiballGoal: 7,
});

export const TWIN_BOILER_TIMING = Object.freeze({
  flipper: 'right',
  batContactRatioMin: 0.42,
  batContactRatioMax: 0.64,
  idealWindowMs: 42,
  feedRollTimeMs: 410,
  targetExitAngleDeg: 112,
  angleToleranceDeg: 5.5,
});

export const TWIN_BOILER_COACHING = Object.freeze({
  setup: 'Ball drops cleanly down the right predictable inlane onto the right flipper.',
  aimCue: 'Hit the middle sweet spot of the right flipper to climb Timber Trestle, then post-pass or catch off the left wireform return.',
  recoveryTip: 'Consistent 1-2 rhythm locks in Trestle muscle memory for both Twin-Boiler Multiball and Iron Zigzag combos.',
  commonMistakes: Object.freeze([
    'Rushing the left-to-right transfer before the ball settles off the left wireform return.',
    'Flipping too late sends the ball into the center Roundhouse scoop instead of Trestle.',
  ]),
});

export const TWIN_BOILER_TRESTLE_RHYTHM_DRILL = Object.freeze({
  id: 'twin-boiler-trestle-rhythm',
  index: 30,
  title: 'TWIN-BOILER TRESTLE RHYTHM',
  difficulty: 'Pro',
  category: 'Ramp Precision',
  hint: 'Climb the Timber Trestle elevated ramp 4 times in crisp repeatable cadence.',
  litShot: 'trestle',
  startSteamBars: 3,
  spawn: Object.freeze({ x: 43.1, y: 27.5, vx: 0, vy: -74 }),
  goal: Object.freeze({ type: 'ramp', target: 'trestle', count: 4 }),
  timeLimitSec: 48,
  parTimeSec: 20,
  parScore: 235_000,
  targetZone: TWIN_BOILER_TARGET,
  timingWindow: TWIN_BOILER_TIMING,
  coaching: TWIN_BOILER_COACHING,
});

export function evaluateTwinBoilerTrestleRhythm({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, TWIN_BOILER_TRESTLE_RHYTHM_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, TWIN_BOILER_TRESTLE_RHYTHM_DRILL.timeLimitSec) * 3_800);
  const score = passed ? Math.max(45_000, 140_000 + timeBonus - Math.max(0, attempts - 1) * 18_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= TWIN_BOILER_TRESTLE_RHYTHM_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 32 ? 2 : 1;
  return {
    drillId: TWIN_BOILER_TRESTLE_RHYTHM_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: TWIN_BOILER_TRESTLE_RHYTHM_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - TWIN_BOILER_TRESTLE_RHYTHM_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Clockwork Twin-Boiler cadence! 7 climbs in live play will feel effortless.' : 'Settle each left-wireform return with a brief cradle before transferring to the right bat.',
  };
}
