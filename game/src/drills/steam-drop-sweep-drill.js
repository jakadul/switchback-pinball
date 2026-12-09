// Drill 10 — S-T-E-A-M BANK SWEEP: center drop-target bank precision drill across the 5 targets
// guarding the Roundhouse (x: 17.8..30.8, y: 58.6). Clearing all 5 S-T-E-A-M drops in live play
// both qualifies a Roundhouse carriage lock AND relights the left Canyon Kickback.
import { clamp } from '../core/math-and-constants.js';
import { DROP_BANKS } from '../table/switchback-table-layout.js';

const STEAM_TARGETS = DROP_BANKS.steam;

export const STEAM_BANK_TARGET = Object.freeze({
  bankId: 'steam',
  letters: 'STEAM',
  targetCount: STEAM_TARGETS.length,
  spanMinX: STEAM_TARGETS[0].ax,
  spanMaxX: STEAM_TARGETS[STEAM_TARGETS.length - 1].bx,
  bankY: STEAM_TARGETS[0].ay,
  reboundDanger: 'high',
});

export const STEAM_BANK_TIMING = Object.freeze({
  flipper: 'both',
  leftFlipperCoverage: Object.freeze(['E', 'A', 'M']),
  rightFlipperCoverage: Object.freeze(['S', 'T', 'E']),
  idealWindowMs: 65,
  reboundReturnMs: 490,
});

export const STEAM_BANK_COACHING = Object.freeze({
  setup: 'Feeds cleanly down the left inlane at 74 cm/s with all 5 S-T-E-A-M targets standing.',
  aimCue: 'Strike off-center (S/T from right flipper, A/M from left flipper) so rebounds deflect to the flippers instead of straight down the middle!',
  recoveryTip: 'Keep one finger near B/E for a Brass Bridge Save whenever you attack center drop targets.',
  commonMistakes: Object.freeze([
    'Shooting the center E target square-on without readiness invites straight center-canyon returns.',
    'Flailing both flippers simultaneously forfeits clean aim at the remaining outer letters.',
  ]),
});

export const STEAM_DROP_SWEEP_DRILL = Object.freeze({
  id: 'steam-drop-sweep',
  index: 9,
  title: 'S-T-E-A-M BANK SWEEP',
  difficulty: 'Intermediate',
  category: 'Drop Targets',
  hint: 'Knock down 3 targets on the center S-T-E-A-M drop bank guarding the Roundhouse.',
  litShot: 'roundhouse',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 5.5, y: 27.5, vx: 0, vy: -74 }),
  goal: Object.freeze({ type: 'drop-bank-hits', target: 'steam', count: 3 }),
  timeLimitSec: 40,
  parTimeSec: 14,
  parScore: 165_000,
  targetZone: STEAM_BANK_TARGET,
  timingWindow: STEAM_BANK_TIMING,
  coaching: STEAM_BANK_COACHING,
});

/** Evaluate S-T-E-A-M Bank Sweep drill speed and rebound safety. */
export function evaluateSteamDropSweep({ passed = false, timeLeftSec = 0, attempts = 1, clearedAllFive = false } = {}) {
  const elapsedSec = Math.max(0.1, STEAM_DROP_SWEEP_DRILL.timeLimitSec - timeLeftSec);
  const sweepBonus = passed && clearedAllFive ? 30_000 : 0;
  const timeBonus = Math.round(clamp(timeLeftSec, 0, STEAM_DROP_SWEEP_DRILL.timeLimitSec) * 2_800);
  const attemptPenalty = Math.max(0, attempts - 1) * 16_000;
  const score = passed ? Math.max(30_000, 92_000 + timeBonus + sweepBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= STEAM_DROP_SWEEP_DRILL.parTimeSec && attempts === 1) {
      stars = 3;
      grade = 'GOLD';
    } else if (elapsedSec <= 24 && attempts <= 2) {
      stars = 2;
      grade = 'SILVER';
    } else {
      stars = 1;
      grade = 'BRONZE';
    }
  }

  return {
    drillId: STEAM_DROP_SWEEP_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: STEAM_DROP_SWEEP_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - STEAM_DROP_SWEEP_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Attack the angled S/T and A/M outer letters first for safe flipper returns.'
      : stars === 3
        ? 'Crisp S-T-E-A-M sweep! In matches, finishing all 5 lights your Roundhouse Lock and Kickback.'
        : 'Targets dropped! Trap rebounds quickly to sweep 3 drops inside 14 s for Gold.',
  };
}
