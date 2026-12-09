// Drill 12 — EXPRESS UPPER FLIPPER: mastery drill for SWITCHBACK's third upper-right Express bat
// (x=42.4, y=68.0, length=5.4 cm, bound to the Right Flipper key). Intercepts balls descending
// from the top arch/domes and whips them into the Steam Dome pop bumpers or across to Timber Trestle.
import { clamp } from '../core/math-and-constants.js';
import { FLIPPERS, POP_BUMPERS } from '../table/switchback-table-layout.js';

const EXPRESS_BAT = FLIPPERS[2];

export const EXPRESS_FLIPPER_TARGET = Object.freeze({
  flipperId: EXPRESS_BAT.id,
  pivotX: EXPRESS_BAT.x,
  pivotY: EXPRESS_BAT.y,
  batLengthCm: EXPRESS_BAT.length,
  restAngleRad: EXPRESS_BAT.restAngle,
  upAngleRad: EXPRESS_BAT.upAngle,
  steamDomes: Object.freeze(POP_BUMPERS.map((d) => ({ id: d.id, x: d.x, y: d.y }))),
  crossTargetX: 11.3,
  crossTargetY: 52.8,
});

export const EXPRESS_FLIPPER_TIMING = Object.freeze({
  flipper: 'right',
  interceptYMin: 64.2,
  interceptYMax: 69.8,
  idealWindowMs: 42,
  descentTimeMs: 165,
  targetExitAngleDeg: 148,
});

export const EXPRESS_FLIPPER_COACHING = Object.freeze({
  setup: 'Ball drops directly out of the upper-right chute (x=43.2, y=78) toward the 5.4 cm Express bat.',
  aimCue: 'Watch the upper-right deck, not the lower flippers — snap Right Flipper the instant the ball crosses y≈69.',
  recoveryTip: 'If you miss the upper bat, stay calm — the ball drops cleanly down toward the right inlane/slingshot.',
  commonMistakes: Object.freeze([
    'Watching the bottom flippers means reacting 150 ms too late for the short upper Express bat.',
    'Holding the right button too early deflects the ball straight down the right side instead of across.',
  ]),
});

export const EXPRESS_UPPER_FLIPPER_DRILL = Object.freeze({
  id: 'express-upper-flipper',
  index: 11,
  title: 'EXPRESS UPPER FLIPPER',
  difficulty: 'Pro',
  category: 'Upper Deck Mastery',
  hint: 'Use the right button to snap the upper Express flipper (y=68) and drive the ball across to the Trestle or domes.',
  litShot: 'trestle',
  startSteamBars: 2,
  spawn: Object.freeze({ x: 43.2, y: 78, vx: -12, vy: -65 }),
  goal: Object.freeze({ type: 'bumper-or-ramp', count: 2 }),
  timeLimitSec: 35,
  parTimeSec: 12,
  parScore: 195_000,
  targetZone: EXPRESS_FLIPPER_TARGET,
  timingWindow: EXPRESS_FLIPPER_TIMING,
  coaching: EXPRESS_FLIPPER_COACHING,
});

/** Evaluate Express Upper Flipper intercept timing and upper-deck shot conversion. */
export function evaluateExpressUpperFlipper({ passed = false, timeLeftSec = 0, attempts = 1, upperContacts = 0 } = {}) {
  const elapsedSec = Math.max(0.1, EXPRESS_UPPER_FLIPPER_DRILL.timeLimitSec - timeLeftSec);
  const crispBonus = passed && upperContacts >= 1 ? 26_000 : 0;
  const timeBonus = Math.round(clamp(timeLeftSec, 0, EXPRESS_UPPER_FLIPPER_DRILL.timeLimitSec) * 3_100);
  const attemptPenalty = Math.max(0, attempts - 1) * 18_000;
  const score = passed ? Math.max(40_000, 105_000 + timeBonus + crispBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= EXPRESS_UPPER_FLIPPER_DRILL.parTimeSec && attempts === 1) {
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
    drillId: EXPRESS_UPPER_FLIPPER_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: EXPRESS_UPPER_FLIPPER_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - EXPRESS_UPPER_FLIPPER_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Track the ball high at y=78 and snap Right Flipper cleanly as it meets the upper Express bat.'
      : stars === 3
        ? 'Lethal Express Upper Flipper timing! Driving balls back into the Steam Domes feeds fast Steam multipliers.'
        : 'Upper-deck strikes complete — intercept earlier on the first drop for Gold par.',
  };
}
