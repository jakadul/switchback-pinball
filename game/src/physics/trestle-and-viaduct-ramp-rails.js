// The three elevated 3D ramps: the Timber Trestle (left mouth -> right inlane), the Stone Viaduct
// (right mouth -> left inlane), and the high Summit Spiral wireform (upper-left mouth -> loops
// behind the turntable -> right inlane). A ball crossing a mouth upward is handed to the rails:
// it moves along the 3D spline by arc length, slowed by tangential climb gravity and rail drag.
// A shot too weak to clear the apex stalls and rolls back out; a made ramp drops onto its inlane.
import { G_RISE, G_SLOPE, RAMP, buildPath, crossedSegment, samplePath } from '../core/math-and-constants.js';
import { advanceRoll, ballSpeed } from './ball-with-real-weight.js';

export const RAMP_IDS = Object.freeze(['trestle', 'viaduct', 'summitSpiral']);

const at = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };

/** A ramp from its layout entry, with its sampled path and the arc length of its highest point. */
export function createRamp(def) {
  const path = buildPath(def.points, 10);
  let apexS = 0;
  let apexZ = -1;
  path.pts.forEach((p, i) => {
    if (p[2] > apexZ) {
      apexZ = p[2];
      apexS = path.cum[i];
    }
  });
  return { ...def, path, apexS, apexZ, made: 0, stalls: 0, riders: 0, glow: 0 };
}

/**
 * Speed a ball needs at the mouth to clear this ramp's apex: energy for the climb in z and up the
 * table in y, plus rail drag over the distance (an estimate the HUD and practice drills show).
 */
export function minimumEntrySpeed(ramp) {
  samplePath(ramp.path, ramp.apexS, at);
  const start = ramp.points[0];
  const climb = G_RISE * (ramp.apexZ - start[2]) + G_SLOPE * (at.y - start[1]);
  return Math.sqrt(2 * (climb + RAMP.railDrag * ramp.apexS));
}

function enter(ramp, ball, events) {
  samplePath(ramp.path, 0, at);
  const along = ball.vx * at.tx + ball.vy * at.ty;
  const preserveFactor = ramp.id === 'summitSpiral' ? 0.92 : 0.85;
  ball.ramp = { id: ramp.id, s: 0.01, v: Math.max(along, ballSpeed(ball) * preserveFactor), passedApex: false };
  ramp.riders += 1;
  events.push({ type: 'ramp-enter', id: ramp.id, ballId: ball.id, speed: ball.ramp.v });
}

function ride(ramp, ball, h, events) {
  const r = ball.ramp;
  samplePath(ramp.path, r.s, at);
  // Tangential gravity: climbing up the table (ty) and up in height (tz) both slow the ball.
  const accel = -(G_SLOPE * at.ty + G_RISE * at.tz) - Math.sign(r.v) * RAMP.railDrag;
  r.v += accel * h;
  r.s += r.v * h;
  if (!r.passedApex && r.s >= ramp.apexS) {
    r.passedApex = true;
    events.push({ type: 'ramp-apex', id: ramp.id, ballId: ball.id });
  }
  samplePath(ramp.path, r.s, at);
  ball.x = at.x;
  ball.y = at.y;
  ball.z = at.z;
  ball.vx = at.tx * r.v;
  ball.vy = at.ty * r.v;
  advanceRoll(ball, h);
  if (r.s <= 0) {
    // Stalled and rolled back: leave through the mouth heading down the table.
    ball.ramp = null;
    ball.z = 0;
    ball.y -= 0.6;
    ramp.stalls += 1;
    events.push({ type: 'ramp-stall', id: ramp.id, ballId: ball.id });
  } else if (r.s >= ramp.path.length) {
    ball.ramp = null;
    ball.z = RAMP.landingZ;
    ramp.made += 1;
    ramp.glow = 1;
    events.push({ type: 'ramp-made', id: ramp.id, ballId: ball.id, feeds: ramp.feeds, speed: Math.abs(r.v) });
  }
}

/** Both ramps as one solver family: mouths sense entries, rails own a riding ball. */
export function createRampFamily(defs) {
  const ramps = defs.map(createRamp);
  const byId = new Map(ramps.map((r) => [r.id, r]));
  return {
    kind: 'ramp',
    ramps,
    get: (id) => byId.get(id),
    captures: (ball) => ball.ramp !== null,
    advanceCaptured(ball, h, events) {
      ride(byId.get(ball.ramp.id), ball, h, events);
    },
    sense(ball, px, py, events) {
      for (const ramp of ramps) {
        const m = ramp.mouth;
        if (crossedSegment(m.ax, m.ay, m.bx, m.by, px, py, ball.x, ball.y) === 1) {
          enter(ramp, ball, events);
          return;
        }
      }
    },
    update(dt) {
      for (const r of ramps) r.glow = Math.max(0, r.glow - dt * 0.8);
    },
  };
}
