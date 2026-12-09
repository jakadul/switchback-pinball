// Multiball Jackpot calculator for lit ramps.
// Formula: Jackpot = SCORE_VALUES.jackpotBase × current Steam Multiplier (1x..6x).
// Shooting the two crossing elevated ramps back-to-back (`trestle` → `viaduct` or `viaduct` → `trestle`)
// within the cross window upgrades the second ramp into a DOUBLE JACKPOT (2×) and lights the
// SUPER JACKPOT at the Roundhouse scoop!
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export const JACKPOT_TUNING = Object.freeze({
  crossWindowSec: 6.5, // seconds to shoot the opposite crossing ramp for Double Jackpot
  jackpotsForSuper: 2, // 2 regular jackpots (or 1 Cross-Ramp Double Jackpot) light Super Jackpot
});

export function createRampJackpotTracker() {
  const state = {
    litRamps: new Set(['trestle', 'viaduct', 'summitSpiral']),
    lastRampId: null,
    crossWindow: 0,
    jackpotsCollected: 0,
    doubleJackpotsCollected: 0,
    superJackpotLit: false,
    superJackpotsCollected: 0,
    roundJackpotTotal: 0,
    lastPayout: null,
  };

  function armForMultiball() {
    state.litRamps = new Set(['trestle', 'viaduct', 'summitSpiral']);
    state.lastRampId = null;
    state.crossWindow = 0;
    state.superJackpotLit = false;
    state.roundJackpotTotal = 0;
    state.lastPayout = null;
  }

  /** Score a ramp shot during Express Multiball (supports all 3 elevated ramps). */
  function onRampMade(rampId, steamMultiplier = 1) {
    if (!state.litRamps.has(rampId)) return null;

    const isCrossDouble = state.crossWindow > 0 && state.lastRampId !== null && state.lastRampId !== rampId;
    const base = scaleBySteam(SCORE_VALUES.jackpotBase, steamMultiplier);
    const points = isCrossDouble ? base * SCORE_VALUES.doubleJackpotMultiplier : base;

    state.jackpotsCollected += 1;
    if (isCrossDouble) state.doubleJackpotsCollected += 1;
    state.roundJackpotTotal += points;

    // Relight opposite ramp and open cross-ramp window
    state.lastRampId = rampId;
    state.crossWindow = JACKPOT_TUNING.crossWindowSec;

    if (isCrossDouble || state.jackpotsCollected % JACKPOT_TUNING.jackpotsForSuper === 0) {
      state.superJackpotLit = true;
    }

    state.lastPayout = {
      kind: isCrossDouble ? 'double-jackpot' : 'jackpot',
      rampId,
      points,
      steamMultiplier,
      superJackpotLit: state.superJackpotLit,
    };
    return state.lastPayout;
  }

  /** Collect Super Jackpot at the Roundhouse scoop when lit. */
  function onRoundhouseSuperJackpot(steamMultiplier = 1) {
    if (!state.superJackpotLit) return null;
    const points = scaleBySteam(SCORE_VALUES.superJackpotBase, steamMultiplier);
    state.superJackpotLit = false;
    state.superJackpotsCollected += 1;
    state.roundJackpotTotal += points;
    state.lastPayout = {
      kind: 'super-jackpot',
      rampId: 'roundhouse',
      points,
      steamMultiplier,
      superJackpotLit: false,
    };
    return state.lastPayout;
  }

  function update(dt) {
    if (state.crossWindow > 0) {
      state.crossWindow = Math.max(0, state.crossWindow - dt);
      if (state.crossWindow === 0) state.lastRampId = null;
    }
  }

  function resetAll() {
    armForMultiball();
    state.jackpotsCollected = 0;
    state.doubleJackpotsCollected = 0;
    state.superJackpotsCollected = 0;
  }

  function snapshot() {
    return {
      litRamps: [...state.litRamps],
      crossReadyRamp: state.crossWindow > 0 && state.lastRampId ? (state.lastRampId === 'trestle' ? 'viaduct' : 'trestle') : null,
      crossWindow: state.crossWindow,
      superJackpotLit: state.superJackpotLit,
      jackpotsCollected: state.jackpotsCollected,
      doubleJackpotsCollected: state.doubleJackpotsCollected,
      superJackpotsCollected: state.superJackpotsCollected,
      roundJackpotTotal: state.roundJackpotTotal,
      lastPayout: state.lastPayout,
    };
  }

  return {
    armForMultiball,
    onRampMade,
    onRoundhouseSuperJackpot,
    update,
    resetAll,
    snapshot,
  };
}
