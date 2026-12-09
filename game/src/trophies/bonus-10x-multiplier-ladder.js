// 10x End-of-Ball Bonus Multiplier Ladder (1x through 10x). Extends SWITCHBACK's top
// S-U-M-M-I-T rollover progression with high-altitude 7x–10x tiers unlocked by continuing top
// lane sets, completing A-L-P-I-N-E standups, or claiming Bonus+1x Station Awards, plus
// Bonus Hold carry-over protection once the player climbs to 8x or higher!
import { clamp } from '../core/math-and-constants.js';

function bonusTier(multiplier, label, holdUnlocked, summitGlyph) {
  return Object.freeze({ multiplier, label, holdUnlocked, summitGlyph });
}

/** All 10 End-of-Ball Bonus Multiplier Ladder tiers (1x..10x). */
export const BONUS_LADDER_TIERS = Object.freeze([
  bonusTier(1, '1× YARD IDLE', false, 'S'),
  bonusTier(2, '2× FOOTHILL GRADE', false, 'U'),
  bonusTier(3, '3× TIMBERLINE STEAM', false, 'M'),
  bonusTier(4, '4× VIADUCT EXPRESS', false, 'M'),
  bonusTier(5, '5× SNOWSHED DRIVE', false, 'I'),
  bonusTier(6, '6× SUMMIT CREST', false, 'T'),
  bonusTier(7, '7× GLACIER OVERDRIVE', false, '★'),
  bonusTier(8, '8× ALPINE BONUS HOLD', true, '★★'),
  bonusTier(9, '9× HIGH IRON SOVEREIGN', true, '★★★'),
  bonusTier(10, '10× GRAND TRANS-ALPINE MAX', true, '👑'),
]);

export const BONUS_LADDER_MAX_X = BONUS_LADDER_TIERS.length; // 10

/**
 * Stateful 10x Bonus Multiplier Ladder controller synchronized with top rollovers & station awards.
 */
export function createBonusMultiplierLadder() {
  const state = {
    currentX: 1,
    peakXThisMatch: 1,
    bonusHeldForNextBall: false,
    heldCarryX: 1,
    advancesThisBall: 0,
    totalAdvances: 0,
    maxedCount: 0,
  };

  function syncFromMultiplier(multiplier) {
    const clamped = clamp(Math.floor(multiplier || 1), 1, BONUS_LADDER_MAX_X);
    const prev = state.currentX;
    state.currentX = clamped;
    if (clamped > prev) {
      state.advancesThisBall += clamped - prev;
      state.totalAdvances += clamped - prev;
    }
    if (clamped > state.peakXThisMatch) state.peakXThisMatch = clamped;
    const tier = BONUS_LADDER_TIERS[clamped - 1];
    if (tier.holdUnlocked) {
      state.bonusHeldForNextBall = true;
      state.heldCarryX = Math.max(state.heldCarryX, Math.min(4, Math.floor(clamped / 2)));
    }
    if (clamped === BONUS_LADDER_MAX_X && prev < BONUS_LADDER_MAX_X) {
      state.maxedCount += 1;
    }
    return {
      currentX: state.currentX,
      tier,
      justMaxed: clamped === BONUS_LADDER_MAX_X && prev < BONUS_LADDER_MAX_X,
      holdActive: state.bonusHeldForNextBall,
    };
  }

  /** Called when serving the next ball; returns any carried-over starting multiplier (1..4x). */
  function onNextBall() {
    const startX = state.bonusHeldForNextBall ? state.heldCarryX : 1;
    state.currentX = startX;
    state.bonusHeldForNextBall = false;
    state.heldCarryX = 1;
    state.advancesThisBall = 0;
    return startX;
  }

  function resetAll() {
    state.currentX = 1;
    state.peakXThisMatch = 1;
    state.bonusHeldForNextBall = false;
    state.heldCarryX = 1;
    state.advancesThisBall = 0;
    state.totalAdvances = 0;
    state.maxedCount = 0;
  }

  function snapshot() {
    const tier = BONUS_LADDER_TIERS[state.currentX - 1] ?? BONUS_LADDER_TIERS[0];
    return {
      currentX: state.currentX,
      maxX: BONUS_LADDER_MAX_X,
      peakXThisMatch: state.peakXThisMatch,
      tierLabel: tier.label,
      summitGlyph: tier.summitGlyph,
      bonusHeldForNextBall: state.bonusHeldForNextBall,
      heldCarryX: state.heldCarryX,
      advancesThisBall: state.advancesThisBall,
      totalAdvances: state.totalAdvances,
      maxedCount: state.maxedCount,
      tiers: BONUS_LADDER_TIERS,
    };
  }

  return {
    syncFromMultiplier,
    onNextBall,
    resetAll,
    snapshot,
  };
}
