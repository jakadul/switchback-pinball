// Drill 06 — ROUNDHOUSE CENTER LOCK: surgical center-field precision shot between the S-T-E-A-M
// bank caps (x: 21.6..27.0, y: 59.8..66.5) into the Roundhouse scoop (x: 24.3, y: 64.5) to couple
// Express carriages, collect Super Jackpots, and launch Summit Wizard Mode.
import { TABLE, clamp } from '../core/math-and-constants.js';

export const ROUNDHOUSE_SCOOP_TARGET = Object.freeze({
  shotId: 'roundhouse',
  scoopX: TABLE.centerX,
  scoopY: 64.5,
  scoopRadiusCm: 1.6,
  chuteLeftWallX: 21.6,
  chuteRightWallX: 27.0,
  chuteWidthCm: 5.4,
  ejectVector: Object.freeze([-0.55, -1.0]),
});

export const ROUNDHOUSE_SCOOP_TIMING = Object.freeze({
  flipper: 'either',
  batContactRatioMin: 0.56,
  batContactRatioMax: 0.72,
  idealWindowMs: 44,
  feedRollTimeMs: 440,
  targetExitAngleDeg: 89,
  angleToleranceDeg: 5.0,
});

export const ROUNDHOUSE_SCOOP_COACHING = Object.freeze({
  setup: 'Feeds gently down the left inlane at 70 cm/s at 2× Steam pressure for controlled center aim.',
  aimCue: 'Aim right between the T and E targets of the S-T-E-A-M bank from a clean cradle release.',
  recoveryTip: 'The Roundhouse ejects southwest (-0.55, -1) straight toward the left flipper for immediate re-trap!',
  commonMistakes: Object.freeze([
    'Rushing a bouncing ball sends rebounds straight back down the center canyon.',
    'Aiming too wide clips the steel bank caps and ricochets toward the outlanes.',
  ]),
});

export const ROUNDHOUSE_SCOOP_LOCK_DRILL = Object.freeze({
  id: 'roundhouse-scoop-lock',
  index: 5,
  title: 'ROUNDHOUSE CENTER LOCK',
  difficulty: 'Intermediate',
  category: 'Center Precision',
  hint: 'Aim dead-center between the drop bank caps into the Roundhouse scoop to couple a coach.',
  litShot: 'roundhouse',
  startSteamBars: 2,
  spawn: Object.freeze({ x: 5.5, y: 27, vx: 0, vy: -70 }),
  goal: Object.freeze({ type: 'shot', target: 'roundhouse', count: 2 }),
  timeLimitSec: 40,
  parTimeSec: 15,
  parScore: 175_000,
  targetZone: ROUNDHOUSE_SCOOP_TARGET,
  timingWindow: ROUNDHOUSE_SCOOP_TIMING,
  coaching: ROUNDHOUSE_SCOOP_COACHING,
});

/** Evaluate Roundhouse Center Lock precision drill attempt. */
export function evaluateRoundhouseScoopLock({ passed = false, timeLeftSec = 0, attempts = 1, bankRicochets = 0 } = {}) {
  const elapsedSec = Math.max(0.1, ROUNDHOUSE_SCOOP_LOCK_DRILL.timeLimitSec - timeLeftSec);
  const cleanBonus = passed && bankRicochets === 0 ? 25_000 : 0;
  const timeBonus = Math.round(clamp(timeLeftSec, 0, ROUNDHOUSE_SCOOP_LOCK_DRILL.timeLimitSec) * 3_100);
  const attemptPenalty = Math.max(0, attempts - 1) * 18_000;
  const score = passed ? Math.max(35_000, 100_000 + timeBonus + cleanBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= ROUNDHOUSE_SCOOP_LOCK_DRILL.parTimeSec && attempts === 1) {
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
    drillId: ROUNDHOUSE_SCOOP_LOCK_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: ROUNDHOUSE_SCOOP_LOCK_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - ROUNDHOUSE_SCOOP_LOCK_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Trap on the left flipper first — dead-center shots demand a steady roll across the bat.'
      : stars === 3
        ? 'Pinpoint Roundhouse coupling! You can lock carriages and claim Super Jackpots on demand.'
        : 'Both Roundhouse locks seated! Re-trap the southwest eject immediately to hit Gold par.',
  };
}
