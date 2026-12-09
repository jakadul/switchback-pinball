// Drill 04 — TUNNEL ORBIT LOOP: early right-flipper drive up the far-left granite Tunnel Orbit
// (x: 0..4.4, y: 50), whipping the Signal Spinner and relighting the left Canyon Kickback.
import { clamp } from '../core/math-and-constants.js';

export const TUNNEL_ORBIT_TARGET = Object.freeze({
  shotId: 'tunnel',
  sensorId: 'orbit-left-entry',
  laneMinX: 0.0,
  laneMaxX: 4.4,
  sensorY: 50.0,
  laneWidthCm: 4.4,
  spinnerY: 54.0,
  minLoopSpeedCmS: 205,
});

export const TUNNEL_ORBIT_TIMING = Object.freeze({
  flipper: 'right',
  batContactRatioMin: 0.25,
  batContactRatioMax: 0.44,
  idealWindowMs: 54,
  feedRollTimeMs: 410,
  targetExitAngleDeg: 124,
  angleToleranceDeg: 6.0,
});

export const TUNNEL_ORBIT_COACHING = Object.freeze({
  setup: 'Ball rolls down the right inlane at 78 cm/s to give brisk momentum for an early snap.',
  aimCue: 'Flip early off the inner-mid section of the right bat to shoot tight along the left cabinet wall.',
  recoveryTip: 'A full Tunnel Orbit loops the top arch into the S-U-M-M-I-T lanes and relights Kickback!',
  commonMistakes: Object.freeze([
    'Waiting too long pushes the shot right into the Timber Trestle post or R-A-I-L bank.',
    'Glancing off the left orbit guide drops the ball fast toward the left slingshot.',
  ]),
});

export const TUNNEL_ORBIT_WHIP_DRILL = Object.freeze({
  id: 'tunnel-orbit-whip',
  index: 3,
  title: 'TUNNEL ORBIT LOOP',
  difficulty: 'Starter',
  category: 'Outer Orbits',
  hint: 'Rip the ball up the far-left Tunnel Orbit from the right flipper to whip the Signal Spinner.',
  litShot: 'tunnel',
  startSteamBars: 1,
  spawn: Object.freeze({ x: 43.1, y: 28, vx: 0, vy: -78 }),
  goal: Object.freeze({ type: 'shot', target: 'tunnel', count: 2 }),
  timeLimitSec: 35,
  parTimeSec: 13,
  parScore: 135_000,
  targetZone: TUNNEL_ORBIT_TARGET,
  timingWindow: TUNNEL_ORBIT_TIMING,
  coaching: TUNNEL_ORBIT_COACHING,
});

/** Evaluate Tunnel Orbit Loop drill performance and spinner momentum. */
export function evaluateTunnelOrbitWhip({ passed = false, timeLeftSec = 0, attempts = 1, spinnerClicks = 0 } = {}) {
  const elapsedSec = Math.max(0.1, TUNNEL_ORBIT_WHIP_DRILL.timeLimitSec - timeLeftSec);
  const spinBonus = Math.min(25_000, spinnerClicks * 1_200);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, TUNNEL_ORBIT_WHIP_DRILL.timeLimitSec) * 2_900);
  const attemptPenalty = Math.max(0, attempts - 1) * 14_000;
  const score = passed ? Math.max(25_000, 82_000 + timeBonus + spinBonus - attemptPenalty) : 0;

  let stars = 0;
  let grade = 'RETRY';
  if (passed) {
    if (elapsedSec <= TUNNEL_ORBIT_WHIP_DRILL.parTimeSec && attempts === 1) {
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
    drillId: TUNNEL_ORBIT_WHIP_DRILL.id,
    passed,
    stars,
    grade,
    score,
    parScore: TUNNEL_ORBIT_WHIP_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - TUNNEL_ORBIT_WHIP_DRILL.parTimeSec).toFixed(2)),
    feedback: !passed
      ? 'Snap earlier on the right flipper so the trajectory hugs the far-left wood rail.'
      : stars === 3
        ? 'Screaming Tunnel Orbit loops! That shot also relights your Canyon Kickback in live play.'
        : 'Two clean Tunnel Orbits — aim for crisp early release to spin the blade harder for Gold.',
  };
}
