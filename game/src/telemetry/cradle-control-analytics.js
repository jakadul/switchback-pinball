// Cradle Control Analytics: measures real pinball ball-control discipline — Live Catches, Drop
// Catches, Post Passes, Cradle hold duration, deliberate vs frantic flip cadence (flips/min),
// and computes a 0–100 Control Rating summarizing how cleanly the player tames the steel ball.
import { clamp } from '../core/math-and-constants.js';

export const CONTROL_BANDS = Object.freeze([
  Object.freeze({ min: 82, label: 'CONDUCTOR SILK' }),
  Object.freeze({ min: 62, label: 'DISCIPLINED' }),
  Object.freeze({ min: 40, label: 'DEVELOPING' }),
  Object.freeze({ min: 0, label: 'WILD FLAIL' }),
]);

/**
 * Create the live flipper-control analytics module.
 */
export function createCradleControlAnalytics() {
  const state = {
    flipPresses: 0,
    doubleFlips: 0,
    lastFlipSide: null,
    lastFlipTimeSec: -10,
    liveCatches: 0,
    dropCatches: 0,
    postPasses: 0,
    cradleSessions: 0,
    cradleHoldSec: 0,
    longestCradleSec: 0,
    currentCradleSec: 0,
    inCradle: false,
    activePlaySec: 0,
  };

  function recordFlipPress(side, elapsedSec) {
    state.flipPresses += 1;
    // Rapid simultaneous left+right double-flips within 75 ms indicate panic flailing
    if (state.lastFlipSide && state.lastFlipSide !== side && elapsedSec - state.lastFlipTimeSec <= 0.075) {
      state.doubleFlips += 1;
    }
    state.lastFlipSide = side;
    state.lastFlipTimeSec = elapsedSec;
  }

  function recordTechnique(kind) {
    if (kind === 'live-catch') state.liveCatches += 1;
    else if (kind === 'drop-catch') state.dropCatches += 1;
    else if (kind === 'post-pass') state.postPasses += 1;
    else if (kind === 'cradle') {
      if (!state.inCradle) {
        state.inCradle = true;
        state.cradleSessions += 1;
        state.currentCradleSec = 0;
      }
    }
  }

  function update(dt, { activePlay = false, isCradled = false } = {}) {
    if (activePlay) state.activePlaySec += dt;
    if (isCradled) {
      if (!state.inCradle) {
        state.inCradle = true;
        state.cradleSessions += 1;
        state.currentCradleSec = 0;
      }
      state.cradleHoldSec += dt;
      state.currentCradleSec += dt;
      if (state.currentCradleSec > state.longestCradleSec) {
        state.longestCradleSec = state.currentCradleSec;
      }
    } else if (state.inCradle) {
      state.inCradle = false;
      state.currentCradleSec = 0;
    }
  }

  function computeRating() {
    const minutes = Math.max(0.25, state.activePlaySec / 60);
    const flipsPerMin = state.flipPresses / minutes;
    const doubleFlipRatio = state.flipPresses > 0 ? state.doubleFlips / state.flipPresses : 0;

    let rating = 50;
    rating += Math.min(28, state.liveCatches * 12 + state.dropCatches * 10 + state.postPasses * 10);
    rating += Math.min(16, state.cradleSessions * 4 + state.cradleHoldSec * 2.5);
    if (flipsPerMin > 95) rating -= Math.min(20, (flipsPerMin - 95) * 0.45);
    rating -= Math.min(18, doubleFlipRatio * 45);
    return Math.round(clamp(rating, 0, 100));
  }

  function labelFor(rating) {
    for (const band of CONTROL_BANDS) {
      if (rating >= band.min) return band.label;
    }
    return 'WILD FLAIL';
  }

  function reset() {
    state.flipPresses = 0;
    state.doubleFlips = 0;
    state.lastFlipSide = null;
    state.lastFlipTimeSec = -10;
    state.liveCatches = 0;
    state.dropCatches = 0;
    state.postPasses = 0;
    state.cradleSessions = 0;
    state.cradleHoldSec = 0;
    state.longestCradleSec = 0;
    state.currentCradleSec = 0;
    state.inCradle = false;
    state.activePlaySec = 0;
  }

  function snapshot() {
    const rating = computeRating();
    const minutes = Math.max(1 / 60, state.activePlaySec / 60);
    const avgCradleSec = state.cradleSessions > 0 ? state.cradleHoldSec / state.cradleSessions : 0;
    return {
      controlRating: rating,
      controlBand: labelFor(rating),
      flipPresses: state.flipPresses,
      doubleFlips: state.doubleFlips,
      flipsPerMin: state.activePlaySec > 1 ? Math.round(state.flipPresses / minutes) : 0,
      liveCatches: state.liveCatches,
      dropCatches: state.dropCatches,
      postPasses: state.postPasses,
      cradleSessions: state.cradleSessions,
      totalCradleSec: Number(state.cradleHoldSec.toFixed(2)),
      avgCradleSec: Number(avgCradleSec.toFixed(2)),
      longestCradleSec: Number(state.longestCradleSec.toFixed(2)),
    };
  }

  return {
    recordFlipPress,
    recordTechnique,
    update,
    reset,
    snapshot,
  };
}
