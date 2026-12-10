// Career Accolades Ledger combining the 80-Trophy evaluator, 36-Rank Conductor Ladder
// (up to 25,000,000 pts), and 10x Bonus Multiplier Ladder with safe localStorage persistence.
import { createTrophyProgressEvaluator } from './trophy-progress-evaluator.js';
import { CONDUCTOR_RANKS, resolveConductorRank } from './conductor-twenty-four-ranks.js';
import { createBonusMultiplierLadder, BONUS_LADDER_MAX_X } from './bonus-10x-multiplier-ladder.js';

const STORAGE_KEY = 'switchback_career_accolades_v3';

function safeStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      const k = '__sb_accolade_probe__';
      globalThis.localStorage.setItem(k, '1');
      globalThis.localStorage.removeItem(k);
      return globalThis.localStorage;
    }
  } catch {
    // Headless Node or restricted sandbox
  }
  return null;
}

export function createCareerAccoladesLedger() {
  const storage = safeStorage();
  let persistedTrophies = [];
  let careerBestScore = 0;
  let careerPeakBonusX = 1;

  if (storage) {
    try {
      const parsed = JSON.parse(storage.getItem(STORAGE_KEY) || 'null');
      if (parsed && Array.isArray(parsed.unlockedTrophies)) {
        persistedTrophies = parsed.unlockedTrophies;
        careerBestScore = Number(parsed.careerBestScore) || 0;
        careerPeakBonusX = Math.max(1, Math.min(BONUS_LADDER_MAX_X, Number(parsed.careerPeakBonusX) || 1));
      }
    } catch {
      // Ignore corrupt persisted record
    }
  }

  const trophies = createTrophyProgressEvaluator(persistedTrophies);
  const bonusLadder = createBonusMultiplierLadder();

  function save(score = 0) {
    if (score > careerBestScore) careerBestScore = Math.round(score);
    const ladderSnap = bonusLadder.snapshot();
    if (ladderSnap.peakXThisMatch > careerPeakBonusX) careerPeakBonusX = ladderSnap.peakXThisMatch;
    if (!storage) return;
    try {
      storage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          unlockedTrophies: trophies.snapshot().unlockedIds,
          careerBestScore,
          careerPeakBonusX,
        }),
      );
    } catch {
      // Ignore storage quota issues
    }
  }

  function evaluate(metrics, baseChallengeIds) {
    const newly = trophies.evaluate(metrics, baseChallengeIds);
    if (newly.length > 0) save(metrics?.score ?? 0);
    return newly;
  }

  function recordMatchEnd(score) {
    save(score);
    return resolveConductorRank(score);
  }

  function resetMatchHistory() {
    trophies.resetMatchHistory();
    bonusLadder.resetAll();
  }

  function snapshot(metrics = {}, currentScore = 0) {
    const rankInfo = resolveConductorRank(currentScore);
    const careerRank = resolveConductorRank(Math.max(careerBestScore, currentScore));
    return {
      trophies: trophies.snapshot(metrics),
      conductorRank: {
        ...rankInfo,
        careerBestScore: Math.max(careerBestScore, Math.round(currentScore)),
        careerBestRank: careerRank.current,
        ranksCatalogCount: CONDUCTOR_RANKS.length,
      },
      bonusLadder: {
        ...bonusLadder.snapshot(),
        careerPeakBonusX: Math.max(careerPeakBonusX, bonusLadder.snapshot().peakXThisMatch),
      },
    };
  }

  return {
    evaluate,
    syncBonusMultiplier: bonusLadder.syncFromMultiplier,
    onNextBall: bonusLadder.onNextBall,
    recordMatchEnd,
    resetMatchHistory,
    snapshot,
  };
}
