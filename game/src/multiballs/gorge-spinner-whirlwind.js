// Multiball Mode 11 — GORGE SPINNER WHIRLWIND 4-BALL: high-RPM 4-ball orbit storm unlocked after
// 55 combined clicks across the Tunnel Signal Spinner and Gorge Canyon Spinner. Every spinner click
// inflates the Whirlwind Pot, cashed on Tunnel Orbit, Gorge Orbit, or any elevated ramp!
import { scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const GORGE_WHIRLWIND_CONFIG = Object.freeze({
  id: 'gorge-spinner-whirlwind-4ball',
  index: 10,
  name: 'GORGE SPINNER WHIRLWIND 4-BALL',
  shortName: 'SPINNER WHIRLWIND',
  targetBallCount: 4,
  clicksToQualify: 55,
  ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec + 4,
  staggerSec: 0.5,
  basePot: 92_000,
  potPerClick: 2_200,
  superJackpotBase: 280_000,
  cashoutLanes: Object.freeze(['tunnel', 'gorge', 'trestle', 'viaduct', 'summitSpiral']),
  description: 'Spin Tunnel & Gorge Orbit spinners 55 total clicks to trigger 4-Ball Whirlwind.',
});

export function createGorgeSpinnerWhirlwind() {
  const state = {
    active: false,
    clicksProgress: 0,
    starts: 0,
    completions: 0,
    elapsed: 0,
    whirlwindPot: GORGE_WHIRLWIND_CONFIG.basePot,
    jackpotsThisRound: 0,
    superLit: false,
    superCount: 0,
    roundScore: 0,
    bestRoundScore: 0,
  };

  function recordSpinnerClicks(clicks = 1) {
    if (clicks <= 0) return { started: false };
    if (state.active) {
      state.whirlwindPot += clicks * GORGE_WHIRLWIND_CONFIG.potPerClick;
      return { started: false, potAdded: clicks * GORGE_WHIRLWIND_CONFIG.potPerClick };
    }
    state.clicksProgress += clicks;
    if (state.clicksProgress >= GORGE_WHIRLWIND_CONFIG.clicksToQualify) {
      state.clicksProgress = 0;
      return { started: true };
    }
    return { started: false, progress: state.clicksProgress, needed: GORGE_WHIRLWIND_CONFIG.clicksToQualify };
  }

  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.active = true;
    state.starts += 1;
    state.elapsed = 0;
    state.whirlwindPot = GORGE_WHIRLWIND_CONFIG.basePot;
    state.jackpotsThisRound = 0;
    state.superLit = false;
    state.roundScore = 0;
    return {
      started: true,
      modeId: GORGE_WHIRLWIND_CONFIG.id,
      name: GORGE_WHIRLWIND_CONFIG.name,
      targetBallCount: GORGE_WHIRLWIND_CONFIG.targetBallCount,
      ballsToSpawn: Math.max(0, GORGE_WHIRLWIND_CONFIG.targetBallCount - currentActiveBalls),
      ballSaveSec: GORGE_WHIRLWIND_CONFIG.ballSaveSec,
      staggerSec: GORGE_WHIRLWIND_CONFIG.staggerSec,
    };
  }

  function onShot(shotId, steamMultiplier = 1) {
    if (!state.active) return null;
    if ((shotId === 'roundhouse' || shotId === 'coal-bunker') && state.superLit) {
      const points = scaleBySteam(GORGE_WHIRLWIND_CONFIG.superJackpotBase, steamMultiplier);
      state.superLit = false;
      state.superCount += 1;
      state.roundScore += points;
      return {
        kind: 'whirlwind-super-jackpot',
        modeId: GORGE_WHIRLWIND_CONFIG.id,
        title: 'GORGE WHIRLWIND SUPER!',
        points,
        steamGain: 1.0,
      };
    }
    if (!GORGE_WHIRLWIND_CONFIG.cashoutLanes.includes(shotId)) return null;
    const points = scaleBySteam(state.whirlwindPot, steamMultiplier);
    state.jackpotsThisRound += 1;
    state.roundScore += points;
    state.whirlwindPot = GORGE_WHIRLWIND_CONFIG.basePot + state.jackpotsThisRound * 18_000;
    if (state.jackpotsThisRound % 3 === 0) state.superLit = true;
    return {
      kind: 'whirlwind-jackpot',
      modeId: GORGE_WHIRLWIND_CONFIG.id,
      title: 'SPINNER WHIRLWIND JACKPOT!',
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
    return { modeId: GORGE_WHIRLWIND_CONFIG.id, name: GORGE_WHIRLWIND_CONFIG.name, roundScore: state.roundScore, jackpots: state.jackpotsThisRound, elapsed: state.elapsed };
  }

  function update(dt) { if (state.active) state.elapsed += dt; }

  function resetAll() {
    state.active = false; state.clicksProgress = 0; state.starts = 0; state.completions = 0;
    state.elapsed = 0; state.whirlwindPot = GORGE_WHIRLWIND_CONFIG.basePot;
    state.jackpotsThisRound = 0; state.superLit = false; state.superCount = 0;
    state.roundScore = 0; state.bestRoundScore = 0;
  }

  function snapshot() {
    return {
      id: GORGE_WHIRLWIND_CONFIG.id,
      name: GORGE_WHIRLWIND_CONFIG.name,
      shortName: GORGE_WHIRLWIND_CONFIG.shortName,
      targetBallCount: GORGE_WHIRLWIND_CONFIG.targetBallCount,
      active: state.active,
      qualifyProgress: state.clicksProgress,
      qualifyGoal: GORGE_WHIRLWIND_CONFIG.clicksToQualify,
      whirlwindPot: state.whirlwindPot,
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

  return { config: GORGE_WHIRLWIND_CONFIG, recordSpinnerClicks, start, onShot, addScore, end, update, resetAll, snapshot };
}
