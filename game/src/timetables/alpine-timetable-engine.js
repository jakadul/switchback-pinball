// Master Alpine Timetable Engine managing all 72 playable Alpine Route Legs (12 railway lines ×
// 6 stations) and triggering all 72 Station Awards live during play. Advances leg-by-leg on
// real playfield shots, ramps, saucers, banks, standups, spinners, bumpers, and top lanes,
// tracks vertical elevation climbed (1,120 m → 4,480 m), and publishes progress to `snapshot.timetables`.
import { scaleBySteam } from '../rules/scoring-values.js';
import { TIMBERLINE_LINE_META, TIMBERLINE_TIMETABLE_LEGS } from './timberline-timetable-legs.js';
import { GORGE_VIADUCT_LINE_META, GORGE_VIADUCT_TIMETABLE_LEGS } from './gorge-viaduct-timetable-legs.js';
import { SNOWSHED_SPRINT_LINE_META, SNOWSHED_SPRINT_TIMETABLE_LEGS } from './snowshed-sprint-timetable-legs.js';
import { SWITCHYARD_LINE_META, SWITCHYARD_TIMETABLE_LEGS } from './switchyard-timetable-legs.js';
import { IRON_TRESTLE_LINE_META, IRON_TRESTLE_TIMETABLE_LEGS } from './iron-trestle-timetable-legs.js';
import { SUMMIT_MAIL_LINE_META, SUMMIT_MAIL_TIMETABLE_LEGS } from './summit-mail-timetable-legs.js';
import { GLACIER_COGWHEEL_LINE_META, GLACIER_COGWHEEL_TIMETABLE_LEGS } from './glacier-cogwheel-timetable-legs.js';
import { CHAMOIS_SWITCHYARD_LINE_META, CHAMOIS_SWITCHYARD_TIMETABLE_LEGS } from './chamois-switchyard-timetable-legs.js';
import { EDELWEISS_VIADUCT_LINE_META, EDELWEISS_VIADUCT_TIMETABLE_LEGS } from './edelweiss-viaduct-timetable-legs.js';
import { AVALANCHE_SNOWPLOW_LINE_META, AVALANCHE_SNOWPLOW_TIMETABLE_LEGS } from './avalanche-snowplow-timetable-legs.js';
import { MIDNIGHT_MAIL_LINE_META, MIDNIGHT_MAIL_TIMETABLE_LEGS } from './midnight-mail-coach-timetable-legs.js';
import { TRANS_ALPINE_EXPRESS_LINE_META, TRANS_ALPINE_EXPRESS_TIMETABLE_LEGS } from './trans-alpine-express-timetable-legs.js';
import { STATION_AWARDS, applyStationAward } from './station-awards-catalog.js';

export const ALPINE_TIMETABLE_LINES = Object.freeze([
  Object.freeze({ ...TIMBERLINE_LINE_META, legs: TIMBERLINE_TIMETABLE_LEGS }),
  Object.freeze({ ...GORGE_VIADUCT_LINE_META, legs: GORGE_VIADUCT_TIMETABLE_LEGS }),
  Object.freeze({ ...SNOWSHED_SPRINT_LINE_META, legs: SNOWSHED_SPRINT_TIMETABLE_LEGS }),
  Object.freeze({ ...SWITCHYARD_LINE_META, legs: SWITCHYARD_TIMETABLE_LEGS }),
  Object.freeze({ ...IRON_TRESTLE_LINE_META, legs: IRON_TRESTLE_TIMETABLE_LEGS }),
  Object.freeze({ ...SUMMIT_MAIL_LINE_META, legs: SUMMIT_MAIL_TIMETABLE_LEGS }),
  Object.freeze({ ...GLACIER_COGWHEEL_LINE_META, legs: GLACIER_COGWHEEL_TIMETABLE_LEGS }),
  Object.freeze({ ...CHAMOIS_SWITCHYARD_LINE_META, legs: CHAMOIS_SWITCHYARD_TIMETABLE_LEGS }),
  Object.freeze({ ...EDELWEISS_VIADUCT_LINE_META, legs: EDELWEISS_VIADUCT_TIMETABLE_LEGS }),
  Object.freeze({ ...AVALANCHE_SNOWPLOW_LINE_META, legs: AVALANCHE_SNOWPLOW_TIMETABLE_LEGS }),
  Object.freeze({ ...MIDNIGHT_MAIL_LINE_META, legs: MIDNIGHT_MAIL_TIMETABLE_LEGS }),
  Object.freeze({ ...TRANS_ALPINE_EXPRESS_LINE_META, legs: TRANS_ALPINE_EXPRESS_TIMETABLE_LEGS }),
]);

/** Flat catalog of all 72 playable Alpine Route Legs (12 lines × 6 stations). */
export const ALPINE_TIMETABLE_LEGS = Object.freeze([
  ...TIMBERLINE_TIMETABLE_LEGS,
  ...GORGE_VIADUCT_TIMETABLE_LEGS,
  ...SNOWSHED_SPRINT_TIMETABLE_LEGS,
  ...SWITCHYARD_TIMETABLE_LEGS,
  ...IRON_TRESTLE_TIMETABLE_LEGS,
  ...SUMMIT_MAIL_TIMETABLE_LEGS,
  ...GLACIER_COGWHEEL_TIMETABLE_LEGS,
  ...CHAMOIS_SWITCHYARD_TIMETABLE_LEGS,
  ...EDELWEISS_VIADUCT_TIMETABLE_LEGS,
  ...AVALANCHE_SNOWPLOW_TIMETABLE_LEGS,
  ...MIDNIGHT_MAIL_TIMETABLE_LEGS,
  ...TRANS_ALPINE_EXPRESS_TIMETABLE_LEGS,
]);

function legMatchesEvent(leg, event) {
  if (!leg || !event) return false;
  if (leg.targetKind === 'shot') return event.kind === 'shot' && event.target === leg.targetId;
  if (leg.targetKind === 'saucer') return event.kind === 'saucer' && event.target === leg.targetId;
  if (leg.targetKind === 'standup') return event.kind === 'standup' && (leg.targetId === 'alpine' || event.target === leg.targetId || event.target === 'alpine');
  if (leg.targetKind === 'bank') return event.kind === 'bank' && event.target === leg.targetId;
  if (leg.targetKind === 'spinner') return event.kind === 'spinner' && event.target === leg.targetId;
  if (leg.targetKind === 'top-lane-set') return event.kind === 'top-lane-set';
  if (leg.targetKind === 'bumper') {
    if (event.kind !== 'bumper') return false;
    if (leg.targetId === 'signal-dome') return event.tier === 'signal';
    return true;
  }
  return false;
}

/**
 * Create the live 36-leg Alpine Timetable & Station Awards engine.
 */
export function createAlpineTimetableEngine() {
  const completedLegIds = new Set();
  const claimedAwardIds = new Set();
  const completedLineIds = new Set();
  const recentAwards = [];

  const state = {
    activeLegIndex: 0,
    legTimeLeft: ALPINE_TIMETABLE_LEGS[0].timeLimitSec,
    legExpirations: 0,
    currentElevationM: ALPINE_TIMETABLE_LINES[0].startElevationM,
    peakElevationM: ALPINE_TIMETABLE_LINES[0].startElevationM,
    legsCompletedThisBall: 0,
    totalTimetablePoints: 0,
  };

  function currentLeg() {
    if (state.activeLegIndex >= ALPINE_TIMETABLE_LEGS.length) return null;
    return ALPINE_TIMETABLE_LEGS[state.activeLegIndex];
  }

  /**
   * Process a gameplay event against the active leg (and allow opportunistic completion of
   * matching uncompleted legs on the active line so fast play always feels rewarding).
   */
  function onEvent(event, { steamMultiplier = 1 } = {}) {
    const leg = currentLeg();
    if (!leg) return null;
    if (!legMatchesEvent(leg, event)) return null;

    completedLegIds.add(leg.id);
    state.legsCompletedThisBall += 1;
    state.currentElevationM = leg.elevationM;
    if (leg.elevationM > state.peakElevationM) state.peakElevationM = leg.elevationM;

    const timeBonus = Math.round(Math.max(0, state.legTimeLeft)) * 600;
    const legPoints = scaleBySteam(leg.baseReward, steamMultiplier) + timeBonus;
    const awardOutcome = applyStationAward(leg.awardId, { steamMultiplier });
    if (awardOutcome) {
      claimedAwardIds.add(awardOutcome.award.id);
      recentAwards.unshift({
        legId: leg.id,
        stationName: leg.stationName,
        awardId: awardOutcome.award.id,
        awardName: awardOutcome.award.name,
        perk: awardOutcome.award.perk,
        points: awardOutcome.points,
      });
      if (recentAwards.length > 6) recentAwards.pop();
    }

    const line = ALPINE_TIMETABLE_LINES.find((l) => l.lineId === leg.lineId);
    const lineCompleted = Boolean(line && line.legs.every((item) => completedLegIds.has(item.id)));
    if (lineCompleted) completedLineIds.add(leg.lineId);

    const totalPoints = legPoints + (awardOutcome?.points ?? 0);
    state.totalTimetablePoints += totalPoints;

    // Advance pointer to next uncompleted leg in the 36-leg manifest
    state.activeLegIndex += 1;
    while (
      state.activeLegIndex < ALPINE_TIMETABLE_LEGS.length &&
      completedLegIds.has(ALPINE_TIMETABLE_LEGS[state.activeLegIndex].id)
    ) {
      state.activeLegIndex += 1;
    }
    const nextLeg = currentLeg();
    state.legTimeLeft = nextLeg ? nextLeg.timeLimitSec : 0;

    return {
      completed: true,
      leg,
      nextLeg,
      lineCompleted,
      lineId: leg.lineId,
      points: totalPoints,
      legPoints,
      timeBonus,
      steamReward: leg.steamReward + (awardOutcome?.steamGain ?? 0),
      awardOutcome,
      completedCount: completedLegIds.size,
      totalLegs: ALPINE_TIMETABLE_LEGS.length,
    };
  }

  function update(dt, { activePlay = true } = {}) {
    const leg = currentLeg();
    if (!activePlay || !leg) return { expired: false };
    state.legTimeLeft = Math.max(0, state.legTimeLeft - dt);
    if (state.legTimeLeft === 0) {
      state.legExpirations += 1;
      // Reset the leg timer gracefully so the timetable stays continuously playable
      state.legTimeLeft = leg.timeLimitSec;
      return { expired: true, leg };
    }
    return { expired: false };
  }

  function resetForNewBall() {
    state.legsCompletedThisBall = 0;
    const leg = currentLeg();
    if (leg) state.legTimeLeft = leg.timeLimitSec;
  }

  function resetAll() {
    completedLegIds.clear();
    claimedAwardIds.clear();
    completedLineIds.clear();
    recentAwards.length = 0;
    state.activeLegIndex = 0;
    state.legTimeLeft = ALPINE_TIMETABLE_LEGS[0].timeLimitSec;
    state.legExpirations = 0;
    state.currentElevationM = ALPINE_TIMETABLE_LINES[0].startElevationM;
    state.peakElevationM = ALPINE_TIMETABLE_LINES[0].startElevationM;
    state.legsCompletedThisBall = 0;
    state.totalTimetablePoints = 0;
  }

  function snapshot() {
    const leg = currentLeg();
    return {
      totalLegs: ALPINE_TIMETABLE_LEGS.length,
      totalLines: ALPINE_TIMETABLE_LINES.length,
      totalAwardsCatalog: STATION_AWARDS.length,
      completedLegs: completedLegIds.size,
      completedLegsThisBall: state.legsCompletedThisBall,
      completedLines: completedLineIds.size,
      awardsClaimed: claimedAwardIds.size,
      currentElevationM: state.currentElevationM,
      peakElevationM: state.peakElevationM,
      totalTimetablePoints: state.totalTimetablePoints,
      activeLeg: leg
        ? {
            id: leg.id,
            code: leg.code,
            lineId: leg.lineId,
            legNumber: leg.legNumber,
            stationName: leg.stationName,
            elevationM: leg.elevationM,
            targetKind: leg.targetKind,
            targetId: leg.targetId,
            timeLeft: Number(state.legTimeLeft.toFixed(1)),
            timeLimitSec: leg.timeLimitSec,
            brief: leg.brief,
          }
        : null,
      lines: ALPINE_TIMETABLE_LINES.map((line) => ({
        lineId: line.lineId,
        lineName: line.lineName,
        completedLegs: line.legs.filter((item) => completedLegIds.has(item.id)).length,
        totalLegs: line.legs.length,
        completed: completedLineIds.has(line.lineId),
        summitElevationM: line.summitElevationM,
      })),
      recentAwards: recentAwards.slice(0, 5),
    };
  }

  return {
    onEvent,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
