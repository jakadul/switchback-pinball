// Drill 07 — PLUNGER SKILL SHOT: calibrated spring-plunger draw calibration from the shooter lane
// (x: 50.3, y: 6.0) over the elliptical top arch into the flashing S-U-M-M-I-T rollover lane
// (or soft-plunge Super Skill Shot onto the lit Timber Trestle).
import { clamp } from '../core/math-and-constants.js';
import { BALL_START, PLUNGER, TOP_LANES } from '../table/switchback-table-layout.js';

export const PLUNGER_SKILL_TARGET = Object.freeze({
  shooterX: PLUNGER.x,
  restY: PLUNGER.restY,
  minSpeedCmS: PLUNGER.minSpeed,
  maxSpeedCmS: PLUNGER.maxSpeed,
  sweetSpotDrawMin: 0.58,
  sweetSpotDrawMax: 0.72,
  targetLanes: Object.freeze(TOP_LANES.map((l) => ({ id: l.id, x: l.x, y: l.y }))),
  skillWindowSec: 3.5,
});

export const PLUNGER_SKILL_TIMING = Object.freeze({
  holdDurationMsMin: 560,
  holdDurationMsMax: 740,
  idealDrawRatio: 0.65,
  idealLaunchSpeedCmS: Math.round(PLUNGER.minSpeed + (PLUNGER.maxSpeed - PLUNGER.minSpeed) * 0.65),
  laneChangeHint: 'Tap Left/Right flippers while the ball arcs to slide the flashing lane under it!',
});

export const PLUNGER_SKILL_COACHING = Object.freeze({
  setup: 'Steel ball rests directly on the spring plunger tip in the right-hand shooter lane.',
  aimCue: 'Pull Space/Down (or drag the shooter strip) to roughly 65% compression and release cleanly.',
  recoveryTip: 'Use Left/Right flipper lane-change mid-flight so the flashing Summit lamp meets the ball.',
  commonMistakes: Object.freeze([
    'Full 100% draw blasts past all three top lanes and shoots straight down the far-left orbit.',
    'Under-pulling below 35% fails to clear the one-way shooter gate at y=80.8.',
  ]),
});

export const PLUNGER_SKILL_SHOT_DRILL = Object.freeze({
  id: 'plunger-skill-shot',
  index: 6,
  title: 'PLUNGER SKILL SHOT',
  difficulty: 'Starter',
  category: 'Launch & Skill',
  hint: 'Pull Space/Down to ~65% draw and release to drop gently into the flashing top Summit lane.',
  litShot: 'trestle',
  startSteamBars: 0,
  spawn: Object.freeze({ x: BALL_START.x, y: BALL_START.y, vx: 0, vy: 0 }),
  goal: Object.freeze({ type: 'skill-shot', count: 1 }),
  timeLimitSec: 30,
  parTimeSec: 6,
  parScore: 150_000,
  targetZone: PLUNGER_SKILL_TARGET,
  timingWindow: PLUNGER_SKILL_TIMING,
  coaching: PLUNGER_SKILL_COACHING,
});

/** Evaluate Plunger Skill Shot draw accuracy and completion time. */
export function evaluatePlungerSkillShot({ passed = false, timeLeftSec = 0, attempts = 1, isSuper = false } = {}) {
  const elapsedSec = Math.max(0.1, PLUNGER_SKILL_SHOT_DRILL.timeLimitSec - timeLeftSec);
  const superBonus = passed && isSuper ? 45_000 : 0;
  const timeBonus = Math.round(clamp(timeLeftSec, 0, PLUNGER_SKILL_SHOT_DRILL.timeLimitSec) * 2_800);
  const attemptPenalty = Math.max(0, attempts - 1) * 18_000;
  const score = passed ? Math.max(30_000, 80_000 + timeBonus + superBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= PLUNGER_SKILL_SHOT_DRILL.parTimeSec && attempts === 1) {
      stars = 3;
      grade = 'GOLD';
    } else if (elapsedSec <= 14 && attempts <= 2) {
      stars = 2;
      grade = 'SILVER';
    } else {
      stars = 1;
      grade = 'BRONZE';
    }
  }

  return {
    drillId: PLUNGER_SKILL_SHOT_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: PLUNGER_SKILL_SHOT_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - PLUNGER_SKILL_SHOT_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Aim for ~65% draw and use flipper lane-change while the ball crests the top arch.'
      : isSuper
        ? 'SUPER SKILL SHOT! Instant +1× Steam and massive opening momentum.'
        : stars === 3
          ? 'First-try Summit Skill Shot! That gives you a free +1× Boiler Steam off every plunge.'
          : 'Skill shot landed — dial in the 65% plunger feel to hit it on the first launch for Gold.',
  };
}
