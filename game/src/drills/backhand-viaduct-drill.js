// Drill 02 — BACKHAND STONE VIADUCT: left-flipper climb onto the elevated right-hand Stone Viaduct
// (3.6 cm higher than Timber Trestle, peaking at 11.2 cm above the playfield). Builds precision
// power shots off the left bat and teaches reading the left-inlane wireform return.
import { TABLE, clamp, mirrorX } from '../core/math-and-constants.js';

export const BACKHAND_VIADUCT_TARGET = Object.freeze({
  shotId: 'viaduct',
  mouthLeft: Object.freeze({ x: mirrorX(13.4), y: 53.6 }),
  mouthRight: Object.freeze({ x: mirrorX(9.2), y: 52.0 }),
  centerX: mirrorX(11.3),
  centerY: 52.8,
  openingWidthCm: 4.5,
  climbApexZCm: 11.2,
  requiredClimbSpeedCmS: 238,
});

export const BACKHAND_VIADUCT_TIMING = Object.freeze({
  flipper: 'left',
  batContactRatioMin: 0.48,
  batContactRatioMax: 0.72,
  idealWindowMs: 52,
  feedRollTimeMs: 425,
  targetExitAngleDeg: 68,
  angleToleranceDeg: 6.5,
  playfieldWidthCm: TABLE.playWidth,
});

export const BACKHAND_VIADUCT_COACHING = Object.freeze({
  setup: 'Ball enters the left inlane at 72 cm/s, rolling straight across the left flipper.',
  aimCue: 'Wait a fraction past center-bat to maximize upward tip speed for the steeper 11.2 cm climb.',
  recoveryTip: 'A weak shot rolls back down the viaduct mouth — catch it immediately on the right flipper.',
  commonMistakes: Object.freeze([
    'Half-speed contact stalls before the Viaduct apex and rejects back down the center canyon.',
    'Flipping too early slams the center Roundhouse scoop walls instead of the right arch.',
  ]),
});

export const BACKHAND_VIADUCT_DRILL = Object.freeze({
  id: 'backhand-viaduct',
  index: 1,
  title: 'BACKHAND STONE VIADUCT',
  difficulty: 'Intermediate',
  category: 'Ramp Climbing',
  hint: 'Let the ball roll deep on the right flipper or feed left-to-right to clear the Stone Viaduct.',
  litShot: 'viaduct',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 5.5, y: 27.5, vx: 0, vy: -72 }),
  goal: Object.freeze({ type: 'ramp', target: 'viaduct', count: 2 }),
  timeLimitSec: 35,
  parTimeSec: 13,
  parScore: 155_000,
  targetZone: BACKHAND_VIADUCT_TARGET,
  timingWindow: BACKHAND_VIADUCT_TIMING,
  coaching: BACKHAND_VIADUCT_COACHING,
});

/** Evaluate a Stone Viaduct climbing drill attempt with climb-speed and par grading. */
export function evaluateBackhandViaduct({ passed = false, timeLeftSec = 0, attempts = 1, avgEntrySpeed = 0 } = {}) {
  const elapsedSec = Math.max(0.1, BACKHAND_VIADUCT_DRILL.timeLimitSec - timeLeftSec);
  const climbBonus = avgEntrySpeed >= BACKHAND_VIADUCT_TARGET.requiredClimbSpeedCmS ? 22_000 : 0;
  const timeBonus = Math.round(clamp(timeLeftSec, 0, BACKHAND_VIADUCT_DRILL.timeLimitSec) * 3_200);
  const attemptPenalty = Math.max(0, attempts - 1) * 16_000;
  const score = passed ? Math.max(30_000, 98_000 + timeBonus + climbBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= BACKHAND_VIADUCT_DRILL.parTimeSec && attempts === 1) {
      stars = 3;
      grade = 'GOLD';
    } else if (elapsedSec <= 21 && attempts <= 2) {
      stars = 2;
      grade = 'SILVER';
    } else {
      stars = 1;
      grade = 'BRONZE';
    }
  }

  return {
    drillId: BACKHAND_VIADUCT_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: BACKHAND_VIADUCT_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - BACKHAND_VIADUCT_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Strike slightly closer to the flipper tip to carry enough velocity over the 11.2 cm arch.'
      : stars === 3
        ? 'Crisp twin Viaduct climbs! Your high-arch velocity clears the apex effortlessly.'
        : 'Both Viaduct spans cleared — chain directly off the left-inlane drop for Gold par.',
  };
}
