// Drill 22 — FIVE STEAM DOME CHURN: trains feeding the upper 5-bumper cluster (3 main boiler
// domes + 2 outer Upper Signal Bumpers) via orbits and controlled nudges to rapidly qualify
// Overpressure 3-Ball Steam Frenzy Multiball.
import { clamp } from '../core/math-and-constants.js';

export const FIVE_DOME_TARGET = Object.freeze({
  shotId: 'steam-domes',
  bumperCount: 5,
  signalBumpers: Object.freeze(['dome-signal-west', 'dome-signal-east']),
  mainBumpers: Object.freeze(['dome-west', 'dome-east', 'dome-summit']),
  targetHits: 10,
});

export const FIVE_DOME_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.5,
  batContactRatioMax: 0.78,
  idealWindowMs: 60,
  feedRollTimeMs: 380,
  targetExitAngleDeg: 90,
  angleToleranceDeg: 11.0,
});

export const FIVE_DOME_COACHING = Object.freeze({
  setup: 'Ball enters the upper 5-dome boiler cluster above the turntable.',
  aimCue: 'Use light nudges [X / . / ↑] while the ball bounces among the 5 domes, and re-feed via Tunnel or Gorge orbits.',
  recoveryTip: 'The two outer Upper Signal Bumpers kick at 218 cm/s — watch fast exits down the center.',
  commonMistakes: Object.freeze([
    'Triple-nudging in rapid succession trips TILT warnings — space your nudges smoothly.',
    'Letting a fast dome exit drop straight between the flippers without cradling.',
  ]),
});

export const FIVE_DOME_STEAM_CHURN_DRILL = Object.freeze({
  id: 'five-dome-steam-churn',
  index: 21,
  title: 'FIVE-DOME STEAM CHURN',
  difficulty: 'Starter',
  category: 'Upper Playfield',
  hint: 'Rack up 10 pop bumper hits across the 5 Steam Domes & Upper Signal Bumpers.',
  litShot: 'tunnel',
  startSteamBars: 3,
  spawn: Object.freeze({ x: 24.3, y: 92.5, vx: 18, vy: -45 }),
  goal: Object.freeze({ type: 'bumper-hits', target: 'any', count: 10 }),
  timeLimitSec: 34,
  parTimeSec: 12,
  parScore: 145_000,
  targetZone: FIVE_DOME_TARGET,
  timingWindow: FIVE_DOME_TIMING,
  coaching: FIVE_DOME_COACHING,
});

export function evaluateFiveDomeSteamChurn({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, FIVE_DOME_STEAM_CHURN_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, FIVE_DOME_STEAM_CHURN_DRILL.timeLimitSec) * 3_000);
  const score = passed ? Math.max(25_000, 90_000 + timeBonus - Math.max(0, attempts - 1) * 14_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= FIVE_DOME_STEAM_CHURN_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 22 ? 2 : 1;
  return {
    drillId: FIVE_DOME_STEAM_CHURN_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: FIVE_DOME_STEAM_CHURN_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - FIVE_DOME_STEAM_CHURN_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Boiler roaring! Only 5 more hits in live play sparks Overpressure 3-Ball Frenzy.' : 'Re-enter the 5-dome nest through either outer orbit whenever the ball drops out.',
  };
}
