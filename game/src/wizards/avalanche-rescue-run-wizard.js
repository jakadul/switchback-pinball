// Wizard Mode 2 — AVALANCHE RESCUE RUN: 50-second 4-ball Mini-Wizard mode unlocked by completing
// 18 Alpine Timetable Legs OR sweeping the playfield target banks (2 S-T-E-A-M + 2 A-L-P-I-N-E).
// Clears 5 avalanche-buried mountain corridors in escalating rescue waves while locking Boiler
// Steam at 3x+ and paying Relief Grand Payouts at either the Roundhouse or Coal Bunker saucer.
import { scaleBySteam } from '../rules/scoring-values.js';

export const AVALANCHE_RESCUE_WIZARD_CONFIG = Object.freeze({
  id: 'avalanche-rescue-run',
  index: 1,
  tier: 'mini-wizard',
  name: 'AVALANCHE RESCUE RUN',
  shortName: 'AVALANCHE WIZARD',
  durationSec: 50.0,
  targetBallCount: 4,
  minSteamFloorBars: 2, // 3x Steam floor
  timetableLegsNeeded: 18,
  bankSweepsNeeded: 4, // combined steam + alpine sweeps
  rescueCorridors: Object.freeze(['tunnel', 'trestle', 'viaduct', 'gorge', 'summitSpiral']),
  corridorBasePoints: 65_000,
  reliefPayoutBase: 320_000,
  waveTimeBonusSec: 10.0,
  description: 'Complete 18 Timetable Legs or 4 Bank Sweeps to trigger the 50s 4-ball Avalanche Rescue Run.',
});

export function createAvalancheRescueRunWizard() {
  const clearedCorridors = new Set();

  const state = {
    qualified: false,
    active: false,
    completedCount: 0,
    timeLeft: 0,
    wave: 1,
    reliefReady: false,
    reliefsCollected: 0,
    pot: AVALANCHE_RESCUE_WIZARD_CONFIG.reliefPayoutBase,
    roundScore: 0,
    bestScore: 0,
  };

  function checkQualification({ timetableLegsCompleted = 0, bankSweeps = 0 } = {}) {
    if (state.active || state.completedCount > 0) return false;
    const ok =
      timetableLegsCompleted >= AVALANCHE_RESCUE_WIZARD_CONFIG.timetableLegsNeeded ||
      bankSweeps >= AVALANCHE_RESCUE_WIZARD_CONFIG.bankSweepsNeeded;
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
    state.timeLeft = AVALANCHE_RESCUE_WIZARD_CONFIG.durationSec;
    state.wave = 1;
    state.reliefReady = false;
    state.reliefsCollected = 0;
    state.pot = AVALANCHE_RESCUE_WIZARD_CONFIG.reliefPayoutBase;
    state.roundScore = 0;
    clearedCorridors.clear();
    return {
      started: true,
      wizardId: AVALANCHE_RESCUE_WIZARD_CONFIG.id,
      name: AVALANCHE_RESCUE_WIZARD_CONFIG.name,
      ballsToSpawn: Math.max(0, AVALANCHE_RESCUE_WIZARD_CONFIG.targetBallCount - currentActiveBalls),
      minSteamFloorBars: AVALANCHE_RESCUE_WIZARD_CONFIG.minSteamFloorBars,
      durationSec: AVALANCHE_RESCUE_WIZARD_CONFIG.durationSec,
    };
  }

  function onShot(shotId, steamMultiplier = 3) {
    if (!state.active) return null;

    if ((shotId === 'roundhouse' || shotId === 'coal-bunker') && state.reliefReady) {
      const points = scaleBySteam(state.pot, steamMultiplier);
      state.roundScore += points;
      state.reliefReady = false;
      state.reliefsCollected += 1;
      state.wave += 1;
      clearedCorridors.clear();
      state.pot = AVALANCHE_RESCUE_WIZARD_CONFIG.reliefPayoutBase + state.reliefsCollected * 80_000;
      state.timeLeft = Math.min(AVALANCHE_RESCUE_WIZARD_CONFIG.durationSec, state.timeLeft + AVALANCHE_RESCUE_WIZARD_CONFIG.waveTimeBonusSec);
      return {
        kind: 'avalanche-relief-payout',
        wizardId: AVALANCHE_RESCUE_WIZARD_CONFIG.id,
        title: `AVALANCHE RELIEF WAVE ${state.wave - 1}!`,
        points,
        timeAdded: AVALANCHE_RESCUE_WIZARD_CONFIG.waveTimeBonusSec,
      };
    }

    const isCorridor = AVALANCHE_RESCUE_WIZARD_CONFIG.rescueCorridors.includes(shotId);
    const fresh = isCorridor && !clearedCorridors.has(shotId);
    if (isCorridor) clearedCorridors.add(shotId);

    const waveBonus = 1 + (state.wave - 1) * 0.25;
    const raw = Math.round((fresh ? AVALANCHE_RESCUE_WIZARD_CONFIG.corridorBasePoints * 1.35 : AVALANCHE_RESCUE_WIZARD_CONFIG.corridorBasePoints) * waveBonus);
    const points = scaleBySteam(raw, steamMultiplier);
    state.roundScore += points;
    state.pot += Math.round(points * 0.4);

    if (clearedCorridors.size >= AVALANCHE_RESCUE_WIZARD_CONFIG.rescueCorridors.length) {
      state.reliefReady = true;
    }

    return {
      kind: 'avalanche-corridor-shot',
      wizardId: AVALANCHE_RESCUE_WIZARD_CONFIG.id,
      title: fresh ? `CORRIDOR CLEARED (${clearedCorridors.size}/5)` : 'RESCUE RUN SHOT',
      shotId,
      points,
      reliefReady: state.reliefReady,
      corridorsCleared: clearedCorridors.size,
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
        wizardId: AVALANCHE_RESCUE_WIZARD_CONFIG.id,
        name: AVALANCHE_RESCUE_WIZARD_CONFIG.name,
        totalWizardScore: state.roundScore,
        reliefsCollected: state.reliefsCollected,
        wavesCleared: state.wave - 1,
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
    clearedCorridors.clear();
    state.qualified = false;
    state.active = false;
    state.completedCount = 0;
    state.timeLeft = 0;
    state.wave = 1;
    state.reliefReady = false;
    state.reliefsCollected = 0;
    state.pot = AVALANCHE_RESCUE_WIZARD_CONFIG.reliefPayoutBase;
    state.roundScore = 0;
    state.bestScore = 0;
  }

  function snapshot() {
    return {
      id: AVALANCHE_RESCUE_WIZARD_CONFIG.id,
      name: AVALANCHE_RESCUE_WIZARD_CONFIG.name,
      shortName: AVALANCHE_RESCUE_WIZARD_CONFIG.shortName,
      tier: AVALANCHE_RESCUE_WIZARD_CONFIG.tier,
      qualified: state.qualified,
      active: state.active,
      completedCount: state.completedCount,
      timeLeft: Number(state.timeLeft.toFixed(2)),
      durationSec: AVALANCHE_RESCUE_WIZARD_CONFIG.durationSec,
      targetBallCount: AVALANCHE_RESCUE_WIZARD_CONFIG.targetBallCount,
      wave: state.wave,
      clearedCorridors: [...clearedCorridors],
      totalCorridors: AVALANCHE_RESCUE_WIZARD_CONFIG.rescueCorridors.length,
      reliefReady: state.reliefReady,
      reliefsCollected: state.reliefsCollected,
      pot: state.pot,
      roundScore: state.roundScore,
      bestScore: state.bestScore,
    };
  }

  return {
    config: AVALANCHE_RESCUE_WIZARD_CONFIG,
    checkQualification,
    start,
    onShot,
    update,
    forceEnd,
    resetAll,
    snapshot,
  };
}
