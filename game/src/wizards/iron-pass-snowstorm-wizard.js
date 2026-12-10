// Wizard Mode 4 — IRON PASS SNOWSTORM: 55-second 4-ball high-pressure storm wizard unlocked
// by starting 4+ Multiball Modes OR completing 12+ Alpine Timetable Legs. Locks Boiler Steam
// at a 3x floor, awards 2x Cross-Ramp Storm Jackpots for consecutive elevated ramps (Trestle,
// Viaduct, Summit Spiral), and cashes 400,000 × Steam Shelter Payouts at Roundhouse/Coal Bunker.
import { scaleBySteam } from '../rules/scoring-values.js';

export const IRON_PASS_SNOWSTORM_CONFIG = Object.freeze({
  id: 'iron-pass-snowstorm',
  index: 2,
  tier: 'storm-wizard',
  name: 'IRON PASS SNOWSTORM',
  shortName: 'IRON PASS STORM',
  durationSec: 55.0,
  targetBallCount: 4,
  minSteamFloorBars: 2, // 3x Steam floor
  multiballsNeeded: 4,
  timetableLegsNeeded: 12,
  elevatedRamps: Object.freeze(['trestle', 'viaduct', 'summitSpiral']),
  rampBasePoints: 80_000,
  crossRampMultiplier: 2,
  shelterPayoutBase: 400_000,
  crossRampsPerShelter: 3,
  shelterTimeExtensionSec: 10.0,
  description: 'Start 4 Multiballs or finish 12 Timetable Legs for the 55s 4-ball Iron Pass Snowstorm.',
});

export function createIronPassSnowstormWizard() {
  const state = {
    qualified: false,
    active: false,
    completedCount: 0,
    timeLeft: 0,
    lastRampId: null,
    crossRampHits: 0,
    shelterReady: false,
    sheltersCollected: 0,
    pot: IRON_PASS_SNOWSTORM_CONFIG.shelterPayoutBase,
    roundScore: 0,
    bestScore: 0,
  };

  function checkQualification({ multiballsStarted = 0, timetableLegsCompleted = 0 } = {}) {
    if (state.active || state.completedCount > 0) return false;
    const ok =
      multiballsStarted >= IRON_PASS_SNOWSTORM_CONFIG.multiballsNeeded ||
      timetableLegsCompleted >= IRON_PASS_SNOWSTORM_CONFIG.timetableLegsNeeded;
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
    state.timeLeft = IRON_PASS_SNOWSTORM_CONFIG.durationSec;
    state.lastRampId = null;
    state.crossRampHits = 0;
    state.shelterReady = false;
    state.sheltersCollected = 0;
    state.pot = IRON_PASS_SNOWSTORM_CONFIG.shelterPayoutBase;
    state.roundScore = 0;
    return {
      started: true,
      wizardId: IRON_PASS_SNOWSTORM_CONFIG.id,
      name: IRON_PASS_SNOWSTORM_CONFIG.name,
      ballsToSpawn: Math.max(0, IRON_PASS_SNOWSTORM_CONFIG.targetBallCount - currentActiveBalls),
      minSteamFloorBars: IRON_PASS_SNOWSTORM_CONFIG.minSteamFloorBars,
      durationSec: IRON_PASS_SNOWSTORM_CONFIG.durationSec,
    };
  }

  function onShot(shotId, steamMultiplier = 3) {
    if (!state.active) return null;

    if ((shotId === 'roundhouse' || shotId === 'coal-bunker') && state.shelterReady) {
      const points = scaleBySteam(state.pot, steamMultiplier);
      state.roundScore += points;
      state.shelterReady = false;
      state.sheltersCollected += 1;
      state.crossRampHits = 0;
      state.pot = IRON_PASS_SNOWSTORM_CONFIG.shelterPayoutBase + state.sheltersCollected * 100_000;
      state.timeLeft = Math.min(
        IRON_PASS_SNOWSTORM_CONFIG.durationSec,
        state.timeLeft + IRON_PASS_SNOWSTORM_CONFIG.shelterTimeExtensionSec,
      );
      return {
        kind: 'iron-pass-shelter-payout',
        wizardId: IRON_PASS_SNOWSTORM_CONFIG.id,
        title: 'IRON PASS SHELTER PAYOUT!',
        points,
        timeAdded: IRON_PASS_SNOWSTORM_CONFIG.shelterTimeExtensionSec,
      };
    }

    const isRamp = IRON_PASS_SNOWSTORM_CONFIG.elevatedRamps.includes(shotId);
    const isCrossRamp = isRamp && state.lastRampId !== null && state.lastRampId !== shotId;
    const base = isRamp
      ? IRON_PASS_SNOWSTORM_CONFIG.rampBasePoints * (isCrossRamp ? IRON_PASS_SNOWSTORM_CONFIG.crossRampMultiplier : 1)
      : 45_000;
    const points = scaleBySteam(base, steamMultiplier);
    state.roundScore += points;
    state.pot += Math.round(points * 0.4);

    if (isRamp) {
      state.lastRampId = shotId;
      state.crossRampHits += isCrossRamp ? 1 : 0;
      if (state.crossRampHits >= IRON_PASS_SNOWSTORM_CONFIG.crossRampsPerShelter) {
        state.shelterReady = true;
      }
    }

    return {
      kind: isCrossRamp ? 'iron-pass-cross-storm' : 'iron-pass-storm-shot',
      wizardId: IRON_PASS_SNOWSTORM_CONFIG.id,
      title: isCrossRamp ? '2× CROSS-RAMP STORM JACKPOT!' : 'IRON PASS SNOWSTORM SHOT',
      shotId,
      points,
      shelterReady: state.shelterReady,
      crossRampHits: state.crossRampHits,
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
        wizardId: IRON_PASS_SNOWSTORM_CONFIG.id,
        name: IRON_PASS_SNOWSTORM_CONFIG.name,
        totalWizardScore: state.roundScore,
        sheltersCollected: state.sheltersCollected,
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
    state.lastRampId = null;
    state.crossRampHits = 0;
    state.shelterReady = false;
    state.sheltersCollected = 0;
    state.pot = IRON_PASS_SNOWSTORM_CONFIG.shelterPayoutBase;
    state.roundScore = 0;
    state.bestScore = 0;
  }

  function snapshot() {
    return {
      id: IRON_PASS_SNOWSTORM_CONFIG.id,
      name: IRON_PASS_SNOWSTORM_CONFIG.name,
      shortName: IRON_PASS_SNOWSTORM_CONFIG.shortName,
      tier: IRON_PASS_SNOWSTORM_CONFIG.tier,
      qualified: state.qualified,
      active: state.active,
      completedCount: state.completedCount,
      timeLeft: Number(state.timeLeft.toFixed(2)),
      durationSec: IRON_PASS_SNOWSTORM_CONFIG.durationSec,
      targetBallCount: IRON_PASS_SNOWSTORM_CONFIG.targetBallCount,
      crossRampHits: state.crossRampHits,
      crossRampsNeeded: IRON_PASS_SNOWSTORM_CONFIG.crossRampsPerShelter,
      shelterReady: state.shelterReady,
      sheltersCollected: state.sheltersCollected,
      pot: state.pot,
      roundScore: state.roundScore,
      bestScore: state.bestScore,
    };
  }

  return {
    config: IRON_PASS_SNOWSTORM_CONFIG,
    checkQualification,
    start,
    onShot,
    update,
    forceEnd,
    resetAll,
    snapshot,
  };
}
