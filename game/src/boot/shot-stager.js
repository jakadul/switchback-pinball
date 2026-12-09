// The screenshot stager behind ?shot=cover|switchback|bridge-save|multiball|end (&seed=N). Each
// scene is reached by playing the real 240 Hz physics and the real rules forward: a scripted
// player aims the ball at a shot (setting its position and velocity at the shot's entrance, as a
// flipper would send it) and the simulation does the rest. Scores, steam, locks, the turntable,
// the bridge and every ball position are whatever the game produced. Same seed, same frame.
import { TABLE } from '../core/math-and-constants.js';
import { placeBall } from '../physics/ball-with-real-weight.js';
import { buildScenario } from '../modes/deterministic-shot-scenarios.js';
import { createGameRules } from '../modes/match-state-machine.js';

export const SHOT_NAMES = Object.freeze(['cover', 'switchback', 'bridge-save', 'multiball', 'end']);
const COVER_MIN_STEAM = 4;
const COVER_MIN_SCORE = 300_000;
const COVER_LOCKS = 2;
const MAX_SHOTS = 18;
const RAMP_IDS = ['trestle', 'viaduct'];
const CATCH_SPEED = 210;
const COVER_ROUTES = 2;
const COVER_CLIMB_Z = 4.5; // stop the cover ball mid-climb on the viaduct's open right-hand side

function stepUntil(rules, done, maxTicks = 720) {
  for (let i = 0; i < maxTicks; i += 1) if (done(rules.stepFixed())) return true;
  return false;
}

const primary = (rules) => rules.physics.activeBalls()[0] ?? null;
const sawEvent = (type, id) => (events) => events.some((e) => e.type === type && (id === undefined || e.id === id));

/** Where a scripted shot enters each lit target, and with what velocity. */
const SHOT_ENTRIES = {
  trestle: { x: 11.3, y: 50.6, vx: 52, vy: 295, until: sawEvent('ramp-made', 'trestle') },
  viaduct: { x: TABLE.playWidth - 11.3, y: 50.6, vx: -52, vy: 315, until: sawEvent('ramp-made', 'viaduct') },
  tunnel: { x: 2.2, y: 46, vx: 0, vy: 250, until: sawEvent('sensor', 'orbit-left-entry') },
  gorge: { x: TABLE.playWidth - 2.2, y: 46, vx: 0, vy: 250, until: sawEvent('sensor', 'orbit-right-entry') },
  roundhouse: { x: TABLE.centerX, y: 60.8, vx: 0, vy: 120, until: sawEvent('scoop-eject') },
};

/** Send the ball into a shot and play until it is made; then let the table settle a moment. */
export function playShot(rules, shotId) {
  const ball = primary(rules);
  const entry = SHOT_ENTRIES[shotId];
  if (!ball || !entry) return false;
  placeBall(ball, entry.x, entry.y, entry.vx, entry.vy);
  const made = stepUntil(rules, entry.until, 720);
  for (let i = 0; i < 60; i += 1) rules.stepFixed();
  return made;
}

/** Knock down every standing S-T-E-A-M target with real hits, qualifying the Roundhouse lock. */
function clearSteamBank(rules) {
  stepUntil(rules, () => !rules.getSnapshot().dropBanks.steam.resetting, 240);
  for (const t of rules.getSnapshot().dropBanks.steam.targets) {
    const ball = primary(rules);
    if (t.down || !ball) continue;
    placeBall(ball, (t.ax + t.bx) / 2, t.ay - 2.2, 0, 145);
    stepUntil(rules, sawEvent('drop-target', t.id), 90);
  }
}

function startPlaying(rules, seed) {
  rules.startMatch({ ballsPerMatch: 3, seed });
  rules.launchPlunger(0.76);
  stepUntil(rules, sawEvent('sensor', 'shooter-exit'), 360);
  for (let i = 0; i < 90; i += 1) rules.stepFixed();
}

/** Let the table run for `ticks`, a scripted player keeping the ball out of the drain. */
function keepAlive(rules, ticks) {
  for (let i = 0; i < ticks; i += 1) {
    const ball = primary(rules);
    if (ball && ball.y < 24 && !ball.ramp) placeBall(ball, TABLE.centerX, 45, 0, -25);
    rules.stepFixed();
  }
}

/**
 * Real ball control on the left flipper: hold it up, feed the ball down the left inlane so it
 * settles into a cradle, then fire it back down at the held flipper for a live-catch attempt.
 */
function cradleAndCatch(rules) {
  const ball = primary(rules);
  if (!ball) return;
  rules.setFlipper('left', true);
  placeBall(ball, 5.5, 26, 0, -80);
  for (let i = 0; i < 300; i += 1) rules.stepFixed();
  // Fire the ball straight down the raised bat's surface normal: the still, held rubber deadens
  // it, which the flipper physics reports as a live catch.
  const bat = rules.physics.flippers.get('left');
  const nx = -Math.sin(bat.angle);
  const ny = Math.cos(bat.angle);
  const cx = bat.x + Math.cos(bat.angle) * bat.length * 0.5;
  const cy = bat.y + Math.sin(bat.angle) * bat.length * 0.5;
  placeBall(ball, cx + nx * 9, cy + ny * 9, -nx * CATCH_SPEED, -ny * CATCH_SPEED);
  for (let i = 0; i < 200; i += 1) rules.stepFixed();
  rules.setFlipper('left', false);
  for (let i = 0; i < 6; i += 1) rules.stepFixed();
}

/** Ride Alpine Routes honestly: shoot each active route's current step until `count` are complete. */
function completeRoutes(rules, count) {
  for (let shots = 0; shots < MAX_SHOTS; shots += 1) {
    const routes = rules.getSnapshot().routes;
    if (routes.completedCount >= count) return true;
    const step = routes.activeRoute?.currentStep;
    if (step && step.kind !== 'shot') return false;
    playShot(rules, step ? step.target : 'trestle'); // a ramp shot departs the next route
  }
  return false;
}

/**
 * The cover: a match in full swing. Two cars locked, real ball control on the flippers, steam
 * and score built by following the headlamp until the trestle is lit, then the ball fired up the
 * crossing ramp that is not lit and the clock stopped once it has crossed over, high on the open outer side.
 */
function stageCover(seed) {
  const rules = createGameRules(null, { seed, ballsPerMatch: 3 });
  startPlaying(rules, seed);
  cradleAndCatch(rules);
  completeRoutes(rules, COVER_ROUTES);
  for (let lock = 0; lock < COVER_LOCKS; lock += 1) {
    clearSteamBank(rules);
    keepAlive(rules, 160);
    playShot(rules, 'roundhouse');
  }
  for (let shots = 0; shots < MAX_SHOTS; shots += 1) {
    const s = rules.getSnapshot();
    const ready = s.steam.multiplier >= COVER_MIN_STEAM && s.score >= COVER_MIN_SCORE;
    if (ready) break;
    const lit = s.headlamp.litShotId;
    playShot(rules, lit === 'roundhouse' && s.roundhouse.lockedCars >= COVER_LOCKS ? 'trestle' : lit);
  }
  const ball = primary(rules);
  if (ball) {
    const e = SHOT_ENTRIES.viaduct;
    placeBall(ball, e.x, e.y, e.vx, e.vy);
    stepUntil(rules, () => ball.ramp !== null && !ball.ramp.passedApex && ball.z > COVER_CLIMB_Z, 480);
  }
  return rules;
}

/**
 * The switchback: make the Timber Trestle (the turntable swings to light the viaduct), then fire
 * straight up the Stone Viaduct and stop the clock on its open right-hand climb, mid-swing.
 */
function stageSwitchback(seed) {
  const rules = createGameRules(null, { seed, ballsPerMatch: 3 });
  startPlaying(rules, seed);
  const ball = primary(rules);
  if (!ball) return rules;
  const trestle = SHOT_ENTRIES.trestle;
  placeBall(ball, trestle.x, trestle.y, trestle.vx, trestle.vy);
  stepUntil(rules, trestle.until, 720);
  const viaduct = SHOT_ENTRIES.viaduct;
  placeBall(ball, viaduct.x, viaduct.y, viaduct.vx, viaduct.vy);
  stepUntil(rules, () => ball.ramp !== null && ball.z > COVER_CLIMB_Z, 480);
  return rules;
}

/** The bridge save, with the left flipper caught mid-snap so its motion fan shows. */
function stageBridgeSave(seed) {
  const rules = buildScenario('bridge-save', { seed });
  rules.setFlipper('left', true);
  for (let i = 0; i < 3; i += 1) rules.stepFixed();
  return rules;
}

/**
 * Build the named scene. Returns the live rules, the camera preset to frame it and the headline
 * focus for the HUD. Unknown names fall back to the cover.
 */
export function stageShot(name, seed = 1) {
  const shot = SHOT_NAMES.includes(name) ? name : 'cover';
  let rules;
  if (shot === 'cover') rules = stageCover(seed);
  else if (shot === 'bridge-save') rules = stageBridgeSave(seed);
  else if (shot === 'switchback') rules = stageSwitchback(seed);
  else rules = buildScenario(shot, { seed });
  rules.setPaused(true);
  const camera = { cover: 'cover', switchback: 'switchback', 'bridge-save': 'bridge-save', multiball: 'multiball', end: 'end' }[shot];
  return { name: shot, rules, camera, focus: shot === 'end' ? null : shot };
}
