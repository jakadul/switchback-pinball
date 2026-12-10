// Multiball Mode 9 — SUMMIT SPIRAL OVERDRIVE 3-BALL: high-altitude wireform multiball unlocked
// after 3 climbs around the 3rd elevated Summit Spiral ramp. Every climb on Summit Spiral, Timber
// Trestle, or Stone Viaduct escalates the Overdrive Multiplier (1x -> 3x) before both saucers cash Super.
import { scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const SUMMIT_SPIRAL_OVERDRIVE_CONFIG = Object.freeze({
  id: 'summit-spiral-overdrive-3ball',
  index: 8,
  name: 'SUMMIT SPIRAL OVERDRIVE 3-BALL',
  shortName: 'SPIRAL OVERDRIVE',
  targetBallCount: 3,
  spiralsToQualify: 3,
  ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec + 1,
  staggerSec: 0.55,
  baseJackpot: 90_000,
  superJackpotBase: 260_000,
  ramps: Object.freeze(['trestle', 'viaduct', 'summitSpiral']),
  description: 'Climb the 3rd elevated Summit Spiral ramp 3 times to fire 3-Ball Spiral Overdrive.',
});

export function createSummitSpiralOverdrive() {
  const state = {
    active: false,
    spiralsProgress: 0,
    starts: 0,
    completions: 0,
    elapsed: 0,
    overdriveLevel: 1,
    jackpotsThisRound: 0,
    superLit: false,
    superCount: 0,
    roundScore: 0,
    bestRoundScore: 0,
  };

  function recordSpiralClimb() {
    if (state.active) return { started: false, progress: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.spiralsToQualify };
    state.spiralsProgress += 1;
    if (state.spiralsProgress >= SUMMIT_SPIRAL_OVERDRIVE_CONFIG.spiralsToQualify) {
      state.spiralsProgress = 0;
      return { started: true };
    }
    return { started: false, progress: state.spiralsProgress, needed: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.spiralsToQualify };
  }

  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.active = true;
    state.starts += 1;
    state.elapsed = 0;
    state.overdriveLevel = 1;
    state.jackpotsThisRound = 0;
    state.superLit = false;
    state.roundScore = 0;
    return {
      started: true,
      modeId: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.id,
      name: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.name,
      targetBallCount: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.targetBallCount,
      ballsToSpawn: Math.max(0, SUMMIT_SPIRAL_OVERDRIVE_CONFIG.targetBallCount - currentActiveBalls),
      ballSaveSec: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.ballSaveSec,
      staggerSec: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.staggerSec,
    };
  }

  function onShot(shotId, steamMultiplier = 1) {
    if (!state.active) return null;
    if ((shotId === 'roundhouse' || shotId === 'coal-bunker') && state.superLit) {
      const points = scaleBySteam(SUMMIT_SPIRAL_OVERDRIVE_CONFIG.superJackpotBase * state.overdriveLevel, steamMultiplier);
      state.superLit = false;
      state.superCount += 1;
      state.roundScore += points;
      return {
        kind: 'spiral-overdrive-super',
        modeId: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.id,
        title: `HELIX OVERDRIVE ${state.overdriveLevel}× SUPER!`,
        points,
        steamGain: 1.0,
      };
    }
    if (!SUMMIT_SPIRAL_OVERDRIVE_CONFIG.ramps.includes(shotId)) return null;
    if (shotId === 'summitSpiral') state.overdriveLevel = Math.min(3, state.overdriveLevel + 1);
    const raw = SUMMIT_SPIRAL_OVERDRIVE_CONFIG.baseJackpot * state.overdriveLevel;
    const points = scaleBySteam(raw, steamMultiplier);
    state.jackpotsThisRound += 1;
    state.roundScore += points;
    if (state.jackpotsThisRound % 2 === 0) state.superLit = true;
    return {
      kind: 'spiral-overdrive-jackpot',
      modeId: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.id,
      title: shotId === 'summitSpiral' ? `SPIRAL OVERDRIVE ${state.overdriveLevel}×!` : 'ELEVATED RAMP JACKPOT!',
      points,
      steamGain: 0.5,
      superLit: state.superLit,
    };
  }

  function addScore(points) { if (state.active) state.roundScore += points; }

  function end() {
    if (!state.active) return null;
    state.active = false;
    state.completions += 1;
    if (state.roundScore > state.bestRoundScore) state.bestRoundScore = state.roundScore;
    return { modeId: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.id, name: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.name, roundScore: state.roundScore, jackpots: state.jackpotsThisRound, elapsed: state.elapsed };
  }

  function update(dt) { if (state.active) state.elapsed += dt; }

  function resetAll() {
    state.active = false; state.spiralsProgress = 0; state.starts = 0; state.completions = 0;
    state.elapsed = 0; state.overdriveLevel = 1; state.jackpotsThisRound = 0; state.superLit = false;
    state.superCount = 0; state.roundScore = 0; state.bestRoundScore = 0;
  }

  function snapshot() {
    return {
      id: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.id,
      name: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.name,
      shortName: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.shortName,
      targetBallCount: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.targetBallCount,
      active: state.active,
      qualifyProgress: state.spiralsProgress,
      qualifyGoal: SUMMIT_SPIRAL_OVERDRIVE_CONFIG.spiralsToQualify,
      overdriveLevel: state.overdriveLevel,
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

  return { config: SUMMIT_SPIRAL_OVERDRIVE_CONFIG, recordSpiralClimb, start, onShot, addScore, end, update, resetAll, snapshot };
}
