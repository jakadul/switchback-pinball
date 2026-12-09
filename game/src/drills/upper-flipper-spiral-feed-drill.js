// Drill 21 — UPPER EXPRESS TO SUMMIT SPIRAL: feeds the upper-right Express Flipper (x = 42.4,
// y = 68) directly so the player can master the signature cross-table snap into the Summit Spiral
// wireform mouth (x = 8.2, y = 69.4).
import { clamp } from '../core/math-and-constants.js';

export const UPPER_SPIRAL_TARGET = Object.freeze({
  shotId: 'summitSpiral',
  upperFlipper: Object.freeze({ x: 42.4, y: 68.0, length: 5.4 }),
  mouthCenter: Object.freeze({ x: 8.2, y: 69.4 }),
  crossDistanceCm: 34.2,
});

export const UPPER_SPIRAL_TIMING = Object.freeze({
  flipper: 'right',
  batContactRatioMin: 0.45,
  batContactRatioMax: 0.75,
  idealWindowMs: 36,
  feedRollTimeMs: 280,
  targetExitAngleDeg: 175,
  angleToleranceDeg: 5.0,
});

export const UPPER_SPIRAL_COACHING = Object.freeze({
  setup: 'Ball drops straight onto the upper-right Express Flipper at y = 68 cm.',
  aimCue: 'Snap Right Flipper slightly late on the upper bat to fire horizontally across into Summit Spiral.',
  recoveryTip: 'Watch the ball pass the turntable pier — clean shots glide straight into the spiral portal.',
  commonMistakes: Object.freeze([
    'Flipping too early slams the ball into the turntable stone pier instead of threading above it.',
    'Flipping late drops the ball down toward the right slingshot.',
  ]),
});

export const UPPER_FLIPPER_SPIRAL_FEED_DRILL = Object.freeze({
  id: 'upper-flipper-spiral-feed',
  index: 20,
  title: 'UPPER FLIPPER TO SPIRAL',
  difficulty: 'Pro',
  category: 'Upper Playfield',
  hint: 'Snap the Upper Express Flipper cleanly across the table into the Summit Spiral ramp twice.',
  litShot: 'trestle',
  startSteamBars: 2,
  spawn: Object.freeze({ x: 39.2, y: 74.5, vx: 12, vy: -52 }),
  goal: Object.freeze({ type: 'ramp', target: 'summitSpiral', count: 2 }),
  timeLimitSec: 40,
  parTimeSec: 15,
  parScore: 195_000,
  targetZone: UPPER_SPIRAL_TARGET,
  timingWindow: UPPER_SPIRAL_TIMING,
  coaching: UPPER_SPIRAL_COACHING,
});

export function evaluateUpperFlipperSpiralFeed({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, UPPER_FLIPPER_SPIRAL_FEED_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, UPPER_FLIPPER_SPIRAL_FEED_DRILL.timeLimitSec) * 3_500);
  const score = passed ? Math.max(40_000, 125_000 + timeBonus - Math.max(0, attempts - 1) * 16_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= UPPER_FLIPPER_SPIRAL_FEED_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 25 ? 2 : 1;
  return {
    drillId: UPPER_FLIPPER_SPIRAL_FEED_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: UPPER_FLIPPER_SPIRAL_FEED_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - UPPER_FLIPPER_SPIRAL_FEED_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Surgical upper-flipper cross-shot! You own the upper deck.' : 'Let the ball slide slightly farther along the 5.4 cm upper bat to clear the pier.',
  };
}
