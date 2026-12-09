// Drill 01 — FOREHAND TIMBER TRESTLE: right-flipper forehand ramp timing drill.
// Teaches trapping the right-inlane feed, releasing early off the mid-bat sweet spot, and
// driving cleanly into the 4.2 cm Timber Trestle ramp mouth (x: 9.2..13.4, y: 52..53.6).
import { clamp } from '../core/math-and-constants.js';

export const FOREHAND_TRESTLE_TARGET = Object.freeze({
  shotId: 'trestle',
  mouthLeft: Object.freeze({ x: 9.2, y: 52.0 }),
  mouthRight: Object.freeze({ x: 13.4, y: 53.6 }),
  centerX: 11.3,
  centerY: 52.8,
  openingWidthCm: 4.5,
  climbApexZCm: 7.6,
  requiredClimbSpeedCmS: 215,
});

export const FOREHAND_TRESTLE_TIMING = Object.freeze({
  flipper: 'right',
  batContactRatioMin: 0.42,
  batContactRatioMax: 0.64,
  idealWindowMs: 58,
  feedRollTimeMs: 420,
  targetExitAngleDeg: 112,
  angleToleranceDeg: 7.5,
});

export const FOREHAND_TRESTLE_COACHING = Object.freeze({
  setup: 'Ball drops down the right inlane at 72 cm/s directly onto the right flipper.',
  aimCue: 'Snap just as the steel ball passes the center rivet of the right flipper bat.',
  recoveryTip: 'If you hit the right ramp mouth post, hold the left flipper up to cushion the kickback.',
  commonMistakes: Object.freeze([
    'Flipping too early sends the ball into the far-left Tunnel Orbit instead of Timber Trestle.',
    'Flipping too late clips the S-T-E-A-M drop targets or drains toward the right slingshot.',
  ]),
});

export const FOREHAND_TRESTLE_DRILL = Object.freeze({
  id: 'forehand-trestle',
  index: 0,
  title: 'FOREHAND TIMBER TRESTLE',
  difficulty: 'Starter',
  category: 'Ramp Climbing',
  hint: 'Trap on the right flipper, then snap early to climb the left Timber Trestle ramp.',
  litShot: 'trestle',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 43.1, y: 27.5, vx: 0, vy: -72 }),
  goal: Object.freeze({ type: 'ramp', target: 'trestle', count: 2 }),
  timeLimitSec: 35,
  parTimeSec: 12,
  parScore: 140_000,
  targetZone: FOREHAND_TRESTLE_TARGET,
  timingWindow: FOREHAND_TRESTLE_TIMING,
  coaching: FOREHAND_TRESTLE_COACHING,
});

/** Evaluate a completed or timed-out attempt at the Forehand Timber Trestle drill. */
export function evaluateForehandTrestle({ passed = false, timeLeftSec = 0, attempts = 1, avgEntrySpeed = 0 } = {}) {
  const elapsedSec = Math.max(0.1, FOREHAND_TRESTLE_DRILL.timeLimitSec - timeLeftSec);
  const speedBonus = avgEntrySpeed >= FOREHAND_TRESTLE_TARGET.requiredClimbSpeedCmS ? 18_000 : 0;
  const timeBonus = Math.round(clamp(timeLeftSec, 0, FOREHAND_TRESTLE_DRILL.timeLimitSec) * 3_000);
  const attemptPenalty = Math.max(0, attempts - 1) * 15_000;
  const score = passed ? Math.max(25_000, 90_000 + timeBonus + speedBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= FOREHAND_TRESTLE_DRILL.parTimeSec && attempts === 1) {
      stars = 3;
      grade = 'GOLD';
    } else if (elapsedSec <= 20 && attempts <= 2) {
      stars = 2;
      grade = 'SILVER';
    } else {
      stars = 1;
      grade = 'BRONZE';
    }
  }

  return {
    drillId: FOREHAND_TRESTLE_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: FOREHAND_TRESTLE_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - FOREHAND_TRESTLE_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Keep aiming earlier on the right bat — trap first to remove roll speed jitter.'
      : stars === 3
        ? 'Textbook Timber Trestle forehand! Ready for Snowshed Sprint cross-ramps.'
        : 'Clean climbs logged. Shave reset time off the right-inlane wireform return for Gold.',
  };
}
