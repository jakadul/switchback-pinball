// Drill 29 — WIZARD MODE SURVIVAL: launches 4 live chrome balls at 5× Steam so players drill
// high-tempo wizard survival, Brass Bridge emergency saves, and clean ramp jackpots under pressure.
import { clamp } from '../core/math-and-constants.js';

export const WIZARD_SURVIVAL_TARGET = Object.freeze({
  shotId: 'wizard-ramps',
  activeBalls: 4,
  rampsRequired: 4,
  startSteamBars: 5,
});

export const WIZARD_SURVIVAL_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.35,
  batContactRatioMax: 0.72,
  idealWindowMs: 55,
  feedRollTimeMs: 360,
  targetExitAngleDeg: 90,
  angleToleranceDeg: 9.0,
});

export const WIZARD_SURVIVAL_COACHING = Object.freeze({
  setup: 'Four active balls launch simultaneously with 5× Steam boiler pressure ready for Brass Bridge saves.',
  aimCue: 'Cradle on one flipper while firing elevated ramps (Trestle, Viaduct, or Summit Spiral) with the free bat.',
  recoveryTip: 'Press [SPACE] to raise the Brass Drain Bridge whenever two balls converge on the center canyon.',
  commonMistakes: Object.freeze([
    'Forgetting you have 5× Steam available for an instant 8-second Brass Bridge center shield.',
    'Shooting into traffic when another ball is descending down the ramp lane.',
  ]),
});

export const WIZARD_MODE_SURVIVAL_DRILL = Object.freeze({
  id: 'wizard-mode-survival',
  index: 28,
  title: '4-BALL WIZARD SURVIVAL',
  difficulty: 'Master',
  category: 'Wizard Mastery',
  hint: 'Survive 4-ball storm chaos and complete 4 elevated ramp jackpots before time expires.',
  litShot: 'viaduct',
  startSteamBars: 5,
  spawnExtraBalls: 3,
  spawn: Object.freeze({ x: 43.1, y: 27.5, vx: 0, vy: -74 }),
  goal: Object.freeze({ type: 'ramp', target: 'any', count: 4 }),
  timeLimitSec: 50,
  parTimeSec: 20,
  parScore: 300_000,
  targetZone: WIZARD_SURVIVAL_TARGET,
  timingWindow: WIZARD_SURVIVAL_TIMING,
  coaching: WIZARD_SURVIVAL_COACHING,
});

export function evaluateWizardModeSurvival({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, WIZARD_MODE_SURVIVAL_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, WIZARD_MODE_SURVIVAL_DRILL.timeLimitSec) * 4_600);
  const score = passed ? Math.max(65_000, 170_000 + timeBonus - Math.max(0, attempts - 1) * 22_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= WIZARD_MODE_SURVIVAL_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 34 ? 2 : 1;
  return {
    drillId: WIZARD_MODE_SURVIVAL_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: WIZARD_MODE_SURVIVAL_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - WIZARD_MODE_SURVIVAL_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Grand Trans-Alpine Finale caliber! Unshakeable 4-ball command.' : 'Trap on one side and use [SPACE] Brass Bridge proactively when center traffic builds.',
  };
}
