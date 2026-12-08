// The SWITCHBACK playfield blueprint: where every wall, flipper, bumper, ramp, target, lane,
// sensor and railway signal sits, in table centimetres (see core/math-and-constants.js). Physics
// builds colliders from it, rules name shots from it and the 3D scene is modelled on it, so the
// table you see is exactly the table the ball plays on. The right side mirrors the left.
import { TABLE, mirrorX } from '../core/math-and-constants.js';

const W = TABLE.playWidth;
const CX = TABLE.centerX;
const mirrorPoint = ([x, y, z]) => (z === undefined ? [mirrorX(x), y] : [mirrorX(x), y, z]);

/** The top arch: half an ellipse from the right cabinet wall over to the left one. */
function archPoints(steps = 18) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI;
    pts.push([TABLE.width / 2 + Math.cos(a) * (TABLE.width / 2), 86 + Math.sin(a) * 18]);
  }
  return pts;
}

/** A chain of points as wall segments sharing one id prefix and material. */
function chain(id, pts, material, radius = 0.3, extra = {}) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    out.push({ id: `${id}:${i}`, ax: pts[i][0], ay: pts[i][1], bx: pts[i + 1][0], by: pts[i + 1][1], radius, material, ...extra });
  }
  return out;
}

const both = (id, pts, material, radius, extra) => [
  ...chain(`${id}-left`, pts, material, radius, extra),
  ...chain(`${id}-right`, pts.map(mirrorPoint).reverse(), material, radius, extra),
];

export const FLIPPERS = Object.freeze([
  { id: 'left', x: 15.2, y: 13, length: 7.2, baseRadius: 1.1, tipRadius: 0.6, side: 1, restAngle: -0.49, upAngle: 0.47, key: 'left' },
  { id: 'right', x: mirrorX(15.2), y: 13, length: 7.2, baseRadius: 1.1, tipRadius: 0.6, side: -1, restAngle: -0.49, upAngle: 0.47, key: 'right' },
  { id: 'express', x: 42.4, y: 68, length: 5.4, baseRadius: 0.95, tipRadius: 0.55, side: -1, restAngle: -0.45, upAngle: 0.5, key: 'right' },
]);

export const CABINET_WALLS = Object.freeze([
  ...chain('outer-left', [[0, -4], [0, 86]], 'wood'),
  ...chain('outer-right', [[TABLE.width, -4], [TABLE.width, 86]], 'wood'),
  ...chain('arch', archPoints(), 'metal', 0.3),
  ...chain('shooter-wall', [[W, -4], [W, 80]], 'wood', 0.35),
  // One-way flap at the top of the shooter lane: a launch passes up, a ball coming down the arch slides off into play.
  { id: 'shooter-gate', ax: 48.2, ay: 80.8, bx: TABLE.width, by: 84.2, radius: 0.2, material: 'metal', oneWay: [0, 1] },
]);

export const GUIDES = Object.freeze([
  // Inlane/outlane separators: vertical post, then a diagonal that lands the ball on the flipper base.
  ...both('lane-separator', [[3.6, 31], [3.6, 19.5], [14.6, 14.0]], 'metal', 0.35),
  // Orbit lane guides and their one-way return deflectors (pass upward, turn a returning ball into the inlane).
  ...both('orbit-guide', [[4.4, 47.5], [4.4, 80]], 'metal', 0.3),
  ...both('orbit-return', [[0, 46], [6.4, 39.6]], 'metal', 0.25, { oneWay: [0, 1] }),
  // Sloped caps behind the S-T-E-A-M bank ends: a ball dropping from the domes rolls off, never rests on a target.
  ...both('bank-cap', [[21.6, 61], [17.4, 58.4]], 'metal', 0.3),
  // Roundhouse scoop walls.
  ...chain('scoop-left', [[21.6, 59.8], [21.6, 66.5]], 'metal', 0.35),
  ...chain('scoop-right', [[27, 59.8], [27, 66.5]], 'metal', 0.35),
  // Top rollover lane dividers.
  ...[14.2, 20.95, 27.65, 34.4].flatMap((x, i) => chain(`top-lane-${i}`, [[x, 88], [x, 93.5]], 'metal', 0.35)),
]);

export const SLINGSHOTS = Object.freeze([
  { id: 'left', a: [7.4, 29], b: [7.4, 22], c: [12.4, 19.8] },
  { id: 'right', a: mirrorPoint([7.4, 29]), b: mirrorPoint([7.4, 22]), c: mirrorPoint([12.4, 19.8]) },
]);

export const RUBBER_POSTS = Object.freeze([
  { id: 'separator-left', x: 3.6, y: 31, r: 0.55 },
  { id: 'separator-right', x: mirrorX(3.6), y: 31, r: 0.55 },
  { id: 'trestle-mouth-left', x: 9.2, y: 52, r: 0.6 },
  { id: 'trestle-mouth-right', x: 13.4, y: 53.6, r: 0.6 },
  { id: 'viaduct-mouth-left', x: mirrorX(13.4), y: 53.6, r: 0.6 },
  { id: 'viaduct-mouth-right', x: mirrorX(9.2), y: 52, r: 0.6 },
]);

export const POP_BUMPERS = Object.freeze([
  { id: 'dome-west', x: 17.6, y: 80.4, r: 2.2 },
  { id: 'dome-east', x: mirrorX(17.6), y: 80.4, r: 2.2 },
  { id: 'dome-summit', x: CX, y: 85.6, r: 2.2 },
]);

/** The raised stone pier the turntable and locomotive stand on; its base is a solid obstacle. */
export const TURNTABLE = Object.freeze({ x: CX, y: 70.5, pierRadius: 3.4, deckRadius: 5.6, deckHeight: 3.6 });

export const ROUNDHOUSE = Object.freeze({ scoop: { x: CX, y: 64.5, r: 1.6 }, ejectTo: [-0.55, -1] });

const TRESTLE_POINTS = [
  [11.3, 52.8, 0], [12.6, 57.5, 1.8], [15, 61.5, 4], [19, 64, 6.4], [CX, 64.8, 7.4], [30, 63.8, 7.6],
  [36.5, 60.5, 7.4], [41.5, 55.5, 6.8], [44.8, 48, 5.4], [46.2, 40, 3.8], [45.2, 32, 2.2], [43.1, 25, 0.6],
];
const VIADUCT_POINTS = TRESTLE_POINTS.map(([x, y, z], i) => [mirrorX(x), y, z === 0 || i === TRESTLE_POINTS.length - 1 ? z : z + 3.6]);

/** The two crossing elevated ramps: the trestle climbs from the left and lands in the right inlane, the viaduct the reverse. */
export const RAMPS = Object.freeze([
  { id: 'trestle', label: 'TIMBER TRESTLE', mouth: { ax: 9.2, ay: 52, bx: 13.4, by: 53.6 }, points: TRESTLE_POINTS, feeds: 'right' },
  { id: 'viaduct', label: 'STONE VIADUCT', mouth: { ax: mirrorX(13.4), ay: 53.6, bx: mirrorX(9.2), by: 52 }, points: VIADUCT_POINTS, feeds: 'left' },
]);

function bank(id, letters, ax, ay, dx, dy, size) {
  return letters.split('').map((letter, i) => ({
    id: `${id}:${i}`,
    letter,
    ax: ax + dx * (i * size + 0.15),
    ay: ay + dy * (i * size + 0.15),
    bx: ax + dx * ((i + 1) * size - 0.15),
    by: ay + dy * ((i + 1) * size - 0.15),
  }));
}

/** S-T-E-A-M guards the Roundhouse scoop; R-A-I-L lines the left orbit guide. */
export const DROP_BANKS = Object.freeze({
  steam: bank('steam', 'STEAM', 17.8, 58.6, 1, 0, 2.6),
  rail: bank('rail', 'RAIL', 4.9, 66.4, 0, -1, 2.6),
});

export const TOP_LANES = Object.freeze([
  { id: 'lane-west', x: 17.6, ax: 14.2, bx: 20.95, y: 90.5 },
  { id: 'lane-summit', x: CX, ax: 20.95, bx: 27.65, y: 90.5 },
  { id: 'lane-east', x: 31, ax: 27.65, bx: 34.4, y: 90.5 },
]);

/** Line switches: crossing one in its direction (+1 upward/leftward through a→b, see crossedSegment) fires its id. */
export const SENSORS = Object.freeze([
  { id: 'orbit-left-entry', ax: 0, ay: 50, bx: 4.4, by: 50, dir: 1 },
  { id: 'orbit-right-entry', ax: mirrorX(4.4), ay: 50, bx: W, by: 50, dir: 1 },
  { id: 'orbit-summit', ax: CX, ay: 96, bx: CX, by: 106, dir: 0 },
  { id: 'inlane-left', ax: 3.6, ay: 24, bx: 7.4, by: 24, dir: -1 },
  { id: 'inlane-right', ax: mirrorX(7.4), ay: 24, bx: mirrorX(3.6), by: 24, dir: -1 },
  { id: 'outlane-left', ax: 0, ay: 23, bx: 3.6, by: 23, dir: -1 },
  { id: 'outlane-right', ax: mirrorX(3.6), ay: 23, bx: W, by: 23, dir: -1 },
  { id: 'shooter-exit', ax: W, ay: 79, bx: TABLE.width, by: 79, dir: 1 },
  ...TOP_LANES.map((l) => ({ id: l.id, ax: l.ax, ay: l.y, bx: l.bx, by: l.y, dir: -1 })),
]);

/** The five shots the headlamp can light, left to right, each with its railway signal mast. */
export const SHOTS = Object.freeze([
  { id: 'tunnel', label: 'TUNNEL ORBIT', sensor: 'orbit-left-entry', signal: { x: 6.4, y: 46.5 } },
  { id: 'trestle', label: 'TIMBER TRESTLE', ramp: 'trestle', signal: { x: 10.2, y: 49.6 } },
  { id: 'roundhouse', label: 'ROUNDHOUSE', scoop: true, signal: { x: CX, y: 56.4 } },
  { id: 'viaduct', label: 'STONE VIADUCT', ramp: 'viaduct', signal: { x: mirrorX(10.2), y: 49.6 } },
  { id: 'gorge', label: 'GORGE ORBIT', sensor: 'orbit-right-entry', signal: { x: mirrorX(6.4), y: 46.5 } },
]);

export const DRAIN = Object.freeze({
  y: -1.5,
  bridge: { x: CX, y: 7.2, r: 1.0 },
  kickback: { minX: 0, maxX: 3.6, minY: 3, maxY: 12, launch: [4, 150] },
});

export const PLUNGER = Object.freeze({ x: (W + TABLE.width) / 2, restY: 4.6, travel: 3.2, minSpeed: 118, maxSpeed: 330 });

/** Where each lane-feed lands: which flipper an inlane, ramp or orbit return delivers to. */
export const FEEDS = Object.freeze({ 'inlane-left': 'left', 'inlane-right': 'right', trestle: 'right', viaduct: 'left' });

export const BALL_START = Object.freeze({ x: PLUNGER.x, y: PLUNGER.restY + 1.4 });
