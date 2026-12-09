// Multiball Mode 5 — AVALANCHE RESCUE 4-BALL: dramatic 4-ball emergency mountain rescue
// multiball qualified by completing 3 Alpine Routes AND pulling off 2 Brass Bridge Saves.
// Players clear 4 snowbound alpine checkpoints (Trestle, Viaduct, Summit Spiral, Coal Bunker)
// under a rolling rescue timer to collect Avalanche Relief Super Jackpots at Roundhouse.
import { scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const AVALANCHE_RESCUE_CONFIG = Object.freeze({
  id: 'avalanche-rescue-4ball',
  index: 4,
  name: 'AVALANCHE RESCUE 4-BALL',
  shortName: 'AVALANCHE 4-BALL',
  targetBallCount: 4,
  routesNeeded: 3,
  bridgeSavesNeeded: 2,
  ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec + 5, // 20s rescue grace
  staggerSec: 0.5,
  checkpointOrder: Object.freeze(['trestle', 'viaduct', 'summitSpiral', 'coal-bunker']),
  rescueJackpotBase: 95_000,
  reliefSuperBase: 300_000,
  description: 'Complete 3 Alpine Routes and execute 2 Brass Bridge Saves to launch 4-Ball Avalanche Rescue.',
});

export function createAvalancheRescueFourBall() {
  const rescuedCheckpoints = new Set();

  const state = {
    active: false,
    qualifiedOnce: false,
    starts: 0,
    completions: 0,
    elapsed: 0,
    wavesCleared: 0,
    superLit: false,
    superCount: 0,
    roundScore: 0,
    bestRoundScore: 0,
    routesTracked: 0,
    savesTracked: 0,
  };

  /** Check live match progress for Avalanche Rescue 4-Ball qualification. */
  function checkQualification({ routesCompleted = 0, bridgeSaves = 0 } = {}) {
    state.routesTracked = routesCompleted;
    state.savesTracked = bridgeSaves;
    if (state.active || state.qualifiedOnce) return { started: false };
    if (
      routesCompleted >= AVALANCHE_RESCUE_CONFIG.routesNeeded &&
      bridgeSaves >= AVALANCHE_RESCUE_CONFIG.bridgeSavesNeeded
    ) {
      state.qualifiedOnce = true;
      return { started: true };
    }
    return { started: false };
  }

  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.active = true;
    state.starts += 1;
    state.elapsed = 0;
    state.wavesCleared = 0;
    state.superLit = false;
    state.roundScore = 0;
    rescuedCheckpoints.clear();
    return {
      started: true,
      modeId: AVALANCHE_RESCUE_CONFIG.id,
      name: AVALANCHE_RESCUE_CONFIG.name,
      targetBallCount: AVALANCHE_RESCUE_CONFIG.targetBallCount,
      ballsToSpawn: Math.max(0, AVALANCHE_RESCUE_CONFIG.targetBallCount - currentActiveBalls),
      ballSaveSec: AVALANCHE_RESCUE_CONFIG.ballSaveSec,
      staggerSec: AVALANCHE_RESCUE_CONFIG.staggerSec,
    };
  }

  function onShot(shotId, steamMultiplier = 1) {
    if (!state.active) return null;
    if (shotId === 'roundhouse' && state.superLit) {
      const waveBonus = state.wavesCleared * 50_000;
      const points = scaleBySteam(AVALANCHE_RESCUE_CONFIG.reliefSuperBase + waveBonus, steamMultiplier);
      state.superLit = false;
      state.superCount += 1;
      state.wavesCleared += 1;
      state.roundScore += points;
      rescuedCheckpoints.clear();
      return {
        kind: 'avalanche-super-jackpot',
        modeId: AVALANCHE_RESCUE_CONFIG.id,
        title: `RESCUE RELIEF SUPER (WAVE ${state.wavesCleared})!`,
        points,
        steamGain: 1.0,
      };
    }

    if (!AVALANCHE_RESCUE_CONFIG.checkpointOrder.includes(shotId)) return null;
    const newlyCleared = !rescuedCheckpoints.has(shotId);
    rescuedCheckpoints.add(shotId);
    const waveScale = 1 + state.wavesCleared * 0.25;
    const raw = Math.round((AVALANCHE_RESCUE_CONFIG.rescueJackpotBase + (newlyCleared ? 25_000 : 0)) * waveScale);
    const points = scaleBySteam(raw, steamMultiplier);
    state.roundScore += points;

    if (rescuedCheckpoints.size >= AVALANCHE_RESCUE_CONFIG.checkpointOrder.length) {
      state.superLit = true;
    }

    return {
      kind: 'avalanche-rescue-jackpot',
      modeId: AVALANCHE_RESCUE_CONFIG.id,
      title: `SNOWBANK CLEARED (${rescuedCheckpoints.size}/4)`,
      points,
      steamGain: 0.45,
      superLit: state.superLit,
      rescuedCount: rescuedCheckpoints.size,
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
      modeId: AVALANCHE_RESCUE_CONFIG.id,
      name: AVALANCHE_RESCUE_CONFIG.name,
      roundScore: state.roundScore,
      wavesCleared: state.wavesCleared,
      elapsed: state.elapsed,
    };
  }

  function update(dt) {
    if (state.active) state.elapsed += dt;
  }

  function resetAll() {
    rescuedCheckpoints.clear();
    state.active = false;
    state.qualifiedOnce = false;
    state.starts = 0;
    state.completions = 0;
    state.elapsed = 0;
    state.wavesCleared = 0;
    state.superLit = false;
    state.superCount = 0;
    state.roundScore = 0;
    state.bestRoundScore = 0;
    state.routesTracked = 0;
    state.savesTracked = 0;
  }

  function snapshot() {
    return {
      id: AVALANCHE_RESCUE_CONFIG.id,
      name: AVALANCHE_RESCUE_CONFIG.name,
      shortName: AVALANCHE_RESCUE_CONFIG.shortName,
      targetBallCount: AVALANCHE_RESCUE_CONFIG.targetBallCount,
      active: state.active,
      qualifyProgress: Math.min(AVALANCHE_RESCUE_CONFIG.routesNeeded, state.routesTracked) +
        Math.min(AVALANCHE_RESCUE_CONFIG.bridgeSavesNeeded, state.savesTracked),
      qualifyGoal: AVALANCHE_RESCUE_CONFIG.routesNeeded + AVALANCHE_RESCUE_CONFIG.bridgeSavesNeeded,
      rescuedCheckpoints: [...rescuedCheckpoints],
      wavesCleared: state.wavesCleared,
      starts: state.starts,
      completions: state.completions,
      elapsed: Number(state.elapsed.toFixed(2)),
      superLit: state.superLit,
      superCount: state.superCount,
      roundScore: state.roundScore,
      bestRoundScore: state.bestRoundScore,
    };
  }

  return {
    config: AVALANCHE_RESCUE_CONFIG,
    checkQualification,
    start,
    onShot,
    addScore,
    end,
    update,
    resetAll,
    snapshot,
  };
}
