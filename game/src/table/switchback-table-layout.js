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
  { id: 'dome-west', label: 'WEST STEAM DOME', x: 17.6, y: 80.4, r: 2.2, tier: 'main' },
  { id: 'dome-east', label: 'EAST STEAM DOME', x: mirrorX(17.6), y: 80.4, r: 2.2, tier: 'main' },
  { id: 'dome-summit', label: 'SUMMIT STEAM DOME', x: CX, y: 85.6, r: 2.2, tier: 'main' },
  { id: 'dome-signal-west', label: 'UPPER SIGNAL WEST', x: 11.4, y: 76.2, r: 1.9, tier: 'signal' },
  { id: 'dome-signal-east', label: 'UPPER SIGNAL EAST', x: mirrorX(11.4), y: 76.2, r: 1.9, tier: 'signal' },
]);

/** The raised stone pier the turntable and locomotive stand on; its base is a solid obstacle. */
export const TURNTABLE = Object.freeze({ x: CX, y: 70.5, pierRadius: 3.4, deckRadius: 5.6, deckHeight: 3.6 });

export const ROUNDHOUSE = Object.freeze({ scoop: { x: CX, y: 64.5, r: 1.6 }, ejectTo: [-0.55, -1] });

/** Second kickout saucer tucked into the upper-right coal bunker siding. */
export const COAL_BUNKER = Object.freeze({
  id: 'coal-bunker',
  label: 'COAL BUNKER SAUCER',
  scoop: Object.freeze({ x: 39.2, y: 83.2, r: 1.55 }),
  ejectTo: Object.freeze([-0.82, -0.57]),
  holdSec: 0.55,
  ejectSpeed: 162,
  reentryCooldownSec: 0.65,
});

/** Both live kickout saucers on the playfield: center Roundhouse Scoop and upper-right Coal Bunker. */
export const SAUCERS = Object.freeze([
  Object.freeze({ id: 'roundhouse', label: 'ROUNDHOUSE SCOOP', scoop: ROUNDHOUSE.scoop, ejectTo: ROUNDHOUSE.ejectTo }),
  COAL_BUNKER,
]);

const TRESTLE_POINTS = [
  [11.3, 52.8, 0], [12.6, 57.5, 1.8], [15, 61.5, 4], [19, 64, 6.4], [CX, 64.8, 7.4], [30, 63.8, 7.6],
  [36.5, 60.5, 7.4], [41.5, 55.5, 6.8], [44.8, 48, 5.4], [46.2, 40, 3.8], [45.2, 32, 2.2], [43.1, 25, 0.6],
];
const VIADUCT_POINTS = TRESTLE_POINTS.map(([x, y, z], i) => [mirrorX(x), y, z === 0 || i === TRESTLE_POINTS.length - 1 ? z : z + 3.6]);

/** High-altitude 3rd elevated wireform ramp spiraling behind the turntable down to the right inlane. */
const SUMMIT_SPIRAL_POINTS = [
  [8.2, 69.4, 0],
  [7.4, 76.5, 2.8],
  [10.8, 84.0, 6.2],
  [17.5, 89.2, 9.6],
  [CX, 91.0, 12.2],
  [31.5, 89.0, 12.4],
  [38.5, 83.8, 11.4],
  [43.2, 76.2, 9.8],
  [45.6, 66.5, 8.0],
  [46.4, 54.0, 6.0],
  [46.0, 41.5, 4.0],
  [44.9, 32.5, 2.2],
  [43.1, 25.0, 0.6],
];

/** The three elevated 3D ramps: Timber Trestle, Stone Viaduct, and the upper Summit Spiral wireform. */
export const RAMPS = Object.freeze([
  { id: 'trestle', label: 'TIMBER TRESTLE', mouth: { ax: 9.2, ay: 52, bx: 13.4, by: 53.6 }, points: TRESTLE_POINTS, feeds: 'right' },
  { id: 'viaduct', label: 'STONE VIADUCT', mouth: { ax: mirrorX(13.4), ay: 53.6, bx: mirrorX(9.2), by: 52 }, points: VIADUCT_POINTS, feeds: 'left' },
  { id: 'summitSpiral', label: 'SUMMIT SPIRAL', mouth: { ax: 6.2, ay: 68.4, bx: 10.2, by: 70.4 }, points: SUMMIT_SPIRAL_POINTS, feeds: 'right' },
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

/** Six A-L-P-I-N-E standup targets mounted along the left (A-L-P) and right (I-N-E) playfield walls. */
export const STANDUP_TARGETS = Object.freeze([
  ...bank('alpine-left', 'ALP', 0.75, 39.6, 0, -1, 2.3).map((t, i) =>
    Object.freeze({ ...t, id: `alpine:${i}`, bank: 'alpine-left', side: 'left', material: 'target', radius: 0.35 }),
  ),
  ...bank('alpine-right', 'INE', mirrorX(0.75), 39.6, 0, -1, 2.3).map((t, i) =>
    Object.freeze({ ...t, id: `alpine:${i + 3}`, bank: 'alpine-right', side: 'right', material: 'target', radius: 0.35 }),
  ),
]);

/** Both orbit spinners: left Tunnel Signal Spinner and right Gorge Canyon Spinner. */
export const SPINNERS = Object.freeze([
  Object.freeze({ id: 'tunnelSpinner', label: 'TUNNEL SIGNAL SPINNER', side: 'left', sensor: 'orbit-left-entry', x: 2.2, y: 54 }),
  Object.freeze({ id: 'gorgeSpinner', label: 'GORGE CANYON SPINNER', side: 'right', sensor: 'orbit-right-entry', x: mirrorX(2.2), y: 54 }),
]);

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

/** All 24 real named pinball shots on the SWITCHBACK table with coordinates, triggers and base scores. */
export const NAMED_SHOTS = Object.freeze([
  Object.freeze({ id: 'tunnel', label: 'TUNNEL ORBIT', zone: 'left-orbit', x: 2.2, y: 50.0, trigger: 'sensor:orbit-left-entry', flipper: 'right', baseScore: 25_000 }),
  Object.freeze({ id: 'trestle', label: 'TIMBER TRESTLE RAMP', zone: 'left-ramp', x: 11.3, y: 52.8, trigger: 'ramp:trestle', flipper: 'right', baseScore: 25_000 }),
  Object.freeze({ id: 'roundhouse', label: 'ROUNDHOUSE SCOOP', zone: 'center-scoop', x: CX, y: 64.5, trigger: 'scoop:roundhouse', flipper: 'left', baseScore: 35_000 }),
  Object.freeze({ id: 'viaduct', label: 'STONE VIADUCT RAMP', zone: 'right-ramp', x: mirrorX(11.3), y: 52.8, trigger: 'ramp:viaduct', flipper: 'left', baseScore: 25_000 }),
  Object.freeze({ id: 'gorge', label: 'GORGE ORBIT', zone: 'right-orbit', x: mirrorX(2.2), y: 50.0, trigger: 'sensor:orbit-right-entry', flipper: 'left', baseScore: 25_000 }),
  Object.freeze({ id: 'summitSpiral', label: 'SUMMIT SPIRAL RAMP', zone: 'upper-left-ramp', x: 8.2, y: 69.4, trigger: 'ramp:summitSpiral', flipper: 'express', baseScore: 28_000 }),
  Object.freeze({ id: 'coal-bunker', label: 'COAL BUNKER SAUCER', zone: 'upper-right-saucer', x: 39.2, y: 83.2, trigger: 'saucer:coal-bunker', flipper: 'left', baseScore: 22_000 }),
  Object.freeze({ id: 'steam-bank', label: 'S-T-E-A-M DROP BANK', zone: 'center-bank', x: CX, y: 58.6, trigger: 'drop-bank:steam', flipper: 'left', baseScore: 22_000 }),
  Object.freeze({ id: 'rail-bank', label: 'R-A-I-L DROP BANK', zone: 'left-bank', x: 4.9, y: 61.2, trigger: 'drop-bank:rail', flipper: 'right', baseScore: 18_000 }),
  Object.freeze({ id: 'alpine-left', label: 'A-L-P LEFT STANDUPS', zone: 'west-wall', x: 0.75, y: 36.1, trigger: 'standup:alpine-left', flipper: 'right', baseScore: 14_000 }),
  Object.freeze({ id: 'alpine-right', label: 'I-N-E RIGHT STANDUPS', zone: 'east-wall', x: mirrorX(0.75), y: 36.1, trigger: 'standup:alpine-right', flipper: 'left', baseScore: 14_000 }),
  Object.freeze({ id: 'lane-west', label: 'WEST SUMMIT ROLLOVER', zone: 'top-lanes', x: 17.6, y: 90.5, trigger: 'sensor:lane-west', flipper: 'plunger', baseScore: 15_000 }),
  Object.freeze({ id: 'lane-summit', label: 'CENTER SUMMIT ROLLOVER', zone: 'top-lanes', x: CX, y: 90.5, trigger: 'sensor:lane-summit', flipper: 'plunger', baseScore: 15_000 }),
  Object.freeze({ id: 'lane-east', label: 'EAST SUMMIT ROLLOVER', zone: 'top-lanes', x: 31.0, y: 90.5, trigger: 'sensor:lane-east', flipper: 'plunger', baseScore: 15_000 }),
  Object.freeze({ id: 'tunnel-spinner', label: 'TUNNEL SIGNAL SPINNER', zone: 'left-orbit', x: 2.2, y: 54.0, trigger: 'spinner:tunnelSpinner', flipper: 'right', baseScore: 12_000 }),
  Object.freeze({ id: 'gorge-spinner', label: 'GORGE CANYON SPINNER', zone: 'right-orbit', x: mirrorX(2.2), y: 54.0, trigger: 'spinner:gorgeSpinner', flipper: 'left', baseScore: 12_000 }),
  Object.freeze({ id: 'express-cross', label: 'UPPER EXPRESS CROSS-SHOT', zone: 'upper-right', x: 42.4, y: 68.0, trigger: 'flipper:express', flipper: 'express', baseScore: 18_000 }),
  Object.freeze({ id: 'steam-domes', label: 'BOILER STEAM DOME CLUSTER', zone: 'upper-bumpers', x: CX, y: 85.6, trigger: 'bumper:dome-summit', flipper: 'plunger', baseScore: 9_000 }),
  Object.freeze({ id: 'signal-dome-west', label: 'UPPER SIGNAL WEST BUMPER', zone: 'upper-bumpers', x: 11.4, y: 76.2, trigger: 'bumper:dome-signal-west', flipper: 'right', baseScore: 9_500 }),
  Object.freeze({ id: 'signal-dome-east', label: 'UPPER SIGNAL EAST BUMPER', zone: 'upper-bumpers', x: mirrorX(11.4), y: 76.2, trigger: 'bumper:dome-signal-east', flipper: 'left', baseScore: 9_500 }),
  Object.freeze({ id: 'sling-left', label: 'WEST CANYON SLINGSHOT', zone: 'lower-left', x: 9.2, y: 24.5, trigger: 'slingshot:left', flipper: 'left', baseScore: 6_000 }),
  Object.freeze({ id: 'sling-right', label: 'EAST CANYON SLINGSHOT', zone: 'lower-right', x: mirrorX(9.2), y: 24.5, trigger: 'slingshot:right', flipper: 'right', baseScore: 6_000 }),
  Object.freeze({ id: 'canyon-kickback', label: 'CANYON OUTLANE KICKBACK', zone: 'left-outlane', x: 1.8, y: 7.5, trigger: 'kickback:left', flipper: 'left', baseScore: 8_000 }),
  Object.freeze({ id: 'brass-bridge', label: 'BRASS DRAIN BRIDGE SAVE', zone: 'center-drain', x: CX, y: 7.2, trigger: 'bridge:center', flipper: 'bridge', baseScore: 10_000 }),
]);

export const DRAIN = Object.freeze({
  y: -1.5,
  bridge: { x: CX, y: 7.2, r: 1.0 },
  kickback: { minX: 0, maxX: 3.6, minY: 3, maxY: 12, launch: [4, 150] },
});

export const PLUNGER = Object.freeze({ x: (W + TABLE.width) / 2, restY: 4.6, travel: 3.2, minSpeed: 118, maxSpeed: 330 });

/** Where each lane-feed lands: which flipper an inlane, ramp or orbit return delivers to. */
export const FEEDS = Object.freeze({ 'inlane-left': 'left', 'inlane-right': 'right', trestle: 'right', viaduct: 'left', summitSpiral: 'right' });

export const BALL_START = Object.freeze({ x: PLUNGER.x, y: PLUNGER.restY + 1.4 });
