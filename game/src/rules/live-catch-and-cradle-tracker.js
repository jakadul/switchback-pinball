// Flipper ball-control skill tracker: detects live catches, drop catches, flipper cradles and
// cross-flipper post passes from real 240Hz physics events and flipper button edges. Feeds HUD
// callouts, practice drills, challenges and the post-match Conductor Grade.
import { SCORE_VALUES, scaleBySteam } from './scoring-values.js';

export const CONTROL_TUNING = Object.freeze({
  dropCatchReleaseWindowSec: 0.16, // flipper released just before impact
  dropCatchMaxExitSpeed: 65, // ball deadened on dropping bat
  postPassWindowSec: 1.15, // max travel time from one main flipper to the opposite flipper
  postPassMaxY: 36, // ball stayed in the lower flipper zone during the transfer
  techniqueCooldownSec: 0.6,
});

export function createBallControlTracker() {
  const state = {
    liveCatches: 0,
    dropCatches: 0,
    postPasses: 0,
    cradles: 0,
    cradleTimeSec: 0,
    activeCradleFlipper: null,
    lastReleaseTime: { left: -10, right: -10 },
    lastFlipperTouch: null, // { id, time, ballId }
    ballLeftLowerZone: new Set(),
    clock: 0,
    cooldown: 0,
    lastTechnique: null,
  };

  function record(kind, flipperId, steamMultiplier = 1) {
    state.cooldown = CONTROL_TUNING.techniqueCooldownSec;
    let points = 0;
    if (kind === 'live-catch') {
      state.liveCatches += 1;
      points = scaleBySteam(SCORE_VALUES.liveCatch, steamMultiplier);
    } else if (kind === 'drop-catch') {
      state.dropCatches += 1;
      points = scaleBySteam(SCORE_VALUES.dropCatch, steamMultiplier);
    } else if (kind === 'post-pass') {
      state.postPasses += 1;
      points = scaleBySteam(SCORE_VALUES.postPass, steamMultiplier);
    }
    state.lastTechnique = { kind, flipperId, points, time: state.clock };
    return state.lastTechnique;
  }

  /** Record flipper release timestamps so drop catches can be identified accurately. */
  function onFlipperButton(side, pressed) {
    if (!pressed && (side === 'left' || side === 'right')) {
      state.lastReleaseTime[side] = state.clock;
    }
  }

  /** Handle 'live-catch' emitted directly by flippers-that-snap.js. */
  function onLiveCatch(flipperId, steamMultiplier = 1) {
    if (state.cooldown > 0) return null;
    return record('live-catch', flipperId, steamMultiplier);
  }

  /** Handle 'cradle' emitted by flippers-that-snap.js. */
  function onCradle(flipperId) {
    state.cradles += 1;
    state.activeCradleFlipper = flipperId;
    return { kind: 'cradle', flipperId, totalCradles: state.cradles };
  }

  /**
   * Handle raw 'flipper' contact events to detect drop catches (releasing bat right as ball hits
   * to deaden speed) and post passes (transferring a ball from left↔right main flipper down low).
   */
  function onFlipperContact(ev, ball, steamMultiplier = 1) {
    const id = ev.id;
    const result = [];

    if (id === 'left' || id === 'right') {
      const releaseAge = state.clock - state.lastReleaseTime[id];
      const ballSpd = ball ? Math.hypot(ball.vx, ball.vy) : 999;

      // Drop catch: flipper released within 160ms, not snapping upward, ball leaves slowly
      if (
        state.cooldown <= 0 &&
        !ev.moving &&
        releaseAge >= 0 &&
        releaseAge <= CONTROL_TUNING.dropCatchReleaseWindowSec &&
        ev.speed >= 45 &&
        ballSpd <= CONTROL_TUNING.dropCatchMaxExitSpeed
      ) {
        const tech = record('drop-catch', id, steamMultiplier);
        if (tech) result.push(tech);
      }

      // Post pass: ball came from opposite main flipper within window without leaving lower zone
      const prev = state.lastFlipperTouch;
      if (
        state.cooldown <= 0 &&
        prev &&
        prev.ballId === ev.ballId &&
        prev.id !== id &&
        (prev.id === 'left' || prev.id === 'right') &&
        state.clock - prev.time <= CONTROL_TUNING.postPassWindowSec &&
        !state.ballLeftLowerZone.has(ev.ballId)
      ) {
        const tech = record('post-pass', id, steamMultiplier);
        if (tech) result.push(tech);
      }

      state.lastFlipperTouch = { id, time: state.clock, ballId: ev.ballId };
      state.ballLeftLowerZone.delete(ev.ballId);
    }

    return result;
  }

  function update(dt, flippers = [], balls = []) {
    state.clock += dt;
    state.cooldown = Math.max(0, state.cooldown - dt);

    let anyCradled = null;
    for (const f of flippers) {
      if (f.cradled) {
        anyCradled = f.id;
        state.cradleTimeSec += dt;
      }
    }
    state.activeCradleFlipper = anyCradled;

    for (const b of balls) {
      if (b.active && (b.y > CONTROL_TUNING.postPassMaxY || b.ramp)) {
        state.ballLeftLowerZone.add(b.id);
      }
    }
  }

  function resetForNewBall() {
    state.activeCradleFlipper = null;
    state.lastFlipperTouch = null;
    state.ballLeftLowerZone.clear();
    state.cooldown = 0;
  }

  function resetAll() {
    resetForNewBall();
    state.liveCatches = 0;
    state.dropCatches = 0;
    state.postPasses = 0;
    state.cradles = 0;
    state.cradleTimeSec = 0;
    state.lastTechnique = null;
    state.clock = 0;
  }

  function snapshot() {
    const totalSkills = state.liveCatches + state.dropCatches + state.postPasses;
    return {
      liveCatches: state.liveCatches,
      dropCatches: state.dropCatches,
      postPasses: state.postPasses,
      cradles: state.cradles,
      cradleTimeSec: state.cradleTimeSec,
      activeCradleFlipper: state.activeCradleFlipper,
      totalSkills,
      lastTechnique: state.lastTechnique,
    };
  }

  return {
    onFlipperButton,
    onLiveCatch,
    onCradle,
    onFlipperContact,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
