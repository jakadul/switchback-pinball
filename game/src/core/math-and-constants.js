// Shared math and the physical constants of the SWITCHBACK table. Units are centimetres and
// seconds. x runs left to right across the playfield, y runs from the drain (0) up to the top
// arch, z is height above the playfield. Every physics, rules and render module reads its sizes
// and forces from here, so the table is tuned in one place.

export const TABLE = Object.freeze({
  width: 52, // cabinet inside width, shooter lane included
  playWidth: 48.6, // main playfield: left wall to the shooter-lane wall
  centerX: 24.3,
  length: 104,
  slopeDeg: 6.5,
});

const SLOPE_RAD = (TABLE.slopeDeg * Math.PI) / 180;
export const GRAVITY = 980;
/** A solid ball rolls instead of sliding: only 5/7 of the gravity component becomes linear acceleration. */
export const ROLLING_FACTOR = 5 / 7;
/** Acceleration down the tilted playfield (about 79 cm/s²). */
export const G_SLOPE = GRAVITY * Math.sin(SLOPE_RAD) * ROLLING_FACTOR;
/** Acceleration against climbing in z, used along ramp rails (about 696 cm/s²). */
export const G_RISE = GRAVITY * Math.cos(SLOPE_RAD) * ROLLING_FACTOR;

export const BALL = Object.freeze({
  radius: 1.35, // a 27 mm steel ball
  massKg: 0.08,
  maxSpeed: 650,
  rollingDrag: 0.03, // per second, proportional to speed
  rollingFriction: 2.5, // cm/s², constant
  trailLength: 24,
});

export const PHYSICS = Object.freeze({
  hz: 480,
  dt: 1 / 480,
  substepsPerFrame60: 8, // 8 deterministic physics substeps per 60 Hz render frame
  maxStepsPerFrame: 32, // a long stall is dropped, not replayed (up to 4 frames catch-up)
  maxMicroSteps: 8,
  travelPerMicroStep: BALL.radius * 0.5, // the ball never moves more than half its radius unchecked
  restingSpeed: 10, // impacts slower than this do not bounce
});

export const RAMP = Object.freeze({ landingZ: 0.6, railDrag: 14, apexMargin: 0.2 });

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
export const mirrorX = (x) => TABLE.playWidth - x;
export const hypot2 = (x, y) => Math.sqrt(x * x + y * y);

/** Closest point to (px,py) on segment a-b, written into `out` with its parameter t in [0,1]. */
export function closestOnSegment(px, py, ax, ay, bx, by, out) {
  const ex = bx - ax;
  const ey = by - ay;
  const len2 = ex * ex + ey * ey;
  const t = len2 > 0 ? clamp(((px - ax) * ex + (py - ay) * ey) / len2, 0, 1) : 0;
  out.x = ax + ex * t;
  out.y = ay + ey * t;
  out.t = t;
  return out;
}

/**
 * Whether the move p→q crossed segment a-b, and which way: +1 when it went from the right of a→b
 * to its left (for a left-to-right segment, upward), -1 the other way, 0 when it did not cross.
 */
export function crossedSegment(ax, ay, bx, by, px, py, qx, qy) {
  const side = (x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  const sp = side(px, py);
  const sq = side(qx, qy);
  if ((sp > 0) === (sq > 0) || sp === sq) return 0;
  const t = sp / (sp - sq);
  const ix = px + (qx - px) * t - ax;
  const iy = py + (qy - py) * t - ay;
  const ex = bx - ax;
  const ey = by - ay;
  const u = (ix * ex + iy * ey) / (ex * ex + ey * ey);
  if (u < 0 || u > 1) return 0;
  return sq > 0 ? 1 : -1;
}

/** Deterministic seeded PRNG: the same seed always replays the same table. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** A Catmull-Rom path through 3D control points, resampled into a polyline with cumulative arc length. */
export function buildPath(points, samplesPerSpan = 12) {
  const xs = [];
  const n = points.length;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];
    for (let k = 0; k < samplesPerSpan; k += 1) {
      const t = k / samplesPerSpan;
      xs.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t), catmull(p0[2], p1[2], p2[2], p3[2], t)]);
    }
  }
  xs.push(points[n - 1].slice());
  const cum = [0];
  for (let i = 1; i < xs.length; i += 1) {
    const [x0, y0, z0] = xs[i - 1];
    const [x1, y1, z1] = xs[i];
    cum.push(cum[i - 1] + Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2 + (z1 - z0) ** 2));
  }
  return { pts: xs, cum, length: cum[cum.length - 1] };
}

/** Position and unit tangent at arc length s along a path from buildPath, written into `out`. */
export function samplePath(path, s, out) {
  const { pts, cum } = path;
  const d = clamp(s, 0, path.length);
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= d) lo = mid;
    else hi = mid;
  }
  const span = cum[hi] - cum[lo] || 1;
  const t = (d - cum[lo]) / span;
  const a = pts[lo];
  const b = pts[hi];
  out.x = lerp(a[0], b[0], t);
  out.y = lerp(a[1], b[1], t);
  out.z = lerp(a[2], b[2], t);
  out.tx = (b[0] - a[0]) / span;
  out.ty = (b[1] - a[1]) / span;
  out.tz = (b[2] - a[2]) / span;
  return out;
}
