// Drill 30 — 12-MULTIBALL SEPARATION: spawns 3 live balls to practice separating traffic into
// upper Steam Domes while scoring clean elevated ramp jackpots across all 12 Multiball Modes.
import { clamp } from '../core/math-and-constants.js';

export const MULTIBALL_SEPARATION_TARGET = Object.freeze({
  shotId: 'bumper-or-ramp',
  activeBalls: 3,
  targetHits: 5,
});

export const MULTIBALL_SEPARATION_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.36,
  batContactRatioMax: 0.74,
  idealWindowMs: 60,
  feedRollTimeMs: 360,
  targetExitAngleDeg: 95,
  angleToleranceDeg: 10.5,
});

export const MULTIBALL_SEPARATION_COACHING = Object.freeze({
  setup: 'Three live steel balls enter the playfield at 4× Steam — ideal pacing for 3-ball multiball separation.',
  aimCue: 'Send one ball high into the 5-dome nest while trapping the others to line up crisp ramp jackpots.',
  recoveryTip: 'Keeping one ball occupied in the upper domes buys 3 full seconds of single-ball clarity down low.',
  commonMistakes: Object.freeze([
    'Letting all three balls clump together in the lower slingshot triangle.',
    'Releasing a cradled ball before the upper ball has cleared the slingshot zone.',
  ]),
});

export const TWELVE_MULTIBALL_SEPARATION_DRILL = Object.freeze({
  id: 'twelve-multiball-separation',
  index: 29,
  title: 'MULTIBALL TRAFFIC SEPARATION',
  difficulty: 'Pro',
  category: 'Multiball Mastery',
  hint: 'Keep 3 balls separated and score 5 combined upper Steam Dome hits or elevated ramp climbs.',
  litShot: 'trestle',
  startSteamBars: 4,
  spawnExtraBalls: 2,
  spawn: Object.freeze({ x: 7.9, y: 27.5, vx: 0, vy: -74 }),
  goal: Object.freeze({ type: 'bumper-or-ramp', target: 'any', count: 5 }),
  timeLimitSec: 40,
  parTimeSec: 14,
  parScore: 215_000,
  targetZone: MULTIBALL_SEPARATION_TARGET,
  timingWindow: MULTIBALL_SEPARATION_TIMING,
  coaching: MULTIBALL_SEPARATION_COACHING,
});

export function evaluateTwelveMultiballSeparation({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, TWELVE_MULTIBALL_SEPARATION_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, TWELVE_MULTIBALL_SEPARATION_DRILL.timeLimitSec) * 3_700);
  const score = passed ? Math.max(40_000, 125_000 + timeBonus - Math.max(0, attempts - 1) * 16_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= TWELVE_MULTIBALL_SEPARATION_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 24 ? 2 : 1;
  return {
    drillId: TWELVE_MULTIBALL_SEPARATION_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: TWELVE_MULTIBALL_SEPARATION_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - TWELVE_MULTIBALL_SEPARATION_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Textbook multiball traffic separation!' : 'Send one ball high into the domes to clear space for clean lower-flipper ramp shots.',
  };
}
