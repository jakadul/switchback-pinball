// Multiball Mode Manager orchestrating all 12 playable SWITCHBACK Multiball Modes:
//   1. Roundhouse 3-Ball Express       7. Timber Trestle Twin-Boiler 2-Ball
//   2. Coal Bunker 2-Ball Stoker       8. Stone Viaduct Archway 3-Ball
//   3. Overpressure 3-Ball Frenzy      9. Summit Spiral Overdrive 3-Ball
//   4. Switchyard Crossing 4-Ball     10. Alpine Standup Stampede 3-Ball
//   5. Avalanche Rescue 4-Ball        11. Gorge Spinner Whirlwind 4-Ball
//   6. Grand Trans-Alpine 4-Ball      12. Night Mail Express 4-Ball
// Keeps the legacy `expressMultiball` instance synchronized for 100% V5/V6 HUD & stager parity.
import { MULTIBALL_TUNING } from '../modes/express-multiball.js';
import { COAL_BUNKER_STOKER_CONFIG, createCoalBunkerStokerMultiball } from './coal-bunker-two-ball-stoker.js';
import { OVERPRESSURE_FRENZY_CONFIG, createOverpressureSteamFrenzy } from './overpressure-three-ball-frenzy.js';
import { SWITCHYARD_CROSSING_CONFIG, createSwitchyardCrossingFourBall } from './switchyard-crossing-four-ball.js';
import { AVALANCHE_RESCUE_CONFIG, createAvalancheRescueFourBall } from './avalanche-rescue-four-ball.js';
import { GRAND_TRANS_ALPINE_MB_CONFIG, createGrandTransAlpineFourBall } from './grand-trans-alpine-four-ball.js';
import { TIMBER_TWIN_BOILER_CONFIG, createTimberTrestleTwinBoiler } from './timber-trestle-twin-boiler.js';
import { STONE_VIADUCT_ARCHWAY_CONFIG, createStoneViaductArchway } from './stone-viaduct-archway.js';
import { SUMMIT_SPIRAL_OVERDRIVE_CONFIG, createSummitSpiralOverdrive } from './summit-spiral-overdrive.js';
import { ALPINE_STAMPEDE_CONFIG, createAlpineStandupStampede } from './alpine-standup-stampede.js';
import { GORGE_WHIRLWIND_CONFIG, createGorgeSpinnerWhirlwind } from './gorge-spinner-whirlwind.js';
import { NIGHT_MAIL_EXPRESS_CONFIG, createNightMailExpressFourBall } from './night-mail-express-four-ball.js';

export const ROUNDHOUSE_EXPRESS_CONFIG = Object.freeze({
  id: 'roundhouse-3ball-express',
  index: 0,
  name: 'ROUNDHOUSE 3-BALL EXPRESS',
  shortName: '3-BALL EXPRESS',
  targetBallCount: MULTIBALL_TUNING.targetBallCount,
  description: 'Clear S-T-E-A-M and lock 3 carriages at the Roundhouse scoop for 3-Ball Express Multiball.',
});

/** Catalog of all 12 real playable Multiball Modes on SWITCHBACK. */
export const MULTIBALL_MODES = Object.freeze([
  ROUNDHOUSE_EXPRESS_CONFIG,
  COAL_BUNKER_STOKER_CONFIG,
  OVERPRESSURE_FRENZY_CONFIG,
  SWITCHYARD_CROSSING_CONFIG,
  AVALANCHE_RESCUE_CONFIG,
  GRAND_TRANS_ALPINE_MB_CONFIG,
  TIMBER_TWIN_BOILER_CONFIG,
  STONE_VIADUCT_ARCHWAY_CONFIG,
  SUMMIT_SPIRAL_OVERDRIVE_CONFIG,
  ALPINE_STAMPEDE_CONFIG,
  GORGE_WHIRLWIND_CONFIG,
  NIGHT_MAIL_EXPRESS_CONFIG,
]);

/** Create the 12-mode Multiball Manager wired beside the existing `expressMultiball` controller. */
export function createMultiballModeManager(expressMultiball) {
  const stoker = createCoalBunkerStokerMultiball();
  const frenzy = createOverpressureSteamFrenzy();
  const switchyard = createSwitchyardCrossingFourBall();
  const avalanche = createAvalancheRescueFourBall();
  const grandWizardMb = createGrandTransAlpineFourBall();
  const twinBoiler = createTimberTrestleTwinBoiler();
  const viaductArchway = createStoneViaductArchway();
  const spiralOverdrive = createSummitSpiralOverdrive();
  const alpineStampede = createAlpineStandupStampede();
  const spinnerWhirlwind = createGorgeSpinnerWhirlwind();
  const nightMail = createNightMailExpressFourBall();

  const extraControllers = {
    [COAL_BUNKER_STOKER_CONFIG.id]: stoker,
    [OVERPRESSURE_FRENZY_CONFIG.id]: frenzy,
    [SWITCHYARD_CROSSING_CONFIG.id]: switchyard,
    [AVALANCHE_RESCUE_CONFIG.id]: avalanche,
    [GRAND_TRANS_ALPINE_MB_CONFIG.id]: grandWizardMb,
    [TIMBER_TWIN_BOILER_CONFIG.id]: twinBoiler,
    [STONE_VIADUCT_ARCHWAY_CONFIG.id]: viaductArchway,
    [SUMMIT_SPIRAL_OVERDRIVE_CONFIG.id]: spiralOverdrive,
    [ALPINE_STAMPEDE_CONFIG.id]: alpineStampede,
    [GORGE_WHIRLWIND_CONFIG.id]: spinnerWhirlwind,
    [NIGHT_MAIL_EXPRESS_CONFIG.id]: nightMail,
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

  function markExpressStarted() {
    state.activeModeId = ROUNDHOUSE_EXPRESS_CONFIG.id;
    state.totalMultiballsStarted += 1;
    state.distinctModesPlayed.add(ROUNDHOUSE_EXPRESS_CONFIG.id);
    grandWizardMb.recordMultiballPlayed(ROUNDHOUSE_EXPRESS_CONFIG.id);
    state.peakBallsObserved = Math.max(state.peakBallsObserved, ROUNDHOUSE_EXPRESS_CONFIG.targetBallCount);
  }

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
    if (state.activeModeId === COAL_BUNKER_STOKER_CONFIG.id || isAnyActive()) return { started: false };
    const check = stoker.recordQualifyHit();
    if (check.started) return startExtraMode(COAL_BUNKER_STOKER_CONFIG.id, currentActiveBalls);
    return { started: false, qualifyProgress: check.progress, qualifyGoal: check.needed };
  }

  function onRampMade(rampId, currentActiveBalls = 1) {
    if (isAnyActive()) return { started: false };
    if (rampId === 'trestle') {
      const c = twinBoiler.recordRampClimb();
      if (c.started) return startExtraMode(TIMBER_TWIN_BOILER_CONFIG.id, currentActiveBalls);
    } else if (rampId === 'viaduct') {
      const c = viaductArchway.recordRampClimb();
      if (c.started) return startExtraMode(STONE_VIADUCT_ARCHWAY_CONFIG.id, currentActiveBalls);
    } else if (rampId === 'summitSpiral') {
      const c = spiralOverdrive.recordSpiralClimb();
      if (c.started) return startExtraMode(SUMMIT_SPIRAL_OVERDRIVE_CONFIG.id, currentActiveBalls);
    }
    return { started: false };
  }

  function onStandupHit() {
    return alpineStampede.recordStandupHit();
  }

  function onBumperHit({ steamMultiplier = 1, currentActiveBalls = 1 } = {}) {
    const check = frenzy.recordBumperProgress({ steamMultiplier, bumperCount: 1 });
    if (check.started && !isAnyActive()) return startExtraMode(OVERPRESSURE_FRENZY_CONFIG.id, currentActiveBalls);
    return { started: false, ...check };
  }

  function onBankComplete(bankKey, currentActiveBalls = 1) {
    const check = switchyard.recordBankComplete(bankKey);
    if (check.started && !isAnyActive()) return startExtraMode(SWITCHYARD_CROSSING_CONFIG.id, currentActiveBalls);
    if (bankKey === 'alpine') {
      const stCheck = alpineStampede.recordAlpineSweep();
      if (stCheck.started && !isAnyActive()) return startExtraMode(ALPINE_STAMPEDE_CONFIG.id, currentActiveBalls);
    }
    return { started: false, ...check };
  }

  function onTimetableLegComplete(currentActiveBalls = 1) {
    const check = nightMail.recordTimetableLeg();
    if (check.started && !isAnyActive()) return startExtraMode(NIGHT_MAIL_EXPRESS_CONFIG.id, currentActiveBalls);
    return { started: false };
  }

  function checkAvalancheQualification({ routesCompleted = 0, bridgeSaves = 0, currentActiveBalls = 1 } = {}) {
    const check = avalanche.checkQualification({ routesCompleted, bridgeSaves });
    if (check.started && !isAnyActive()) return startExtraMode(AVALANCHE_RESCUE_CONFIG.id, currentActiveBalls);
    return { started: false };
  }

  function onSpinnerClicks(clicks, currentActiveBalls = 1) {
    frenzy.recordSpinnerCharge(clicks);
    const wCheck = spinnerWhirlwind.recordSpinnerClicks(clicks);
    if (wCheck.started && !isAnyActive()) return startExtraMode(GORGE_WHIRLWIND_CONFIG.id, currentActiveBalls);
    return { started: false };
  }

  function onShot(shotId, steamMultiplier = 1) {
    if (!state.activeModeId || state.activeModeId === ROUNDHOUSE_EXPRESS_CONFIG.id) return null;
    return extraControllers[state.activeModeId]?.onShot(shotId, steamMultiplier) ?? null;
  }

  function addScore(points) {
    if (!state.activeModeId || state.activeModeId === ROUNDHOUSE_EXPRESS_CONFIG.id) return;
    extraControllers[state.activeModeId]?.addScore(points);
  }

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
      const summary = extraControllers[state.activeModeId]?.end() ?? { modeId: state.activeModeId, roundScore: 0 };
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
      twinBoiler.snapshot(),
      viaductArchway.snapshot(),
      spiralOverdrive.snapshot(),
      alpineStampede.snapshot(),
      spinnerWhirlwind.snapshot(),
      nightMail.snapshot(),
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
    onRampMade,
    onStandupHit,
    onBumperHit,
    onBankComplete,
    onTimetableLegComplete,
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
