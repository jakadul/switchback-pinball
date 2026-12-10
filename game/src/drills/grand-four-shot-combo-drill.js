// Drill 25 — GRAND 4-SHOT COMBO: chains 4 consecutive named shots inside the dynamic 480Hz combo
// window to land one of SWITCHBACK's 24 legendary 4-shot Grand Switchback combos (96 combos total).
import { clamp } from '../core/math-and-constants.js';

export const GRAND_FOUR_SHOT_TARGET = Object.freeze({
  shotId: 'four-shot-combo',
  exampleLine: Object.freeze(['trestle', 'viaduct', 'summitSpiral', 'roundhouse']),
  catalogSize: 96,
  fourShotCount: 24,
});

export const GRAND_FOUR_SHOT_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.35,
  batContactRatioMax: 0.72,
  idealWindowMs: 42,
  feedRollTimeMs: 400,
  targetExitAngleDeg: 92,
  angleToleranceDeg: 6.5,
});

export const GRAND_FOUR_SHOT_COACHING = Object.freeze({
  setup: 'Ball drops to the right inlane with 4× Steam ready for a 4-shot Grand Switchback cascade.',
  aimCue: 'Link Trestle → Viaduct → Summit Spiral → Roundhouse (or 4 alternating crossing ramps) without losing flow.',
  recoveryTip: 'Every elevated ramp extends the combo timer by +1.35 s, giving you clean flipper timing.',
  commonMistakes: Object.freeze([
    'Trapping on the flipper past 3.5 seconds allows the 4-shot chain window to expire.',
    'Hitting a dead bounce off the center turntable pier breaks the consecutive shot sequence.',
  ]),
});

export const GRAND_FOUR_SHOT_COMBO_DRILL = Object.freeze({
  id: 'grand-four-shot-combo',
  index: 24,
  title: 'GRAND 4-SHOT COMBO',
  difficulty: 'Master',
  category: 'Switchback Combos',
  hint: 'Land a legendary 4-shot named Grand Switchback combo chain in one continuous run.',
  litShot: 'trestle',
  startSteamBars: 4,
  spawn: Object.freeze({ x: 43.1, y: 27.5, vx: 0, vy: -74 }),
  goal: Object.freeze({ type: 'four-shot-combo', target: 'any', count: 1 }),
  timeLimitSec: 46,
  parTimeSec: 18,
  parScore: 280_000,
  targetZone: GRAND_FOUR_SHOT_TARGET,
  timingWindow: GRAND_FOUR_SHOT_TIMING,
  coaching: GRAND_FOUR_SHOT_COACHING,
});

export function evaluateGrandFourShotCombo({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, GRAND_FOUR_SHOT_COMBO_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, GRAND_FOUR_SHOT_COMBO_DRILL.timeLimitSec) * 4_500);
  const score = passed ? Math.max(60_000, 160_000 + timeBonus - Math.max(0, attempts - 1) * 20_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= GRAND_FOUR_SHOT_COMBO_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 30 ? 2 : 1;
  return {
    drillId: GRAND_FOUR_SHOT_COMBO_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: GRAND_FOUR_SHOT_COMBO_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - GRAND_FOUR_SHOT_COMBO_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Legendary 4-shot Grand Switchback mastery across the 96-combo atlas!' : 'Shoot off the wireform return in motion to chain all 4 legs cleanly.',
  };
}
