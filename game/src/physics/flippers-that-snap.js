// Flippers driven like real solenoids: full torque the instant the button goes down (about 4 ms
// to top speed, ~28 ms end to end), a hard end-of-stroke stop, and a softer spring return. The
// ball takes the flipper's surface velocity at the exact contact point, so a hit near the pivot
// is a soft cradle and a hit at the snapping tip is a rocket. A raised, still flipper absorbs
// most of an incoming ball (low restitution), which is what makes live catches and cradles
// possible by skill. Each flipper also reports cradles and catches for the rules.
import { BALL, clamp, closestOnSegment, lerp } from '../core/math-and-constants.js';
import { ballSpeed, noteContact } from './ball-with-real-weight.js';
import { resolveContact } from './fixed-step-collision-solver.js';

export const FLIPPER_TUNING = Object.freeze({
  maxOmega: 38, // rad/s at full stroke
  stroke: 9000, // rad/s² solenoid angular acceleration
  returnOmega: 22, // spring return speed
  snapRestitution: 0.58,
  holdRestitution: 0.22, // a raised still flipper deadens the ball: catches are possible
  friction: 0.1,
  cradleSpeed: 28, // the ball counts as cradled below this speed on a raised flipper
  cradleTime: 0.25,
  liveCatchSpeed: 150, // an incoming ball at least this fast, stopped on a raised flipper
  trailSize: 6,
});

const near = { x: 0, y: 0, t: 0 };

/** A flipper from its layout definition (see FLIPPERS in the table layout). */
export function createFlipper(def) {
  return {
    ...def,
    angle: def.restAngle,
    omega: 0,
    pressed: false,
    heldFor: 0,
    cradleFor: 0,
    cradled: false,
    touchingSlow: false,
    lastImpact: 0,
    tipX: 0,
    tipY: 0,
    sweep: new Array(FLIPPER_TUNING.trailSize).fill(def.restAngle), // recent angles for the motion trail
  };
}

/** Press or release the button for this flipper. */
export function setFlipperPressed(flipper, pressed) {
  if (pressed && !flipper.pressed) flipper.heldFor = 0;
  flipper.pressed = pressed;
}

/** World-space unit direction from pivot to tip: left flippers point right, right flippers mirror. */
function updateTip(f) {
  f.tipX = f.x + f.side * Math.cos(f.angle) * f.length;
  f.tipY = f.y + Math.sin(f.angle) * f.length;
}

function swing(f, h) {
  const T = FLIPPER_TUNING;
  if (f.pressed) {
    f.omega = Math.min(T.maxOmega, f.omega + T.stroke * h);
    f.angle += f.omega * h;
    if (f.angle >= f.upAngle) {
      f.angle = f.upAngle;
      f.omega = 0; // end-of-stroke stop: the bat holds dead still
    }
  } else {
    f.omega = Math.max(-T.returnOmega, f.omega - T.stroke * 0.6 * h);
    f.angle += f.omega * h;
    if (f.angle <= f.restAngle) {
      f.angle = f.restAngle;
      f.omega = 0;
    }
  }
  updateTip(f);
}

/** The flipper's contact against one ball; pushes flipper events. */
function collideFlipper(f, ball, events) {
  const T = FLIPPER_TUNING;
  closestOnSegment(ball.x, ball.y, f.x, f.y, f.tipX, f.tipY, near);
  const radius = lerp(f.baseRadius, f.tipRadius, near.t);
  const dx = ball.x - near.x;
  const dy = ball.y - near.y;
  const reach = BALL.radius + radius;
  const d2 = dx * dx + dy * dy;
  if (d2 >= reach * reach) return;
  const d = Math.sqrt(d2) || 1e-6;
  const nx = dx / d;
  const ny = dy / d;
  // Surface velocity at the contact point: ω × r, with the flipper's world spin sign.
  const w = f.side * f.omega;
  const rx = near.x + nx * radius - f.x;
  const ry = near.y + ny * radius - f.y;
  const moving = Math.abs(f.omega) > 1;
  const incoming = ballSpeed(ball);
  const e = moving ? T.snapRestitution : f.pressed ? T.holdRestitution : T.snapRestitution * 0.7;
  const impact = resolveContact(ball, nx, ny, reach - d, -w * ry, w * rx, e, T.friction);
  noteContact(ball, `flipper:${f.id}`);
  if (impact > 0) {
    f.lastImpact = impact;
    events.push({ type: 'flipper', id: f.id, ballId: ball.id, along: near.t, speed: impact, moving });
    if (!moving && f.pressed && incoming >= T.liveCatchSpeed && ballSpeed(ball) < incoming * 0.35) {
      events.push({ type: 'live-catch', id: f.id, ballId: ball.id, speed: incoming });
    }
  }
  if (f.pressed && !moving && ballSpeed(ball) < T.cradleSpeed) f.touchingSlow = true;
}

/** The flippers as one solver family. */
export function createFlipperFamily(defs) {
  const flippers = defs.map(createFlipper);
  flippers.forEach(updateTip);
  const byId = new Map(flippers.map((f) => [f.id, f]));
  const pending = [];
  return {
    kind: 'flipper',
    flippers,
    get: (id) => byId.get(id),
    /** Press every flipper bound to a button ('left' or 'right'). */
    press(key, pressed) {
      for (const f of flippers) if (f.key === key) setFlipperPressed(f, pressed);
    },
    advance(h) {
      for (const f of flippers) swing(f, h);
    },
    maxSurfaceSpeed() {
      let m = 0;
      for (const f of flippers) m = Math.max(m, Math.abs(f.omega) * f.length);
      return m;
    },
    collide(ball, events) {
      for (const f of flippers) collideFlipper(f, ball, events);
      if (pending.length) events.push(...pending.splice(0));
    },
    update(dt) {
      for (const f of flippers) {
        f.heldFor = f.pressed ? f.heldFor + dt : 0;
        f.sweep.pop();
        f.sweep.unshift(f.angle);
        f.cradleFor = f.touchingSlow ? f.cradleFor + dt : 0;
        f.touchingSlow = false;
        const nowCradled = f.cradleFor >= FLIPPER_TUNING.cradleTime;
        if (nowCradled && !f.cradled) pending.push({ type: 'cradle', id: f.id });
        f.cradled = nowCradled;
      }
    },
  };
}

/** 0 at rest .. 1 fully raised: drives the rendered bat and its motion streak. */
export const flipperLift = (f) => clamp((f.angle - f.restAngle) / (f.upAngle - f.restAngle), 0, 1);
