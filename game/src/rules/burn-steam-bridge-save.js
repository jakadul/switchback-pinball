// Burn-Steam Brass Bridge Save: press the action button to vent 2 Steam bars and raise the Center
// Brass Drain Bridge post for 8.0 seconds. Encodes the core trade-off of SWITCHBACK: sacrifice
// scoring multiplier now to physically block a center drain, or hold pressure for huge ramp points.
import { STEAM_DELTAS, SCORE_VALUES, scaleBySteam } from './scoring-values.js';

export const BRIDGE_SAVE_TUNING = Object.freeze({
  steamCost: STEAM_DELTAS.bridgeBurnCost, // 2 bars
  durationSec: 8.0, // center post stays up for 8 seconds
  warningThresholdSec: 2.0, // brass lamp flashes fast in final 2 seconds
  retriggerCooldownSec: 0.4, // avoids accidental double-burn on a key bounce
});

/**
 * Manages the Burn Steam -> Brass Drain Bridge interaction between the Steam gauge and drain physics.
 */
export function createBridgeSaveController(steamGauge, drainFamily) {
  const state = {
    activations: 0,
    savesThisBall: 0,
    savesTotal: 0,
    cooldown: 0,
    activeTimer: 0,
    lastTradeoff: null, // { beforeMult, afterMult, saved }
    savedDuringCurrentRaise: false,
  };

  /** Attempt to burn 2 Steam bars and raise the center drain bridge post. */
  function trigger({ playing = true, tilted = false } = {}) {
    if (!playing) return { ok: false, reason: 'not-playing' };
    if (tilted) return { ok: false, reason: 'tilted' };
    if (state.cooldown > 0) return { ok: false, reason: 'cooldown' };
    if (state.activeTimer > BRIDGE_SAVE_TUNING.durationSec - 1.0) {
      return { ok: false, reason: 'already-active' };
    }
    if (!steamGauge.canBurn(BRIDGE_SAVE_TUNING.steamCost)) {
      return { ok: false, reason: 'insufficient-steam', needed: BRIDGE_SAVE_TUNING.steamCost };
    }

    const burn = steamGauge.burnSteam(BRIDGE_SAVE_TUNING.steamCost);
    if (!burn.ok) return burn;

    drainFamily.raiseBridge(BRIDGE_SAVE_TUNING.durationSec);
    state.activations += 1;
    state.cooldown = BRIDGE_SAVE_TUNING.retriggerCooldownSec;
    state.activeTimer = BRIDGE_SAVE_TUNING.durationSec;
    state.savedDuringCurrentRaise = false;
    state.lastTradeoff = {
      beforeMultiplier: burn.beforeMultiplier,
      afterMultiplier: burn.afterMultiplier,
      savedBall: false,
    };

    return {
      ok: true,
      duration: BRIDGE_SAVE_TUNING.durationSec,
      spent: burn.spent,
      beforeMultiplier: burn.beforeMultiplier,
      afterMultiplier: burn.afterMultiplier,
    };
  }

  /** Called when physics reports a ball physically deflected by the raised center bridge post. */
  function onBridgeSaveEvent() {
    state.savesThisBall += 1;
    state.savesTotal += 1;
    state.savedDuringCurrentRaise = true;
    if (state.lastTradeoff) state.lastTradeoff.savedBall = true;
    const points = scaleBySteam(SCORE_VALUES.bridgeSave, steamGauge.multiplier());
    return {
      points,
      savesThisBall: state.savesThisBall,
      savesTotal: state.savesTotal,
    };
  }

  function update(dt) {
    state.cooldown = Math.max(0, state.cooldown - dt);
    state.activeTimer = drainFamily.bridge.timeLeft;
  }

  function resetForNewBall() {
    state.savesThisBall = 0;
    state.cooldown = 0;
    state.activeTimer = 0;
    state.savedDuringCurrentRaise = false;
    drainFamily.bridge.timeLeft = 0;
    drainFamily.bridge.height = 0;
  }

  function resetAll() {
    resetForNewBall();
    state.activations = 0;
    state.savesTotal = 0;
    state.lastTradeoff = null;
  }

  function snapshot() {
    const timeLeft = drainFamily.bridge.timeLeft;
    const height = drainFamily.bridge.height;
    return {
      active: timeLeft > 0,
      solid: drainFamily.isBridgeUp(),
      height,
      timeLeft,
      duration: BRIDGE_SAVE_TUNING.durationSec,
      warning: timeLeft > 0 && timeLeft <= BRIDGE_SAVE_TUNING.warningThresholdSec,
      readyToBurn: steamGauge.canBurn(BRIDGE_SAVE_TUNING.steamCost) && state.cooldown <= 0,
      steamCost: BRIDGE_SAVE_TUNING.steamCost,
      activations: state.activations,
      savesThisBall: state.savesThisBall,
      savesTotal: state.savesTotal,
      lastTradeoff: state.lastTradeoff,
    };
  }

  return {
    trigger,
    onBridgeSaveEvent,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
