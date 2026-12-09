// Multiball Mode 2 — COAL BUNKER 2-BALL STOKER: fast 2-ball fueling multiball triggered by
// sinking 3 shots into the upper-right Coal Bunker Saucer. During Stoker Multiball, the Coal
// Bunker Saucer and elevated Summit Spiral wireform alternate as Stoker Jackpot targets, each
// hit pumping +0.5 Boiler Steam and escalating the Firebox Jackpot before Roundhouse cashes Super.
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const COAL_BUNKER_STOKER_CONFIG = Object.freeze({
  id: 'coal-bunker-stoker',
  index: 1,
  name: 'COAL BUNKER 2-BALL STOKER',
  shortName: 'COAL STOKER',
  targetBallCount: 2,
  saucerHitsToQualify: 3,
  ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec - 3, // 12s stoker grace
  staggerSec: 0.55,
  baseJackpot: 65_000,
  jackpotStep: 15_000,
  superJackpotBase: 175_000,
  steamSurgePerJackpot: 0.5,
  litTargets: Object.freeze(['coal-bunker', 'summitSpiral', 'viaduct']),
  description: 'Sink 3 shots into the upper-right Coal Bunker Saucer to fire 2-Ball Stoker Multiball.',
});

export function createCoalBunkerStokerMultiball() {
  const state = {
    active: false,
    qualifyHits: 0,
    starts: 0,
    completions: 0,
    elapsed: 0,
    jackpotsThisRound: 0,
    superLit: false,
    superCount: 0,
    roundScore: 0,
    bestRoundScore: 0,
    nextTarget: 'summitSpiral',
  };

  /** Record a Coal Bunker saucer hit during single-ball play; returns true when Stoker starts. */
  function recordQualifyHit() {
    if (state.active) return { started: false, progress: COAL_BUNKER_STOKER_CONFIG.saucerHitsToQualify };
    state.qualifyHits += 1;
    if (state.qualifyHits >= COAL_BUNKER_STOKER_CONFIG.saucerHitsToQualify) {
      state.qualifyHits = 0;
      return { started: true, progress: COAL_BUNKER_STOKER_CONFIG.saucerHitsToQualify };
    }
    return {
      started: false,
      progress: state.qualifyHits,
      needed: COAL_BUNKER_STOKER_CONFIG.saucerHitsToQualify,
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
    state.nextTarget = 'summitSpiral';
    return {
      started: true,
      modeId: COAL_BUNKER_STOKER_CONFIG.id,
      name: COAL_BUNKER_STOKER_CONFIG.name,
      targetBallCount: COAL_BUNKER_STOKER_CONFIG.targetBallCount,
      ballsToSpawn: Math.max(0, COAL_BUNKER_STOKER_CONFIG.targetBallCount - currentActiveBalls),
      ballSaveSec: COAL_BUNKER_STOKER_CONFIG.ballSaveSec,
      staggerSec: COAL_BUNKER_STOKER_CONFIG.staggerSec,
    };
  }

  /** Score a shot during Coal Bunker 2-Ball Stoker Multiball. */
  function onShot(shotId, steamMultiplier = 1) {
    if (!state.active) return null;
    if (shotId === 'roundhouse' && state.superLit) {
      const points = scaleBySteam(COAL_BUNKER_STOKER_CONFIG.superJackpotBase, steamMultiplier);
      state.superLit = false;
      state.superCount += 1;
      state.roundScore += points;
      return {
        kind: 'stoker-super-jackpot',
        modeId: COAL_BUNKER_STOKER_CONFIG.id,
        title: 'FIREBOX SUPER JACKPOT!',
        points,
        steamGain: 1.0,
      };
    }

    if (!COAL_BUNKER_STOKER_CONFIG.litTargets.includes(shotId)) return null;
    const isAlternatingBonus = shotId === state.nextTarget;
    const raw =
      COAL_BUNKER_STOKER_CONFIG.baseJackpot +
      state.jackpotsThisRound * COAL_BUNKER_STOKER_CONFIG.jackpotStep +
      (isAlternatingBonus ? 20_000 : 0);
    const points = scaleBySteam(raw, steamMultiplier);
    state.jackpotsThisRound += 1;
    state.roundScore += points;
    state.nextTarget = shotId === 'coal-bunker' ? 'summitSpiral' : 'coal-bunker';
    if (state.jackpotsThisRound % 2 === 0) state.superLit = true;

    return {
      kind: 'stoker-jackpot',
      modeId: COAL_BUNKER_STOKER_CONFIG.id,
      title: isAlternatingBonus ? 'STOKER SURGE JACKPOT!' : 'COAL STOKER JACKPOT!',
      points,
      steamGain: COAL_BUNKER_STOKER_CONFIG.steamSurgePerJackpot,
      superLit: state.superLit,
      nextTarget: state.nextTarget,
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
      modeId: COAL_BUNKER_STOKER_CONFIG.id,
      name: COAL_BUNKER_STOKER_CONFIG.name,
      roundScore: state.roundScore,
      jackpots: state.jackpotsThisRound,
      elapsed: state.elapsed,
    };
  }

  function update(dt) {
    if (state.active) state.elapsed += dt;
  }

  function resetAll() {
    state.active = false;
    state.qualifyHits = 0;
    state.starts = 0;
    state.completions = 0;
    state.elapsed = 0;
    state.jackpotsThisRound = 0;
    state.superLit = false;
    state.superCount = 0;
    state.roundScore = 0;
    state.bestRoundScore = 0;
    state.nextTarget = 'summitSpiral';
  }

  function snapshot() {
    return {
      id: COAL_BUNKER_STOKER_CONFIG.id,
      name: COAL_BUNKER_STOKER_CONFIG.name,
      shortName: COAL_BUNKER_STOKER_CONFIG.shortName,
      targetBallCount: COAL_BUNKER_STOKER_CONFIG.targetBallCount,
      active: state.active,
      qualifyProgress: state.qualifyHits,
      qualifyGoal: COAL_BUNKER_STOKER_CONFIG.saucerHitsToQualify,
      starts: state.starts,
      completions: state.completions,
      elapsed: Number(state.elapsed.toFixed(2)),
      jackpotsThisRound: state.jackpotsThisRound,
      superLit: state.superLit,
      superCount: state.superCount,
      nextTarget: state.nextTarget,
      roundScore: state.roundScore,
      bestRoundScore: state.bestRoundScore,
      baseJackpot: SCORE_VALUES.coalBunkerSaucer > 0 ? COAL_BUNKER_STOKER_CONFIG.baseJackpot : 65_000,
    };
  }

  return {
    config: COAL_BUNKER_STOKER_CONFIG,
    recordQualifyHit,
    start,
    onShot,
    addScore,
    end,
    update,
    resetAll,
    snapshot,
  };
}
