// End-of-Ball Bonus Tally: deterministic breakdown of the ball's performance multiplied by the
// S-U-M-M-I-T rollover bonus multiplier (1x..6x). Formula:
//   (ramps × peakSteam × rampWeight + routes × routeWeight + dropBanks × bankWeight
//    + spinnerSpins × spinWeight + skillShots × skillWeight) × bonusMultiplier
// Strictly zeroed when the ball ended in TILT, matching authentic pinball rules.
import { BONUS_WEIGHTS, MULTIPLIER_LIMITS } from './scoring-values.js';
import { clamp } from '../core/math-and-constants.js';

export const BONUS_TALLY_TIMING = Object.freeze({
  stepIntervalSec: 0.42, // HUD reveals one breakdown line per tick
  holdFinalSec: 1.15, // pause on grand total before serving next ball
});

/**
 * Pure deterministic calculation of end-of-ball bonus breakdown.
 * Every input comes directly from live rule modules; nothing is fabricated.
 */
export function computeEndOfBallBonus({
  rampsMade = 0,
  peakSteam = 1,
  routesCompleted = 0,
  dropBanksCompleted = 0,
  spinnerSpins = 0,
  skillShots = 0,
  bonusMultiplier = 1,
  tilted = false,
} = {}) {
  const safeSteam = clamp(Math.floor(peakSteam), MULTIPLIER_LIMITS.steamMin, MULTIPLIER_LIMITS.steamMax);
  const safeMult = clamp(Math.floor(bonusMultiplier), MULTIPLIER_LIMITS.bonusMin, MULTIPLIER_LIMITS.bonusMax);

  if (tilted) {
    return {
      tilted: true,
      lines: [
        { key: 'tilt', label: 'TILT — BONUS FORFEITED', count: 0, value: 0 },
      ],
      baseBonus: 0,
      multiplier: 0,
      totalBonus: 0,
    };
  }

  const rampValue = rampsMade * safeSteam * BONUS_WEIGHTS.rampPerSteam;
  const routeValue = routesCompleted * BONUS_WEIGHTS.routeCompleted;
  const bankValue = dropBanksCompleted * BONUS_WEIGHTS.dropBankCompleted;
  const spinValue = spinnerSpins * BONUS_WEIGHTS.spinnerSpin;
  const skillValue = skillShots * BONUS_WEIGHTS.skillShot;

  const lines = [
    { key: 'ramps', label: `RAMPS (${rampsMade} × ${safeSteam}× STEAM)`, count: rampsMade, value: rampValue },
    { key: 'routes', label: `ALPINE ROUTES (${routesCompleted})`, count: routesCompleted, value: routeValue },
    { key: 'banks', label: `DROP BANKS (${dropBanksCompleted})`, count: dropBanksCompleted, value: bankValue },
    { key: 'spinner', label: `SIGNAL SPINNER (${spinnerSpins})`, count: spinnerSpins, value: spinValue },
    { key: 'skill', label: `SKILL SHOTS (${skillShots})`, count: skillShots, value: skillValue },
  ].filter((line) => line.value > 0 || line.key === 'ramps');

  const baseBonus = rampValue + routeValue + bankValue + spinValue + skillValue;
  const totalBonus = baseBonus * safeMult;

  return {
    tilted: false,
    lines,
    baseBonus,
    multiplier: safeMult,
    totalBonus,
  };
}

/**
 * Timed presenter for the end-of-ball tally phase so HUD & audio can step through each line cleanly.
 */
export function createBonusTallyRunner() {
  const state = {
    active: false,
    result: null,
    revealedLines: 0,
    stepTimer: 0,
    finalHoldTimer: 0,
    awarded: false,
  };

  function begin(stats) {
    state.result = computeEndOfBallBonus(stats);
    state.active = true;
    state.revealedLines = 0;
    state.stepTimer = 0.2;
    state.finalHoldTimer = state.result.tilted ? 0.9 : BONUS_TALLY_TIMING.holdFinalSec;
    state.awarded = false;
    return state.result;
  }

  /**
   * Advance the tally sequence. Returns events for audio/HUD (`line`, `total`, `done`).
   */
  function update(dt) {
    if (!state.active || !state.result) return { event: null, done: false };
    const totalLines = state.result.lines.length;

    if (state.revealedLines < totalLines) {
      state.stepTimer -= dt;
      if (state.stepTimer <= 0) {
        const line = state.result.lines[state.revealedLines];
        state.revealedLines += 1;
        state.stepTimer = BONUS_TALLY_TIMING.stepIntervalSec;
        return { event: 'line', line, index: state.revealedLines - 1, done: false };
      }
      return { event: null, done: false };
    }

    if (!state.awarded) {
      state.awarded = true;
      return {
        event: 'total',
        totalBonus: state.result.totalBonus,
        multiplier: state.result.multiplier,
        tilted: state.result.tilted,
        done: false,
      };
    }

    state.finalHoldTimer -= dt;
    if (state.finalHoldTimer <= 0) {
      state.active = false;
      return { event: 'done', totalBonus: state.result.totalBonus, done: true };
    }

    return { event: null, done: false };
  }

  /** Skip straight to completion (e.g. player presses both flippers or deterministic scenario). */
  function finishImmediately() {
    if (!state.active || !state.result) return 0;
    state.revealedLines = state.result.lines.length;
    const payout = state.awarded ? 0 : state.result.totalBonus;
    state.awarded = true;
    state.active = false;
    state.finalHoldTimer = 0;
    return payout;
  }

  function reset() {
    state.active = false;
    state.result = null;
    state.revealedLines = 0;
    state.stepTimer = 0;
    state.finalHoldTimer = 0;
    state.awarded = false;
  }

  function snapshot() {
    if (!state.result) return { active: false, lines: [], baseBonus: 0, multiplier: 1, totalBonus: 0, tilted: false };
    return {
      active: state.active,
      tilted: state.result.tilted,
      lines: state.result.lines.slice(0, state.revealedLines),
      allLines: state.result.lines,
      baseBonus: state.result.baseBonus,
      multiplier: state.result.multiplier,
      totalBonus: state.result.totalBonus,
      awarded: state.awarded,
    };
  }

  return {
    begin,
    update,
    finishImmediately,
    reset,
    snapshot,
  };
}
