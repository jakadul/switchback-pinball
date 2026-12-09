// Multiball Mode 3 — OVERPRESSURE 3-BALL STEAM FRENZY: triggered when Boiler Steam reaches
// peak 6x pressure AND the player has fired 15 Steam Dome pop bumper hits across the 5 domes.
// During Overpressure Frenzy, every Steam Dome pop adds to the Boiler Frenzy Pot while all three
// elevated ramps (Timber Trestle, Stone Viaduct, Summit Spiral) cash the inflated pot!
import { scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const OVERPRESSURE_FRENZY_CONFIG = Object.freeze({
  id: 'overpressure-steam-frenzy',
  index: 2,
  name: 'OVERPRESSURE 3-BALL STEAM FRENZY',
  shortName: 'STEAM FRENZY',
  targetBallCount: 3,
  minSteamMultiplier: 6,
  bumperHitsToQualify: 15,
  ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec,
  staggerSec: 0.6,
  baseBoilerPot: 80_000,
  potPerBumperHit: 4_500,
  potPerSpinnerClick: 1_200,
  superMultiplier: 2,
  cashoutRamps: Object.freeze(['trestle', 'viaduct', 'summitSpiral']),
  description: 'Reach 6× Boiler Steam and log 15 hits across the 5 Steam Domes to unleash 3-Ball Steam Frenzy.',
});

export function createOverpressureSteamFrenzy() {
  const state = {
    active: false,
    bumperHitsProgress: 0,
    peakSteamReached: false,
    starts: 0,
    completions: 0,
    elapsed: 0,
    boilerPot: OVERPRESSURE_FRENZY_CONFIG.baseBoilerPot,
    cashoutsThisRound: 0,
    totalCashouts: 0,
    roundScore: 0,
    bestRoundScore: 0,
    lastRampId: null,
  };

  /** Record a pop bumper hit and check whether Overpressure Frenzy triggers (6x Steam + 15 hits). */
  function recordBumperProgress({ steamMultiplier = 1, bumperCount = 1 } = {}) {
    if (steamMultiplier >= OVERPRESSURE_FRENZY_CONFIG.minSteamMultiplier) {
      state.peakSteamReached = true;
    }
    if (state.active) {
      state.boilerPot += bumperCount * OVERPRESSURE_FRENZY_CONFIG.potPerBumperHit;
      return { started: false, potAdded: bumperCount * OVERPRESSURE_FRENZY_CONFIG.potPerBumperHit };
    }
    state.bumperHitsProgress += bumperCount;
    if (state.peakSteamReached && state.bumperHitsProgress >= OVERPRESSURE_FRENZY_CONFIG.bumperHitsToQualify) {
      state.bumperHitsProgress = 0;
      state.peakSteamReached = false;
      return { started: true };
    }
    return {
      started: false,
      progress: state.bumperHitsProgress,
      needed: OVERPRESSURE_FRENZY_CONFIG.bumperHitsToQualify,
      steamReady: state.peakSteamReached,
    };
  }

  function recordSpinnerCharge(clicks = 1) {
    if (!state.active || clicks <= 0) return 0;
    const gain = clicks * OVERPRESSURE_FRENZY_CONFIG.potPerSpinnerClick;
    state.boilerPot += gain;
    return gain;
  }

  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.active = true;
    state.starts += 1;
    state.elapsed = 0;
    state.boilerPot = OVERPRESSURE_FRENZY_CONFIG.baseBoilerPot;
    state.cashoutsThisRound = 0;
    state.roundScore = 0;
    state.lastRampId = null;
    return {
      started: true,
      modeId: OVERPRESSURE_FRENZY_CONFIG.id,
      name: OVERPRESSURE_FRENZY_CONFIG.name,
      targetBallCount: OVERPRESSURE_FRENZY_CONFIG.targetBallCount,
      ballsToSpawn: Math.max(0, OVERPRESSURE_FRENZY_CONFIG.targetBallCount - currentActiveBalls),
      ballSaveSec: OVERPRESSURE_FRENZY_CONFIG.ballSaveSec,
      staggerSec: OVERPRESSURE_FRENZY_CONFIG.staggerSec,
    };
  }

  /** Cash the live Boiler Frenzy Pot on any of the 3 elevated ramps. */
  function onShot(shotId, steamMultiplier = 1) {
    if (!state.active) return null;
    if (!OVERPRESSURE_FRENZY_CONFIG.cashoutRamps.includes(shotId)) return null;
    const isAlternating = state.lastRampId !== null && state.lastRampId !== shotId;
    const mult = isAlternating ? OVERPRESSURE_FRENZY_CONFIG.superMultiplier : 1;
    const points = scaleBySteam(state.boilerPot * mult, steamMultiplier);
    state.cashoutsThisRound += 1;
    state.totalCashouts += 1;
    state.roundScore += points;
    state.lastRampId = shotId;
    // Pot resets to an escalated floor after each cashout
    state.boilerPot = OVERPRESSURE_FRENZY_CONFIG.baseBoilerPot + state.cashoutsThisRound * 15_000;
    return {
      kind: isAlternating ? 'overpressure-double-jackpot' : 'overpressure-jackpot',
      modeId: OVERPRESSURE_FRENZY_CONFIG.id,
      title: isAlternating ? 'OVERPRESSURE 2× CASHOUT!' : 'BOILER FRENZY JACKPOT!',
      points,
      steamGain: 0.4,
    };
  }

  function addScore(points) {
    if (state.active) state.roundScore += points;
  }

  function end() {
    if (!state.active) return null;
    state.active = false;
    state.completions += 1;
    if (state.roundScore > state.bestRoundScore) state.bestRoundScore = state.roundScore;
    return {
      modeId: OVERPRESSURE_FRENZY_CONFIG.id,
      name: OVERPRESSURE_FRENZY_CONFIG.name,
      roundScore: state.roundScore,
      cashouts: state.cashoutsThisRound,
      elapsed: state.elapsed,
    };
  }

  function update(dt) {
    if (state.active) state.elapsed += dt;
  }

  function resetAll() {
    state.active = false;
    state.bumperHitsProgress = 0;
    state.peakSteamReached = false;
    state.starts = 0;
    state.completions = 0;
    state.elapsed = 0;
    state.boilerPot = OVERPRESSURE_FRENZY_CONFIG.baseBoilerPot;
    state.cashoutsThisRound = 0;
    state.totalCashouts = 0;
    state.roundScore = 0;
    state.bestRoundScore = 0;
    state.lastRampId = null;
  }

  function snapshot() {
    return {
      id: OVERPRESSURE_FRENZY_CONFIG.id,
      name: OVERPRESSURE_FRENZY_CONFIG.name,
      shortName: OVERPRESSURE_FRENZY_CONFIG.shortName,
      targetBallCount: OVERPRESSURE_FRENZY_CONFIG.targetBallCount,
      active: state.active,
      qualifyProgress: state.bumperHitsProgress,
      qualifyGoal: OVERPRESSURE_FRENZY_CONFIG.bumperHitsToQualify,
      peakSteamReached: state.peakSteamReached,
      boilerPot: state.boilerPot,
      starts: state.starts,
      completions: state.completions,
      elapsed: Number(state.elapsed.toFixed(2)),
      cashoutsThisRound: state.cashoutsThisRound,
      totalCashouts: state.totalCashouts,
      roundScore: state.roundScore,
      bestRoundScore: state.bestRoundScore,
    };
  }

  return {
    config: OVERPRESSURE_FRENZY_CONFIG,
    recordBumperProgress,
    recordSpinnerCharge,
    start,
    onShot,
    addScore,
    end,
    update,
    resetAll,
    snapshot,
  };
}
