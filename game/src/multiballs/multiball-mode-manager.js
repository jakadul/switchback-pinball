// Multiball Mode Manager orchestrating all 6 playable SWITCHBACK Multiball Modes:
//   1. Roundhouse 3-Ball Express (classic 3-car lock multiball in modes/express-multiball.js)
//   2. Coal Bunker 2-Ball Stoker
//   3. Overpressure 3-Ball Steam Frenzy
//   4. Switchyard Crossing 4-Ball
//   5. Avalanche Rescue 4-Ball
//   6. Grand Trans-Alpine 4-Ball Wizard
// Keeps the legacy `expressMultiball` instance synchronized for 100% V5 HUD/shot-stager parity.
import { MULTIBALL_TUNING } from '../modes/express-multiball.js';
import { COAL_BUNKER_STOKER_CONFIG, createCoalBunkerStokerMultiball } from './coal-bunker-two-ball-stoker.js';
import { OVERPRESSURE_FRENZY_CONFIG, createOverpressureSteamFrenzy } from './overpressure-three-ball-frenzy.js';
import { SWITCHYARD_CROSSING_CONFIG, createSwitchyardCrossingFourBall } from './switchyard-crossing-four-ball.js';
import { AVALANCHE_RESCUE_CONFIG, createAvalancheRescueFourBall } from './avalanche-rescue-four-ball.js';
import { GRAND_TRANS_ALPINE_MB_CONFIG, createGrandTransAlpineFourBall } from './grand-trans-alpine-four-ball.js';

export const ROUNDHOUSE_EXPRESS_CONFIG = Object.freeze({
  id: 'roundhouse-3ball-express',
  index: 0,
  name: 'ROUNDHOUSE 3-BALL EXPRESS',
  shortName: '3-BALL EXPRESS',
  targetBallCount: MULTIBALL_TUNING.targetBallCount,
  description: 'Clear S-T-E-A-M and lock 3 carriages at the Roundhouse scoop for 3-Ball Express Multiball.',
});

/** Catalog of all 6 real playable Multiball Modes on SWITCHBACK. */
export const MULTIBALL_MODES = Object.freeze([
  ROUNDHOUSE_EXPRESS_CONFIG,
  COAL_BUNKER_STOKER_CONFIG,
  OVERPRESSURE_FRENZY_CONFIG,
  SWITCHYARD_CROSSING_CONFIG,
  AVALANCHE_RESCUE_CONFIG,
  GRAND_TRANS_ALPINE_MB_CONFIG,
]);

/**
 * Create the 6-mode Multiball Manager wired beside the existing `expressMultiball` controller.
 */
export function createMultiballModeManager(expressMultiball) {
  const stoker = createCoalBunkerStokerMultiball();
  const frenzy = createOverpressureSteamFrenzy();
  const switchyard = createSwitchyardCrossingFourBall();
  const avalanche = createAvalancheRescueFourBall();
  const grandWizardMb = createGrandTransAlpineFourBall();

  const extraControllers = {
    [COAL_BUNKER_STOKER_CONFIG.id]: stoker,
    [OVERPRESSURE_FRENZY_CONFIG.id]: frenzy,
    [SWITCHYARD_CROSSING_CONFIG.id]: switchyard,
    [AVALANCHE_RESCUE_CONFIG.id]: avalanche,
    [GRAND_TRANS_ALPINE_MB_CONFIG.id]: grandWizardMb,
  };

  const state = {
    activeModeId: null,
    totalMultiballsStarted: 0,
    totalMultiballsCompleted: 0,
    distinctModesPlayed: new Set(),
    peakBallsObserved: 1,
  };

  function isAnyActive() {
    return state.activeModeId !== null || Boolean(expressMultiball?.snapshot().active);
  }

  /** Called when classic Roundhouse 3-Ball Express starts via `expressMultiball`. */
  function markExpressStarted() {
    state.activeModeId = ROUNDHOUSE_EXPRESS_CONFIG.id;
    state.totalMultiballsStarted += 1;
    state.distinctModesPlayed.add(ROUNDHOUSE_EXPRESS_CONFIG.id);
    grandWizardMb.recordMultiballPlayed(ROUNDHOUSE_EXPRESS_CONFIG.id);
    state.peakBallsObserved = Math.max(state.peakBallsObserved, ROUNDHOUSE_EXPRESS_CONFIG.targetBallCount);
  }

  /** Start one of the 5 expanded multiball modes by ID if no other multiball is active. */
  function startExtraMode(modeId, currentActiveBalls = 1) {
    if (isAnyActive()) return { started: false, ballsToSpawn: 0 };
    const ctrl = extraControllers[modeId];
    if (!ctrl) return { started: false, ballsToSpawn: 0 };
    const res = ctrl.start(currentActiveBalls);
    if (!res.started) return res;
    state.activeModeId = modeId;
    state.totalMultiballsStarted += 1;
    state.distinctModesPlayed.add(modeId);
    grandWizardMb.recordMultiballPlayed(modeId);
    state.peakBallsObserved = Math.max(state.peakBallsObserved, res.targetBallCount);
    return res;
  }

  function onCoalBunkerHit(currentActiveBalls = 1) {
    if (state.activeModeId === COAL_BUNKER_STOKER_CONFIG.id) return { started: false };
    if (isAnyActive()) return { started: false };
    const check = stoker.recordQualifyHit();
    if (check.started) return startExtraMode(COAL_BUNKER_STOKER_CONFIG.id, currentActiveBalls);
    return { started: false, qualifyProgress: check.progress, qualifyGoal: check.needed };
  }

  function onBumperHit({ steamMultiplier = 1, currentActiveBalls = 1 } = {}) {
    const check = frenzy.recordBumperProgress({ steamMultiplier, bumperCount: 1 });
    if (check.started && !isAnyActive()) {
      return startExtraMode(OVERPRESSURE_FRENZY_CONFIG.id, currentActiveBalls);
    }
    return { started: false, ...check };
  }

  function onBankComplete(bankKey, currentActiveBalls = 1) {
    const check = switchyard.recordBankComplete(bankKey);
    if (check.started && !isAnyActive()) {
      return startExtraMode(SWITCHYARD_CROSSING_CONFIG.id, currentActiveBalls);
    }
    return { started: false, ...check };
  }

  function checkAvalancheQualification({ routesCompleted = 0, bridgeSaves = 0, currentActiveBalls = 1 } = {}) {
    const check = avalanche.checkQualification({ routesCompleted, bridgeSaves });
    if (check.started && !isAnyActive()) {
      return startExtraMode(AVALANCHE_RESCUE_CONFIG.id, currentActiveBalls);
    }
    return { started: false };
  }

  function onSpinnerClicks(clicks) {
    return frenzy.recordSpinnerCharge(clicks);
  }

  /** Route a made shot/ramp/saucer to the currently active expanded multiball controller. */
  function onShot(shotId, steamMultiplier = 1) {
    if (!state.activeModeId || state.activeModeId === ROUNDHOUSE_EXPRESS_CONFIG.id) return null;
    const ctrl = extraControllers[state.activeModeId];
    return ctrl ? ctrl.onShot(shotId, steamMultiplier) : null;
  }

  function addScore(points) {
    if (!state.activeModeId || state.activeModeId === ROUNDHOUSE_EXPRESS_CONFIG.id) return;
    extraControllers[state.activeModeId]?.addScore(points);
  }

  /** Sync active ball count for expanded multiball modes (ends cleanly at <= 1 ball in flight). */
  function syncActiveBalls(activeBallCount, queuedAutoSpawns = 0) {
    const totalInFlight = activeBallCount + queuedAutoSpawns;
    if (totalInFlight > state.peakBallsObserved) state.peakBallsObserved = totalInFlight;

    if (state.activeModeId === ROUNDHOUSE_EXPRESS_CONFIG.id) {
      if (!expressMultiball?.snapshot().active) {
        state.activeModeId = null;
        state.totalMultiballsCompleted += 1;
      }
      return { ended: false };
    }
    if (!state.activeModeId) return { ended: false };
    if (totalInFlight <= 1) {
      const ctrl = extraControllers[state.activeModeId];
      const summary = ctrl?.end() ?? { modeId: state.activeModeId, roundScore: 0 };
      state.activeModeId = null;
      state.totalMultiballsCompleted += 1;
      return { ended: true, ...summary };
    }
    return { ended: false };
  }

  function update(dt) {
    for (const ctrl of Object.values(extraControllers)) ctrl.update(dt);
  }

  function forceEnd() {
    if (state.activeModeId && state.activeModeId !== ROUNDHOUSE_EXPRESS_CONFIG.id) {
      extraControllers[state.activeModeId]?.end();
    }
    state.activeModeId = null;
  }

  function resetAll() {
    for (const ctrl of Object.values(extraControllers)) ctrl.resetAll();
    state.activeModeId = null;
    state.totalMultiballsStarted = 0;
    state.totalMultiballsCompleted = 0;
    state.distinctModesPlayed.clear();
    state.peakBallsObserved = 1;
  }

  function snapshot() {
    const expressSnap = expressMultiball?.snapshot() ?? { active: false, roundsStarted: 0, roundsCompleted: 0, totalScoreThisRound: 0 };
    const modes = [
      {
        id: ROUNDHOUSE_EXPRESS_CONFIG.id,
        name: ROUNDHOUSE_EXPRESS_CONFIG.name,
        shortName: ROUNDHOUSE_EXPRESS_CONFIG.shortName,
        targetBallCount: ROUNDHOUSE_EXPRESS_CONFIG.targetBallCount,
        active: Boolean(expressSnap.active),
        starts: expressSnap.roundsStarted ?? 0,
        completions: expressSnap.roundsCompleted ?? 0,
        roundScore: expressSnap.totalScoreThisRound ?? 0,
      },
      stoker.snapshot(),
      frenzy.snapshot(),
      switchyard.snapshot(),
      avalanche.snapshot(),
      grandWizardMb.snapshot(),
    ];
    const activeEntry = modes.find((m) => m.active) ?? null;
    return {
      totalCatalog: MULTIBALL_MODES.length,
      active: activeEntry !== null,
      activeModeId: activeEntry ? activeEntry.id : null,
      activeModeName: activeEntry ? activeEntry.name : null,
      targetBallCount: activeEntry ? activeEntry.targetBallCount : 1,
      totalStarted: state.totalMultiballsStarted,
      totalCompleted: state.totalMultiballsCompleted,
      distinctPlayedCount: state.distinctModesPlayed.size,
      distinctPlayedIds: [...state.distinctModesPlayed],
      peakBallsObserved: state.peakBallsObserved,
      modes,
    };
  }

  return {
    isAnyActive,
    markExpressStarted,
    startExtraMode,
    onCoalBunkerHit,
    onBumperHit,
    onBankComplete,
    checkAvalancheQualification,
    onSpinnerClicks,
    onShot,
    addScore,
    syncActiveBalls,
    update,
    forceEnd,
    resetAll,
    snapshot,
  };
}
