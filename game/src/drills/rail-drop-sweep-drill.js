// Drill 11 — R-A-I-L BANK SWEEP: angled cross-table drop-target bank along the left orbit guide
// (x: 4.9, y: 56.0..66.4). Completing the 4-target R-A-I-L bank supercharges the Signal Spinner
// to 2× (1,500 × Steam per click!) and satisfies Signal Switchyard's interlocking gate.
import { clamp } from '../core/math-and-constants.js';
import { DROP_BANKS } from '../table/switchback-table-layout.js';

const RAIL_TARGETS = DROP_BANKS.rail;

export const RAIL_BANK_TARGET = Object.freeze({
  bankId: 'rail',
  letters: 'RAIL',
  targetCount: RAIL_TARGETS.length,
  wallX: RAIL_TARGETS[0].ax,
  spanMaxY: RAIL_TARGETS[0].ay,
  spanMinY: RAIL_TARGETS[RAIL_TARGETS.length - 1].by,
  spinnerBoostReward: 2,
});

export const RAIL_BANK_TIMING = Object.freeze({
  flipper: 'right',
  batContactRatioMin: 0.28,
  batContactRatioMax: 0.50,
  idealWindowMs: 56,
  reboundVectorHint: 'Deflects across toward the right inlane and slingshot — be ready to trap.',
});

export const RAIL_BANK_COACHING = Object.freeze({
  setup: 'Ball rolls cleanly down the right inlane at 74 cm/s onto the right flipper.',
  aimCue: 'Snap slightly earlier than Timber Trestle from the right flipper (or sharp left backhand) to sweep the vertical R-A-I-L wall.',
  recoveryTip: 'Glancing upward hits often drop two adjacent R-A-I-L targets in a single sweeping shot!',
  commonMistakes: Object.freeze([
    'Aiming too steeply climbs the Timber Trestle ramp right beside the R-A-I-L bank.',
    'Ignoring the angled ricochet off the left wall can catch the right outlane off-guard.',
  ]),
});

export const RAIL_DROP_SWEEP_DRILL = Object.freeze({
  id: 'rail-drop-sweep',
  index: 10,
  title: 'R-A-I-L BANK SWEEP',
  difficulty: 'Intermediate',
  category: 'Drop Targets',
  hint: 'Backhand or cross-shoot 3 targets on the left R-A-I-L drop bank to supercharge the Spinner.',
  litShot: 'tunnel',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 43.1, y: 27.5, vx: 0, vy: -74 }),
  goal: Object.freeze({ type: 'drop-bank-hits', target: 'rail', count: 3 }),
  timeLimitSec: 40,
  parTimeSec: 15,
  parScore: 165_000,
  targetZone: RAIL_BANK_TARGET,
  timingWindow: RAIL_BANK_TIMING,
  coaching: RAIL_BANK_COACHING,
});

/** Evaluate R-A-I-L Bank Sweep accuracy and multi-drop sweep efficiency. */
export function evaluateRailDropSweep({ passed = false, timeLeftSec = 0, attempts = 1, clearedAllFour = false } = {}) {
  const elapsedSec = Math.max(0.1, RAIL_DROP_SWEEP_DRILL.timeLimitSec - timeLeftSec);
  const sweepBonus = passed && clearedAllFour ? 28_000 : 0;
  const timeBonus = Math.round(clamp(timeLeftSec, 0, RAIL_DROP_SWEEP_DRILL.timeLimitSec) * 2_800);
  const attemptPenalty = Math.max(0, attempts - 1) * 16_000;
  const score = passed ? Math.max(30_000, 92_000 + timeBonus + sweepBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= RAIL_DROP_SWEEP_DRILL.parTimeSec && attempts === 1) {
      stars = 3;
      grade = 'GOLD';
    } else if (elapsedSec <= 25 && attempts <= 2) {
      stars = 2;
      grade = 'SILVER';
    } else {
      stars = 1;
      grade = 'BRONZE';
    }
  }

  return {
    drillId: RAIL_DROP_SWEEP_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: RAIL_DROP_SWEEP_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - RAIL_DROP_SWEEP_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Release slightly earlier than Timber Trestle on the right bat to graze up the vertical R-A-I-L bank.'
      : stars === 3
        ? 'Clean R-A-I-L sweep! Pair this with Tunnel Orbit in live play for huge 2× Spinner runs.'
        : 'R-A-I-L hits recorded! Try glancing upward shots to knock two targets per swing for Gold.',
  };
}
