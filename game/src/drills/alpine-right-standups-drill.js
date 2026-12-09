// Drill 16 — I-N-E RIGHT STANDUPS: mirrored low-angle left-flipper drill sweeping the three
// east-wall standup targets (I, N, E at x = 47.85, y = 32.7..39.6) to finish A-L-P-I-N-E.
import { clamp } from '../core/math-and-constants.js';

export const ALPINE_RIGHT_TARGET = Object.freeze({
  shotId: 'alpine-right',
  wallX: 47.85,
  yMin: 32.7,
  yMax: 39.6,
  letters: Object.freeze(['I', 'N', 'E']),
});

export const ALPINE_RIGHT_TIMING = Object.freeze({
  flipper: 'left',
  batContactRatioMin: 0.68,
  batContactRatioMax: 0.9,
  idealWindowMs: 42,
  feedRollTimeMs: 440,
  targetExitAngleDeg: 34,
  angleToleranceDeg: 8.0,
});

export const ALPINE_RIGHT_COACHING = Object.freeze({
  setup: 'Ball rolls down the left inlane across the left flipper for late-tip east-wall strikes.',
  aimCue: 'Delay until the outer tip of the left bat to drive flat into the east I-N-E standups.',
  recoveryTip: 'Be ready to cradle on the right bat after the rebound drops below the slingshot.',
  commonMistakes: Object.freeze([
    'Early snaps miss high into the Gorge Orbit entrance.',
    'Uncontrolled rebounds off the right slingshot can kick toward the right outlane.',
  ]),
});

export const ALPINE_RIGHT_STANDUPS_DRILL = Object.freeze({
  id: 'alpine-right-standups',
  index: 15,
  title: 'I-N-E EAST STANDUPS',
  difficulty: 'Intermediate',
  category: 'Standup Targets',
  hint: 'Tag the east wall I-N-E standup bank 3 times from the late tip of the left flipper.',
  litShot: 'gorge',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 5.5, y: 27.0, vx: 0, vy: -70 }),
  goal: Object.freeze({ type: 'standup-bank', target: 'alpine-right', count: 3 }),
  timeLimitSec: 36,
  parTimeSec: 15,
  parScore: 150_000,
  targetZone: ALPINE_RIGHT_TARGET,
  timingWindow: ALPINE_RIGHT_TIMING,
  coaching: ALPINE_RIGHT_COACHING,
});

export function evaluateAlpineRightStandups({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, ALPINE_RIGHT_STANDUPS_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, ALPINE_RIGHT_STANDUPS_DRILL.timeLimitSec) * 2_900);
  const score = passed ? Math.max(25_000, 95_000 + timeBonus - Math.max(0, attempts - 1) * 14_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= ALPINE_RIGHT_STANDUPS_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 24 ? 2 : 1;
  return {
    drillId: ALPINE_RIGHT_STANDUPS_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: ALPINE_RIGHT_STANDUPS_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - ALPINE_RIGHT_STANDUPS_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Complete east-wall mastery! Pair with A-L-P for +1× bonus & 4-Ball Switchyard.' : 'Hold off a hair longer on the left flipper to stay below the right orbit deflector.',
  };
}
