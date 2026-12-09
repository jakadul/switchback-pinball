// Opening Ball Save grace period and authentic analog plumb-bob Tilt pendulum.
// Ball Save protects against unfair early drains (12s on launch, 15s on multiball start) by
// auto-launching a replacement ball. Nudging shakes the cabinet and swings a real damped 2D
// plumb bob: two warnings let a skilled player save balls with controlled taps; a third hard
// swing trips TILT, locking out flippers, scoring and end-of-ball bonus until the ball drains.
import { clamp } from '../core/math-and-constants.js';

export const BALL_SAVE_TUNING = Object.freeze({
  launchGraceSec: 12.0,
  multiballGraceSec: 15.0,
  warningFlashSec: 3.0,
});

export const TILT_TUNING = Object.freeze({
  nudgeCooldownSec: 0.22,
  nudgeImpulseSpeed: 36, // cm/s lateral/upward jolt applied to free balls
  pendulumStiffness: 20, // restoring spring constant (natural period ~1.40s)
  pendulumDamping: 1.5, // smooth decay so spaced nudges (>1.8s apart) settle safely
  nudgeKickAmplitude: 4.6, // velocity injected per unit-strength nudge (1 normal nudge peaks ~0.81)
  ringContactRadius: 1.0, // plumb bob touches the brass tilt ring at r >= 1
  contactDebounceSec: 0.42, // one swing can only register one warning contact
  warningsBeforeTilt: 2, // 2 warnings, 3rd contact = TILT
  maxWarningsDecaySec: 18.0, // pendulum ring contact history stays per ball
  shakeDecaySec: 0.25,
});

/**
 * Manages Ball Save timers and analog plumb-bob Tilt physics.
 */
export function createBallSaveAndTilt() {
  const state = {
    ballSaveTimer: 0,
    ballSaveArmed: false,
    ballSavesUsed: 0,
    // Plumb-bob pendulum coordinates in normalized ring space (ring at radius 1.0)
    bobX: 0,
    bobY: 0,
    bobVx: 0,
    bobVy: 0,
    warnings: 0,
    tilted: false,
    nudgeCooldown: 0,
    contactDebounce: 0,
    shakeX: 0,
    shakeY: 0,
    shakeTimer: 0,
    nudgeCount: 0,
  };

  function armBallSave(seconds = BALL_SAVE_TUNING.launchGraceSec) {
    state.ballSaveTimer = Math.max(state.ballSaveTimer, seconds);
    state.ballSaveArmed = true;
  }

  /**
   * Check whether a draining ball should be saved automatically.
   * Returns true if Ball Save rescues the ball (caller should place & auto-launch it).
   */
  function consumeBallSaveIfActive({ inMultiball = false } = {}) {
    if (state.tilted) return false;
    if (state.ballSaveTimer <= 0) return false;
    state.ballSavesUsed += 1;
    // In single-ball play, a save trims remaining grace so one ball cannot loop forever.
    if (!inMultiball) state.ballSaveTimer = Math.min(state.ballSaveTimer, 2.0);
    return true;
  }

  /**
   * Apply a directional cabinet nudge: dirX in [-1, 1], dirY in [0, 1].
   * Pushes all free, active, non-ramp balls and kicks the plumb-bob pendulum.
   */
  function applyNudge(dirX, dirY, balls = [], { strength = 1 } = {}) {
    if (state.tilted) return { ok: false, reason: 'tilted', warning: false, tilted: true };
    if (state.nudgeCooldown > 0) return { ok: false, reason: 'cooldown', warning: false, tilted: false };

    const len = Math.hypot(dirX, dirY) || 1;
    const nx = dirX / len;
    const ny = dirY / len;
    const s = clamp(strength, 0.3, 1.4);

    // Cabinet moves in (nx, ny); free balls receive apparent impulse + slight upward lift.
    for (const ball of balls) {
      if (!ball.active || ball.frozen || ball.ramp) continue;
      ball.vx += nx * TILT_TUNING.nudgeImpulseSpeed * s;
      ball.vy += ny * TILT_TUNING.nudgeImpulseSpeed * 0.85 * s;
    }

    // Kick the suspended plumb bob; rapid cabinet shakes amplify existing swing energy rather
    // than accidentally phase-cancelling a swinging bob back to stillness.
    const kick = TILT_TUNING.nudgeKickAmplitude * s;
    const prevSpeed = Math.hypot(state.bobVx, state.bobVy);
    const kvx = -nx * kick;
    const kvy = -ny * kick;
    const dot = state.bobVx * kvx + state.bobVy * kvy;
    if (dot < 0 && prevSpeed > 0.2) {
      // Cabinet shake rattles the pivot in phase with current swing so repeated slams always escalate
      const sx = state.bobVx / prevSpeed;
      const sy = state.bobVy / prevSpeed;
      state.bobVx += sx * kick * 0.95 + kvx * 0.2;
      state.bobVy += sy * kick * 0.95 + kvy * 0.2;
    } else {
      state.bobVx += kvx;
      state.bobVy += kvy;
    }
    state.nudgeCooldown = TILT_TUNING.nudgeCooldownSec;
    state.shakeX = nx * s;
    state.shakeY = ny * s;
    state.shakeTimer = TILT_TUNING.shakeDecaySec;
    state.nudgeCount += 1;

    // Immediate swing check for fast double-nudges
    const tiltResult = checkRingContact();
    return {
      ok: true,
      dx: nx,
      dy: ny,
      ...tiltResult,
    };
  }

  function checkRingContact() {
    if (state.tilted || state.contactDebounce > 0) return { warning: false, tilted: state.tilted, warnings: state.warnings };
    const r = Math.hypot(state.bobX, state.bobY);
    if (r < TILT_TUNING.ringContactRadius) return { warning: false, tilted: false, warnings: state.warnings };

    state.contactDebounce = TILT_TUNING.contactDebounceSec;
    state.warnings += 1;
    if (state.warnings > TILT_TUNING.warningsBeforeTilt) {
      state.tilted = true;
      state.ballSaveTimer = 0;
      state.ballSaveArmed = false;
      return { warning: false, tilted: true, warnings: state.warnings };
    }
    return { warning: true, tilted: false, warnings: state.warnings };
  }

  function update(dt, { ballInPlay = true } = {}) {
    if (ballInPlay && state.ballSaveTimer > 0) {
      state.ballSaveTimer = Math.max(0, state.ballSaveTimer - dt);
      if (state.ballSaveTimer === 0) state.ballSaveArmed = false;
    }

    state.nudgeCooldown = Math.max(0, state.nudgeCooldown - dt);
    state.contactDebounce = Math.max(0, state.contactDebounce - dt);
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.shakeTimer === 0) {
      state.shakeX = 0;
      state.shakeY = 0;
    }

    // Damped harmonic oscillator for the suspended plumb bob inside the brass tilt ring
    const ax = -TILT_TUNING.pendulumStiffness * state.bobX - TILT_TUNING.pendulumDamping * state.bobVx;
    const ay = -TILT_TUNING.pendulumStiffness * state.bobY - TILT_TUNING.pendulumDamping * state.bobVy;
    state.bobVx += ax * dt;
    state.bobVy += ay * dt;
    state.bobX += state.bobVx * dt;
    state.bobY += state.bobVy * dt;

    const tiltResult = checkRingContact();

    // Physically bounce the plumb bob off the brass tilt ring at radius 1.0 instead of phasing through it
    const r = Math.hypot(state.bobX, state.bobY);
    if (r > TILT_TUNING.ringContactRadius) {
      const nx = state.bobX / r;
      const ny = state.bobY / r;
      state.bobX = nx * TILT_TUNING.ringContactRadius;
      state.bobY = ny * TILT_TUNING.ringContactRadius;
      const vr = state.bobVx * nx + state.bobVy * ny;
      if (vr > 0) {
        state.bobVx -= 1.35 * vr * nx;
        state.bobVy -= 1.35 * vr * ny;
      }
    }

    return tiltResult;
  }

  function resetForNewBall() {
    state.ballSaveTimer = 0;
    state.ballSaveArmed = false;
    state.bobX = 0;
    state.bobY = 0;
    state.bobVx = 0;
    state.bobVy = 0;
    state.warnings = 0;
    state.tilted = false;
    state.nudgeCooldown = 0;
    state.contactDebounce = 0;
    state.shakeX = 0;
    state.shakeY = 0;
    state.shakeTimer = 0;
  }

  function resetAll() {
    resetForNewBall();
    state.ballSavesUsed = 0;
    state.nudgeCount = 0;
  }

  function snapshot() {
    const bobRadius = Math.hypot(state.bobX, state.bobY);
    return {
      ballSaveActive: state.ballSaveTimer > 0,
      ballSaveTimer: state.ballSaveTimer,
      ballSaveBlinking: state.ballSaveTimer > 0 && state.ballSaveTimer <= BALL_SAVE_TUNING.warningFlashSec,
      ballSavesUsed: state.ballSavesUsed,
      tilted: state.tilted,
      warnings: state.warnings,
      warningsRemaining: Math.max(0, TILT_TUNING.warningsBeforeTilt - state.warnings),
      bob: { x: state.bobX, y: state.bobY, danger: clamp(bobRadius / TILT_TUNING.ringContactRadius, 0, 1) },
      shake: {
        x: state.shakeX * (state.shakeTimer / TILT_TUNING.shakeDecaySec),
        y: state.shakeY * (state.shakeTimer / TILT_TUNING.shakeDecaySec),
      },
      nudgeCount: state.nudgeCount,
    };
  }

  return {
    armBallSave,
    consumeBallSaveIfActive,
    applyNudge,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
