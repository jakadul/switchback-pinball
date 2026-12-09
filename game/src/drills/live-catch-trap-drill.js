// Drill 09 — LIVE CATCH & CRADLE: pro-level pinball flipper control drill.
// Fires a fast 165 cm/s steel ball straight at the left flipper (x=18.5, y=46, vy=-165). Holding
// the bat raised just prior to impact absorbs kinetic energy into a dead-stop Live Catch or Cradle.
import { clamp } from '../core/math-and-constants.js';
import { FLIPPERS } from '../table/switchback-table-layout.js';

const LEFT_BAT = FLIPPERS[0];

export const LIVE_CATCH_TARGET = Object.freeze({
  flipperId: LEFT_BAT.id,
  pivotX: LEFT_BAT.x,
  pivotY: LEFT_BAT.y,
  batLengthCm: LEFT_BAT.length,
  upAngleRad: LEFT_BAT.upAngle,
  incomingSpeedCmS: 165,
  liveCatchThresholdCmS: 42,
});

export const LIVE_CATCH_TIMING = Object.freeze({
  leadRaiseWindowMs: 45,
  dropCatchReleaseWindowMs: 35,
  cradleSettleDurationMs: 280,
  acceptedTechniques: Object.freeze(['live-catch', 'cradle', 'drop-catch']),
});

export const LIVE_CATCH_COACHING = Object.freeze({
  setup: 'Fast center-left rebound plunges down at 165 cm/s directly onto the left flipper face.',
  aimCue: 'Snap and HOLD the left flipper up right before contact (Live Catch), or keep it raised to absorb into a Cradle.',
  recoveryTip: 'Once cradled, release gently to roll the ball to your exact aiming sweet spot for Timber Trestle or Viaduct.',
  commonMistakes: Object.freeze([
    'Swinging upward at the exact moment of impact launches an uncontrolled wild shot.',
    'Releasing too early after catching lets the ball bounce straight off the slingshot.',
  ]),
});

export const LIVE_CATCH_TRAP_DRILL = Object.freeze({
  id: 'live-catch-trap',
  index: 8,
  title: 'LIVE CATCH & CRADLE',
  difficulty: 'Pro',
  category: 'Flipper Mastery',
  hint: 'Hold a flipper fully raised just before a fast ball arrives to absorb its energy into a Live Catch or Cradle.',
  litShot: 'trestle',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 18.5, y: 46, vx: 0, vy: -165 }),
  goal: Object.freeze({ type: 'control', count: 1 }),
  timeLimitSec: 30,
  parTimeSec: 5,
  parScore: 185_000,
  targetZone: LIVE_CATCH_TARGET,
  timingWindow: LIVE_CATCH_TIMING,
  coaching: LIVE_CATCH_COACHING,
});

/** Evaluate Live Catch / Cradle absorption quality and control discipline. */
export function evaluateLiveCatchTrap({ passed = false, timeLeftSec = 0, attempts = 1, technique = 'cradle' } = {}) {
  const elapsedSec = Math.max(0.1, LIVE_CATCH_TRAP_DRILL.timeLimitSec - timeLeftSec);
  const techBonus = passed ? (technique === 'live-catch' ? 40_000 : technique === 'drop-catch' ? 32_000 : 18_000) : 0;
  const timeBonus = Math.round(clamp(timeLeftSec, 0, LIVE_CATCH_TRAP_DRILL.timeLimitSec) * 2_600);
  const attemptPenalty = Math.max(0, attempts - 1) * 18_000;
  const score = passed ? Math.max(40_000, 95_000 + timeBonus + techBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= LIVE_CATCH_TRAP_DRILL.parTimeSec && attempts === 1) {
      stars = 3;
      grade = 'GOLD';
    } else if (elapsedSec <= 12 && attempts <= 2) {
      stars = 2;
      grade = 'SILVER';
    } else {
      stars = 1;
      grade = 'BRONZE';
    }
  }

  return {
    drillId: LIVE_CATCH_TRAP_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: LIVE_CATCH_TRAP_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - LIVE_CATCH_TRAP_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Keep the left flipper held solidly up as the ball arrives — let the rubber deaden the speed.'
      : technique === 'live-catch'
        ? 'Silk-smooth LIVE CATCH! Zero bounce, instant aiming control.'
        : 'Ball tamed into a clean cradle! Time the flipper lift right before contact for a Live Catch.',
  };
}
