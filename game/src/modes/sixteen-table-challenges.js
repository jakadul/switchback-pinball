// 16 playable pinball Table Challenges tracked automatically from live match telemetry.
// Every challenge checks a real gameplay milestone (no fake unlocks) and awards a score bonus
// + persistent stamp on completion.
import { SCORE_VALUES } from '../rules/scoring-values.js';

export const TABLE_CHALLENGES = Object.freeze([
  { id: 'first-switchback', title: 'FIRST SWITCHBACK', tier: 'Bronze', desc: 'Hit a headlamp-lit shot to turn the turntable.', goal: 1, metric: 'litShots' },
  { id: 'full-switchback-lap', title: 'ZIGZAG CONDUCTOR', tier: 'Silver', desc: 'Complete a full 5-shot Switchback pattern lap.', goal: 1, metric: 'switchbackLaps' },
  { id: 'steam-4x', title: 'HIGH PRESSURE', tier: 'Bronze', desc: 'Build Boiler Steam to 4× multiplier.', goal: 4, metric: 'peakSteam' },
  { id: 'steam-6x', title: 'FULL BOILER 6×', tier: 'Gold', desc: 'Reach maximum 6× Boiler Steam pressure.', goal: 6, metric: 'peakSteam' },
  { id: 'bridge-save-hero', title: 'BRASS BRIDGE RESCUE', tier: 'Bronze', desc: 'Burn 2 Steam to raise the bridge and bounce a draining ball.', goal: 1, metric: 'bridgeSaves' },
  { id: 'kickback-relight', title: 'CANYON RELOAD', tier: 'Silver', desc: 'Relight the left outlane Kickback after it fires.', goal: 1, metric: 'kickbackRelights' },
  { id: 'steam-bank-sweep', title: 'S-T-E-A-M SWEEP', tier: 'Bronze', desc: 'Drop all 5 S-T-E-A-M targets guarding the Roundhouse.', goal: 1, metric: 'steamBanks' },
  { id: 'rail-bank-sweep', title: 'R-A-I-L SWEEP', tier: 'Bronze', desc: 'Drop all 4 R-A-I-L targets along the left orbit.', goal: 1, metric: 'railBanks' },
  { id: 'skill-shot-ace', title: 'SUMMIT PLUNGE', tier: 'Bronze', desc: 'Nail a manual plunger Skill Shot or Super Skill Shot.', goal: 1, metric: 'skillShots' },
  { id: 'live-catch-pro', title: 'SILK FLIPPERS', tier: 'Silver', desc: 'Pull off a Live Catch, Drop Catch, or Post Pass.', goal: 1, metric: 'controlSkills' },
  { id: 'combo-3-chain', title: 'TRIPLE SWITCHBACK', tier: 'Silver', desc: 'Link a 3-shot Switchback Combo chain.', goal: 3, metric: 'bestCombo' },
  { id: 'spinner-25', title: 'SIGNAL WHIRLWIND', tier: 'Silver', desc: 'Rack up 25 Signal Spinner clicks in one match.', goal: 25, metric: 'spinnerSpins' },
  { id: 'first-car-lock', title: 'COUPLE THE COACH', tier: 'Bronze', desc: 'Lock a carriage at the Roundhouse scoop.', goal: 1, metric: 'carsLocked' },
  { id: 'express-multiball', title: 'EXPRESS DEPARTURE', tier: 'Silver', desc: 'Trigger 3-Ball Express Multiball.', goal: 1, metric: 'multiballs' },
  { id: 'cross-ramp-double', title: 'CROSS-TRESTLE DOUBLE', tier: 'Gold', desc: 'Score a Cross-Ramp Double Jackpot during Multiball.', goal: 1, metric: 'doubleJackpots' },
  { id: 'summit-wizard', title: 'SUMMIT WIZARD', tier: 'Gold', desc: 'Reach Summit Express Wizard Mode (6 Routes or 3 Multiballs).', goal: 1, metric: 'wizardRuns' },
]);

export function createChallengeTracker(initialCompleted = []) {
  const completed = new Set(initialCompleted);
  const newlyCompletedThisMatch = [];

  /**
   * Evaluate live match metrics against all 16 challenges.
   * Returns any newly completed challenges in this tick so the rules engine can award points & callouts.
   */
  function evaluate(metrics) {
    const unlocked = [];
    for (const c of TABLE_CHALLENGES) {
      if (completed.has(c.id)) continue;
      const value = metrics[c.metric] ?? 0;
      if (value >= c.goal) {
        completed.add(c.id);
        const award = { ...c, points: SCORE_VALUES.challengeReward };
        newlyCompletedThisMatch.push(award);
        unlocked.push(award);
      }
    }
    return unlocked;
  }

  function resetMatchHistory() {
    newlyCompletedThisMatch.length = 0;
  }

  function resetAll() {
    completed.clear();
    newlyCompletedThisMatch.length = 0;
  }

  function snapshot(metrics = {}) {
    return {
      completedCount: completed.size,
      totalCount: TABLE_CHALLENGES.length,
      newlyCompletedThisMatch: [...newlyCompletedThisMatch],
      completedIds: [...completed],
      items: TABLE_CHALLENGES.map((c) => {
        const current = metrics[c.metric] ?? 0;
        const done = completed.has(c.id);
        return {
          id: c.id,
          title: c.title,
          tier: c.tier,
          desc: c.desc,
          goal: c.goal,
          current: done ? c.goal : Math.min(c.goal, current),
          completed: done,
        };
      }),
    };
  }

  return {
    evaluate,
    resetMatchHistory,
    resetAll,
    snapshot,
  };
}
