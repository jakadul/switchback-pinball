// Drill 36 — TRANS-ALPINE MARATHON: the capstone endurance drill requiring 6 clean elevated climbs
// across all three 3D wireform & timber ramps (Timber Trestle, Stone Viaduct, and Summit Spiral).
import { clamp } from '../core/math-and-constants.js';

export const TRANS_ALPINE_MARATHON_TARGET = Object.freeze({
  shotId: 'any-ramp',
  ramps: Object.freeze(['trestle', 'viaduct', 'summitSpiral']),
  targetClimbs: 6,
});

export const TRANS_ALPINE_MARATHON_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.36,
  batContactRatioMax: 0.72,
  idealWindowMs: 44,
  feedRollTimeMs: 410,
  targetExitAngleDeg: 90,
  angleToleranceDeg: 6.5,
});

export const TRANS_ALPINE_MARATHON_COACHING = Object.freeze({
  setup: 'Ball drops onto the right flipper at 4× Steam for a 6-ramp Trans-Alpine endurance climb.',
  aimCue: 'Weave Trestle → Viaduct → Summit Spiral continuously off the predictable left and right wireform returns.',
  recoveryTip: 'Every clean wireform return puts the ball back on the exact opposite flipper ready for the next climb.',
  commonMistakes: Object.freeze([
    'Rushing a shot while the ball is still bouncing slightly after exiting the wireform return.',
    'Losing rhythm after the 4th climb — stay patient and trust the 480Hz inlane feeds.',
  ]),
});

export const TRANS_ALPINE_MARATHON_DRILL = Object.freeze({
  id: 'trans-alpine-marathon',
  index: 35,
  title: 'TRANS-ALPINE RAMP MARATHON',
  difficulty: 'Master',
  category: 'Endurance Mastery',
  hint: 'Conquer 6 elevated climbs across Timber Trestle, Stone Viaduct, and Summit Spiral.',
  litShot: 'trestle',
  startSteamBars: 4,
  spawn: Object.freeze({ x: 43.1, y: 27.5, vx: 0, vy: -74 }),
  goal: Object.freeze({ type: 'ramp', target: 'any', count: 6 }),
  timeLimitSec: 60,
  parTimeSec: 26,
  parScore: 340_000,
  targetZone: TRANS_ALPINE_MARATHON_TARGET,
  timingWindow: TRANS_ALPINE_MARATHON_TIMING,
  coaching: TRANS_ALPINE_MARATHON_COACHING,
});

export function evaluateTransAlpineMarathon({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, TRANS_ALPINE_MARATHON_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, TRANS_ALPINE_MARATHON_DRILL.timeLimitSec) * 4_500);
  const score = passed ? Math.max(70_000, 185_000 + timeBonus - Math.max(0, attempts - 1) * 22_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= TRANS_ALPINE_MARATHON_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 40 ? 2 : 1;
  return {
    drillId: TRANS_ALPINE_MARATHON_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: TRANS_ALPINE_MARATHON_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - TRANS_ALPINE_MARATHON_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Supreme Trans-Alpine endurance! All 36 SWITCHBACK drills conquered.' : 'Ride the left/right wireform returns smoothly without over-cradling.',
  };
}
