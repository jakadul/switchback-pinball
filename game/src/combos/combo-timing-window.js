// Dynamic Combo Timing Window controller for SWITCHBACK's 48 named Alpine Railway Combos.
// Holds a 5.5s base linking window after each valid shot, grants automatic transit extensions
// while a ball rides an elevated ramp or pauses inside a kickout saucer so fast wireform runs
// never expire unfairly mid-flight, and reports normalized urgency for HUD gauges.
import { clamp } from '../core/math-and-constants.js';

export const COMBO_WINDOW_TUNING = Object.freeze({
  baseDurationSec: 5.5,
  maxDurationSec: 8.5,
  rampTransitBonusSec: 1.35,
  saucerHoldBonusSec: 0.9,
  hurryThresholdRatio: 0.45,
  criticalThresholdRatio: 0.22,
});

/**
 * Create a live combo timing window tracker stepped from 480Hz fixed ticks.
 */
export function createComboTimingWindow() {
  const state = {
    remainingSec: 0,
    durationSec: COMBO_WINDOW_TUNING.baseDurationSec,
    frozenByCapture: false,
    extensionsGranted: 0,
    expirations: 0,
  };

  /** Open or refresh the combo chain window after a made shot. */
  function open(bonusSec = 0) {
    const target = clamp(
      COMBO_WINDOW_TUNING.baseDurationSec + bonusSec,
      COMBO_WINDOW_TUNING.baseDurationSec,
      COMBO_WINDOW_TUNING.maxDurationSec,
    );
    state.durationSec = target;
    state.remainingSec = target;
    return target;
  }

  /** Extend an already-open window (e.g., ball enters a ramp or kickout saucer). */
  function extend(extraSec = COMBO_WINDOW_TUNING.rampTransitBonusSec) {
    if (state.remainingSec <= 0) return 0;
    state.remainingSec = clamp(state.remainingSec + extraSec, 0, COMBO_WINDOW_TUNING.maxDurationSec);
    state.durationSec = Math.max(state.durationSec, state.remainingSec);
    state.extensionsGranted += 1;
    return state.remainingSec;
  }

  /** Pause countdown briefly while a ball is mechanically held inside a saucer or wireform. */
  function setCaptured(captured) {
    state.frozenByCapture = Boolean(captured);
  }

  /** Step countdown timer by fixed `dt`; returns `{ expired: true }` on exact expiration tick. */
  function update(dt) {
    if (state.remainingSec <= 0 || state.frozenByCapture) return { expired: false };
    state.remainingSec = Math.max(0, state.remainingSec - dt);
    if (state.remainingSec === 0) {
      state.expirations += 1;
      return { expired: true };
    }
    return { expired: false };
  }

  function clear() {
    state.remainingSec = 0;
    state.durationSec = COMBO_WINDOW_TUNING.baseDurationSec;
    state.frozenByCapture = false;
  }

  function resetAll() {
    clear();
    state.extensionsGranted = 0;
    state.expirations = 0;
  }

  function snapshot() {
    const ratio = state.durationSec > 0 ? clamp(state.remainingSec / state.durationSec, 0, 1) : 0;
    const urgency =
      state.remainingSec <= 0
        ? 'idle'
        : ratio <= COMBO_WINDOW_TUNING.criticalThresholdRatio
          ? 'critical'
          : ratio <= COMBO_WINDOW_TUNING.hurryThresholdRatio
            ? 'hurry'
            : 'steady';
    return {
      active: state.remainingSec > 0,
      remainingSec: Number(state.remainingSec.toFixed(2)),
      durationSec: Number(state.durationSec.toFixed(2)),
      ratio: Number(ratio.toFixed(3)),
      urgency,
      frozenByCapture: state.frozenByCapture,
      extensionsGranted: state.extensionsGranted,
      expirations: state.expirations,
    };
  }

  return {
    open,
    extend,
    setCaptured,
    update,
    clear,
    resetAll,
    isActive: () => state.remainingSec > 0,
    snapshot,
  };
}
