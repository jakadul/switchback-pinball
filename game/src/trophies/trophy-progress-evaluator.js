// Live Trophy Progress Evaluator for all 80 Playable Alpine Trophies & Achievements.
// Evaluates all 64 mastery & grand trophies directly against live match telemetry while reflecting
// the 16 base Table Challenges so total unlocked count out of 80 is strictly accurate.
import { ALL_ALPINE_TROPHIES, EVALUABLE_ALPINE_TROPHIES } from './alpine-trophies-catalog.js';

export function createTrophyProgressEvaluator(initialUnlockedIds = []) {
  const unlockedIds = new Set(initialUnlockedIds);
  const unlockedThisMatch = [];

  /**
   * Evaluate live match metrics. Synchronizes base challenge unlocks and awards newly cleared
   * mastery & grand trophies (out of the 64 directly evaluated Alpine trophies).
   */
  function evaluate(metrics = {}, baseChallengeCompletedIds = []) {
    for (const id of baseChallengeCompletedIds) unlockedIds.add(id);

    const newlyUnlocked = [];
    for (const trophy of EVALUABLE_ALPINE_TROPHIES) {
      if (unlockedIds.has(trophy.id)) continue;
      const value = metrics[trophy.metric] ?? 0;
      if (value >= trophy.goal) {
        unlockedIds.add(trophy.id);
        const award = { ...trophy };
        unlockedThisMatch.push(award);
        newlyUnlocked.push(award);
      }
    }
    return newlyUnlocked;
  }

  function resetMatchHistory() {
    unlockedThisMatch.length = 0;
  }

  function resetAll() {
    unlockedIds.clear();
    unlockedThisMatch.length = 0;
  }

  function snapshot(metrics = {}) {
    const tierCounts = { Bronze: 0, Silver: 0, Gold: 0, Platinum: 0 };
    const items = ALL_ALPINE_TROPHIES.map((t) => {
      const done = unlockedIds.has(t.id);
      if (done && t.tier in tierCounts) tierCounts[t.tier] += 1;
      const current = metrics[t.metric] ?? 0;
      return {
        id: t.id,
        title: t.title,
        tier: t.tier,
        category: t.category,
        desc: t.desc,
        goal: t.goal,
        current: done ? t.goal : Math.min(t.goal, current),
        completed: done,
        source: t.source,
      };
    });

    return {
      totalCount: ALL_ALPINE_TROPHIES.length,
      unlockedCount: unlockedIds.size,
      unlockedIds: [...unlockedIds],
      unlockedThisMatch: [...unlockedThisMatch],
      tierCounts,
      completionPct: Math.round((unlockedIds.size / ALL_ALPINE_TROPHIES.length) * 100),
      items,
    };
  }

  return {
    evaluate,
    resetMatchHistory,
    resetAll,
    snapshot,
  };
}
