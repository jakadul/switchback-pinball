// Dual Signal Spinner angular velocity simulation (left Tunnel Signal Spinner + right Gorge
// Canyon Spinner) & full Orbit Loop detection. Shooting the left Tunnel Orbit whips `tunnelSpinner`
// and shooting the right Gorge Orbit whips `gorgeSpinner` — each blade's click count is physically
// integrated from ball entry speed with bearing friction. Completing an entry -> `orbit-summit`
// traverse awards a Full Orbit Loop bonus and Steam pressure.
import { SCORE_VALUES, STEAM_DELTAS, scaleBySteam } from './scoring-values.js';

export const SPINNER_TUNING = Object.freeze({
  speedToOmega: 0.42, // rad/s per cm/s of ball entry speed
  maxOmega: 155, // cap rad/s (~25 revs/sec)
  dragLinear: 1.85, // viscous bearing damping
  dragConstant: 12.0, // Coulomb bearing friction so spin stops crisply
  radiansPerClick: Math.PI, // two clicks per full revolution (half-turn blade flips)
  loopWindowSec: 2.6, // max seconds to complete entry -> summit -> full orbit loop
  boostDurationSec: 25.0, // R-A-I-L bank doubles both spinners for 25s
});

function createBladeState(id, side) {
  return {
    id,
    side,
    angle: 0,
    omega: 0,
    clickAccum: 0,
    spinsThisBall: 0,
    spinsTotal: 0,
  };
}

export function createSpinnerAndOrbitLoop() {
  const blades = {
    tunnelSpinner: createBladeState('tunnelSpinner', 'left'),
    gorgeSpinner: createBladeState('gorgeSpinner', 'right'),
  };

  const state = {
    spinsThisBall: 0,
    spinsTotal: 0,
    steamBucket: 0,
    boostTimer: 0,
    // Orbit loop tracking per ball id: { side: 'left'|'right', summitPassed: boolean, timer: number }
    orbitByBall: new Map(),
    loopsThisBall: 0,
    loopsTotal: 0,
    lastLoopSide: null,
    lastActiveSpinner: 'tunnelSpinner',
  };

  /** Activate R-A-I-L drop bank spinner boost (2x points per click on both spinners). */
  function boostSpinner(seconds = SPINNER_TUNING.boostDurationSec) {
    state.boostTimer = Math.max(state.boostTimer, seconds);
  }

  /** Called when a ball enters 'orbit-left-entry' (tunnelSpinner) or 'orbit-right-entry' (gorgeSpinner). */
  function onOrbitEntry(side, ballId, speed) {
    const blade = side === 'right' ? blades.gorgeSpinner : blades.tunnelSpinner;
    const addedOmega = Math.min(SPINNER_TUNING.maxOmega, Math.abs(speed) * SPINNER_TUNING.speedToOmega);
    blade.omega = Math.min(SPINNER_TUNING.maxOmega, Math.max(blade.omega, addedOmega));
    state.lastActiveSpinner = blade.id;
    state.orbitByBall.set(ballId, {
      side,
      summitPassed: false,
      timer: SPINNER_TUNING.loopWindowSec,
    });
    return { spun: addedOmega > 8, omega: blade.omega, spinnerId: blade.id };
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

  function stepBlade(blade, dt) {
    if (blade.omega <= 0) return 0;
    const dAngle = blade.omega * dt;
    blade.angle = (blade.angle + dAngle) % (Math.PI * 2);
    blade.clickAccum += dAngle;
    const decel = blade.omega * SPINNER_TUNING.dragLinear + SPINNER_TUNING.dragConstant;
    blade.omega = Math.max(0, blade.omega - decel * dt);
    const clicks = Math.floor(blade.clickAccum / SPINNER_TUNING.radiansPerClick);
    if (clicks > 0) {
      blade.clickAccum -= clicks * SPINNER_TUNING.radiansPerClick;
      blade.spinsThisBall += clicks;
      blade.spinsTotal += clicks;
    }
    return clicks;
  }

  /**
   * Step both spinners' angular deceleration and return any clicks scored this tick.
   */
  function update(dt, steamMultiplier = 1) {
    state.boostTimer = Math.max(0, state.boostTimer - dt);

    for (const [ballId, track] of state.orbitByBall.entries()) {
      track.timer -= dt;
      if (track.timer <= 0) state.orbitByBall.delete(ballId);
    }

    const leftClicks = stepBlade(blades.tunnelSpinner, dt);
    const rightClicks = stepBlade(blades.gorgeSpinner, dt);
    const clicks = leftClicks + rightClicks;
    if (clicks <= 0) return { clicks: 0, leftClicks: 0, rightClicks: 0, points: 0, steamGain: 0 };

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

    return {
      clicks,
      leftClicks,
      rightClicks,
      spinnerId: rightClicks > leftClicks ? 'gorgeSpinner' : 'tunnelSpinner',
      points,
      steamGain,
      boosted: state.boostTimer > 0,
    };
  }

  function resetForNewBall() {
    for (const blade of Object.values(blades)) {
      blade.omega = 0;
      blade.clickAccum = 0;
      blade.spinsThisBall = 0;
    }
    state.spinsThisBall = 0;
    state.steamBucket = 0;
    state.loopsThisBall = 0;
    state.orbitByBall.clear();
  }

  function resetAll() {
    resetForNewBall();
    for (const blade of Object.values(blades)) {
      blade.angle = 0;
      blade.spinsTotal = 0;
    }
    state.spinsTotal = 0;
    state.loopsTotal = 0;
    state.boostTimer = 0;
    state.lastLoopSide = null;
    state.lastActiveSpinner = 'tunnelSpinner';
  }

  function snapshot() {
    const primary = blades.tunnelSpinner;
    const secondary = blades.gorgeSpinner;
    return {
      // Backward-compatible top-level fields for V5 3D tunnel spinner & HUD
      angle: primary.angle,
      omega: Math.max(primary.omega, secondary.omega),
      spinning: primary.omega > 2 || secondary.omega > 2,
      boosted: state.boostTimer > 0,
      boostTimer: state.boostTimer,
      spinsThisBall: state.spinsThisBall,
      spinsTotal: state.spinsTotal,
      loopsThisBall: state.loopsThisBall,
      loopsTotal: state.loopsTotal,
      lastActiveSpinner: state.lastActiveSpinner,
      spinners: {
        tunnelSpinner: {
          id: primary.id,
          side: primary.side,
          angle: primary.angle,
          omega: primary.omega,
          spinning: primary.omega > 2,
          spinsThisBall: primary.spinsThisBall,
          spinsTotal: primary.spinsTotal,
        },
        gorgeSpinner: {
          id: secondary.id,
          side: secondary.side,
          angle: secondary.angle,
          omega: secondary.omega,
          spinning: secondary.omega > 2,
          spinsThisBall: secondary.spinsThisBall,
          spinsTotal: secondary.spinsTotal,
        },
      },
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
