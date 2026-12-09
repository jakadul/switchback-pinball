// Summit Wizard Mode ("SUMMIT EXPRESS"): the pinnacle 3-ball timed crescendo unlocked once the
// player finishes all 6 Alpine Routes OR starts 3 Express Multiballs. All 5 railway signals blaze
// gold, Boiler Steam locks at a minimum 3x floor (up to 6x), every major shot banks into the
// Summit Pot, and shooting the Roundhouse collects the Grand Summit Payout.
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export const WIZARD_TUNING = Object.freeze({
  durationSec: 60.0,
  routesNeeded: 6,
  multiballsNeeded: 3,
  minSteamFloorBars: 2, // 2 bars above base = 3x Steam floor
  targetBallCount: 3,
  shotsPerGrandPayout: 4,
});

export function createSummitWizardMode() {
  const state = {
    qualified: false,
    active: false,
    completedCount: 0,
    timeLeft: 0,
    shotsMade: 0,
    grandPayoutReady: false,
    summitPot: 0,
    totalWizardScore: 0,
  };

  /** Check unlock conditions (6 completed Alpine Routes OR 3 Express Multiballs). */
  function checkQualification({ routesCompleted = 0, multiballsStarted = 0 }) {
    if (state.active) return false;
    const meets = routesCompleted >= WIZARD_TUNING.routesNeeded || multiballsStarted >= WIZARD_TUNING.multiballsNeeded;
    if (meets && !state.qualified) {
      state.qualified = true;
      return true;
    }
    return false;
  }

  /** Launch Summit Wizard Mode (triggered at Roundhouse once qualified, or directly on 6th route). */
  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.qualified = false;
    state.active = true;
    state.timeLeft = WIZARD_TUNING.durationSec;
    state.shotsMade = 0;
    state.grandPayoutReady = false;
    state.summitPot = SCORE_VALUES.wizardGrandPayout;
    state.totalWizardScore = 0;
    return {
      started: true,
      ballsToSpawn: Math.max(0, WIZARD_TUNING.targetBallCount - currentActiveBalls),
      minSteamFloorBars: WIZARD_TUNING.minSteamFloorBars,
      durationSec: WIZARD_TUNING.durationSec,
    };
  }

  /** Every major shot during Wizard Mode pays scaled gold points and grows the Summit Pot. */
  function onShot(shotId, steamMultiplier = 3) {
    if (!state.active) return null;

    if (shotId === 'roundhouse' && state.grandPayoutReady) {
      const payout = scaleBySteam(state.summitPot, steamMultiplier);
      state.totalWizardScore += payout;
      state.grandPayoutReady = false;
      state.shotsMade = 0;
      state.summitPot = SCORE_VALUES.wizardGrandPayout;
      state.timeLeft = Math.min(WIZARD_TUNING.durationSec, state.timeLeft + 10);
      return {
        kind: 'grand-summit-payout',
        points: payout,
        timeAdded: 10,
      };
    }

    const points = scaleBySteam(SCORE_VALUES.wizardShotBase, steamMultiplier);
    state.shotsMade += 1;
    state.summitPot += Math.round(points * 0.5);
    state.totalWizardScore += points;
    if (state.shotsMade >= WIZARD_TUNING.shotsPerGrandPayout) {
      state.grandPayoutReady = true;
    }
    return {
      kind: 'wizard-shot',
      shotId,
      points,
      shotsMade: state.shotsMade,
      grandPayoutReady: state.grandPayoutReady,
      summitPot: state.summitPot,
    };
  }

  function update(dt, activeBallCount = 1) {
    if (!state.active) return { ended: false };
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0 || activeBallCount <= 0) {
      state.active = false;
      state.completedCount += 1;
      return {
        ended: true,
        totalWizardScore: state.totalWizardScore,
        completedCount: state.completedCount,
      };
    }
    return { ended: false };
  }

  function forceEnd() {
    state.active = false;
    state.timeLeft = 0;
  }

  function resetAll() {
    state.qualified = false;
    state.active = false;
    state.completedCount = 0;
    state.timeLeft = 0;
    state.shotsMade = 0;
    state.grandPayoutReady = false;
    state.summitPot = 0;
    state.totalWizardScore = 0;
  }

  function snapshot() {
    return {
      qualified: state.qualified,
      active: state.active,
      timeLeft: state.timeLeft,
      durationSec: WIZARD_TUNING.durationSec,
      shotsMade: state.shotsMade,
      shotsNeededForGrand: WIZARD_TUNING.shotsPerGrandPayout,
      grandPayoutReady: state.grandPayoutReady,
      summitPot: state.summitPot,
      totalWizardScore: state.totalWizardScore,
      completedCount: state.completedCount,
    };
  }

  return {
    checkQualification,
    start,
    onShot,
    update,
    forceEnd,
    resetAll,
    snapshot,
  };
}
