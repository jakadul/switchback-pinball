// The physics clock and contact solver. The table steps at a fixed 480 Hz (eight substeps per
// 60 Hz frame) so play is identical on every machine, and each step is split again into micro-steps
// short enough that neither the ball nor a swinging flipper moves more than half a ball radius
// unchecked: no tunnelling through posts or flippers at any speed. Contacts resolve as impulses
// with restitution and Coulomb friction; families (walls, flippers, bumpers, ramps...) plug in.
import { BALL, PHYSICS, clamp, closestOnSegment, crossedSegment } from '../core/math-and-constants.js';
import { ballSpeed, integrateBall, noteContact } from './ball-with-real-weight.js';

const near = { x: 0, y: 0, t: 0 };

export const MATERIALS = Object.freeze({
  wood: { restitution: 0.38, friction: 0.08 },
  metal: { restitution: 0.3, friction: 0.04 },
  rubber: { restitution: 0.72, friction: 0.12 },
  target: { restitution: 0.42, friction: 0.08 },
});

/**
 * Resolve a ball overlapping a surface along unit normal (nx, ny) by `depth`, the surface moving at
 * (sx, sy). Returns the closing speed of the impact (0 when already separating).
 */
export function resolveContact(ball, nx, ny, depth, sx, sy, restitution, friction) {
  ball.x += nx * depth;
  ball.y += ny * depth;
  const rvx = ball.vx - sx;
  const rvy = ball.vy - sy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  const e = -vn < PHYSICS.restingSpeed ? 0 : restitution;
  const jn = -(1 + e) * vn;
  const tx = -ny;
  const ty = nx;
  const vt = rvx * tx + rvy * ty;
  const jt = clamp(-vt, -friction * jn, friction * jn);
  ball.vx += jn * nx + jt * tx;
  ball.vy += jn * ny + jt * ty;
  return -vn;
}

/** Ball against a capsule segment of the given radius; -1 when apart, else the impact speed. */
export function collideSegment(ball, seg, restitution, friction) {
  if (seg.oneWay && ball.vx * seg.oneWay[0] + ball.vy * seg.oneWay[1] > 0) return -1;
  closestOnSegment(ball.x, ball.y, seg.ax, seg.ay, seg.bx, seg.by, near);
  const dx = ball.x - near.x;
  const dy = ball.y - near.y;
  const reach = BALL.radius + (seg.radius ?? 0.3);
  const d2 = dx * dx + dy * dy;
  if (d2 >= reach * reach) return -1;
  const d = Math.sqrt(d2) || 1e-6;
  return resolveContact(ball, dx / d, dy / d, reach - d, 0, 0, restitution, friction);
}

/** Ball against a fixed circle; -1 when apart, else the impact speed. Leaves the normal in `out`. */
export function collideCircle(ball, cx, cy, r, restitution, friction, out = near) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  const reach = BALL.radius + r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= reach * reach) return -1;
  const d = Math.sqrt(d2) || 1e-6;
  out.x = dx / d;
  out.y = dy / d;
  return resolveContact(ball, out.x, out.y, reach - d, 0, 0, restitution, friction);
}

/** A family of capsule segments (walls, guides, targets). Disabled segments (enabled === false) are skipped. */
export function createSegmentFamily(kind, segments, { eventSpeed = Infinity } = {}) {
  return {
    kind,
    segments,
    collide(ball, events) {
      for (const seg of segments) {
        if (seg.enabled === false) continue;
        const mat = MATERIALS[seg.material ?? 'wood'];
        const hit = collideSegment(ball, seg, mat.restitution, mat.friction);
        if (hit < 0) continue;
        noteContact(ball, seg.id);
        if (hit >= eventSpeed) events.push({ type: kind, id: seg.id, ballId: ball.id, speed: hit });
      }
    },
  };
}

/** Line switches that fire when a ball crosses them in their direction (dir 0 = either way). */
export function createSensorFamily(sensors) {
  return {
    kind: 'sensor',
    sense(ball, px, py, events) {
      for (const s of sensors) {
        const crossed = crossedSegment(s.ax, s.ay, s.bx, s.by, px, py, ball.x, ball.y);
        if (crossed !== 0 && (s.dir === 0 || crossed === s.dir)) events.push({ type: 'sensor', id: s.id, ballId: ball.id, speed: ballSpeed(ball) });
      }
    },
  };
}

/** Equal-mass elastic-ish contact between two free balls (multiball). */
function collideBalls(a, b, events) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const reach = BALL.radius * 2;
  const d2 = dx * dx + dy * dy;
  if (d2 >= reach * reach || d2 === 0) return;
  const d = Math.sqrt(d2);
  const nx = dx / d;
  const ny = dy / d;
  const push = (reach - d) / 2;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn >= 0) return;
  const j = -(1 + 0.9) * vn * 0.5;
  a.vx -= j * nx; a.vy -= j * ny;
  b.vx += j * nx; b.vy += j * ny;
  events.push({ type: 'ball-click', ballId: a.id, otherId: b.id, speed: -vn });
}

/**
 * The solver over a list of families. Each family may implement advance(h) (moving parts),
 * maxSurfaceSpeed(), captures(ball)/advanceCaptured(ball, h, events) (a ramp owning the ball),
 * collide(ball, events), sense(ball, px, py, events) and update(dt) (timers, once per fixed step).
 */
export function createSolver(families) {
  let accumulator = 0;

  function microCount(balls) {
    let fastest = 0;
    for (const b of balls) if (b.active && !b.frozen) fastest = Math.max(fastest, ballSpeed(b));
    for (const f of families) if (f.maxSurfaceSpeed) fastest = Math.max(fastest, f.maxSurfaceSpeed());
    return clamp(Math.ceil((fastest * PHYSICS.dt) / PHYSICS.travelPerMicroStep), 1, PHYSICS.maxMicroSteps);
  }

  function stepFixed(balls, events) {
    const n = microCount(balls);
    const h = PHYSICS.dt / n;
    for (let i = 0; i < n; i += 1) {
      for (const f of families) if (f.advance) f.advance(h);
      for (const ball of balls) {
        if (!ball.active || ball.frozen) continue;
        const owner = families.find((f) => f.captures && f.captures(ball));
        if (owner) {
          owner.advanceCaptured(ball, h, events);
          continue;
        }
        const px = ball.x;
        const py = ball.y;
        integrateBall(ball, h);
        for (const f of families) if (f.collide) f.collide(ball, events, h);
        for (const f of families) if (f.sense) f.sense(ball, px, py, events);
      }
      for (let a = 0; a < balls.length; a += 1) {
        for (let b = a + 1; b < balls.length; b += 1) {
          const A = balls[a];
          const B = balls[b];
          if (A.active && B.active && !A.frozen && !B.frozen && !A.ramp && !B.ramp) collideBalls(A, B, events);
        }
      }
    }
    for (const f of families) if (f.update) f.update(PHYSICS.dt, events);
  }

  return {
    hz: PHYSICS.hz,
    dt: PHYSICS.dt,
    substepsPerFrame60: PHYSICS.substepsPerFrame60,
    stepFixed,
    /** Run as many fixed steps as `seconds` of real time allows; returns how many ran. */
    advance(balls, seconds, events) {
      accumulator = Math.min(accumulator + seconds, PHYSICS.dt * PHYSICS.maxStepsPerFrame);
      let steps = 0;
      while (accumulator >= PHYSICS.dt) {
        stepFixed(balls, events);
        accumulator -= PHYSICS.dt;
        steps += 1;
      }
      return steps;
    },
    /** How far between fixed steps the clock sits, 0..1, for smooth rendering. */
    alpha: () => accumulator / PHYSICS.dt,
  };
}
