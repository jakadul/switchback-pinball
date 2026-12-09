// Wizard Mode 1 — GLACIER MIDNIGHT EXPRESS: 45-second 3-ball Mini-Wizard mode unlocked once
// the player completes 3 Alpine Routes OR starts 2 Multiball modes. Locks Boiler Steam at a 3x
// floor, rotates emerald/ice Glacier Lamps across all 3 elevated ramps + Coal Bunker Saucer,
// and lights the Glacier Crown Payout at Roundhouse every 3 lamps cleared.
import { scaleBySteam } from '../rules/scoring-values.js';

export const GLACIER_MIDNIGHT_CONFIG = Object.freeze({
  id: 'glacier-midnight-express',
  index: 0,
  tier: 'mini-wizard',
  name: 'GLACIER MIDNIGHT EXPRESS',
  shortName: 'GLACIER EXPRESS',
  durationSec: 45.0,
  targetBallCount: 3,
  minSteamFloorBars: 2, // 3x Steam floor
  routesNeeded: 3,
  multiballsNeeded: 2,
  lampsSequence: Object.freeze(['trestle', 'viaduct', 'summitSpiral', 'coal-bunker']),
  lampsPerCrown: 3,
  shotBasePoints: 55_000,
  crownPayoutBase: 250_000,
  crownTimeExtensionSec: 8.0,
  description: 'Complete 3 Alpine Routes or 2 Multiballs, then shoot Roundhouse for a 45s 3-ball Glacier run.',
});

export function createGlacierMidnightExpressWizard() {
  const state = {
    qualified: false,
    active: false,
    completedCount: 0,
    timeLeft: 0,
    lampsCleared: 0,
    crownReady: false,
    crownsCollected: 0,
    pot: GLACIER_MIDNIGHT_CONFIG.crownPayoutBase,
    roundScore: 0,
    bestScore: 0,
    activeLampIndex: 0,
  };

  function checkQualification({ routesCompleted = 0, multiballsStarted = 0 } = {}) {
    if (state.active || state.completedCount > 0) return false;
    const ok =
      routesCompleted >= GLACIER_MIDNIGHT_CONFIG.routesNeeded ||
      multiballsStarted >= GLACIER_MIDNIGHT_CONFIG.multiballsNeeded;
    if (ok && !state.qualified) {
      state.qualified = true;
      return true;
    }
    return false;
  }

  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.qualified = false;
    state.active = true;
    state.timeLeft = GLACIER_MIDNIGHT_CONFIG.durationSec;
    state.lampsCleared = 0;
    state.crownReady = false;
    state.crownsCollected = 0;
    state.pot = GLACIER_MIDNIGHT_CONFIG.crownPayoutBase;
    state.roundScore = 0;
    state.activeLampIndex = 0;
    return {
      started: true,
      wizardId: GLACIER_MIDNIGHT_CONFIG.id,
      name: GLACIER_MIDNIGHT_CONFIG.name,
      ballsToSpawn: Math.max(0, GLACIER_MIDNIGHT_CONFIG.targetBallCount - currentActiveBalls),
      minSteamFloorBars: GLACIER_MIDNIGHT_CONFIG.minSteamFloorBars,
      durationSec: GLACIER_MIDNIGHT_CONFIG.durationSec,
    };
  }

  function onShot(shotId, steamMultiplier = 3) {
    if (!state.active) return null;

    if (shotId === 'roundhouse' && state.crownReady) {
      const points = scaleBySteam(state.pot, steamMultiplier);
      state.roundScore += points;
      state.crownReady = false;
      state.crownsCollected += 1;
      state.lampsCleared = 0;
      state.pot = GLACIER_MIDNIGHT_CONFIG.crownPayoutBase + state.crownsCollected * 60_000;
      state.timeLeft = Math.min(GLACIER_MIDNIGHT_CONFIG.durationSec, state.timeLeft + GLACIER_MIDNIGHT_CONFIG.crownTimeExtensionSec);
      return {
        kind: 'glacier-crown-payout',
        wizardId: GLACIER_MIDNIGHT_CONFIG.id,
        title: 'GLACIER CROWN PAYOUT!',
        points,
        timeAdded: GLACIER_MIDNIGHT_CONFIG.crownTimeExtensionSec,
      };
    }

    const expectedShot = GLACIER_MIDNIGHT_CONFIG.lampsSequence[state.activeLampIndex];
    const isExactLamp = shotId === expectedShot;
    const isTracked = GLACIER_MIDNIGHT_CONFIG.lampsSequence.includes(shotId);
    const base = isExactLamp ? GLACIER_MIDNIGHT_CONFIG.shotBasePoints * 1.5 : isTracked ? GLACIER_MIDNIGHT_CONFIG.shotBasePoints : 30_000;
    const points = scaleBySteam(Math.round(base), steamMultiplier);
    state.roundScore += points;
    state.pot += Math.round(points * 0.35);

    if (isTracked) {
      state.lampsCleared += 1;
      state.activeLampIndex = (state.activeLampIndex + 1) % GLACIER_MIDNIGHT_CONFIG.lampsSequence.length;
      if (state.lampsCleared >= GLACIER_MIDNIGHT_CONFIG.lampsPerCrown) {
        state.crownReady = true;
      }
    }

    return {
      kind: 'glacier-wizard-shot',
      wizardId: GLACIER_MIDNIGHT_CONFIG.id,
      title: isExactLamp ? 'GLACIER EXPRESS LAMP!' : 'MIDNIGHT EXPRESS SHOT',
      shotId,
      points,
      crownReady: state.crownReady,
      nextLamp: GLACIER_MIDNIGHT_CONFIG.lampsSequence[state.activeLampIndex],
    };
  }

  function update(dt, activeBallCount = 1) {
    if (!state.active) return { ended: false };
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0 || activeBallCount <= 0) {
      state.active = false;
      state.completedCount += 1;
      if (state.roundScore > state.bestScore) state.bestScore = state.roundScore;
      return {
        ended: true,
        wizardId: GLACIER_MIDNIGHT_CONFIG.id,
        name: GLACIER_MIDNIGHT_CONFIG.name,
        totalWizardScore: state.roundScore,
        crownsCollected: state.crownsCollected,
      };
    }
    return { ended: false };
  }

  function forceEnd() {
    if (state.active && state.roundScore > state.bestScore) state.bestScore = state.roundScore;
    state.active = false;
    state.timeLeft = 0;
  }

  function resetAll() {
    state.qualified = false;
    state.active = false;
    state.completedCount = 0;
    state.timeLeft = 0;
    state.lampsCleared = 0;
    state.crownReady = false;
    state.crownsCollected = 0;
    state.pot = GLACIER_MIDNIGHT_CONFIG.crownPayoutBase;
    state.roundScore = 0;
    state.bestScore = 0;
    state.activeLampIndex = 0;
  }

  function snapshot() {
    return {
      id: GLACIER_MIDNIGHT_CONFIG.id,
      name: GLACIER_MIDNIGHT_CONFIG.name,
      shortName: GLACIER_MIDNIGHT_CONFIG.shortName,
      tier: GLACIER_MIDNIGHT_CONFIG.tier,
      qualified: state.qualified,
      active: state.active,
      completedCount: state.completedCount,
      timeLeft: Number(state.timeLeft.toFixed(2)),
      durationSec: GLACIER_MIDNIGHT_CONFIG.durationSec,
      targetBallCount: GLACIER_MIDNIGHT_CONFIG.targetBallCount,
      lampsCleared: state.lampsCleared,
      lampsNeeded: GLACIER_MIDNIGHT_CONFIG.lampsPerCrown,
      nextLamp: GLACIER_MIDNIGHT_CONFIG.lampsSequence[state.activeLampIndex],
      crownReady: state.crownReady,
      crownsCollected: state.crownsCollected,
      pot: state.pot,
      roundScore: state.roundScore,
      bestScore: state.bestScore,
    };
  }

  return {
    config: GLACIER_MIDNIGHT_CONFIG,
    checkQualification,
    start,
    onShot,
    update,
    forceEnd,
    resetAll,
    snapshot,
  };
}
