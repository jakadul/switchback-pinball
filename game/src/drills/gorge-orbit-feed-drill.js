// Drill 05 — GORGE ORBIT SHOT: crisp late-flipper sweep from the left bat up the far-right Gorge
// Orbit (x: 44.2..48.6, y: 50), feeding the upper arch, top S-U-M-M-I-T rollover lanes, and the
// upper-right Express Flipper corridor.
import { TABLE, clamp, mirrorX } from '../core/math-and-constants.js';

export const GORGE_ORBIT_TARGET = Object.freeze({
  shotId: 'gorge',
  sensorId: 'orbit-right-entry',
  laneMinX: mirrorX(4.4),
  laneMaxX: TABLE.playWidth,
  sensorY: 50.0,
  laneWidthCm: 4.4,
  minLoopSpeedCmS: 210,
});

export const GORGE_ORBIT_TIMING = Object.freeze({
  flipper: 'left',
  batContactRatioMin: 0.66,
  batContactRatioMax: 0.88,
  idealWindowMs: 50,
  feedRollTimeMs: 415,
  targetExitAngleDeg: 56,
  angleToleranceDeg: 6.0,
});

export const GORGE_ORBIT_COACHING = Object.freeze({
  setup: 'Ball descends the left inlane at 78 cm/s onto the left flipper.',
  aimCue: 'Let the ball travel well out toward the tip of the left flipper before snapping.',
  recoveryTip: 'Watch the return around the left arch — holding the left flipper cushions fast drops.',
  commonMistakes: Object.freeze([
    'Flipping mid-bat sends the ball onto the Stone Viaduct ramp instead of the outer Gorge lane.',
    'Waiting a fraction too late drops the ball straight off the flipper tip into the center drain.',
  ]),
});

export const GORGE_ORBIT_FEED_DRILL = Object.freeze({
  id: 'gorge-orbit-feed',
  index: 4,
  title: 'GORGE ORBIT SHOT',
  difficulty: 'Starter',
  category: 'Outer Orbits',
  hint: 'Late-flip from the left flipper to send the ball clean up the right Gorge Orbit.',
  litShot: 'gorge',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 5.5, y: 28, vx: 0, vy: -78 }),
  goal: Object.freeze({ type: 'shot', target: 'gorge', count: 2 }),
  timeLimitSec: 35,
  parTimeSec: 13,
  parScore: 135_000,
  targetZone: GORGE_ORBIT_TARGET,
  timingWindow: GORGE_ORBIT_TIMING,
  coaching: GORGE_ORBIT_COACHING,
});

/** Evaluate Gorge Orbit Shot drill execution and tip-timing accuracy. */
export function evaluateGorgeOrbitFeed({ passed = false, timeLeftSec = 0, attempts = 1, fullLoops = 0 } = {}) {
  const elapsedSec = Math.max(0.1, GORGE_ORBIT_FEED_DRILL.timeLimitSec - timeLeftSec);
  const loopBonus = fullLoops * 14_000;
  const timeBonus = Math.round(clamp(timeLeftSec, 0, GORGE_ORBIT_FEED_DRILL.timeLimitSec) * 2_900);
  const attemptPenalty = Math.max(0, attempts - 1) * 14_000;
  const score = passed ? Math.max(25_000, 84_000 + timeBonus + loopBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= GORGE_ORBIT_FEED_DRILL.parTimeSec && attempts === 1) {
      stars = 3;
      grade = 'GOLD';
    } else if (elapsedSec <= 22 && attempts <= 2) {
      stars = 2;
      grade = 'SILVER';
    } else {
      stars = 1;
      grade = 'BRONZE';
    }
  }

  return {
    drillId: GORGE_ORBIT_FEED_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: GORGE_ORBIT_FEED_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - GORGE_ORBIT_FEED_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Be patient on the left flipper — strike from the outer third of the rubber to hug the right wall.'
      : stars === 3
        ? 'Laser-sharp Gorge Orbits! Great setup for top S-U-M-M-I-T rollover multipliers.'
        : 'Both Gorge Orbits made — tighten your late-flip cadence to clear under 13 s for Gold.',
  };
}
