// Signal Spinner angular velocity simulation & full Orbit Loop detection.
// Shooting the left Tunnel Orbit or right Gorge Orbit whips the brass signal spinner — its click
// count is physically integrated from ball entry speed with realistic bearing friction. Crossing
// an orbit entry sensor, passing the top `orbit-summit` switch and rounding the opposite arch
// completes a Full Orbit Loop for bonus points and Steam pressure.
import { SCORE_VALUES, STEAM_DELTAS, scaleBySteam } from './scoring-values.js';

export const SPINNER_TUNING = Object.freeze({
  speedToOmega: 0.42, // rad/s per cm/s of ball entry speed
  maxOmega: 155, // cap rad/s (~25 revs/sec)
  dragLinear: 1.85, // viscous bearing damping
  dragConstant: 12.0, // Coulomb bearing friction so spin stops crisply
  radiansPerClick: Math.PI, // two clicks per full revolution (half-turn blade flips)
  loopWindowSec: 2.6, // max seconds to complete entry -> summit -> full orbit loop
  boostDurationSec: 25.0, // R-A-I-L bank doubles spinner value for 25s
});

export function createSpinnerAndOrbitLoop() {
  const state = {
    angle: 0,
    omega: 0,
    clickAccum: 0,
    spinsThisBall: 0,
    spinsTotal: 0,
    steamBucket: 0,
    boostTimer: 0,
    // Orbit loop tracking per ball id: { side: 'left'|'right', summitPassed: boolean, timer: number }
    orbitByBall: new Map(),
    loopsThisBall: 0,
    loopsTotal: 0,
    lastLoopSide: null,
  };

  /** Activate R-A-I-L drop bank spinner boost (2x points per spinner click). */
  function boostSpinner(seconds = SPINNER_TUNING.boostDurationSec) {
    state.boostTimer = Math.max(state.boostTimer, seconds);
  }

  /** Called when a ball enters 'orbit-left-entry' or 'orbit-right-entry'. */
  function onOrbitEntry(side, ballId, speed) {
    const addedOmega = Math.min(SPINNER_TUNING.maxOmega, Math.abs(speed) * SPINNER_TUNING.speedToOmega);
    state.omega = Math.min(SPINNER_TUNING.maxOmega, Math.max(state.omega, addedOmega));
    state.orbitByBall.set(ballId, {
      side,
      summitPassed: false,
      timer: SPINNER_TUNING.loopWindowSec,
    });
    return { spun: addedOmega > 8, omega: state.omega };
  }

  /** Called when a ball crosses the top-arch 'orbit-summit' sensor. */
  function onOrbitSummit(ballId, steamMultiplier = 1) {
    const track = state.orbitByBall.get(ballId);
    if (!track || track.summitPassed) return null;
    track.summitPassed = true;
    state.loopsThisBall += 1;
    state.loopsTotal += 1;
    state.lastLoopSide = track.side;
    state.orbitByBall.delete(ballId);
    const points = scaleBySteam(SCORE_VALUES.fullOrbitLoop, steamMultiplier);
    return {
      completed: true,
      side: track.side,
      points,
      steamGain: STEAM_DELTAS.orbitLoop,
      loopsThisBall: state.loopsThisBall,
      loopsTotal: state.loopsTotal,
    };
  }

  /**
   * Step spinner angular deceleration and return any clicks scored this tick.
   */
  function update(dt, steamMultiplier = 1) {
    state.boostTimer = Math.max(0, state.boostTimer - dt);

    for (const [ballId, track] of state.orbitByBall.entries()) {
      track.timer -= dt;
      if (track.timer <= 0) state.orbitByBall.delete(ballId);
    }

    if (state.omega <= 0) return { clicks: 0, points: 0, steamGain: 0 };

    const dAngle = state.omega * dt;
    state.angle = (state.angle + dAngle) % (Math.PI * 2);
    state.clickAccum += dAngle;

    const decel = state.omega * SPINNER_TUNING.dragLinear + SPINNER_TUNING.dragConstant;
    state.omega = Math.max(0, state.omega - decel * dt);

    const clicks = Math.floor(state.clickAccum / SPINNER_TUNING.radiansPerClick);
    if (clicks <= 0) return { clicks: 0, points: 0, steamGain: 0 };

    state.clickAccum -= clicks * SPINNER_TUNING.radiansPerClick;
    state.spinsThisBall += clicks;
    state.spinsTotal += clicks;
    state.steamBucket += clicks;

    const perClick = state.boostTimer > 0 ? SCORE_VALUES.spinnerClickBoosted : SCORE_VALUES.spinnerClickBase;
    const points = scaleBySteam(perClick * clicks, steamMultiplier);

    let steamGain = 0;
    while (state.steamBucket >= 10) {
      state.steamBucket -= 10;
      steamGain += STEAM_DELTAS.spinnerTenClicks;
    }

    return { clicks, points, steamGain, boosted: state.boostTimer > 0 };
  }

  function resetForNewBall() {
    state.omega = 0;
    state.clickAccum = 0;
    state.spinsThisBall = 0;
    state.steamBucket = 0;
    state.loopsThisBall = 0;
    state.orbitByBall.clear();
  }

  function resetAll() {
    resetForNewBall();
    state.angle = 0;
    state.spinsTotal = 0;
    state.loopsTotal = 0;
    state.boostTimer = 0;
    state.lastLoopSide = null;
  }

  function snapshot() {
    return {
      angle: state.angle,
      omega: state.omega,
      spinning: state.omega > 2,
      boosted: state.boostTimer > 0,
      boostTimer: state.boostTimer,
      spinsThisBall: state.spinsThisBall,
      spinsTotal: state.spinsTotal,
      loopsThisBall: state.loopsThisBall,
      loopsTotal: state.loopsTotal,
    };
  }

  return {
    boostSpinner,
    onOrbitEntry,
    onOrbitSummit,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
