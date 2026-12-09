// 3-Ball Express Multiball controller. Triggered when the 3rd carriage locks at the Roundhouse:
// turns all railway signals green, arms a 15-second multiball ball-save, launches extra steel
// balls via the auto-plunger, routes crossing ramps through Jackpot / Double Jackpot scoring,
// and lets the Roundhouse scoop pay Super Jackpots until active play drops back to 1 ball.
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const MULTIBALL_TUNING = Object.freeze({
  targetBallCount: 3,
  autoLaunchStaggerSec: 0.65,
  addABallMaxPerRound: 1,
});

export function createExpressMultiball(jackpotTracker) {
  const state = {
    active: false,
    roundsStarted: 0,
    roundsCompleted: 0,
    elapsed: 0,
    totalScoreThisRound: 0,
    peakBallsInPlay: 0,
    addABallUsed: false,
    pendingSpawns: 0,
  };

  /**
   * Start 3-Ball Express Multiball. Returns how many extra balls need to be spawned via auto-plunger.
   */
  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.active = true;
    state.roundsStarted += 1;
    state.elapsed = 0;
    state.totalScoreThisRound = 0;
    state.addABallUsed = false;
    state.peakBallsInPlay = Math.max(currentActiveBalls, MULTIBALL_TUNING.targetBallCount);
    const ballsToSpawn = Math.max(0, MULTIBALL_TUNING.targetBallCount - currentActiveBalls);
    state.pendingSpawns = ballsToSpawn;
    jackpotTracker.armForMultiball();
    return {
      started: true,
      ballsToSpawn,
      ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec,
      staggerSec: MULTIBALL_TUNING.autoLaunchStaggerSec,
    };
  }

  /** Optional Add-a-Ball reward (e.g. completing S-T-E-A-M bank during multiball). */
  function tryAddABall(currentActiveBalls) {
    if (!state.active || state.addABallUsed) return false;
    if (currentActiveBalls >= MULTIBALL_TUNING.targetBallCount) return false;
    state.addABallUsed = true;
    return true;
  }

  function onRampMade(rampId, steamMultiplier) {
    if (!state.active) return null;
    const payout = jackpotTracker.onRampMade(rampId, steamMultiplier);
    if (payout) state.totalScoreThisRound += payout.points;
    return payout;
  }

  function onRoundhouseHit(steamMultiplier) {
    if (!state.active) return null;
    const payout = jackpotTracker.onRoundhouseSuperJackpot(steamMultiplier);
    if (payout) state.totalScoreThisRound += payout.points;
    return payout;
  }

  function addScore(points) {
    if (state.active) state.totalScoreThisRound += points;
  }

  /**
   * Check whether multiball continues or ends (ends cleanly when active balls drop to 1 or fewer
   * and no replacement spawns remain queued).
   */
  function syncActiveBalls(activeBallCount, queuedAutoSpawns = 0) {
    if (!state.active) return { ended: false };
    const totalInFlight = activeBallCount + queuedAutoSpawns;
    if (totalInFlight > state.peakBallsInPlay) state.peakBallsInPlay = totalInFlight;
    if (totalInFlight <= 1) {
      state.active = false;
      state.roundsCompleted += 1;
      const summary = {
        ended: true,
        roundScore: state.totalScoreThisRound,
        roundsCompleted: state.roundsCompleted,
        elapsed: state.elapsed,
      };
      return summary;
    }
    return { ended: false };
  }

  function update(dt) {
    if (!state.active) return;
    state.elapsed += dt;
    jackpotTracker.update(dt);
  }

  function forceEnd() {
    state.active = false;
    state.pendingSpawns = 0;
  }

  function resetAll() {
    state.active = false;
    state.roundsStarted = 0;
    state.roundsCompleted = 0;
    state.elapsed = 0;
    state.totalScoreThisRound = 0;
    state.peakBallsInPlay = 0;
    state.addABallUsed = false;
    state.pendingSpawns = 0;
    jackpotTracker.resetAll();
  }

  function snapshot() {
    return {
      active: state.active,
      roundsStarted: state.roundsStarted,
      roundsCompleted: state.roundsCompleted,
      elapsed: state.elapsed,
      totalScoreThisRound: state.totalScoreThisRound,
      addABallAvailable: state.active && !state.addABallUsed,
      allSignalsGreen: state.active,
      jackpot: jackpotTracker.snapshot(),
    };
  }

  return {
    start,
    tryAddABall,
    onRampMade,
    onRoundhouseHit,
    addScore,
    syncActiveBalls,
    update,
    forceEnd,
    resetAll,
    snapshot,
  };
}
