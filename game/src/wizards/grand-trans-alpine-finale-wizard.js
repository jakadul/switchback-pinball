// Wizard Mode 3 — GRAND TRANS-ALPINE FINALE: the 75-second 4-ball ultimate pinnacle Wizard Mode
// unlocked by conquering all 6 Alpine Routes OR 3 Multiball Modes OR clearing both Mini-Wizards.
// Locks Boiler Steam at a 4x floor, illuminates all 18 named playfield shots in solid gold across
// 4 escalating symphony stages, and cashes 500,000 × Steam Grand Trans-Alpine Finale Payouts.
import { scaleBySteam } from '../rules/scoring-values.js';

export const GRAND_TRANS_ALPINE_FINALE_CONFIG = Object.freeze({
  id: 'grand-trans-alpine-finale',
  index: 2,
  tier: 'grand-wizard',
  name: 'GRAND TRANS-ALPINE FINALE',
  shortName: 'TRANS-ALPINE FINALE',
  durationSec: 75.0,
  targetBallCount: 4,
  minSteamFloorBars: 3, // 4x Steam floor!
  routesNeeded: 6,
  multiballsNeeded: 3,
  miniWizardsNeeded: 2,
  shotsPerGrandPayout: 5,
  shotBasePoints: 75_000,
  grandFinalePayoutBase: 500_000,
  timeExtensionPerGrandSec: 12.0,
  stages: Object.freeze([
    Object.freeze({ stage: 1, title: 'PASS IGNITION', multiplier: 1.0, shotsRequired: 4 }),
    Object.freeze({ stage: 2, title: 'TRIPLE RAMP SYMPHONY', multiplier: 1.35, shotsRequired: 5 }),
    Object.freeze({ stage: 3, title: 'DUAL SAUCER CONVERGENCE', multiplier: 1.75, shotsRequired: 5 }),
    Object.freeze({ stage: 4, title: 'SOVEREIGN SUMMIT CROWN', multiplier: 2.25, shotsRequired: 6 }),
  ]),
  description: 'Conquer all 6 Alpine Routes, 3 Multiballs, or both Mini-Wizards for the 4-ball Grand Finale.',
});

export function createGrandTransAlpineFinaleWizard() {
  const state = {
    qualified: false,
    active: false,
    completedCount: 0,
    timeLeft: 0,
    stageIndex: 0,
    shotsInStage: 0,
    totalShots: 0,
    finalePayoutReady: false,
    finalePayoutsCollected: 0,
    pot: GRAND_TRANS_ALPINE_FINALE_CONFIG.grandFinalePayoutBase,
    roundScore: 0,
    bestScore: 0,
  };

  function checkQualification({ routesCompleted = 0, multiballsStarted = 0, miniWizardsCompleted = 0 } = {}) {
    if (state.active) return false;
    const ok =
      routesCompleted >= GRAND_TRANS_ALPINE_FINALE_CONFIG.routesNeeded ||
      multiballsStarted >= GRAND_TRANS_ALPINE_FINALE_CONFIG.multiballsNeeded ||
      miniWizardsCompleted >= GRAND_TRANS_ALPINE_FINALE_CONFIG.miniWizardsNeeded;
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
    state.timeLeft = GRAND_TRANS_ALPINE_FINALE_CONFIG.durationSec;
    state.stageIndex = 0;
    state.shotsInStage = 0;
    state.totalShots = 0;
    state.finalePayoutReady = false;
    state.finalePayoutsCollected = 0;
    state.pot = GRAND_TRANS_ALPINE_FINALE_CONFIG.grandFinalePayoutBase;
    state.roundScore = 0;
    return {
      started: true,
      wizardId: GRAND_TRANS_ALPINE_FINALE_CONFIG.id,
      name: GRAND_TRANS_ALPINE_FINALE_CONFIG.name,
      ballsToSpawn: Math.max(0, GRAND_TRANS_ALPINE_FINALE_CONFIG.targetBallCount - currentActiveBalls),
      minSteamFloorBars: GRAND_TRANS_ALPINE_FINALE_CONFIG.minSteamFloorBars,
      durationSec: GRAND_TRANS_ALPINE_FINALE_CONFIG.durationSec,
    };
  }

  function onShot(shotId, steamMultiplier = 4) {
    if (!state.active) return null;
    const stage = GRAND_TRANS_ALPINE_FINALE_CONFIG.stages[state.stageIndex];

    if ((shotId === 'roundhouse' || shotId === 'coal-bunker') && state.finalePayoutReady) {
      const points = scaleBySteam(Math.round(state.pot * stage.multiplier), steamMultiplier);
      state.roundScore += points;
      state.finalePayoutReady = false;
      state.finalePayoutsCollected += 1;
      state.shotsInStage = 0;
      state.stageIndex = Math.min(GRAND_TRANS_ALPINE_FINALE_CONFIG.stages.length - 1, state.stageIndex + 1);
      state.pot = GRAND_TRANS_ALPINE_FINALE_CONFIG.grandFinalePayoutBase + state.finalePayoutsCollected * 150_000;
      state.timeLeft = Math.min(
        GRAND_TRANS_ALPINE_FINALE_CONFIG.durationSec,
        state.timeLeft + GRAND_TRANS_ALPINE_FINALE_CONFIG.timeExtensionPerGrandSec,
      );
      return {
        kind: 'grand-trans-alpine-payout',
        wizardId: GRAND_TRANS_ALPINE_FINALE_CONFIG.id,
        title: 'GRAND TRANS-ALPINE PAYOUT!',
        points,
        stage: GRAND_TRANS_ALPINE_FINALE_CONFIG.stages[state.stageIndex],
        timeAdded: GRAND_TRANS_ALPINE_FINALE_CONFIG.timeExtensionPerGrandSec,
      };
    }

    const points = scaleBySteam(Math.round(GRAND_TRANS_ALPINE_FINALE_CONFIG.shotBasePoints * stage.multiplier), steamMultiplier);
    state.shotsInStage += 1;
    state.totalShots += 1;
    state.roundScore += points;
    state.pot += Math.round(points * 0.5);

    if (state.shotsInStage >= stage.shotsRequired) {
      state.finalePayoutReady = true;
    }

    return {
      kind: 'grand-finale-shot',
      wizardId: GRAND_TRANS_ALPINE_FINALE_CONFIG.id,
      title: `FINALE STAGE ${stage.stage}: ${stage.title}`,
      shotId,
      points,
      stage,
      finalePayoutReady: state.finalePayoutReady,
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
        wizardId: GRAND_TRANS_ALPINE_FINALE_CONFIG.id,
        name: GRAND_TRANS_ALPINE_FINALE_CONFIG.name,
        totalWizardScore: state.roundScore,
        finalePayoutsCollected: state.finalePayoutsCollected,
        highestStage: state.stageIndex + 1,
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
    state.stageIndex = 0;
    state.shotsInStage = 0;
    state.totalShots = 0;
    state.finalePayoutReady = false;
    state.finalePayoutsCollected = 0;
    state.pot = GRAND_TRANS_ALPINE_FINALE_CONFIG.grandFinalePayoutBase;
    state.roundScore = 0;
    state.bestScore = 0;
  }

  function snapshot() {
    const stage = GRAND_TRANS_ALPINE_FINALE_CONFIG.stages[state.stageIndex];
    return {
      id: GRAND_TRANS_ALPINE_FINALE_CONFIG.id,
      name: GRAND_TRANS_ALPINE_FINALE_CONFIG.name,
      shortName: GRAND_TRANS_ALPINE_FINALE_CONFIG.shortName,
      tier: GRAND_TRANS_ALPINE_FINALE_CONFIG.tier,
      qualified: state.qualified,
      active: state.active,
      completedCount: state.completedCount,
      timeLeft: Number(state.timeLeft.toFixed(2)),
      durationSec: GRAND_TRANS_ALPINE_FINALE_CONFIG.durationSec,
      targetBallCount: GRAND_TRANS_ALPINE_FINALE_CONFIG.targetBallCount,
      stageNumber: stage.stage,
      stageTitle: stage.title,
      shotsInStage: state.shotsInStage,
      shotsRequired: stage.shotsRequired,
      finalePayoutReady: state.finalePayoutReady,
      finalePayoutsCollected: state.finalePayoutsCollected,
      pot: state.pot,
      roundScore: state.roundScore,
      bestScore: state.bestScore,
    };
  }

  return {
    config: GRAND_TRANS_ALPINE_FINALE_CONFIG,
    checkQualification,
    start,
    onShot,
    update,
    forceEnd,
    resetAll,
    snapshot,
  };
}
