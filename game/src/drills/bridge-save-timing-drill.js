// Drill 08 — BRASS BRIDGE TIMING: SWITCHBACK's signature active risk/reward survival maneuver.
// A steel ball drops straight down the center canyon (x=24.3, y=42, vy=-85). Trigger Burn Steam
// ([B]/[E]/[W]) early enough to account for the 0.18 s pneumatic rise time, burning 2 Steam bars
// to bounce the ball safely off the raised Brass Drain Bridge post (x=24.3, y=7.2).
import { TABLE, clamp } from '../core/math-and-constants.js';
import { DRAIN } from '../table/switchback-table-layout.js';

export const BRIDGE_SAVE_TARGET = Object.freeze({
  postX: DRAIN.bridge.x,
  postY: DRAIN.bridge.y,
  postRadiusCm: DRAIN.bridge.r,
  drainY: DRAIN.y,
  steamCostBars: 2,
  pneumaticRiseSec: 0.18,
  activeDurationSec: 8.0,
});

export const BRIDGE_SAVE_TIMING = Object.freeze({
  spawnY: 42.0,
  spawnVy: -85.0,
  estimatedDropToPostSec: 0.36,
  latestSafeTriggerY: 23.0,
  idealTriggerWindowMs: 180,
  actionKeys: Object.freeze(['KeyB', 'KeyE', 'KeyW']),
});

export const BRIDGE_SAVE_COACHING = Object.freeze({
  setup: 'Starts with 3× Boiler Steam and a center-canyon ball heading straight between the flippers.',
  aimCue: 'Press B, E, or W before the ball passes the slingshot tips (y≈23) so the post locks up in 0.18 s.',
  recoveryTip: 'The brass post stays raised for 8 seconds — use that window to aim aggressively at the center Roundhouse!',
  commonMistakes: Object.freeze([
    'Waiting until the ball is already between the flippers leaves less than 0.18 s for the pneumatic rise.',
    'Triggering when below 2 Steam bars refuses the lift — always watch your orange boiler segments.',
  ]),
});

export const BRIDGE_SAVE_TIMING_DRILL = Object.freeze({
  id: 'bridge-save-timing',
  index: 7,
  title: 'BRASS BRIDGE TIMING',
  difficulty: 'Starter',
  category: 'Survival & Saves',
  hint: 'A ball drops straight down the middle! Hit B or E early (0.18s rise) to burn 2 Steam and bounce it back.',
  litShot: 'roundhouse',
  startSteamBars: 3,
  spawn: Object.freeze({ x: TABLE.centerX, y: 42, vx: 0, vy: -85 }),
  goal: Object.freeze({ type: 'bridge-save', count: 1 }),
  timeLimitSec: 25,
  parTimeSec: 4,
  parScore: 145_000,
  targetZone: BRIDGE_SAVE_TARGET,
  timingWindow: BRIDGE_SAVE_TIMING,
  coaching: BRIDGE_SAVE_COACHING,
});

/** Evaluate Brass Bridge Save anticipation timing and reaction efficiency. */
export function evaluateBridgeSaveTiming({ passed = false, timeLeftSec = 0, attempts = 1, reactionMarginMs = 120 } = {}) {
  const elapsedSec = Math.max(0.1, BRIDGE_SAVE_TIMING_DRILL.timeLimitSec - timeLeftSec);
  const anticipationBonus = passed && reactionMarginMs >= 80 ? 24_000 : 0;
  const timeBonus = Math.round(clamp(timeLeftSec, 0, BRIDGE_SAVE_TIMING_DRILL.timeLimitSec) * 2_400);
  const attemptPenalty = Math.max(0, attempts - 1) * 20_000;
  const score = passed ? Math.max(35_000, 85_000 + timeBonus + anticipationBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= BRIDGE_SAVE_TIMING_DRILL.parTimeSec && attempts === 1) {
      stars = 3;
      grade = 'GOLD';
    } else if (elapsedSec <= 10 && attempts <= 2) {
      stars = 2;
      grade = 'SILVER';
    } else {
      stars = 1;
      grade = 'BRONZE';
    }
  }

  return {
    drillId: BRIDGE_SAVE_TIMING_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: BRIDGE_SAVE_TIMING_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - BRIDGE_SAVE_TIMING_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Anticipate the center drain earlier — the brass post needs 0.18 s to rise into blocking height.'
      : stars === 3
        ? 'Ice-cold Brass Bridge rescue! Remember: spending 2 Steam is always cheaper than losing a ball.'
        : 'Saved the ball! Trigger earlier on the very first drop to earn Gold par.',
  };
}
