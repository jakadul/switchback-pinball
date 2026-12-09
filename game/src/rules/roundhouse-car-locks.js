// Roundhouse Car Locks & center scoop capture/eject mechanism. Shooting the Roundhouse scoop
// while the headlamp points center (or while Lock is qualified via the S-T-E-A-M bank) couples
// the next alpine coach onto the Express train: 1. Observation Car, 2. Dining Car, 3. Mail Car.
// Locking the 3rd carriage fires 3-Ball Express Multiball!
import { BALL } from '../core/math-and-constants.js';
import { ROUNDHOUSE } from '../table/switchback-table-layout.js';
import { SCORE_VALUES, scaleBySteam } from './scoring-values.js';

export const CARRIAGE_NAMES = Object.freeze([
  'OBSERVATION CAR',
  'DINING CAR',
  'MAIL CAR',
]);

export const ROUNDHOUSE_TUNING = Object.freeze({
  capturePadding: 0.35, // extra radius forgiveness over scoop + ball radius
  maxCaptureSpeed: 290, // fast grazing balls still settle if centered
  holdSec: 0.62, // theatrical pause while turntable latches the coach
  ejectSpeed: 168, // cm/s down-left toward the left flipper feed
  reentryCooldownSec: 0.55,
  carsForMultiball: 3,
});

/**
 * Creates the Roundhouse lock tracker together with its 240Hz physics scoop family.
 */
export function createRoundhouseLocks(roundhouseDef = ROUNDHOUSE) {
  const { scoop, ejectTo } = roundhouseDef;
  const ejLen = Math.hypot(ejectTo[0], ejectTo[1]) || 1;
  const ejX = ejectTo[0] / ejLen;
  const ejY = ejectTo[1] / ejLen;

  const state = {
    lockedCars: 0,
    lockQualified: false, // becomes true on S-T-E-A-M bank or when headlamp points at roundhouse
    totalLocksAllGame: 0,
    multiballsStarted: 0,
    heldBall: null,
    holdTimer: 0,
    cooldown: 0,
    flash: 0,
  };

  function ejectHeld(events, jitter = 0) {
    const ball = state.heldBall;
    if (!ball) return;
    const angle = Math.atan2(ejY, ejX) + jitter;
    ball.x = scoop.x + Math.cos(angle) * (scoop.r + BALL.radius * 0.6);
    ball.y = scoop.y + Math.sin(angle) * (scoop.r + BALL.radius * 0.6);
    ball.z = 0;
    ball.vx = Math.cos(angle) * ROUNDHOUSE_TUNING.ejectSpeed;
    ball.vy = Math.sin(angle) * ROUNDHOUSE_TUNING.ejectSpeed;
    ball.frozen = false;
    state.heldBall = null;
    state.holdTimer = 0;
    state.cooldown = ROUNDHOUSE_TUNING.reentryCooldownSec;
    events.push({ type: 'scoop-eject', id: 'roundhouse', ballId: ball.id });
  }

  /** Solver family that captures balls entering the Roundhouse scoop and ejects after holdSec. */
  const family = {
    kind: 'scoop',
    scoop,
    collide(ball, events) {
      if (state.heldBall || state.cooldown > 0 || ball.ramp || ball.frozen) return;
      const dx = ball.x - scoop.x;
      const dy = ball.y - scoop.y;
      const reach = scoop.r + ROUNDHOUSE_TUNING.capturePadding;
      if (dx * dx + dy * dy > reach * reach) return;
      ball.x = scoop.x;
      ball.y = scoop.y;
      ball.vx = 0;
      ball.vy = 0;
      ball.frozen = true;
      state.heldBall = ball;
      state.holdTimer = ROUNDHOUSE_TUNING.holdSec;
      state.flash = 0.7;
      events.push({ type: 'roundhouse-scoop', id: 'roundhouse', ballId: ball.id });
    },
    update(dt, events = []) {
      state.cooldown = Math.max(0, state.cooldown - dt);
      state.flash = Math.max(0, state.flash - dt);
      if (state.heldBall) {
        state.holdTimer -= dt;
        if (state.holdTimer <= 0) ejectHeld(events, (state.totalLocksAllGame % 3 - 1) * 0.04);
      }
    },
  };

  function qualifyLock() {
    state.lockQualified = true;
  }

  /**
   * Evaluate a Roundhouse scoop entry under game rules.
   * Locks a coach whenever the headlamp points to roundhouse OR lockQualified is lit (and not already in multiball).
   */
  function onScoopEntered({ headlampAtRoundhouse = false, inMultiball = false, steamMultiplier = 1 } = {}) {
    if (inMultiball) {
      return {
        locked: false,
        startMultiball: false,
        points: scaleBySteam(SCORE_VALUES.roundhouseScoop, steamMultiplier),
        carName: null,
        lockedCars: state.lockedCars,
      };
    }

    const canLock = headlampAtRoundhouse || state.lockQualified;
    if (!canLock) {
      return {
        locked: false,
        startMultiball: false,
        points: scaleBySteam(SCORE_VALUES.roundhouseScoop, steamMultiplier),
        carName: null,
        lockedCars: state.lockedCars,
      };
    }

    const carName = CARRIAGE_NAMES[state.lockedCars] ?? `CAR ${state.lockedCars + 1}`;
    state.lockedCars += 1;
    state.totalLocksAllGame += 1;
    state.lockQualified = false;
    const points = scaleBySteam(SCORE_VALUES.roundhouseLock, steamMultiplier);

    if (state.lockedCars >= ROUNDHOUSE_TUNING.carsForMultiball) {
      state.lockedCars = 0;
      state.multiballsStarted += 1;
      return {
        locked: true,
        startMultiball: true,
        points,
        carName,
        lockedCars: ROUNDHOUSE_TUNING.carsForMultiball,
        multiballsStarted: state.multiballsStarted,
      };
    }

    return {
      locked: true,
      startMultiball: false,
      points,
      carName,
      lockedCars: state.lockedCars,
    };
  }

  function releaseIfHeld(events = []) {
    if (state.heldBall) ejectHeld(events, 0);
  }

  function resetForNewBall() {
    state.heldBall = null;
    state.holdTimer = 0;
    state.cooldown = 0;
    state.flash = 0;
    // Locked cars persist across balls in the same match, just like real pinball!
  }

  function resetAll() {
    resetForNewBall();
    state.lockedCars = 0;
    state.lockQualified = false;
    state.totalLocksAllGame = 0;
    state.multiballsStarted = 0;
  }

  function snapshot() {
    return {
      lockedCars: state.lockedCars,
      carsNeeded: ROUNDHOUSE_TUNING.carsForMultiball,
      nextCarName: CARRIAGE_NAMES[state.lockedCars] ?? CARRIAGE_NAMES[0],
      lockQualified: state.lockQualified,
      holdingBall: state.heldBall !== null,
      holdTimer: state.holdTimer,
      flash: state.flash,
      totalLocksAllGame: state.totalLocksAllGame,
      multiballsStarted: state.multiballsStarted,
      scoop,
    };
  }

  return {
    family,
    qualifyLock,
    onScoopEntered,
    releaseIfHeld,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
