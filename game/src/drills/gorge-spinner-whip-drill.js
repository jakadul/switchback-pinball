// Drill 17 — GORGE CANYON SPINNER WHIP: maximum-RPM right-orbit rip targeting the second
// playfield spinner (`gorgeSpinner` at x = 46.4, y = 54) from the left flipper tip.
import { clamp } from '../core/math-and-constants.js';

export const GORGE_SPINNER_TARGET = Object.freeze({
  shotId: 'gorge',
  spinnerId: 'gorgeSpinner',
  centerX: 46.4,
  centerY: 54.0,
  targetClicks: 14,
  idealEntrySpeedCmS: 270,
});

export const GORGE_SPINNER_TIMING = Object.freeze({
  flipper: 'left',
  batContactRatioMin: 0.62,
  batContactRatioMax: 0.84,
  idealWindowMs: 44,
  feedRollTimeMs: 420,
  targetExitAngleDeg: 58,
  angleToleranceDeg: 5.5,
});

export const GORGE_SPINNER_COACHING = Object.freeze({
  setup: 'Ball feeds down the left inlane; Gorge Canyon Spinner sits straight up the far-right outer lane.',
  aimCue: 'Snap cleanly off the outer-mid left bat so the ball enters the right orbit at 260+ cm/s.',
  recoveryTip: 'A full-speed orbit loops around the top arch and drops down Tunnel Orbit back onto your left bat.',
  commonMistakes: Object.freeze([
    'Early contact sends the ball onto Stone Viaduct instead of the right spinner chute.',
    'Slow tip nudges spin the blade only 4–5 times instead of ripping 10+ clicks in one shot.',
  ]),
});

export const GORGE_SPINNER_WHIP_DRILL = Object.freeze({
  id: 'gorge-spinner-whip',
  index: 16,
  title: 'GORGE SPINNER WHIP',
  difficulty: 'Starter',
  category: 'Orbits & Spinners',
  hint: 'Rip the right Gorge Canyon Spinner for 14 total clicks from the left flipper.',
  litShot: 'gorge',
  startSteamBars: 2,
  spawn: Object.freeze({ x: 5.5, y: 27.5, vx: 0, vy: -76 }),
  goal: Object.freeze({ type: 'spinner-clicks', target: 'gorgeSpinner', count: 14 }),
  timeLimitSec: 32,
  parTimeSec: 11,
  parScore: 155_000,
  targetZone: GORGE_SPINNER_TARGET,
  timingWindow: GORGE_SPINNER_TIMING,
  coaching: GORGE_SPINNER_COACHING,
});

export function evaluateGorgeSpinnerWhip({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, GORGE_SPINNER_WHIP_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, GORGE_SPINNER_WHIP_DRILL.timeLimitSec) * 3_200);
  const score = passed ? Math.max(30_000, 95_000 + timeBonus - Math.max(0, attempts - 1) * 14_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= GORGE_SPINNER_WHIP_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 20 ? 2 : 1;
  return {
    drillId: GORGE_SPINNER_WHIP_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: GORGE_SPINNER_WHIP_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - GORGE_SPINNER_WHIP_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Screaming Gorge Spinner RPM! Combine with R-A-I-L 2× boost for huge steam & points.' : 'Hit cleanly off the outer-mid left bat to maximize ball velocity through the blade.',
  };
}
