// Crossing Ramp Diverter Gate: supervises SWITCHBACK's intersecting Timber Trestle (z≤7.6 cm)
// and Stone Viaduct (z≤11.2 cm) ramps above the turntable. Tracks vertical clearance during
// multiball simultaneous crossings, wireform return routing, and Cross-Ramp Double windows.
import { TABLE } from '../core/math-and-constants.js';

export const CROSSING_GEOMETRY = Object.freeze({
  crossoverX: TABLE.centerX,
  crossoverY: 64.8,
  trestleDeckZCm: 7.4,
  viaductDeckZCm: 11.0,
  verticalClearanceCm: 3.6,
  crossWindowSec: 4.5,
  trestleReturnFlipper: 'right',
  viaductReturnFlipper: 'left',
});

/**
 * Create the crossing-ramp diverter and cross-table flow monitor.
 */
export function createCrossingRampDiverterGate() {
  const state = {
    diverterMode: 'inlane-return', // 'inlane-return' | 'multiball-express' | 'wizard-gold'
    activeRamps: { trestle: 0, viaduct: 0 },
    simultaneousCrossings: 0,
    lastCompletedRamp: null,
    crossWindowLeftSec: 0,
    expectedCrossTarget: null,
    crossChainCount: 0,
    bestCrossChain: 0,
  };

  function setMode({ multiball = false, wizard = false } = {}) {
    if (wizard) state.diverterMode = 'wizard-gold';
    else if (multiball) state.diverterMode = 'multiball-express';
    else state.diverterMode = 'inlane-return';
  }

  function onRampEnter(rampId) {
    if (rampId !== 'trestle' && rampId !== 'viaduct') return null;
    state.activeRamps[rampId] += 1;
    const crossingNow = state.activeRamps.trestle > 0 && state.activeRamps.viaduct > 0;
    if (crossingNow) state.simultaneousCrossings += 1;
    return {
      rampId,
      crossingNow,
      verticalClearanceCm: CROSSING_GEOMETRY.verticalClearanceCm,
    };
  }

  function onRampMade(rampId) {
    if (rampId !== 'trestle' && rampId !== 'viaduct') return null;
    state.activeRamps[rampId] = Math.max(0, state.activeRamps[rampId] - 1);

    const isCrossLink = state.crossWindowLeftSec > 0 && state.expectedCrossTarget === rampId;
    if (isCrossLink) {
      state.crossChainCount += 1;
      if (state.crossChainCount > state.bestCrossChain) state.bestCrossChain = state.crossChainCount;
    } else {
      state.crossChainCount = 1;
    }

    state.lastCompletedRamp = rampId;
    state.expectedCrossTarget = rampId === 'trestle' ? 'viaduct' : 'trestle';
    state.crossWindowLeftSec = CROSSING_GEOMETRY.crossWindowSec;

    return {
      rampId,
      isCrossLink,
      crossChainCount: state.crossChainCount,
      feedsFlipper: rampId === 'trestle'
        ? CROSSING_GEOMETRY.trestleReturnFlipper
        : CROSSING_GEOMETRY.viaductReturnFlipper,
      nextCrossTarget: state.expectedCrossTarget,
    };
  }

  function onRampReject(rampId) {
    if (rampId === 'trestle' || rampId === 'viaduct') {
      state.activeRamps[rampId] = Math.max(0, state.activeRamps[rampId] - 1);
    }
  }

  function update(dt) {
    if (state.crossWindowLeftSec > 0) {
      state.crossWindowLeftSec = Math.max(0, state.crossWindowLeftSec - dt);
      if (state.crossWindowLeftSec === 0) {
        state.expectedCrossTarget = null;
        state.crossChainCount = 0;
      }
    }
  }

  function reset() {
    state.diverterMode = 'inlane-return';
    state.activeRamps.trestle = 0;
    state.activeRamps.viaduct = 0;
    state.simultaneousCrossings = 0;
    state.lastCompletedRamp = null;
    state.crossWindowLeftSec = 0;
    state.expectedCrossTarget = null;
    state.crossChainCount = 0;
    state.bestCrossChain = 0;
  }

  function snapshot() {
    return {
      diverterMode: state.diverterMode,
      activeOnTrestle: state.activeRamps.trestle,
      activeOnViaduct: state.activeRamps.viaduct,
      simultaneousCrossings: state.simultaneousCrossings,
      crossWindowArmed: state.crossWindowLeftSec > 0,
      crossWindowLeftSec: Number(state.crossWindowLeftSec.toFixed(2)),
      expectedCrossTarget: state.expectedCrossTarget,
      crossChainCount: state.crossChainCount,
      bestCrossChain: state.bestCrossChain,
      clearanceCm: CROSSING_GEOMETRY.verticalClearanceCm,
    };
  }

  return {
    setMode,
    onRampEnter,
    onRampMade,
    onRampReject,
    update,
    reset,
    snapshot,
  };
}
