// Drill 15 — A-L-P LEFT STANDUPS: low-angle right-flipper accuracy drill targeting the three
// west-wall standup targets (A, L, P at x = 0.75, y = 32.7..39.6) without risking a left outlane drain.
import { clamp } from '../core/math-and-constants.js';

export const ALPINE_LEFT_TARGET = Object.freeze({
  shotId: 'alpine-left',
  wallX: 0.75,
  yMin: 32.7,
  yMax: 39.6,
  letters: Object.freeze(['A', 'L', 'P']),
});

export const ALPINE_LEFT_TIMING = Object.freeze({
  flipper: 'right',
  batContactRatioMin: 0.68,
  batContactRatioMax: 0.9,
  idealWindowMs: 42,
  feedRollTimeMs: 440,
  targetExitAngleDeg: 146,
  angleToleranceDeg: 8.0,
});

export const ALPINE_LEFT_COACHING = Object.freeze({
  setup: 'Ball rolls across the right flipper toward the tip for a flat cross-table strike.',
  aimCue: 'Let the ball travel late down the right bat and rip flat across into the west A-L-P wall.',
  recoveryTip: 'Watch the rebound off the west standups — nudge slightly right if it heads toward the left outlane.',
  commonMistakes: Object.freeze([
    'Flipping too early shoots up into Tunnel Orbit instead of the lower A-L-P standup bank.',
    'Not nudging after a flat rebound can bounce the ball across the separator post.',
  ]),
});

export const ALPINE_LEFT_STANDUPS_DRILL = Object.freeze({
  id: 'alpine-left-standups',
  index: 14,
  title: 'A-L-P WEST STANDUPS',
  difficulty: 'Intermediate',
  category: 'Standup Targets',
  hint: 'Tag the west wall A-L-P standup bank 3 times with late right-flipper cross-shots.',
  litShot: 'tunnel',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 43.1, y: 27.0, vx: 0, vy: -70 }),
  goal: Object.freeze({ type: 'standup-bank', target: 'alpine-left', count: 3 }),
  timeLimitSec: 36,
  parTimeSec: 15,
  parScore: 150_000,
  targetZone: ALPINE_LEFT_TARGET,
  timingWindow: ALPINE_LEFT_TIMING,
  coaching: ALPINE_LEFT_COACHING,
});

export function evaluateAlpineLeftStandups({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, ALPINE_LEFT_STANDUPS_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, ALPINE_LEFT_STANDUPS_DRILL.timeLimitSec) * 2_900);
  const score = passed ? Math.max(25_000, 95_000 + timeBonus - Math.max(0, attempts - 1) * 14_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= ALPINE_LEFT_STANDUPS_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 24 ? 2 : 1;
  return {
    drillId: ALPINE_LEFT_STANDUPS_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: ALPINE_LEFT_STANDUPS_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - ALPINE_LEFT_STANDUPS_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Razor-sharp west wall control! Halfway to Switchyard 4-Ball.' : 'Wait for the ball to reach the outer third of the right flipper for a flatter line.',
  };
}
