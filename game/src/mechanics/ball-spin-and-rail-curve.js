// Ball Spin & Rail Curve Analyzer: computes physical rolling angular velocity (rad/s), lateral
// side-spin (English) imparted by angled flipper/rubber strikes, centrifugal wireform rail banking
// G-loads along the elevated Timber Trestle and Stone Viaduct, and surface slip ratio.
import { BALL, GRAVITY, clamp, hypot2 } from '../core/math-and-constants.js';

export const SPIN_CONSTANTS = Object.freeze({
  ballRadiusCm: BALL.radius,
  ballMassKg: BALL.massKg,
  playfieldFrictionMu: 0.14,
  rubberSpinTransfer: 0.38,
  sideSpinDecayPerSec: 2.6,
  maxSideSpinRadS: 85,
  railCurveRadiusCm: 18.5,
});

/** Compute pure-rolling angular speed (rad/s) and RPM for a 27 mm steel ball. */
export function rollingSpinFromVelocity(vx, vy) {
  const speed = hypot2(vx, vy);
  const omega = speed / SPIN_CONSTANTS.ballRadiusCm;
  const rpm = (omega * 60) / (2 * Math.PI);
  return {
    speedCmS: speed,
    omegaRadS: omega,
    rpm: Math.round(rpm),
  };
}

/** Estimate centrifugal banking load (in g) on elevated ramp wireform rails. */
export function computeRailBankingLoad(speedCmS, curveRadiusCm = SPIN_CONSTANTS.railCurveRadiusCm) {
  const r = Math.max(4, curveRadiusCm);
  const centripetalAcc = (speedCmS * speedCmS) / r;
  const gLoad = centripetalAcc / GRAVITY;
  const bankAngleDeg = (Math.atan(gLoad) * 180) / Math.PI;
  return {
    gLoad: Number(gLoad.toFixed(2)),
    bankAngleDeg: Number(bankAngleDeg.toFixed(1)),
  };
}

/**
 * Deterministic ball-spin and rail-curve tracker synchronized to the 240Hz physics state.
 */
export function createBallSpinAndRailCurveTracker() {
  const spinByBall = new Map();
  let peakRpm = 0;
  let peakRailG = 0;
  let totalRevolutions = 0;

  function ensure(ballId) {
    let entry = spinByBall.get(ballId);
    if (!entry) {
      entry = { sideSpinZ: 0, omegaX: 0, omegaY: 0, rpm: 0, railG: 0, slipRatio: 0 };
      spinByBall.set(ballId, entry);
    }
    return entry;
  }

  /** Impart lateral English spin from glancing flipper or rubber-post contacts. */
  function onTangentialImpact(ballId, impactSpeed = 0, directionSign = 1) {
    const entry = ensure(ballId);
    const delta = (impactSpeed / SPIN_CONSTANTS.ballRadiusCm) * SPIN_CONSTANTS.rubberSpinTransfer * 0.12 * directionSign;
    entry.sideSpinZ = clamp(
      entry.sideSpinZ + delta,
      -SPIN_CONSTANTS.maxSideSpinRadS,
      SPIN_CONSTANTS.maxSideSpinRadS,
    );
    return entry.sideSpinZ;
  }

  /** Step spin kinematics across all active balls on the 240Hz clock. */
  function update(dt, balls = []) {
    const decay = Math.exp(-SPIN_CONSTANTS.sideSpinDecayPerSec * dt);
    for (const ball of balls) {
      if (!ball.active) continue;
      const entry = ensure(ball.id);
      const roll = rollingSpinFromVelocity(ball.vx, ball.vy);
      entry.omegaX = -ball.vy / SPIN_CONSTANTS.ballRadiusCm;
      entry.omegaY = ball.vx / SPIN_CONSTANTS.ballRadiusCm;
      entry.rpm = roll.rpm;
      entry.sideSpinZ *= decay;

      const revs = (roll.omegaRadS * dt) / (2 * Math.PI);
      totalRevolutions += revs;
      if (roll.rpm > peakRpm) peakRpm = roll.rpm;

      if (ball.ramp) {
        const rail = computeRailBankingLoad(Math.abs(ball.ramp.v || roll.speedCmS));
        entry.railG = rail.gLoad;
        if (rail.gLoad > peakRailG) peakRailG = rail.gLoad;
      } else {
        entry.railG = 0;
      }

      const spinSpeed = Math.abs(entry.sideSpinZ) * SPIN_CONSTANTS.ballRadiusCm;
      entry.slipRatio = roll.speedCmS > 5 ? Number(clamp(spinSpeed / roll.speedCmS, 0, 1).toFixed(2)) : 0;
    }
  }

  function reset() {
    spinByBall.clear();
    peakRpm = 0;
    peakRailG = 0;
    totalRevolutions = 0;
  }

  function snapshot(primaryBallId = null) {
    const primary = primaryBallId !== null ? spinByBall.get(primaryBallId) ?? null : null;
    return {
      peakRpm,
      peakRailG: Number(peakRailG.toFixed(2)),
      totalRevolutions: Number(totalRevolutions.toFixed(1)),
      primary: primary
        ? {
            rpm: primary.rpm,
            sideSpinRadS: Number(primary.sideSpinZ.toFixed(1)),
            railG: primary.railG,
            slipRatio: primary.slipRatio,
          }
        : { rpm: 0, sideSpinRadS: 0, railG: 0, slipRatio: 0 },
    };
  }

  return {
    onTangentialImpact,
    update,
    reset,
    snapshot,
  };
}
