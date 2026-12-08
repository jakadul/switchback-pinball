// The steel ball: an 80 g, 27 mm sphere that rolls rather than slides. Gravity down the 6.5°
// playfield is scaled by the rolling factor (5/7 for a solid sphere), rolling drag bleeds speed
// smoothly instead of stopping it dead, and a speed cap keeps every frame solvable. On a ramp the
// ball's height z is carried by the rail system; here it only settles back to the playfield.
// The ball also keeps its roll angle (for the rendered spin) and a trail of recent positions.
import { BALL, G_SLOPE, clamp } from '../core/math-and-constants.js';

/** A fresh ball at rest at (x, y). `id` is stable for the life of the ball. */
export function createBall(id, x, y) {
  return {
    id,
    x,
    y,
    z: 0,
    vx: 0,
    vy: 0,
    active: true,
    frozen: false, // held by a scoop, lock or plunger hand-off: physics leaves it alone
    ramp: null, // { id, s, v } while riding a ramp rail
    rollAngle: 0, // radians rolled, for the rendered spin
    rollAxisX: 1,
    rollAxisY: 0,
    age: 0,
    lastContact: '',
    contactAge: 0,
    trail: new Float32Array(BALL.trailLength * 3),
    trailHead: 0,
    trailCount: 0,
  };
}

/** Put the ball at a point with a velocity, off any ramp, ready to play. */
export function placeBall(ball, x, y, vx = 0, vy = 0) {
  ball.x = x;
  ball.y = y;
  ball.z = 0;
  ball.vx = vx;
  ball.vy = vy;
  ball.ramp = null;
  ball.frozen = false;
  ball.active = true;
  ball.trailCount = 0;
  return ball;
}

export const ballSpeed = (ball) => Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);

/** Kinetic energy in joules (cm/s → m/s): the sound and camera-shake strength of an impact. */
export function impactEnergy(speedCmPerS) {
  const v = speedCmPerS / 100;
  return 0.5 * BALL.massKg * v * v;
}

/** Cap the speed without changing direction: a rule of the table, never a visible jolt in play. */
export function clampBallSpeed(ball) {
  const s = ballSpeed(ball);
  if (s > BALL.maxSpeed) {
    const k = BALL.maxSpeed / s;
    ball.vx *= k;
    ball.vy *= k;
  }
}

/**
 * Advance a free-rolling ball by h seconds: slope gravity, rolling drag proportional to speed, a
 * small constant rolling friction that lets a slow ball settle, then position and roll angle.
 */
export function integrateBall(ball, h) {
  ball.vy -= G_SLOPE * h;
  const speed = ballSpeed(ball);
  if (speed > 0) {
    const drag = BALL.rollingDrag * speed + BALL.rollingFriction;
    const k = Math.max(0, speed - drag * h) / speed;
    ball.vx *= k;
    ball.vy *= k;
  }
  clampBallSpeed(ball);
  ball.x += ball.vx * h;
  ball.y += ball.vy * h;
  ball.z = Math.max(0, ball.z - 30 * h);
  advanceRoll(ball, h);
  ball.age += h;
  ball.contactAge += h;
}

/** Turn the ball about the axis perpendicular to its travel, by the distance it rolled. */
export function advanceRoll(ball, h) {
  const speed = ballSpeed(ball);
  if (speed < 1e-3) return;
  ball.rollAxisX = -ball.vy / speed;
  ball.rollAxisY = ball.vx / speed;
  ball.rollAngle = (ball.rollAngle + (speed * h) / BALL.radius) % (Math.PI * 2);
}

/** Remember the latest contact so rules can tell what last touched the ball. */
export function noteContact(ball, tag) {
  ball.lastContact = tag;
  ball.contactAge = 0;
}

/** Push the ball's position into its trail ring (called once per rendered frame). */
export function recordTrail(ball) {
  const i = ball.trailHead * 3;
  ball.trail[i] = ball.x;
  ball.trail[i + 1] = ball.y;
  ball.trail[i + 2] = ball.z;
  ball.trailHead = (ball.trailHead + 1) % BALL.trailLength;
  ball.trailCount = Math.min(ball.trailCount + 1, BALL.trailLength);
}

/** The k-th most recent trail point (0 = newest), written into `out`; false when the trail is shorter. */
export function trailPoint(ball, k, out) {
  if (k >= ball.trailCount) return false;
  const idx = (ball.trailHead - 1 - k + BALL.trailLength * 2) % BALL.trailLength;
  out.x = ball.trail[idx * 3];
  out.y = ball.trail[idx * 3 + 1];
  out.z = ball.trail[idx * 3 + 2];
  return true;
}

/** Speed as a 0..1 glow strength for the rendered trail: nothing below a stroll, full at a rocket shot. */
export const trailGlow = (ball) => clamp((ballSpeed(ball) - 60) / 340, 0, 1);
