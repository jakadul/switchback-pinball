// Drill 03 — CROSS-TRESTLE SWITCHBACK: SWITCHBACK's signature back-to-back crossing-ramp combo.
// Climb Timber Trestle, control the right-inlane wireform return, transfer or snap across into
// Stone Viaduct within the 4.5 s Switchback Combo window to trigger a Cross-Ramp Double!
import { clamp, mirrorX } from '../core/math-and-constants.js';

export const CROSS_TRESTLE_TARGET = Object.freeze({
  firstShotId: 'trestle',
  secondShotId: 'viaduct',
  firstMouthCenter: Object.freeze({ x: 11.3, y: 52.8 }),
  secondMouthCenter: Object.freeze({ x: mirrorX(11.3), y: 52.8 }),
  crossingOverlapX: 24.3,
  crossingOverlapY: 64.8,
  comboWindowSec: 4.5,
  wireformReturnSec: 1.55,
});

export const CROSS_TRESTLE_TIMING = Object.freeze({
  sequence: Object.freeze(['right-forehand:trestle', 'post-pass-or-backhand', 'left-forehand:viaduct']),
  idealWindowMs: 46,
  maxTransitionSec: 4.2,
  targetMultiplier: 2,
});

export const CROSS_TRESTLE_COACHING = Object.freeze({
  setup: 'Starts at 2× Steam with a fast right-inlane feed (75 cm/s) primed for Timber Trestle.',
  aimCue: 'After Trestle returns to the right inlane, post-pass smoothly across to the left flipper and fire Viaduct.',
  recoveryTip: 'During Express Multiball this exact sequence pays the Cross-Ramp 2× Double Jackpot.',
  commonMistakes: Object.freeze([
    'Hesitating over 4.5 seconds between ramps lets the Switchback combo window expire.',
    'Slapping the ball wildly off the right return wastes the clean wireform roll.',
  ]),
});

export const CROSS_TRESTLE_SWITCHBACK_DRILL = Object.freeze({
  id: 'cross-trestle-switchback',
  index: 2,
  title: 'CROSS-TRESTLE SWITCHBACK',
  difficulty: 'Pro',
  category: 'Switchback Combos',
  hint: 'Shoot Timber Trestle, catch the right-inlane feed, then immediately climb Stone Viaduct.',
  litShot: 'trestle',
  startSteamBars: 2,
  spawn: Object.freeze({ x: 43.1, y: 27.5, vx: 0, vy: -75 }),
  goal: Object.freeze({ type: 'cross-ramp', count: 1 }),
  timeLimitSec: 40,
  parTimeSec: 11,
  parScore: 220_000,
  targetZone: CROSS_TRESTLE_TARGET,
  timingWindow: CROSS_TRESTLE_TIMING,
  coaching: CROSS_TRESTLE_COACHING,
});

/** Evaluate Cross-Trestle Switchback execution and transition tempo. */
export function evaluateCrossTrestleSwitchback({ passed = false, timeLeftSec = 0, attempts = 1, transitionSec = 3.5 } = {}) {
  const elapsedSec = Math.max(0.1, CROSS_TRESTLE_SWITCHBACK_DRILL.timeLimitSec - timeLeftSec);
  const flowBonus = passed && transitionSec <= 3.0 ? 35_000 : passed ? 15_000 : 0;
  const timeBonus = Math.round(clamp(timeLeftSec, 0, CROSS_TRESTLE_SWITCHBACK_DRILL.timeLimitSec) * 3_500);
  const attemptPenalty = Math.max(0, attempts - 1) * 20_000;
  const score = passed ? Math.max(45_000, 120_000 + timeBonus + flowBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= CROSS_TRESTLE_SWITCHBACK_DRILL.parTimeSec && attempts === 1) {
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
    drillId: CROSS_TRESTLE_SWITCHBACK_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: CROSS_TRESTLE_SWITCHBACK_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - CROSS_TRESTLE_SWITCHBACK_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Link Timber Trestle straight into Stone Viaduct before the 4.5 s combo clock runs dry.'
      : stars === 3
        ? 'Master-class Cross-Trestle Switchback! You are ready for 2× Multiball Double Jackpots.'
        : 'Cross-ramp combo landed! Practice a quick post-pass off the right inlane to hit Gold par.',
  };
}
