// Multiball Mode 8 — STONE VIADUCT ARCHWAY 3-BALL: east-canyon 3-ball multiball unlocked after
// 7 Stone Viaduct ramp climbs. Stone Viaduct, Gorge Orbit, and Coal Bunker Saucer pay escalating
// Archway Jackpots; completing all 3 east targets lights the Keystone Super Jackpot at Roundhouse.
import { scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const STONE_VIADUCT_ARCHWAY_CONFIG = Object.freeze({
  id: 'stone-viaduct-archway-3ball',
  index: 7,
  name: 'STONE VIADUCT ARCHWAY 3-BALL',
  shortName: 'VIADUCT ARCHWAY',
  targetBallCount: 3,
  climbsToQualify: 7,
  ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec,
  staggerSec: 0.6,
  baseJackpot: 78_000,
  superJackpotBase: 220_000,
  eastTargets: Object.freeze(['viaduct', 'gorge', 'coal-bunker']),
  description: 'Climb the Stone Viaduct 7 times to unleash 3-Ball Archway Multiball.',
});

export function createStoneViaductArchway() {
  const clearedArches = new Set();
  const state = {
    active: false,
    climbsProgress: 0,
    starts: 0,
    completions: 0,
    elapsed: 0,
    jackpotsThisRound: 0,
    superLit: false,
    superCount: 0,
    roundScore: 0,
    bestRoundScore: 0,
  };

  function recordRampClimb() {
    if (state.active) return { started: false, progress: STONE_VIADUCT_ARCHWAY_CONFIG.climbsToQualify };
    state.climbsProgress += 1;
    if (state.climbsProgress >= STONE_VIADUCT_ARCHWAY_CONFIG.climbsToQualify) {
      state.climbsProgress = 0;
      return { started: true };
    }
    return { started: false, progress: state.climbsProgress, needed: STONE_VIADUCT_ARCHWAY_CONFIG.climbsToQualify };
  }

  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.active = true;
    state.starts += 1;
    state.elapsed = 0;
    state.jackpotsThisRound = 0;
    state.superLit = false;
    state.roundScore = 0;
    clearedArches.clear();
    return {
      started: true,
      modeId: STONE_VIADUCT_ARCHWAY_CONFIG.id,
      name: STONE_VIADUCT_ARCHWAY_CONFIG.name,
      targetBallCount: STONE_VIADUCT_ARCHWAY_CONFIG.targetBallCount,
      ballsToSpawn: Math.max(0, STONE_VIADUCT_ARCHWAY_CONFIG.targetBallCount - currentActiveBalls),
      ballSaveSec: STONE_VIADUCT_ARCHWAY_CONFIG.ballSaveSec,
      staggerSec: STONE_VIADUCT_ARCHWAY_CONFIG.staggerSec,
    };
  }

  function onShot(shotId, steamMultiplier = 1) {
    if (!state.active) return null;
    if (shotId === 'roundhouse' && state.superLit) {
      const points = scaleBySteam(STONE_VIADUCT_ARCHWAY_CONFIG.superJackpotBase, steamMultiplier);
      state.superLit = false;
      state.superCount += 1;
      state.roundScore += points;
      clearedArches.clear();
      return {
        kind: 'archway-super-jackpot',
        modeId: STONE_VIADUCT_ARCHWAY_CONFIG.id,
        title: 'VIADUCT KEYSTONE SUPER!',
        points,
        steamGain: 1.0,
      };
    }
    if (!STONE_VIADUCT_ARCHWAY_CONFIG.eastTargets.includes(shotId)) return null;
    const fresh = !clearedArches.has(shotId);
    clearedArches.add(shotId);
    const points = scaleBySteam(STONE_VIADUCT_ARCHWAY_CONFIG.baseJackpot + (fresh ? 22_000 : 0), steamMultiplier);
    state.jackpotsThisRound += 1;
    state.roundScore += points;
    if (clearedArches.size >= STONE_VIADUCT_ARCHWAY_CONFIG.eastTargets.length) state.superLit = true;
    return {
      kind: 'archway-jackpot',
      modeId: STONE_VIADUCT_ARCHWAY_CONFIG.id,
      title: fresh ? `STONE ARCH LIT (${clearedArches.size}/3)` : 'VIADUCT ARCHWAY JACKPOT!',
      points,
      steamGain: 0.4,
      superLit: state.superLit,
    };
  }

  function addScore(points) { if (state.active) state.roundScore += points; }

  function end() {
    if (!state.active) return null;
    state.active = false;
    state.completions += 1;
    if (state.roundScore > state.bestRoundScore) state.bestRoundScore = state.roundScore;
    return { modeId: STONE_VIADUCT_ARCHWAY_CONFIG.id, name: STONE_VIADUCT_ARCHWAY_CONFIG.name, roundScore: state.roundScore, jackpots: state.jackpotsThisRound, elapsed: state.elapsed };
  }

  function update(dt) { if (state.active) state.elapsed += dt; }

  function resetAll() {
    clearedArches.clear();
    state.active = false; state.climbsProgress = 0; state.starts = 0; state.completions = 0;
    state.elapsed = 0; state.jackpotsThisRound = 0; state.superLit = false; state.superCount = 0;
    state.roundScore = 0; state.bestRoundScore = 0;
  }

  function snapshot() {
    return {
      id: STONE_VIADUCT_ARCHWAY_CONFIG.id,
      name: STONE_VIADUCT_ARCHWAY_CONFIG.name,
      shortName: STONE_VIADUCT_ARCHWAY_CONFIG.shortName,
      targetBallCount: STONE_VIADUCT_ARCHWAY_CONFIG.targetBallCount,
      active: state.active,
      qualifyProgress: state.climbsProgress,
      qualifyGoal: STONE_VIADUCT_ARCHWAY_CONFIG.climbsToQualify,
      clearedArches: [...clearedArches],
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

  return { config: STONE_VIADUCT_ARCHWAY_CONFIG, recordRampClimb, start, onShot, addScore, end, update, resetAll, snapshot };
}
