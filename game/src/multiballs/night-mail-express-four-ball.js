// Multiball Mode 12 — NIGHT MAIL EXPRESS 4-BALL: overnight alpine dispatch 4-ball multiball
// unlocked after completing 10 Alpine Timetable station legs. Every major shot delivers a mail
// sack across the 7 primary stations; sweeping 4 unique stations lights Royal Mail Super Jackpot!
import { scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const NIGHT_MAIL_EXPRESS_CONFIG = Object.freeze({
  id: 'night-mail-express-4ball',
  index: 11,
  name: 'NIGHT MAIL EXPRESS 4-BALL',
  shortName: 'NIGHT MAIL 4-BALL',
  targetBallCount: 4,
  legsToQualify: 10,
  ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec + 5,
  staggerSec: 0.48,
  baseDelivery: 98_000,
  superJackpotBase: 325_000,
  stations: Object.freeze(['tunnel', 'trestle', 'viaduct', 'gorge', 'summitSpiral', 'coal-bunker']),
  description: 'Complete 10 Alpine Timetable legs to dispatch 4-Ball Night Mail Express Multiball.',
});

export function createNightMailExpressFourBall() {
  const deliveredStations = new Set();
  const state = {
    active: false,
    legsProgress: 0,
    starts: 0,
    completions: 0,
    elapsed: 0,
    deliveriesThisRound: 0,
    superLit: false,
    superCount: 0,
    roundScore: 0,
    bestRoundScore: 0,
  };

  function recordTimetableLeg() {
    if (state.active) return { started: false };
    state.legsProgress += 1;
    if (state.legsProgress >= NIGHT_MAIL_EXPRESS_CONFIG.legsToQualify) {
      state.legsProgress = 0;
      return { started: true };
    }
    return { started: false, progress: state.legsProgress, needed: NIGHT_MAIL_EXPRESS_CONFIG.legsToQualify };
  }

  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.active = true;
    state.starts += 1;
    state.elapsed = 0;
    state.deliveriesThisRound = 0;
    state.superLit = false;
    state.roundScore = 0;
    deliveredStations.clear();
    return {
      started: true,
      modeId: NIGHT_MAIL_EXPRESS_CONFIG.id,
      name: NIGHT_MAIL_EXPRESS_CONFIG.name,
      targetBallCount: NIGHT_MAIL_EXPRESS_CONFIG.targetBallCount,
      ballsToSpawn: Math.max(0, NIGHT_MAIL_EXPRESS_CONFIG.targetBallCount - currentActiveBalls),
      ballSaveSec: NIGHT_MAIL_EXPRESS_CONFIG.ballSaveSec,
      staggerSec: NIGHT_MAIL_EXPRESS_CONFIG.staggerSec,
    };
  }

  function onShot(shotId, steamMultiplier = 1) {
    if (!state.active) return null;
    if (shotId === 'roundhouse' && state.superLit) {
      const points = scaleBySteam(NIGHT_MAIL_EXPRESS_CONFIG.superJackpotBase, steamMultiplier);
      state.superLit = false;
      state.superCount += 1;
      state.roundScore += points;
      deliveredStations.clear();
      return {
        kind: 'night-mail-super-jackpot',
        modeId: NIGHT_MAIL_EXPRESS_CONFIG.id,
        title: 'ROYAL NIGHT MAIL SUPER!',
        points,
        steamGain: 1.2,
      };
    }
    if (!NIGHT_MAIL_EXPRESS_CONFIG.stations.includes(shotId)) return null;
    const fresh = !deliveredStations.has(shotId);
    deliveredStations.add(shotId);
    const points = scaleBySteam(NIGHT_MAIL_EXPRESS_CONFIG.baseDelivery + (fresh ? 24_000 : 0), steamMultiplier);
    state.deliveriesThisRound += 1;
    state.roundScore += points;
    if (deliveredStations.size >= 4) state.superLit = true;
    return {
      kind: 'night-mail-jackpot',
      modeId: NIGHT_MAIL_EXPRESS_CONFIG.id,
      title: fresh ? `MAIL DELIVERED (${deliveredStations.size}/4)` : 'NIGHT MAIL EXPRESS JACKPOT!',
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
    return { modeId: NIGHT_MAIL_EXPRESS_CONFIG.id, name: NIGHT_MAIL_EXPRESS_CONFIG.name, roundScore: state.roundScore, deliveries: state.deliveriesThisRound, elapsed: state.elapsed };
  }

  function update(dt) { if (state.active) state.elapsed += dt; }

  function resetAll() {
    deliveredStations.clear();
    state.active = false; state.legsProgress = 0; state.starts = 0; state.completions = 0;
    state.elapsed = 0; state.deliveriesThisRound = 0; state.superLit = false; state.superCount = 0;
    state.roundScore = 0; state.bestRoundScore = 0;
  }

  function snapshot() {
    return {
      id: NIGHT_MAIL_EXPRESS_CONFIG.id,
      name: NIGHT_MAIL_EXPRESS_CONFIG.name,
      shortName: NIGHT_MAIL_EXPRESS_CONFIG.shortName,
      targetBallCount: NIGHT_MAIL_EXPRESS_CONFIG.targetBallCount,
      active: state.active,
      qualifyProgress: state.legsProgress,
      qualifyGoal: NIGHT_MAIL_EXPRESS_CONFIG.legsToQualify,
      deliveredStations: [...deliveredStations],
      starts: state.starts,
      completions: state.completions,
      elapsed: Number(state.elapsed.toFixed(2)),
      deliveriesThisRound: state.deliveriesThisRound,
      superLit: state.superLit,
      superCount: state.superCount,
      roundScore: state.roundScore,
      bestRoundScore: state.bestRoundScore,
    };
  }

  return { config: NIGHT_MAIL_EXPRESS_CONFIG, recordTimetableLeg, start, onShot, addScore, end, update, resetAll, snapshot };
}
