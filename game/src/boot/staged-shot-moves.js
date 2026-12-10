// The scripted player behind the screenshot scenes. Each move is what a skilled player's flipper
// would do: send the ball into a shot by setting its position and velocity at that shot's
// entrance, then let the real physics and rules play it out. Every wait is expressed in seconds
// and converted with the live physics rate, so the scenes stay correct at any PHYSICS.hz.
// Control inputs (plunger, flippers, bridge) go through `act`, so they can be recorded to a
// replay tape on one run and supplied by tape playback on the next.
import { PHYSICS, TABLE } from '../core/math-and-constants.js';
import { placeBall } from '../physics/ball-with-real-weight.js';
import { COAL_BUNKER, DROP_BANKS, POP_BUMPERS } from '../table/switchback-table-layout.js';

/** Physics ticks in `seconds` at the live physics rate. */
export const ticksFor = (seconds) => Math.max(1, Math.round(seconds * PHYSICS.hz));

/** Step until `done(events)` is true or `seconds` pass; true when it happened. */
export function stepUntil(rules, done, seconds = 3) {
  const limit = ticksFor(seconds);
  for (let i = 0; i < limit; i += 1) if (done(rules.stepFixed())) return true;
  return false;
}

export function stepFor(rules, seconds) {
  const n = ticksFor(seconds);
  for (let i = 0; i < n; i += 1) rules.stepFixed();
}

export const primary = (rules) => rules.physics.activeBalls()[0] ?? null;
export const sawEvent = (type, id) => (events) => events.some((e) => e.type === type && (id === undefined || e.id === id));

/** Where a scripted shot enters each target, and with what velocity. */
export const SHOT_ENTRIES = {
  trestle: { x: 11.3, y: 50.6, vx: 52, vy: 295, until: sawEvent('ramp-made', 'trestle') },
  viaduct: { x: TABLE.playWidth - 11.3, y: 50.6, vx: -52, vy: 315, until: sawEvent('ramp-made', 'viaduct') },
  summitSpiral: { x: 8.9, y: 66.2, vx: -6, vy: 360, until: sawEvent('ramp-made', 'summitSpiral') },
  tunnel: { x: 2.2, y: 46, vx: 0, vy: 250, until: sawEvent('sensor', 'orbit-left-entry') },
  gorge: { x: TABLE.playWidth - 2.2, y: 46, vx: 0, vy: 250, until: sawEvent('sensor', 'orbit-right-entry') },
  roundhouse: { x: TABLE.centerX, y: 60.8, vx: 0, vy: 120, until: sawEvent('scoop-eject') },
  'coal-bunker': { x: COAL_BUNKER.scoop.x, y: COAL_BUNKER.scoop.y - 3.2, vx: 0, vy: 75, until: (ev) => ev.some((e) => String(e.id ?? '').includes('coal')) },
};

/**
 * A control input. `act.replaying` is set while a tape supplies the inputs, so the script's own
 * inputs are skipped and the tape's identical, recorded ones drive the table instead.
 */
export function createActor(rules) {
  const act = (fn) => {
    if (!act.replaying) fn();
  };
  act.replaying = false;
  act.rules = rules;
  return act;
}

/** Send the ball into a shot, play until made, then let the table settle a moment. */
export function playShot(rules, shotId, settleSec = 0.25) {
  const ball = primary(rules);
  const entry = SHOT_ENTRIES[shotId];
  if (!ball || !entry) return false;
  placeBall(ball, entry.x, entry.y, entry.vx, entry.vy);
  const made = stepUntil(rules, entry.until, 3);
  stepFor(rules, settleSec);
  return made;
}

/** Let the table run, a scripted player keeping every ball out of the drain. */
export function keepAlive(rules, seconds) {
  const n = ticksFor(seconds);
  for (let i = 0; i < n; i += 1) {
    for (const ball of rules.physics.activeBalls()) {
      if (ball.y < 24 && !ball.ramp) placeBall(ball, TABLE.centerX + (ball.id % 3) * 3 - 3, 45, 0, -25);
    }
    rules.stepFixed();
  }
}

function hitTargets(rules, targets, aim, isDown, bankName) {
  for (const t of targets) {
    if (isDown(t)) continue;
    const ball = primary(rules);
    if (!ball) return;
    const a = aim(t);
    placeBall(ball, a.x, a.y, a.vx, a.vy);
    stepUntil(rules, (ev) => ev.some((e) => e.id === t.id), 0.4);
    stepFor(rules, 0.05);
  }
  return bankName;
}

/** Knock down every standing S-T-E-A-M drop target with real hits (lights the Roundhouse lock). */
export function clearSteamBank(rules) {
  stepUntil(rules, () => !rules.getSnapshot().dropBanks.steam.resetting, 1);
  const live = rules.getSnapshot().dropBanks.steam.targets;
  hitTargets(rules, live, (t) => ({ x: (t.ax + t.bx) / 2, y: t.ay - 2.2, vx: 0, vy: 145 }), (t) => t.down, 'steam');
}

/** Knock down the R-A-I-L drop targets on the left orbit guide, aimed from the right. */
export function clearRailBank(rules) {
  stepUntil(rules, () => !rules.getSnapshot().dropBanks.rail.resetting, 1);
  const live = rules.getSnapshot().dropBanks.rail.targets;
  hitTargets(rules, live, (t) => ({ x: t.ax + 2.4, y: (t.ay + t.by) / 2, vx: -150, vy: 10 }), (t) => t.down, 'rail');
}

/** Light all six A-L-P-I-N-E standups on the two canyon walls. */
export function lightAlpine(rules) {
  const live = rules.getSnapshot().standups.targets;
  hitTargets(
    rules,
    live,
    (t) => ({ x: t.side === 'left' ? t.ax + 2.3 : t.ax - 2.3, y: (t.ay + t.by) / 2, vx: t.side === 'left' ? -150 : 150, vy: 12 }),
    (t) => t.lit,
    'alpine',
  );
}

/** Drop the ball onto a Steam Dome so it fires for real. */
export function popDome(rules, domeId) {
  const dome = POP_BUMPERS.find((d) => d.id === domeId);
  const ball = primary(rules);
  if (!dome || !ball) return false;
  placeBall(ball, dome.x - 0.6, dome.y + dome.r + 2.2, 0, -60);
  return stepUntil(rules, sawEvent('bumper', domeId), 0.6);
}

/** Plunge the first ball and let it settle into play. */
export function startPlaying(act, seed, balls = 3) {
  const { rules } = act;
  rules.startMatch({ ballsPerMatch: balls, seed });
  act(() => rules.launchPlunger(0.76));
  stepUntil(rules, sawEvent('sensor', 'shooter-exit'), 1.5);
  stepFor(rules, 0.375);
}

/**
 * Real ball control on the left flipper: hold it up, feed the ball down the left inlane into a
 * cradle, then send it straight down the raised bat's surface normal for a live catch.
 */
export function cradleAndCatch(act) {
  const { rules } = act;
  const ball = primary(rules);
  if (!ball) return;
  act(() => rules.setFlipper('left', true));
  placeBall(ball, 5.5, 26, 0, -80);
  stepFor(rules, 1.25);
  const bat = rules.physics.flippers.get('left');
  const nx = -Math.sin(bat.angle);
  const ny = Math.cos(bat.angle);
  const cx = bat.x + Math.cos(bat.angle) * bat.length * 0.5;
  const cy = bat.y + Math.sin(bat.angle) * bat.length * 0.5;
  placeBall(ball, cx + nx * 9, cy + ny * 9, -nx * 210, -ny * 210);
  stepFor(rules, 0.85);
  act(() => rules.setFlipper('left', false));
  stepFor(rules, 0.03);
}

/** Ride Alpine Routes honestly: shoot each active route's current step until `count` complete. */
export function completeRoutes(rules, count, maxShots = 18) {
  for (let shots = 0; shots < maxShots; shots += 1) {
    const routes = rules.getSnapshot().routes;
    if (routes.completedCount >= count) return true;
    const step = routes.activeRoute?.currentStep;
    if (step && step.kind !== 'shot') return false;
    const target = step ? step.target : 'trestle';
    if (!SHOT_ENTRIES[target]) return false;
    playShot(rules, target);
  }
  return false;
}

/** Lock a car: light the lock on the S-T-E-A-M bank, wait out the scoop cooldown, shoot the Roundhouse. */
export function lockCar(rules) {
  clearSteamBank(rules);
  keepAlive(rules, 0.67);
  return playShot(rules, 'roundhouse');
}

/** A real flipper tap: press, hold `holdSec`, release (two recorded inputs). */
export function flipTap(act, side, holdSec = 0.09) {
  const { rules } = act;
  act(() => rules.setFlipper(side, true));
  stepFor(rules, holdSec);
  act(() => rules.setFlipper(side, false));
  stepFor(rules, 0.06);
}

/** Top-lane change: alternate flipper taps while the ball is up top, shifting the lit lanes. */
export function laneShift(act, taps = 4) {
  for (let i = 0; i < taps; i += 1) flipTap(act, i % 2 === 0 ? 'left' : 'right', 0.05);
}

/**
 * A reactive flipper player: each tick, raise a flipper while any live ball is dropping toward it
 * and lower it otherwise. Real button presses and real physics; used to keep multiball balls up.
 */
export function createFlipperPlayer(act) {
  const { rules } = act;
  const held = { left: false, right: false };
  return function tick() {
    const want = { left: false, right: false };
    for (const f of rules.physics.flippers.flippers) {
      if (f.id === 'express') continue;
      for (const b of rules.physics.activeBalls()) {
        if (b.ramp || b.vy > 0) continue;
        if (Math.hypot(b.x - f.tipX, b.y - f.tipY) < 5.5 || Math.hypot(b.x - (f.x + f.tipX) / 2, b.y - (f.y + f.tipY) / 2) < 4.5) want[f.key] = true;
      }
    }
    for (const side of ['left', 'right']) {
      if (want[side] !== held[side]) {
        held[side] = want[side];
        act(() => rules.setFlipper(side, want[side]));
      }
    }
    rules.stepFixed();
  };
}

export const DROP_TARGET_COUNT = DROP_BANKS.steam.length + DROP_BANKS.rail.length;
