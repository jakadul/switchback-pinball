// Drill 34 — SLINGSHOT NUDGE CONTROL: trains surviving fast lower slingshot rebounds with
// composed cabinet nudges [X / . / ↑] and immediate flipper control without triggering TILT.
import { clamp } from '../core/math-and-constants.js';

export const SLINGSHOT_NUDGE_TARGET = Object.freeze({
  shotId: 'slingshot-recover',
  slingshots: Object.freeze(['sling-left', 'sling-right']),
  targetRecoveries: 2,
});

export const SLINGSHOT_NUDGE_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.12,
  batContactRatioMax: 0.6,
  idealWindowMs: 55,
  feedRollTimeMs: 280,
  targetExitAngleDeg: 0,
  angleToleranceDeg: 15.0,
});

export const SLINGSHOT_NUDGE_COACHING = Object.freeze({
  setup: 'Ball drops toward the active lower slingshot zone where rapid kicks threaten the outlanes.',
  aimCue: 'Absorb slingshot kicks using light horizontal nudges [X / .] and recover with a clean flipper trap or shot.',
  recoveryTip: 'One crisp nudge away from an outlane post saves more balls than frantic flipping.',
  commonMistakes: Object.freeze([
    'Stacking 3 heavy nudges inside 4 seconds trips a full cabinet TILT.',
    'Holding flippers down flat while a slingshot fires straight across toward the opposite outlane.',
  ]),
});

export const SLINGSHOT_NUDGE_CONTROL_DRILL = Object.freeze({
  id: 'slingshot-nudge-control',
  index: 33,
  title: 'SLINGSHOT NUDGE CONTROL',
  difficulty: 'Starter',
  category: 'Defense & Recovery',
  hint: 'Survive lower slingshot kicks and record 2 clean slingshot rebounds or flipper recoveries.',
  litShot: 'trestle',
  startSteamBars: 2,
  spawn: Object.freeze({ x: 14.5, y: 38.5, vx: -28, vy: -58 }),
  goal: Object.freeze({ type: 'slingshot-recover', target: 'any', count: 2 }),
  timeLimitSec: 34,
  parTimeSec: 12,
  parScore: 150_000,
  targetZone: SLINGSHOT_NUDGE_TARGET,
  timingWindow: SLINGSHOT_NUDGE_TIMING,
  coaching: SLINGSHOT_NUDGE_COACHING,
});

export function evaluateSlingshotNudgeControl({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, SLINGSHOT_NUDGE_CONTROL_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, SLINGSHOT_NUDGE_CONTROL_DRILL.timeLimitSec) * 3_100);
  const score = passed ? Math.max(30_000, 95_000 + timeBonus - Math.max(0, attempts - 1) * 14_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= SLINGSHOT_NUDGE_CONTROL_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 22 ? 2 : 1;
  return {
    drillId: SLINGSHOT_NUDGE_CONTROL_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: SLINGSHOT_NUDGE_CONTROL_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - SLINGSHOT_NUDGE_CONTROL_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Calm hands under slingshot fire! Outlanes have no chance.' : 'Tap a light cabinet nudge right before the ball reaches the slingshot rubber post.',
  };
}
