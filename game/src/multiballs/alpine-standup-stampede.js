// Multiball Mode 10 — ALPINE STANDUP STAMPEDE 3-BALL: wall-target frenzy unlocked by completing
// all 6 A-L-P-I-N-E canyon wall standups twice. Standup hits charge the Stampede Pot while
// Timber Trestle, Stone Viaduct, and Summit Spiral cash Stampede Jackpots!
import { scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const ALPINE_STAMPEDE_CONFIG = Object.freeze({
  id: 'alpine-standup-stampede-3ball',
  index: 9,
  name: 'ALPINE STANDUP STAMPEDE 3-BALL',
  shortName: 'ALPINE STAMPEDE',
  targetBallCount: 3,
  sweepsToQualify: 2,
  ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec,
  staggerSec: 0.55,
  baseStampedePot: 82_000,
  potPerStandupHit: 12_000,
  superJackpotBase: 235_000,
  cashoutShots: Object.freeze(['trestle', 'viaduct', 'summitSpiral']),
  description: 'Spell A-L-P-I-N-E twice across the west & east standup walls for 3-Ball Stampede.',
});

export function createAlpineStandupStampede() {
  const state = {
    active: false,
    sweepsProgress: 0,
    starts: 0,
    completions: 0,
    elapsed: 0,
    stampedePot: ALPINE_STAMPEDE_CONFIG.baseStampedePot,
    jackpotsThisRound: 0,
    superLit: false,
    superCount: 0,
    roundScore: 0,
    bestRoundScore: 0,
  };

  function recordAlpineSweep() {
    if (state.active) {
      state.stampedePot += ALPINE_STAMPEDE_CONFIG.potPerStandupHit * 4;
      state.superLit = true;
      return { started: false };
    }
    state.sweepsProgress += 1;
    if (state.sweepsProgress >= ALPINE_STAMPEDE_CONFIG.sweepsToQualify) {
      state.sweepsProgress = 0;
      return { started: true };
    }
    return { started: false, progress: state.sweepsProgress, needed: ALPINE_STAMPEDE_CONFIG.sweepsToQualify };
  }

  function recordStandupHit() {
    if (!state.active) return 0;
    state.stampedePot += ALPINE_STAMPEDE_CONFIG.potPerStandupHit;
    return ALPINE_STAMPEDE_CONFIG.potPerStandupHit;
  }

  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.active = true;
    state.starts += 1;
    state.elapsed = 0;
    state.stampedePot = ALPINE_STAMPEDE_CONFIG.baseStampedePot;
    state.jackpotsThisRound = 0;
    state.superLit = false;
    state.roundScore = 0;
    return {
      started: true,
      modeId: ALPINE_STAMPEDE_CONFIG.id,
      name: ALPINE_STAMPEDE_CONFIG.name,
      targetBallCount: ALPINE_STAMPEDE_CONFIG.targetBallCount,
      ballsToSpawn: Math.max(0, ALPINE_STAMPEDE_CONFIG.targetBallCount - currentActiveBalls),
      ballSaveSec: ALPINE_STAMPEDE_CONFIG.ballSaveSec,
      staggerSec: ALPINE_STAMPEDE_CONFIG.staggerSec,
    };
  }

  function onShot(shotId, steamMultiplier = 1) {
    if (!state.active) return null;
    if (shotId === 'roundhouse' && state.superLit) {
      const points = scaleBySteam(ALPINE_STAMPEDE_CONFIG.superJackpotBase, steamMultiplier);
      state.superLit = false;
      state.superCount += 1;
      state.roundScore += points;
      return {
        kind: 'stampede-super-jackpot',
        modeId: ALPINE_STAMPEDE_CONFIG.id,
        title: 'ALPINE STAMPEDE SUPER!',
        points,
        steamGain: 1.0,
      };
    }
    if (!ALPINE_STAMPEDE_CONFIG.cashoutShots.includes(shotId)) return null;
    const points = scaleBySteam(state.stampedePot, steamMultiplier);
    state.jackpotsThisRound += 1;
    state.roundScore += points;
    state.stampedePot = ALPINE_STAMPEDE_CONFIG.baseStampedePot + state.jackpotsThisRound * 16_000;
    if (state.jackpotsThisRound % 2 === 0) state.superLit = true;
    return {
      kind: 'stampede-jackpot',
      modeId: ALPINE_STAMPEDE_CONFIG.id,
      title: 'ALPINE STAMPEDE JACKPOT!',
      points,
      steamGain: 0.45,
      superLit: state.superLit,
    };
  }

  function addScore(points) { if (state.active) state.roundScore += points; }

  function end() {
    if (!state.active) return null;
    state.active = false;
    state.completions += 1;
    if (state.roundScore > state.bestRoundScore) state.bestRoundScore = state.roundScore;
    return { modeId: ALPINE_STAMPEDE_CONFIG.id, name: ALPINE_STAMPEDE_CONFIG.name, roundScore: state.roundScore, jackpots: state.jackpotsThisRound, elapsed: state.elapsed };
  }

  function update(dt) { if (state.active) state.elapsed += dt; }

  function resetAll() {
    state.active = false; state.sweepsProgress = 0; state.starts = 0; state.completions = 0;
    state.elapsed = 0; state.stampedePot = ALPINE_STAMPEDE_CONFIG.baseStampedePot;
    state.jackpotsThisRound = 0; state.superLit = false; state.superCount = 0;
    state.roundScore = 0; state.bestRoundScore = 0;
  }

  function snapshot() {
    return {
      id: ALPINE_STAMPEDE_CONFIG.id,
      name: ALPINE_STAMPEDE_CONFIG.name,
      shortName: ALPINE_STAMPEDE_CONFIG.shortName,
      targetBallCount: ALPINE_STAMPEDE_CONFIG.targetBallCount,
      active: state.active,
      qualifyProgress: state.sweepsProgress,
      qualifyGoal: ALPINE_STAMPEDE_CONFIG.sweepsToQualify,
      stampedePot: state.stampedePot,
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

  return { config: ALPINE_STAMPEDE_CONFIG, recordAlpineSweep, recordStandupHit, start, onShot, addScore, end, update, resetAll, snapshot };
}
