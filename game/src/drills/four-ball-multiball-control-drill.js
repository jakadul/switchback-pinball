// Drill 20 — 4-BALL MULTIBALL CONTROL: spawns 4 live steel balls simultaneously so the player
// can drill flipper separation (cradling 2 balls on one bat while shooting clean ramps with the
// opposite flipper) under real 480Hz ball-to-ball collision physics.
import { clamp } from '../core/math-and-constants.js';

export const FOUR_BALL_CONTROL_TARGET = Object.freeze({
  shotId: 'any-ramp',
  activeBalls: 4,
  ramps: Object.freeze(['trestle', 'viaduct', 'summitSpiral']),
});

export const FOUR_BALL_CONTROL_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.35,
  batContactRatioMax: 0.7,
  idealWindowMs: 65,
  feedRollTimeMs: 360,
  targetExitAngleDeg: 95,
  angleToleranceDeg: 10.0,
});

export const FOUR_BALL_CONTROL_COACHING = Object.freeze({
  setup: 'Four chrome balls launch onto the playfield together — hold one flipper up to isolate a cradle.',
  aimCue: 'Trap 1–2 balls on one flipper and pick off Timber Trestle, Stone Viaduct, or Summit Spiral cleanly.',
  recoveryTip: 'Avoid frantic double-flipping; staggered single-bat shots prevent ball-to-ball mid-air collisions.',
  commonMistakes: Object.freeze([
    'Flipping both bats simultaneously opens the center canyon and lets balls collide above the drain.',
    'Failing to burn Brass Bridge when two balls drop down the center together.',
  ]),
});

export const FOUR_BALL_MULTIBALL_CONTROL_DRILL = Object.freeze({
  id: 'four-ball-multiball-control',
  index: 19,
  title: '4-BALL MULTIBALL CONTROL',
  difficulty: 'Pro',
  category: 'Multiball Mastery',
  hint: 'Manage 4 live balls at once and sink 3 elevated ramp shots (Trestle, Viaduct, or Spiral).',
  litShot: 'trestle',
  startSteamBars: 4,
  spawnExtraBalls: 3,
  spawn: Object.freeze({ x: 43.1, y: 27.5, vx: 0, vy: -72 }),
  goal: Object.freeze({ type: 'ramp', target: 'any', count: 3 }),
  timeLimitSec: 45,
  parTimeSec: 18,
  parScore: 240_000,
  targetZone: FOUR_BALL_CONTROL_TARGET,
  timingWindow: FOUR_BALL_CONTROL_TIMING,
  coaching: FOUR_BALL_CONTROL_COACHING,
});

export function evaluateFourBallMultiballControl({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, FOUR_BALL_MULTIBALL_CONTROL_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, FOUR_BALL_MULTIBALL_CONTROL_DRILL.timeLimitSec) * 4_000);
  const score = passed ? Math.max(50_000, 145_000 + timeBonus - Math.max(0, attempts - 1) * 20_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= FOUR_BALL_MULTIBALL_CONTROL_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 30 ? 2 : 1;
  return {
    drillId: FOUR_BALL_MULTIBALL_CONTROL_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: FOUR_BALL_MULTIBALL_CONTROL_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - FOUR_BALL_MULTIBALL_CONTROL_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Ice-cold 4-ball separation! Switchyard Crossing & Grand Finale are ready.' : 'Cradle at least one ball on the opposite flipper before lining up each ramp climb.',
  };
}
