// Switchback Streak Recorder: tracks consecutive headlamp-guided Switchback hits, full 5-shot
// turntable laps, lap split times, per-pattern best streaks, turntable rotation counts, and live
// Boiler Steam dwell-time distribution across multipliers 1× through 6×.

const PATTERN_KEYS = Object.freeze(['standard', 'expressWeave', 'canyonClimb']);

export function createSwitchbackStreakRecorder() {
  const steamDwellSec = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const bestByPattern = { standard: 0, expressWeave: 0, canyonClimb: 0 };
  const lapSplitsSec = [];
  const streakHistory = [];
  const state = {
    currentStreak: 0,
    bestStreak: 0,
    totalTurntableTurns: 0,
    lapsCompleted: 0,
    lastLapTimeSec: 0,
    peakSteamReached: 1,
    highSteamPlaySec: 0, // time spent at >= 4x Steam
    totalTrackedSec: 0,
    steamBurnsCount: 0,
    activePattern: 'standard',
    lastLitTimeSec: -10,
    fastestConsecutiveSec: Infinity,
  };

  function recordTurntableTurn() {
    state.totalTurntableTurns += 1;
  }

  function recordLitShot({ streak = 1, completedLap = false, elapsedSec = 0, pattern = null } = {}) {
    if (pattern && PATTERN_KEYS.includes(pattern)) state.activePattern = pattern;
    if (state.currentStreak > 0 && elapsedSec > state.lastLitTimeSec) {
      const interval = elapsedSec - state.lastLitTimeSec;
      if (interval > 0.05 && interval < state.fastestConsecutiveSec) {
        state.fastestConsecutiveSec = interval;
      }
    }
    state.lastLitTimeSec = elapsedSec;
    state.currentStreak = streak;
    if (streak > state.bestStreak) state.bestStreak = streak;
    if (streak > (bestByPattern[state.activePattern] ?? 0)) {
      bestByPattern[state.activePattern] = streak;
    }
    if (completedLap) {
      state.lapsCompleted += 1;
      const split = Math.max(0.1, elapsedSec - state.lastLapTimeSec);
      lapSplitsSec.push(Number(split.toFixed(2)));
      if (lapSplitsSec.length > 16) lapSplitsSec.shift();
      state.lastLapTimeSec = elapsedSec;
    }
  }

  function recordStreakBroken() {
    if (state.currentStreak >= 2) {
      streakHistory.push(state.currentStreak);
      if (streakHistory.length > 16) streakHistory.shift();
    }
    state.currentStreak = 0;
  }

  function recordSteamBurn() {
    state.steamBurnsCount += 1;
  }

  function update(dt, { activePlay = false, steamMultiplier = 1 } = {}) {
    if (!activePlay) return;
    const mult = Math.max(1, Math.min(6, Math.floor(steamMultiplier)));
    steamDwellSec[mult] += dt;
    state.totalTrackedSec += dt;
    if (mult > state.peakSteamReached) state.peakSteamReached = mult;
    if (mult >= 4) state.highSteamPlaySec += dt;
  }

  function reset() {
    for (let m = 1; m <= 6; m += 1) steamDwellSec[m] = 0;
    for (const k of PATTERN_KEYS) bestByPattern[k] = 0;
    lapSplitsSec.length = 0;
    streakHistory.length = 0;
    state.currentStreak = 0;
    state.bestStreak = 0;
    state.totalTurntableTurns = 0;
    state.lapsCompleted = 0;
    state.lastLapTimeSec = 0;
    state.peakSteamReached = 1;
    state.highSteamPlaySec = 0;
    state.totalTrackedSec = 0;
    state.steamBurnsCount = 0;
    state.activePattern = 'standard';
    state.lastLitTimeSec = -10;
    state.fastestConsecutiveSec = Infinity;
  }

  function snapshot() {
    const dwellPct = {};
    const denom = Math.max(0.001, state.totalTrackedSec);
    let weightedSteam = 0;
    for (let m = 1; m <= 6; m += 1) {
      dwellPct[`x${m}`] = state.totalTrackedSec > 0 ? Math.round((steamDwellSec[m] / denom) * 100) : 0;
      weightedSteam += m * steamDwellSec[m];
    }
    const averageSteam = state.totalTrackedSec > 0 ? Number((weightedSteam / denom).toFixed(2)) : 1;
    const fastestLapSec = lapSplitsSec.length ? Math.min(...lapSplitsSec) : null;
    const highSteamSharePct = state.totalTrackedSec > 0
      ? Math.round((state.highSteamPlaySec / denom) * 100)
      : 0;

    return {
      currentStreak: state.currentStreak,
      bestStreak: state.bestStreak,
      bestByPattern: { ...bestByPattern },
      totalTurntableTurns: state.totalTurntableTurns,
      lapsCompleted: state.lapsCompleted,
      fastestLapSec,
      fastestConsecutiveSec: Number.isFinite(state.fastestConsecutiveSec) ? Number(state.fastestConsecutiveSec.toFixed(2)) : null,
      lapSplitsSec: [...lapSplitsSec],
      recentStreaks: [...streakHistory],
      peakSteamReached: state.peakSteamReached,
      averageSteam,
      highSteamSharePct,
      steamBurnsCount: state.steamBurnsCount,
      steamDwellPct: dwellPct,
    };
  }

  return {
    recordTurntableTurn,
    recordLitShot,
    recordStreakBroken,
    recordSteamBurn,
    update,
    reset,
    snapshot,
  };
}
