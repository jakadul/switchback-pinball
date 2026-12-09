// Drill 24 — S-U-M-M-I-T ROLLOVER LANE-CHANGE: trains shifting lit top rollover lamps using
// Left/Right flipper buttons as balls fall through the 3 upper lanes (x = 17.6, 24.3, 31.0,
// y = 90.5) to rapidly climb the 10x End-of-Ball Bonus Multiplier Ladder.
import { clamp } from '../core/math-and-constants.js';

export const SUMMIT_LANE_TARGET = Object.freeze({
  shotId: 'summit-lanes',
  lanes: Object.freeze([
    Object.freeze({ id: 'lane-west', x: 17.6, y: 90.5 }),
    Object.freeze({ id: 'lane-summit', x: 24.3, y: 90.5 }),
    Object.freeze({ id: 'lane-east', x: 31.0, y: 90.5 }),
  ]),
  bonusLadderMaxX: 10,
});

export const SUMMIT_LANE_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.0,
  batContactRatioMax: 1.0,
  idealWindowMs: 90,
  feedRollTimeMs: 450,
  targetExitAngleDeg: 90,
  angleToleranceDeg: 15.0,
});

export const SUMMIT_LANE_COACHING = Object.freeze({
  setup: 'Ball drops out of the top arch toward the three S-U-M-M-I-T rollover lanes.',
  aimCue: 'Tap Left or Right Flipper before the ball crosses y = 90.5 to slide an UNLIT lane directly underneath it.',
  recoveryTip: 'Re-feed the top lanes cleanly via full-speed Tunnel or Gorge Orbit loops.',
  commonMistakes: Object.freeze([
    'Forgetting to cycle lanes wastes rollovers on already-lit lamps.',
    'Over-tapping shifts the dark lane past the ball right before it drops through.',
  ]),
});

export const SUMMIT_ROLLOVER_LANE_CHANGE_DRILL = Object.freeze({
  id: 'summit-rollover-lane-change',
  index: 23,
  title: 'S-U-M-M-I-T LANE CHANGE',
  difficulty: 'Starter',
  category: 'Bonus Multipliers',
  hint: 'Use flipper lane-change to complete 2 full sets of the top S-U-M-M-I-T rollover lanes.',
  litShot: 'tunnel',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 24.3, y: 97.5, vx: 22, vy: -18 }),
  goal: Object.freeze({ type: 'top-lane-complete', target: 'summit', count: 2 }),
  timeLimitSec: 42,
  parTimeSec: 18,
  parScore: 160_000,
  targetZone: SUMMIT_LANE_TARGET,
  timingWindow: SUMMIT_LANE_TIMING,
  coaching: SUMMIT_LANE_COACHING,
});

export function evaluateSummitRolloverLaneChange({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, SUMMIT_ROLLOVER_LANE_CHANGE_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, SUMMIT_ROLLOVER_LANE_CHANGE_DRILL.timeLimitSec) * 2_800);
  const score = passed ? Math.max(30_000, 100_000 + timeBonus - Math.max(0, attempts - 1) * 14_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= SUMMIT_ROLLOVER_LANE_CHANGE_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 28 ? 2 : 1;
  return {
    drillId: SUMMIT_ROLLOVER_LANE_CHANGE_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: SUMMIT_ROLLOVER_LANE_CHANGE_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - SUMMIT_ROLLOVER_LANE_CHANGE_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Crisp lane-change awareness! You will hit the 10× Bonus Ladder consistently.' : 'Cycle the lit lamps with your flippers every time the ball loops through the top arch.',
  };
}
