// Multiball Mode 4 — SWITCHYARD CROSSING 4-BALL: heavy 4-ball target-bank multiball unlocked
// by clearing all three playfield target banks in a match: S-T-E-A-M (5 drops), R-A-I-L (4 drops),
// and A-L-P-I-N-E (6 standups). All 3 ramps + both canyon orbits light for Switchyard Jackpots;
// clearing all 5 lanes lights the Switchyard Crossing Super Jackpot at both saucers!
import { scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const SWITCHYARD_CROSSING_CONFIG = Object.freeze({
  id: 'switchyard-crossing-4ball',
  index: 3,
  name: 'SWITCHYARD CROSSING 4-BALL',
  shortName: 'SWITCHYARD 4-BALL',
  targetBallCount: 4,
  ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec + 3, // 18s 4-ball grace
  staggerSec: 0.55,
  requiredBanks: Object.freeze(['steam', 'rail', 'alpine']),
  yardLanes: Object.freeze(['tunnel', 'trestle', 'viaduct', 'gorge', 'summitSpiral']),
  jackpotBase: 85_000,
  superJackpotBase: 260_000,
  description: 'Complete S-T-E-A-M, R-A-I-L, and A-L-P-I-N-E banks to unleash 4-Ball Switchyard Crossing.',
});

export function createSwitchyardCrossingFourBall() {
  const qualifiedBanks = new Set();
  const clearedLanes = new Set();

  const state = {
    active: false,
    starts: 0,
    completions: 0,
    elapsed: 0,
    jackpotsThisRound: 0,
    superLit: false,
    superCount: 0,
    roundScore: 0,
    bestRoundScore: 0,
  };

  /** Mark one of 'steam', 'rail', or 'alpine' bank completed; returns `{ started: true }` when all 3 are checked. */
  function recordBankComplete(bankKey) {
    if (!SWITCHYARD_CROSSING_CONFIG.requiredBanks.includes(bankKey)) return { started: false };
    if (state.active) return { started: false, active: true };
    qualifiedBanks.add(bankKey);
    if (qualifiedBanks.size >= SWITCHYARD_CROSSING_CONFIG.requiredBanks.length) {
      qualifiedBanks.clear();
      return { started: true };
    }
    return {
      started: false,
      completedBanks: [...qualifiedBanks],
      remaining: SWITCHYARD_CROSSING_CONFIG.requiredBanks.length - qualifiedBanks.size,
    };
  }

  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.active = true;
    state.starts += 1;
    state.elapsed = 0;
    state.jackpotsThisRound = 0;
    state.superLit = false;
    state.roundScore = 0;
    clearedLanes.clear();
    return {
      started: true,
      modeId: SWITCHYARD_CROSSING_CONFIG.id,
      name: SWITCHYARD_CROSSING_CONFIG.name,
      targetBallCount: SWITCHYARD_CROSSING_CONFIG.targetBallCount,
      ballsToSpawn: Math.max(0, SWITCHYARD_CROSSING_CONFIG.targetBallCount - currentActiveBalls),
      ballSaveSec: SWITCHYARD_CROSSING_CONFIG.ballSaveSec,
      staggerSec: SWITCHYARD_CROSSING_CONFIG.staggerSec,
    };
  }

  function onShot(shotId, steamMultiplier = 1) {
    if (!state.active) return null;
    if ((shotId === 'roundhouse' || shotId === 'coal-bunker') && state.superLit) {
      const points = scaleBySteam(SWITCHYARD_CROSSING_CONFIG.superJackpotBase, steamMultiplier);
      state.superLit = false;
      state.superCount += 1;
      state.roundScore += points;
      clearedLanes.clear();
      return {
        kind: 'switchyard-super-jackpot',
        modeId: SWITCHYARD_CROSSING_CONFIG.id,
        title: 'SWITCHYARD 4-BALL SUPER!',
        points,
        steamGain: 1.0,
      };
    }

    if (!SWITCHYARD_CROSSING_CONFIG.yardLanes.includes(shotId)) return null;
    const isFreshLane = !clearedLanes.has(shotId);
    clearedLanes.add(shotId);
    const laneBonus = isFreshLane ? 25_000 : 0;
    const points = scaleBySteam(SWITCHYARD_CROSSING_CONFIG.jackpotBase + laneBonus, steamMultiplier);
    state.jackpotsThisRound += 1;
    state.roundScore += points;

    if (clearedLanes.size >= SWITCHYARD_CROSSING_CONFIG.yardLanes.length) {
      state.superLit = true;
    }

    return {
      kind: 'switchyard-jackpot',
      modeId: SWITCHYARD_CROSSING_CONFIG.id,
      title: isFreshLane ? `YARD LANE CLEARED (${clearedLanes.size}/5)` : 'SWITCHYARD JACKPOT!',
      points,
      steamGain: 0.35,
      superLit: state.superLit,
      lanesCleared: clearedLanes.size,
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
      modeId: SWITCHYARD_CROSSING_CONFIG.id,
      name: SWITCHYARD_CROSSING_CONFIG.name,
      roundScore: state.roundScore,
      jackpots: state.jackpotsThisRound,
      elapsed: state.elapsed,
    };
  }

  function update(dt) {
    if (state.active) state.elapsed += dt;
  }

  function resetAll() {
    qualifiedBanks.clear();
    clearedLanes.clear();
    state.active = false;
    state.starts = 0;
    state.completions = 0;
    state.elapsed = 0;
    state.jackpotsThisRound = 0;
    state.superLit = false;
    state.superCount = 0;
    state.roundScore = 0;
    state.bestRoundScore = 0;
  }

  function snapshot() {
    return {
      id: SWITCHYARD_CROSSING_CONFIG.id,
      name: SWITCHYARD_CROSSING_CONFIG.name,
      shortName: SWITCHYARD_CROSSING_CONFIG.shortName,
      targetBallCount: SWITCHYARD_CROSSING_CONFIG.targetBallCount,
      active: state.active,
      qualifyProgress: qualifiedBanks.size,
      qualifyGoal: SWITCHYARD_CROSSING_CONFIG.requiredBanks.length,
      qualifiedBanks: [...qualifiedBanks],
      clearedLanes: [...clearedLanes],
      totalLanes: SWITCHYARD_CROSSING_CONFIG.yardLanes.length,
      starts: state.starts,
      completions: state.completions,
      elapsed: Number(state.elapsed.toFixed(2)),
      jackpotsThisRound: state.jackpotsThisRound,
      superLit: state.superLit,
      superCount: state.superCount,
      roundScore: state.roundScore,
      bestRoundScore: state.bestRoundScore,
    };
  }

  return {
    config: SWITCHYARD_CROSSING_CONFIG,
    recordBankComplete,
    start,
    onShot,
    addScore,
    end,
    update,
    resetAll,
    snapshot,
  };
}
