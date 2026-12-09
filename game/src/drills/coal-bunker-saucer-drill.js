// Drill 14 — COAL BUNKER SAUCER: precision shot from the left flipper up into the upper-right
// Coal Bunker kickout saucer (x: 39.2, y: 83.2) that qualifies Coal Bunker 2-Ball Stoker Multiball.
import { clamp } from '../core/math-and-constants.js';

export const COAL_BUNKER_TARGET = Object.freeze({
  shotId: 'coal-bunker',
  centerX: 39.2,
  centerY: 83.2,
  scoopRadiusCm: 1.55,
  ejectAngleDeg: -145,
});

export const COAL_BUNKER_TIMING = Object.freeze({
  flipper: 'left',
  batContactRatioMin: 0.48,
  batContactRatioMax: 0.72,
  idealWindowMs: 52,
  feedRollTimeMs: 410,
  targetExitAngleDeg: 70,
  angleToleranceDeg: 6.5,
});

export const COAL_BUNKER_COACHING = Object.freeze({
  setup: 'Ball settles down the left inlane onto the left flipper; Coal Bunker Saucer sits upper-right past the east signal dome.',
  aimCue: 'Snap cleanly off the upper-mid left bat to arc through the east dome corridor into the Coal Bunker cup.',
  recoveryTip: 'The saucer kicks down-left at 162 cm/s — hold the left flipper ready for a smooth catch.',
  commonMistakes: Object.freeze([
    'Shooting too early clips Stone Viaduct mouth posts instead of threading the upper-right chute.',
    'Shooting too late rolls up the far-right Gorge Orbit past the saucer.',
  ]),
});

export const COAL_BUNKER_SAUCER_DRILL = Object.freeze({
  id: 'coal-bunker-saucer',
  index: 13,
  title: 'COAL BUNKER SAUCER',
  difficulty: 'Intermediate',
  category: 'Saucers & Locks',
  hint: 'Sink 2 clean shots into the upper-right Coal Bunker Saucer to fuel Stoker Multiball.',
  litShot: 'viaduct',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 5.5, y: 27.5, vx: 0, vy: -74 }),
  goal: Object.freeze({ type: 'saucer', target: 'coal-bunker', count: 2 }),
  timeLimitSec: 40,
  parTimeSec: 16,
  parScore: 165_000,
  targetZone: COAL_BUNKER_TARGET,
  timingWindow: COAL_BUNKER_TIMING,
  coaching: COAL_BUNKER_COACHING,
});

export function evaluateCoalBunkerSaucer({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, COAL_BUNKER_SAUCER_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, COAL_BUNKER_SAUCER_DRILL.timeLimitSec) * 3_100);
  const score = passed ? Math.max(30_000, 105_000 + timeBonus - Math.max(0, attempts - 1) * 15_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= COAL_BUNKER_SAUCER_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 26 ? 2 : 1;
  return {
    drillId: COAL_BUNKER_SAUCER_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: COAL_BUNKER_SAUCER_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - COAL_BUNKER_SAUCER_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Dead-eye anthracite stoking! Coal Bunker 2-Ball Stoker is yours.' : 'Wait a beat longer on the left flipper to clear the east dome skirt.',
  };
}
