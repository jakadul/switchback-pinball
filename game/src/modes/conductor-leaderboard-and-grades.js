// Grand Conductor Leaderboard, S/A/B/C Match Grade evaluator, and safe localStorage persistence.
// Gives players immediate alpine railway benchmarks to chase right from Game 1, persists high
// scores and completed challenges safely in browser storage, and degrades gracefully to in-memory
// storage when running in headless/Node environments or restricted sandboxes.

const STORAGE_KEY = 'switchback_pinball_conductor_v1';

export const CONDUCTOR_BENCHMARKS = Object.freeze([
  Object.freeze({ rank: 1, title: 'GRAND ALPINE CONDUCTOR', initials: 'SWR', score: 2_500_000, grade: 'S' }),
  Object.freeze({ rank: 2, title: 'SUMMIT EXPRESS CHIEF', initials: 'ALP', score: 1_500_000, grade: 'S' }),
  Object.freeze({ rank: 3, title: 'VIADUCT MASTER', initials: 'VDT', score: 900_000, grade: 'A' }),
  Object.freeze({ rank: 4, title: 'TIMBERLINE ENGINEER', initials: 'TMB', score: 500_000, grade: 'A' }),
  Object.freeze({ rank: 5, title: 'ROUNDHOUSE DISPATCHER', initials: 'RND', score: 250_000, grade: 'B' }),
  Object.freeze({ rank: 6, title: 'SWITCHYARD BRAKEMAN', initials: 'SWY', score: 100_000, grade: 'B' }),
  Object.freeze({ rank: 7, title: 'MOUNTAIN FIREMAN', initials: 'STM', score: 40_000, grade: 'C' }),
]);

/** Compute post-match Grade (S / A / B / C) from score plus skill & objective mastery. */
export function computeConductorGrade({
  score = 0,
  routesCompleted = 0,
  peakSteam = 1,
  controlSkills = 0,
  multiballs = 0,
  wizardRuns = 0,
} = {}) {
  const masteryPoints =
    score / 12_000 +
    routesCompleted * 18 +
    Math.max(0, peakSteam - 1) * 8 +
    controlSkills * 6 +
    multiballs * 20 +
    wizardRuns * 45;

  if (score >= 1_200_000 || wizardRuns >= 1 || masteryPoints >= 140) {
    return { grade: 'S', title: 'GRAND ALPINE CONDUCTOR', masteryPoints: Math.round(masteryPoints) };
  }
  if (score >= 450_000 || routesCompleted >= 2 || masteryPoints >= 75) {
    return { grade: 'A', title: 'EXPRESS ENGINEER', masteryPoints: Math.round(masteryPoints) };
  }
  if (score >= 120_000 || multiballs >= 1 || masteryPoints >= 30) {
    return { grade: 'B', title: 'SWITCHYARD DISPATCHER', masteryPoints: Math.round(masteryPoints) };
  }
  return { grade: 'C', title: 'YARD APPRENTICE', masteryPoints: Math.round(masteryPoints) };
}

function getSafeStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      const testKey = '__switchback_probe__';
      globalThis.localStorage.setItem(testKey, '1');
      globalThis.localStorage.removeItem(testKey);
      return globalThis.localStorage;
    }
  } catch {
    // Private browsing, sandboxed iframe, or Node runtime
  }
  return null;
}

export function createConductorLeaderboard() {
  const storage = getSafeStorage();
  let state = {
    entries: CONDUCTOR_BENCHMARKS.map((b) => ({ ...b, isPlayer: false })),
    bestScore: 0,
    gamesPlayed: 0,
    completedChallenges: [],
    completedDrills: [],
  };

  function load() {
    if (!storage) return;
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.entries)) {
        state = {
          entries: parsed.entries.slice(0, 12),
          bestScore: Number(parsed.bestScore) || 0,
          gamesPlayed: Number(parsed.gamesPlayed) || 0,
          completedChallenges: Array.isArray(parsed.completedChallenges) ? parsed.completedChallenges : [],
          completedDrills: Array.isArray(parsed.completedDrills) ? parsed.completedDrills : [],
        };
      }
    } catch {
      // Ignore corrupt storage entries cleanly
    }
  }

  function save() {
    if (!storage) return;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Quota exceeded or disabled storage
    }
  }

  load();

  /** Record a completed match, update rankings, and persist challenges/drills. */
  function recordMatch(summary, initials = 'YOU') {
    const score = Math.max(0, Math.round(summary.score ?? 0));
    const evaluation = computeConductorGrade(summary);
    state.gamesPlayed += 1;
    const isNewBest = score > state.bestScore;
    if (isNewBest) state.bestScore = score;

    if (Array.isArray(summary.completedChallenges)) {
      const merged = new Set([...state.completedChallenges, ...summary.completedChallenges]);
      state.completedChallenges = [...merged];
    }
    if (Array.isArray(summary.completedDrills)) {
      const merged = new Set([...state.completedDrills, ...summary.completedDrills]);
      state.completedDrills = [...merged];
    }

    const entry = {
      rank: 0,
      title: evaluation.title,
      initials: String(initials || 'YOU').slice(0, 3).toUpperCase(),
      score,
      grade: evaluation.grade,
      isPlayer: true,
    };

    const mergedEntries = [...state.entries, entry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((item, idx) => ({ ...item, rank: idx + 1 }));

    state.entries = mergedEntries;
    const placement = mergedEntries.findIndex((e) => e === entry) + 1;
    save();

    return {
      ...evaluation,
      score,
      isNewBest,
      placement: placement > 0 ? placement : null,
      nextTarget: nextBenchmarkAbove(score),
    };
  }

  function nextBenchmarkAbove(score) {
    const higher = state.entries.filter((e) => e.score > score);
    if (!higher.length) return null;
    return higher[higher.length - 1];
  }

  function snapshot(currentScore = 0) {
    return {
      entries: state.entries,
      bestScore: state.bestScore,
      gamesPlayed: state.gamesPlayed,
      nextTarget: nextBenchmarkAbove(currentScore),
      completedChallenges: [...state.completedChallenges],
      completedDrills: [...state.completedDrills],
    };
  }

  return {
    recordMatch,
    nextBenchmarkAbove,
    snapshot,
  };
}
