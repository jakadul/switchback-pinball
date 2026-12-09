// Drill 13 — SUMMIT SPIRAL WIREFORM: climbs the 3rd elevated 3D ramp curving behind the
// turntable up to z = 12.4 cm and returning cleanly to the right inlane. Trains high-velocity
// shots past Timber Trestle into the upper-left wireform mouth (x: 6.2..10.2, y: 68.4..70.4).
import { clamp } from '../core/math-and-constants.js';

export const SUMMIT_SPIRAL_TARGET = Object.freeze({
  shotId: 'summitSpiral',
  mouthLeft: Object.freeze({ x: 6.2, y: 68.4 }),
  mouthRight: Object.freeze({ x: 10.2, y: 70.4 }),
  centerX: 8.2,
  centerY: 69.4,
  openingWidthCm: 4.47,
  climbApexZCm: 12.4,
  requiredClimbSpeedCmS: 175,
});

export const SUMMIT_SPIRAL_TIMING = Object.freeze({
  flipper: 'right',
  batContactRatioMin: 0.34,
  batContactRatioMax: 0.56,
  idealWindowMs: 46,
  feedRollTimeMs: 400,
  targetExitAngleDeg: 118,
  angleToleranceDeg: 6.0,
});

export const SUMMIT_SPIRAL_COACHING = Object.freeze({
  setup: 'Ball feeds down the right inlane onto the right bat with the high Summit Spiral lit.',
  aimCue: 'Release slightly earlier than Timber Trestle so the ball threads past R-A-I-L into the upper-left helix.',
  recoveryTip: 'A stalled climb rolls back into the upper-left zone; prepare a live catch on the left flipper.',
  commonMistakes: Object.freeze([
    'Flipping too softly causes the ball to stall short of the 12.4 cm spiral apex.',
    'Flipping late deflects off the S-T-E-A-M bank cap instead of climbing the wireform.',
  ]),
});

export const SUMMIT_SPIRAL_WIREFORM_DRILL = Object.freeze({
  id: 'summit-spiral-wireform',
  index: 12,
  title: 'SUMMIT SPIRAL WIREFORM',
  difficulty: 'Intermediate',
  category: 'Elevated Ramps',
  hint: 'Drive cleanly up the upper-left 3rd elevated Summit Spiral wireform twice.',
  litShot: 'trestle',
  startSteamBars: 2,
  spawn: Object.freeze({ x: 43.1, y: 27.5, vx: 0, vy: -76 }),
  goal: Object.freeze({ type: 'ramp', target: 'summitSpiral', count: 2 }),
  timeLimitSec: 38,
  parTimeSec: 15,
  parScore: 175_000,
  targetZone: SUMMIT_SPIRAL_TARGET,
  timingWindow: SUMMIT_SPIRAL_TIMING,
  coaching: SUMMIT_SPIRAL_COACHING,
});

export function evaluateSummitSpiralWireform({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, SUMMIT_SPIRAL_WIREFORM_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, SUMMIT_SPIRAL_WIREFORM_DRILL.timeLimitSec) * 3_400);
  const score = passed ? Math.max(35_000, 115_000 + timeBonus - Math.max(0, attempts - 1) * 16_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= SUMMIT_SPIRAL_WIREFORM_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 24 ? 2 : 1;
  return {
    drillId: SUMMIT_SPIRAL_WIREFORM_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: SUMMIT_SPIRAL_WIREFORM_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - SUMMIT_SPIRAL_WIREFORM_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Flawless high-altitude helix climb! Ready for Trans-Alpine Trident combos.' : 'Aim higher off the early right bat to carry full speed past z = 12.4 cm.',
  };
}
