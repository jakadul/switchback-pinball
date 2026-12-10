// Drill 26 — BACKHAND SUMMIT SPIRAL: trains crisp left-flipper backhand precision directly into
// the elevated 3rd Summit Spiral wireform entrance (x = 8.2, y = 69.4) without needing a pass.
import { clamp } from '../core/math-and-constants.js';

export const BACKHAND_SPIRAL_TARGET = Object.freeze({
  shotId: 'summitSpiral',
  mouthCenter: Object.freeze({ x: 8.2, y: 69.4 }),
  returnInlane: 'right',
});

export const BACKHAND_SPIRAL_TIMING = Object.freeze({
  flipper: 'left',
  batContactRatioMin: 0.72,
  batContactRatioMax: 0.94,
  idealWindowMs: 34,
  feedRollTimeMs: 410,
  targetExitAngleDeg: 103,
  angleToleranceDeg: 4.8,
});

export const BACKHAND_SPIRAL_COACHING = Object.freeze({
  setup: 'Ball rolls straight down the left predictable inlane onto the left flipper cradle.',
  aimCue: 'Let the ball travel late near the tip of the left bat, then snap cleanly up the left wall into Summit Spiral.',
  recoveryTip: 'The spiral wireform returns straight to the right inlane so you can post-pass back or chain Viaduct.',
  commonMistakes: Object.freeze([
    'Flipping too early sends the ball into the S-T-E-A-M drop bank or turntable pier instead of the spiral mouth.',
    'Short-stroking the flipper leaves the ball short of the 12.4 cm climb apex.',
  ]),
});

export const BACKHAND_SUMMIT_SPIRAL_DRILL = Object.freeze({
  id: 'backhand-summit-spiral',
  index: 25,
  title: 'BACKHAND SUMMIT SPIRAL',
  difficulty: 'Master',
  category: 'Ramp Precision',
  hint: 'Backhand the elevated Summit Spiral wireform ramp twice from the left flipper feed.',
  litShot: 'trestle',
  startSteamBars: 3,
  spawn: Object.freeze({ x: 7.9, y: 27.5, vx: 0, vy: -74 }),
  goal: Object.freeze({ type: 'ramp', target: 'summitSpiral', count: 2 }),
  timeLimitSec: 42,
  parTimeSec: 16,
  parScore: 225_000,
  targetZone: BACKHAND_SPIRAL_TARGET,
  timingWindow: BACKHAND_SPIRAL_TIMING,
  coaching: BACKHAND_SPIRAL_COACHING,
});

export function evaluateBackhandSummitSpiral({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, BACKHAND_SUMMIT_SPIRAL_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, BACKHAND_SUMMIT_SPIRAL_DRILL.timeLimitSec) * 3_800);
  const score = passed ? Math.max(45_000, 135_000 + timeBonus - Math.max(0, attempts - 1) * 18_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= BACKHAND_SUMMIT_SPIRAL_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 26 ? 2 : 1;
  return {
    drillId: BACKHAND_SUMMIT_SPIRAL_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: BACKHAND_SUMMIT_SPIRAL_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - BACKHAND_SUMMIT_SPIRAL_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Razor-sharp backhand helix mastery! Zero wasted passes.' : 'Wait an extra 35 ms for the ball to reach the outer quarter of the left bat.',
  };
}
