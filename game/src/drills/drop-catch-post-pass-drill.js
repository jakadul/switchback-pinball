// Drill 23 — DROP CATCH & POST PASS: advanced flipper ball-control transfer drill training
// releasing a held flipper at the exact moment of impact (Drop Catch) or tapping the bat to
// transfer a ball across to the opposite flipper (Post Pass) under 480Hz contact physics.
import { clamp } from '../core/math-and-constants.js';

export const DROP_POST_TARGET = Object.freeze({
  shotId: 'control-transfer',
  techniques: Object.freeze(['drop-catch', 'post-pass', 'live-catch']),
  leftFlipper: Object.freeze({ x: 15.2, y: 13.0 }),
  rightFlipper: Object.freeze({ x: 33.4, y: 13.0 }),
});

export const DROP_POST_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.15,
  batContactRatioMax: 0.45,
  idealWindowMs: 35,
  feedRollTimeMs: 320,
  targetExitAngleDeg: 0,
  angleToleranceDeg: 12.0,
});

export const DROP_POST_COACHING = Object.freeze({
  setup: 'Ball drops directly onto the raised flipper cradle at medium speed.',
  aimCue: 'Release right as the ball touches the raised rubber for a Drop Catch, or tap briefly to Post Pass across.',
  recoveryTip: 'A clean Live Catch also counts — keep your touch calm and deliberate.',
  commonMistakes: Object.freeze([
    'Releasing too early lets the ball bounce briskly off the resting flipper rubber.',
    'Full-stroke flipping launches the ball upfield instead of transferring to the opposite bat.',
  ]),
});

export const DROP_CATCH_POST_PASS_DRILL = Object.freeze({
  id: 'drop-catch-post-pass',
  index: 22,
  title: 'DROP CATCH & POST PASS',
  difficulty: 'Pro',
  category: 'Ball Control',
  hint: 'Execute 2 flipper ball-control moves (Drop Catch, Post Pass, or Live Catch).',
  litShot: 'roundhouse',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 18.4, y: 31.0, vx: -6, vy: -148 }),
  goal: Object.freeze({ type: 'control', target: 'drop-catch-or-post-pass', count: 2 }),
  timeLimitSec: 36,
  parTimeSec: 13,
  parScore: 170_000,
  targetZone: DROP_POST_TARGET,
  timingWindow: DROP_POST_TIMING,
  coaching: DROP_POST_COACHING,
});

export function evaluateDropCatchPostPass({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, DROP_CATCH_POST_PASS_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, DROP_CATCH_POST_PASS_DRILL.timeLimitSec) * 3_300);
  const score = passed ? Math.max(35_000, 105_000 + timeBonus - Math.max(0, attempts - 1) * 15_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= DROP_CATCH_POST_PASS_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 23 ? 2 : 1;
  return {
    drillId: DROP_CATCH_POST_PASS_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: DROP_CATCH_POST_PASS_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - DROP_CATCH_POST_PASS_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Tournament-grade flipper hands! You can set up any shot from either side.' : 'Focus on cushioning the ball near the upper third of the bat before transferring.',
  };
}
