// The single Steam Pressure gauge (1x..6x). Hitting the headlamp-lit shot raises boiler pressure
// decisively; pressure holds steady during a short grace window after every shot, then bleeds down
// smoothly and predictably so the gauge never feels arbitrary. Spending 2 bars powers the Center
// Brass Drain Bridge — creating SWITCHBACK's core risk/reward trade-off.
import { clamp } from '../core/math-and-constants.js';
import { MULTIPLIER_LIMITS, STEAM_DELTAS } from './scoring-values.js';

export const STEAM_TUNING = Object.freeze({
  minPressure: 0, // 0..5 stored bars -> maps cleanly to 1x..6x multiplier
  maxPressure: MULTIPLIER_LIMITS.steamMax - 1, // 5.0 bars above base 1x = 6x max
  holdAfterGain: 4.5, // seconds before bleed starts after earning steam
  bleedRateBase: 0.085, // bars/sec at low pressure (~11.8s per bar)
  bleedRateHigh: 0.14, // bars/sec near max pressure (6x takes active play to sustain)
  burnHoldGrace: 1.5, // brief pause after burning steam so gauge doesn't immediately tick down
});

/**
 * Steam Pressure state machine.
 * - `bars` runs continuously in [0, 5] (representing 0..5 extra steam bars above base 1x).
 * - `multiplier()` is always integer `1 + Math.floor(bars)` in [1, 6].
 * - `canBurn(cost)` checks if `bars >= cost` (default 2 bars, requiring at least 3x Steam).
 */
export function createSteamGauge() {
  const state = {
    bars: 0,
    holdTimer: 0,
    minFloorBars: 0, // wizard mode can set floor to 2 (3x minimum)
    peakMultiplier: 1,
    totalEarned: 0,
    totalBurned: 0,
    lastChange: 0,
    bleeding: false,
  };

  const multiplier = () => clamp(1 + Math.floor(state.bars + 1e-6), MULTIPLIER_LIMITS.steamMin, MULTIPLIER_LIMITS.steamMax);

  function addSteam(amount, { hold = STEAM_TUNING.holdAfterGain } = {}) {
    if (amount <= 0) return { delta: 0, multiplier: multiplier(), leveledUp: false };
    const beforeMult = multiplier();
    const beforeBars = state.bars;
    state.bars = clamp(state.bars + amount, state.minFloorBars, STEAM_TUNING.maxPressure);
    const delta = state.bars - beforeBars;
    state.totalEarned += delta;
    state.holdTimer = Math.max(state.holdTimer, hold);
    state.lastChange = delta;
    const afterMult = multiplier();
    if (afterMult > state.peakMultiplier) state.peakMultiplier = afterMult;
    return {
      delta,
      bars: state.bars,
      multiplier: afterMult,
      leveledUp: afterMult > beforeMult,
      maxed: afterMult >= MULTIPLIER_LIMITS.steamMax,
    };
  }

  function canBurn(cost = STEAM_DELTAS.bridgeBurnCost) {
    return state.bars + 1e-6 >= cost;
  }

  /** Burn steam bars (e.g. 2 bars to raise the Brass Drain Bridge). Returns true if spent. */
  function burnSteam(cost = STEAM_DELTAS.bridgeBurnCost) {
    if (!canBurn(cost)) return { ok: false, reason: 'insufficient-steam', bars: state.bars, multiplier: multiplier() };
    const beforeMult = multiplier();
    state.bars = Math.max(state.minFloorBars, state.bars - cost);
    state.totalBurned += cost;
    state.holdTimer = Math.max(state.holdTimer, STEAM_TUNING.burnHoldGrace);
    state.lastChange = -cost;
    return {
      ok: true,
      spent: cost,
      beforeMultiplier: beforeMult,
      afterMultiplier: multiplier(),
      bars: state.bars,
    };
  }

  function setFloorBars(floorBars) {
    state.minFloorBars = clamp(floorBars, 0, STEAM_TUNING.maxPressure);
    if (state.bars < state.minFloorBars) state.bars = state.minFloorBars;
    if (multiplier() > state.peakMultiplier) state.peakMultiplier = multiplier();
  }

  /** Step smooth boiler pressure bleed. Paused while ball is in shooter lane or cradle-paused if desired. */
  function update(dt, { activePlay = true } = {}) {
    if (!activePlay) {
      state.bleeding = false;
      return;
    }
    if (state.holdTimer > 0) {
      state.holdTimer = Math.max(0, state.holdTimer - dt);
      state.bleeding = false;
      return;
    }
    if (state.bars <= state.minFloorBars) {
      state.bars = state.minFloorBars;
      state.bleeding = false;
      return;
    }
    const ratio = state.bars / STEAM_TUNING.maxPressure;
    const rate = STEAM_TUNING.bleedRateBase + (STEAM_TUNING.bleedRateHigh - STEAM_TUNING.bleedRateBase) * ratio;
    state.bars = Math.max(state.minFloorBars, state.bars - rate * dt);
    state.bleeding = true;
  }

  function resetForNewBall({ keepFloor = false } = {}) {
    if (!keepFloor) state.minFloorBars = 0;
    state.bars = state.minFloorBars;
    state.holdTimer = 0;
    state.lastChange = 0;
    state.bleeding = false;
  }

  function resetAll() {
    resetForNewBall({ keepFloor: false });
    state.peakMultiplier = 1;
    state.totalEarned = 0;
    state.totalBurned = 0;
  }

  function snapshot() {
    const mult = multiplier();
    return {
      bars: state.bars,
      maxBars: STEAM_TUNING.maxPressure,
      fillRatio: state.bars / STEAM_TUNING.maxPressure,
      multiplier: mult,
      maxMultiplier: MULTIPLIER_LIMITS.steamMax,
      canBurnBridge: canBurn(STEAM_DELTAS.bridgeBurnCost),
      bleeding: state.bleeding,
      holdTimer: state.holdTimer,
      peakMultiplier: state.peakMultiplier,
      totalEarned: state.totalEarned,
      totalBurned: state.totalBurned,
    };
  }

  return {
    multiplier,
    addSteam,
    canBurn,
    burnSteam,
    setFloorBars,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
