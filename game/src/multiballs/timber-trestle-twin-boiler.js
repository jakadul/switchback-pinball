// Multiball Mode 7 — TIMBER TRESTLE TWIN-BOILER 2-BALL: nimble 2-ball western-canyon multiball
// unlocked after 7 Timber Trestle ramp climbs. Alternating Timber Trestle climbs and Tunnel Orbit
// whips pay escalating Twin-Boiler Jackpots; every 2 jackpots lights Roundhouse Twin Super.
import { scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const TIMBER_TWIN_BOILER_CONFIG = Object.freeze({
  id: 'timber-trestle-twin-boiler',
  index: 6,
  name: 'TIMBER TRESTLE TWIN-BOILER 2-BALL',
  shortName: 'TWIN-BOILER 2-BALL',
  targetBallCount: 2,
  climbsToQualify: 7,
  ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec - 3, // 12s grace
  staggerSec: 0.55,
  baseJackpot: 70_000,
  jackpotStep: 15_000,
  superJackpotBase: 195_000,
  litTargets: Object.freeze(['trestle', 'tunnel']),
  description: 'Climb the Timber Trestle ramp 7 times to fire 2-Ball Twin-Boiler Multiball.',
});

export function createTimberTrestleTwinBoiler() {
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
    nextTarget: 'trestle',
  };

  function recordRampClimb() {
    if (state.active) return { started: false, progress: TIMBER_TWIN_BOILER_CONFIG.climbsToQualify };
    state.climbsProgress += 1;
    if (state.climbsProgress >= TIMBER_TWIN_BOILER_CONFIG.climbsToQualify) {
      state.climbsProgress = 0;
      return { started: true };
    }
    return { started: false, progress: state.climbsProgress, needed: TIMBER_TWIN_BOILER_CONFIG.climbsToQualify };
  }

  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.active = true;
    state.starts += 1;
    state.elapsed = 0;
    state.jackpotsThisRound = 0;
    state.superLit = false;
    state.roundScore = 0;
    state.nextTarget = 'trestle';
    return {
      started: true,
      modeId: TIMBER_TWIN_BOILER_CONFIG.id,
      name: TIMBER_TWIN_BOILER_CONFIG.name,
      targetBallCount: TIMBER_TWIN_BOILER_CONFIG.targetBallCount,
      ballsToSpawn: Math.max(0, TIMBER_TWIN_BOILER_CONFIG.targetBallCount - currentActiveBalls),
      ballSaveSec: TIMBER_TWIN_BOILER_CONFIG.ballSaveSec,
      staggerSec: TIMBER_TWIN_BOILER_CONFIG.staggerSec,
    };
  }

  function onShot(shotId, steamMultiplier = 1) {
    if (!state.active) return null;
    if (shotId === 'roundhouse' && state.superLit) {
      const points = scaleBySteam(TIMBER_TWIN_BOILER_CONFIG.superJackpotBase, steamMultiplier);
      state.superLit = false;
      state.superCount += 1;
      state.roundScore += points;
      return {
        kind: 'twin-boiler-super-jackpot',
        modeId: TIMBER_TWIN_BOILER_CONFIG.id,
        title: 'TWIN-BOILER SUPER JACKPOT!',
        points,
        steamGain: 0.9,
      };
    }
    if (!TIMBER_TWIN_BOILER_CONFIG.litTargets.includes(shotId)) return null;
    const isAlt = shotId === state.nextTarget;
    const raw = TIMBER_TWIN_BOILER_CONFIG.baseJackpot + state.jackpotsThisRound * TIMBER_TWIN_BOILER_CONFIG.jackpotStep + (isAlt ? 18_000 : 0);
    const points = scaleBySteam(raw, steamMultiplier);
    state.jackpotsThisRound += 1;
    state.roundScore += points;
    state.nextTarget = shotId === 'trestle' ? 'tunnel' : 'trestle';
    if (state.jackpotsThisRound % 2 === 0) state.superLit = true;
    return {
      kind: 'twin-boiler-jackpot',
      modeId: TIMBER_TWIN_BOILER_CONFIG.id,
      title: isAlt ? 'TWIN-BOILER EXPRESS JACKPOT!' : 'TRESTLE BOILER JACKPOT!',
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
    return { modeId: TIMBER_TWIN_BOILER_CONFIG.id, name: TIMBER_TWIN_BOILER_CONFIG.name, roundScore: state.roundScore, jackpots: state.jackpotsThisRound, elapsed: state.elapsed };
  }

  function update(dt) { if (state.active) state.elapsed += dt; }

  function resetAll() {
    state.active = false; state.climbsProgress = 0; state.starts = 0; state.completions = 0;
    state.elapsed = 0; state.jackpotsThisRound = 0; state.superLit = false; state.superCount = 0;
    state.roundScore = 0; state.bestRoundScore = 0; state.nextTarget = 'trestle';
  }

  function snapshot() {
    return {
      id: TIMBER_TWIN_BOILER_CONFIG.id,
      name: TIMBER_TWIN_BOILER_CONFIG.name,
      shortName: TIMBER_TWIN_BOILER_CONFIG.shortName,
      targetBallCount: TIMBER_TWIN_BOILER_CONFIG.targetBallCount,
      active: state.active,
      qualifyProgress: state.climbsProgress,
      qualifyGoal: TIMBER_TWIN_BOILER_CONFIG.climbsToQualify,
      starts: state.starts,
      completions: state.completions,
      elapsed: Number(state.elapsed.toFixed(2)),
      jackpotsThisRound: state.jackpotsThisRound,
      superLit: state.superLit,
      superCount: state.superCount,
      nextTarget: state.nextTarget,
      roundScore: state.roundScore,
      bestRoundScore: state.bestRoundScore,
    };
  }

  return { config: TIMBER_TWIN_BOILER_CONFIG, recordRampClimb, start, onShot, addScore, end, update, resetAll, snapshot };
}
