// Drill 35 — UPPER SIGNAL DOME CHURN: focuses on hitting the 2 high-voltage outer Upper Signal
// Bumpers (`dome-signal-west` & `dome-signal-east`) to spike Steam pressure and trigger Overpressure.
import { clamp } from '../core/math-and-constants.js';

export const SIGNAL_DOME_TARGET = Object.freeze({
  shotId: 'signal-bumper',
  bumpers: Object.freeze(['dome-signal-west', 'dome-signal-east']),
  kickSpeedCmS: 218,
  targetHits: 4,
});

export const SIGNAL_DOME_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.45,
  batContactRatioMax: 0.78,
  idealWindowMs: 58,
  feedRollTimeMs: 370,
  targetExitAngleDeg: 90,
  angleToleranceDeg: 10.0,
});

export const SIGNAL_DOME_COACHING = Object.freeze({
  setup: 'Ball enters the high-voltage outer Upper Signal Bumpers flanking the 3 boiler domes.',
  aimCue: 'Feed either outer orbit or gently nudge [X / .] while inside the upper nest to chain 4 Upper Signal Bumper hits.',
  recoveryTip: 'Signal Bumpers kick faster (218 cm/s) than main boiler domes — prepare to trap sharp exits.',
  commonMistakes: Object.freeze([
    'Letting the ball exit down the center without resetting orbit pressure.',
    'Forgetting that both Tunnel and Gorge orbits drop straight into the Upper Signal Bumpers.',
  ]),
});

export const SIGNAL_DOME_CHURN_DRILL = Object.freeze({
  id: 'signal-dome-churn',
  index: 34,
  title: 'UPPER SIGNAL DOME CHURN',
  difficulty: 'Pro',
  category: 'Upper Playfield',
  hint: 'Score 4 hits directly on the outer Upper Signal West & East Bumpers.',
  litShot: 'gorge',
  startSteamBars: 3,
  spawn: Object.freeze({ x: 17.5, y: 92.0, vx: 12, vy: -46 }),
  goal: Object.freeze({ type: 'signal-bumper', target: 'signal', count: 4 }),
  timeLimitSec: 38,
  parTimeSec: 15,
  parScore: 190_000,
  targetZone: SIGNAL_DOME_TARGET,
  timingWindow: SIGNAL_DOME_TIMING,
  coaching: SIGNAL_DOME_COACHING,
});

export function evaluateSignalDomeChurn({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, SIGNAL_DOME_CHURN_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, SIGNAL_DOME_CHURN_DRILL.timeLimitSec) * 3_500);
  const score = passed ? Math.max(35_000, 120_000 + timeBonus - Math.max(0, attempts - 1) * 16_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= SIGNAL_DOME_CHURN_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 25 ? 2 : 1;
  return {
    drillId: SIGNAL_DOME_CHURN_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: SIGNAL_DOME_CHURN_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - SIGNAL_DOME_CHURN_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'High-voltage Upper Signal surge mastered!' : 'Keep feeding Tunnel and Gorge orbits to recycle the ball into both outer Signal Bumpers.',
  };
}
