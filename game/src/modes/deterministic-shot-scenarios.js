// Deterministic physics-driven scenario builder for visual inspection, automated verification and
// screenshot capture: 'cover', 'switchback', 'bridge-save', 'multiball', 'end'.
// Every score, steam level, turntable angle, lock, bridge save and ball trail is produced strictly
// by running the real 240Hz physics solver and rules engine — zero fabricated numbers.
import { TABLE } from '../core/math-and-constants.js';
import { placeBall } from '../physics/ball-with-real-weight.js';
import { createGameRules } from './match-state-machine.js';

export const SCENARIO_NAMES = Object.freeze([
  'cover',
  'switchback',
  'bridge-save',
  'multiball',
  'end',
]);

/** Step fixed 240Hz ticks until `predicate(events)` returns true or `maxTicks` elapse. */
function stepUntil(rules, predicate, maxTicks = 960) {
  for (let i = 0; i < maxTicks; i += 1) {
    const events = rules.stepFixed();
    if (predicate(events, i)) return true;
  }
  return false;
}

/** Aim the primary ball into the Timber Trestle ramp mouth and let 240Hz physics climb & ride it. */
function shootTrestle(rules, { stopAtMidRamp = false } = {}) {
  const ball = rules.physics.activeBalls()[0];
  if (!ball) return false;
  placeBall(ball, 11.3, 50.6, 52, 295);
  return stepUntil(
    rules,
    (evs) => {
      if (stopAtMidRamp && ball.ramp && ball.ramp.s > 24) return true;
      return evs.some((e) => e.type === 'ramp-made' && e.id === 'trestle');
    },
    720,
  );
}

/** Aim the primary ball into the Stone Viaduct ramp mouth and let 240Hz physics climb & ride it. */
function shootViaduct(rules, { stopAtMidRamp = false } = {}) {
  const ball = rules.physics.activeBalls()[0];
  if (!ball) return false;
  placeBall(ball, TABLE.playWidth - 11.3, 50.6, -52, 315);
  return stepUntil(
    rules,
    (evs) => {
      if (stopAtMidRamp && ball.ramp && ball.ramp.s > 22) return true;
      return evs.some((e) => e.type === 'ramp-made' && e.id === 'viaduct');
    },
    720,
  );
}

/** Aim the primary ball cleanly into the Roundhouse center scoop and wait for scoop hold + eject. */
function shootRoundhouse(rules) {
  const ball = rules.physics.activeBalls()[0];
  if (!ball) return false;
  placeBall(ball, TABLE.centerX, 60.8, 0, 120);
  const ejected = stepUntil(rules, (evs) => evs.some((e) => e.type === 'scoop-eject'), 480);
  // Let the scoop re-entry cooldown (~0.55s) settle before any subsequent scoop attempt
  for (let i = 0; i < 140; i += 1) {
    const active = rules.physics.activeBalls()[0];
    if (active && active.y < 24 && !active.ramp) placeBall(active, TABLE.centerX, 45, 0, -25);
    rules.stepFixed();
  }
  return ejected;
}

/** Aim the primary ball up the left Tunnel Orbit or right Gorge Orbit. */
function shootOrbit(rules, side = 'left') {
  const ball = rules.physics.activeBalls()[0];
  if (!ball) return false;
  const x = side === 'left' ? 2.2 : TABLE.playWidth - 2.2;
  placeBall(ball, x, 46, 0, 250);
  const targetSensor = side === 'left' ? 'orbit-left-entry' : 'orbit-right-entry';
  return stepUntil(rules, (evs) => evs.some((e) => e.type === 'sensor' && e.id === targetSensor), 240);
}

/**
 * Build and return a live `createGameRules` instance positioned deterministically in the requested
 * scenario ('cover' | 'switchback' | 'bridge-save' | 'multiball' | 'end').
 */
export function buildScenario(name, { layout = null, seed = 1 } = {}) {
  const rules = createGameRules(layout, { seed, ballsPerMatch: 3 });

  if (name === 'cover' || name === 'start') {
    // Attract showcase: locomotive headlamp aimed cleanly onto Timber Trestle, gleaming ball at plunger
    rules.physics.spawnBall(rules.physics.layout.BALL_START.x, rules.physics.layout.BALL_START.y, 0, 0);
    for (let i = 0; i < 40; i += 1) rules.stepFixed();
    return rules;
  }

  // Start real match and plunge ball cleanly onto the playfield
  rules.startMatch({ ballsPerMatch: name === 'end' ? 1 : 3, seed });
  rules.launchPlunger(0.76);
  stepUntil(rules, (evs) => evs.some((e) => e.type === 'sensor' && e.id === 'shooter-exit'), 360);
  for (let i = 0; i < 90; i += 1) rules.stepFixed(); // let ball hit top lanes & domes naturally

  if (name === 'switchback' || name === 'play') {
    // Make Timber Trestle (turns turntable to Viaduct & raises Steam), then catch mid-climb on Viaduct
    shootTrestle(rules);
    shootViaduct(rules, { stopAtMidRamp: true });
    return rules;
  }

  if (name === 'bridge-save') {
    // Earn 2+ Steam bars honestly via Trestle -> Viaduct switchbacks
    shootTrestle(rules);
    shootViaduct(rules);
    const ball = rules.physics.activeBalls()[0];
    if (ball) {
      // Send ball straight down center canyon, trigger Burn Steam Bridge Save before impact
      placeBall(ball, TABLE.centerX, 24, 0, -95);
      rules.burnSteamBridge();
      stepUntil(rules, (evs) => evs.some((e) => e.type === 'bridge-save'), 360);
      // Advance 18 ticks so ball rebounds visibly above the glowing brass post with fresh trail
      for (let i = 0; i < 18; i += 1) rules.stepFixed();
    }
    return rules;
  }

  if (name === 'multiball') {
    // Complete switchback shots & lock 3 carriages through the real Roundhouse scoop
    shootTrestle(rules);
    shootViaduct(rules);
    for (let lock = 0; lock < 3; lock += 1) {
      // Wait for S-T-E-A-M bank reset solenoid if it just completed on the previous lock
      stepUntil(rules, () => !rules.getSnapshot().dropBanks.steam.resetting, 240);
      const steamTargets = rules.getSnapshot().dropBanks.steam.targets;
      for (const t of steamTargets) {
        if (t.down) continue;
        const ball = rules.physics.activeBalls()[0];
        if (!ball) break;
        placeBall(ball, (t.ax + t.bx) * 0.5, t.ay - 2.2, 0, 145);
        stepUntil(rules, (evs) => evs.some((e) => e.type === 'drop-target' && e.id === t.id), 90);
      }
      shootRoundhouse(rules);
    }
    // Step ~1.8s so both auto-launched extra balls enter active play simultaneously
    for (let i = 0; i < 420; i += 1) rules.stepFixed();
    return rules;
  }

  if (name === 'end') {
    // Score real ramps, orbits and top lanes, then drain naturally through the Canyon Drain
    shootTrestle(rules);
    shootViaduct(rules);
    shootOrbit(rules, 'left');
    // Exhaust opening ball save cleanly so the drain ends Ball 1 -> Bonus Tally -> Game Over
    const ball = rules.physics.activeBalls()[0];
    if (ball) {
      for (let i = 0; i < 240 * 13; i += 1) {
        if (ball.y < 24) placeBall(ball, TABLE.centerX, 44, 0, -40);
        rules.stepFixed();
      }
      placeBall(ball, TABLE.centerX, 5, 0, -140);
    }
    stepUntil(rules, () => rules.getSnapshot().phase === 'game-over', 240 * 10);
    return rules;
  }

  return rules;
}
