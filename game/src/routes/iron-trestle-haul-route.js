// Route 05 — IRON TRESTLE HAUL (2,490 m): heavy mountain ore freight climb requiring 3x+ Boiler
// Steam pressure to advance every haul leg (Timber Trestle -> Stone Viaduct -> Roundhouse).
// Teaches steam pressure discipline: burning steam on the Brass Bridge risks dropping below 3x!
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export const IRON_TRESTLE_STATIONS = Object.freeze([
  Object.freeze({
    code: 'IRN-0',
    name: 'SMELTER SIDING',
    altitudeM: 2140,
    gradePct: 5.5,
    kmMark: 0.0,
    dispatchNote: 'Stoke Boiler Steam to at least 3× before tackling the heavy iron trestle climb.',
  }),
  Object.freeze({
    code: 'IRN-1',
    name: 'HIGH IRON TRESTLE',
    altitudeM: 2265,
    gradePct: 7.2,
    kmMark: 4.1,
    dispatchNote: 'Hold 3×+ Steam and haul the ore cars over the Timber Trestle.',
  }),
  Object.freeze({
    code: 'IRN-2',
    name: 'GLACIER VIADUCT ARCH',
    altitudeM: 2390,
    gradePct: 7.6,
    kmMark: 8.3,
    dispatchNote: 'Keep the boiler roaring above 3× as you cross the elevated Stone Viaduct.',
  }),
  Object.freeze({
    code: 'IRN-3',
    name: 'SUMMIT ROUNDHOUSE YARD',
    altitudeM: 2490,
    gradePct: 4.9,
    kmMark: 12.0,
    dispatchNote: 'Deliver the ore consist cleanly into the center Roundhouse scoop at 3×+ Steam.',
  }),
]);

export const IRON_TRESTLE_STAGE_RULES = Object.freeze([
  Object.freeze({
    stage: 1,
    kind: 'shot',
    target: 'trestle',
    label: 'TRESTLE AT 3×+ STEAM',
    stationCode: 'IRN-1',
    requiredSteam: 3,
    flipperAdvice: 'Hit any lit shot or drop targets first if Steam is below 3×, then climb Timber Trestle.',
    timeExtensionSec: 6,
    headlampColor: 'orange',
  }),
  Object.freeze({
    stage: 2,
    kind: 'shot',
    target: 'viaduct',
    label: 'VIADUCT AT 3×+ STEAM',
    stationCode: 'IRN-2',
    requiredSteam: 3,
    flipperAdvice: 'Avoid unnecessary Bridge Burns while at 3×–4×; climb Stone Viaduct before steam vents.',
    timeExtensionSec: 6,
    headlampColor: 'orange',
  }),
  Object.freeze({
    stage: 3,
    kind: 'shot',
    target: 'roundhouse',
    label: 'ROUNDHOUSE AT 3×+ STEAM',
    stationCode: 'IRN-3',
    requiredSteam: 3,
    flipperAdvice: 'Cradle on either flipper and fire dead-center between the S-T-E-A-M caps into the scoop.',
    timeExtensionSec: 0,
    headlampColor: 'gold',
  }),
]);

export const IRON_TRESTLE_HAUL_ROUTE = Object.freeze({
  id: 'iron-trestle-haul',
  index: 4,
  name: 'IRON TRESTLE HAUL',
  elevation: '2,490 m',
  altitudeM: 2490,
  climbGainM: 350,
  peakGradePct: 7.6,
  routeLengthKm: 12.0,
  telegraphCode: 'IRN-05',
  difficulty: 'Pro',
  parTimeSec: 26,
  brief: 'Keep Boiler Steam at 3× or higher while landing 3 ramp/orbit hauls.',
  narrative: 'Sixty tons of alpine iron ore strain every rivet on the 7.6% grade. Below 3× Boiler Steam the wheels slip on frost — keep pressure stoked across Trestle, Viaduct, and Roundhouse.',
  durationSec: 50,
  minSteam: 3,
  completionBonus: 160_000,
  steamReward: 1.5,
  stations: IRON_TRESTLE_STATIONS,
  stageRules: IRON_TRESTLE_STAGE_RULES,
  steps: Object.freeze(IRON_TRESTLE_STAGE_RULES.map((s) => Object.freeze({ kind: s.kind, target: s.target, label: s.label }))),
});

/** Diagnose boiler pressure adequacy and climb profile for Iron Trestle Haul. */
export function getIronTrestleHaulProfile(stepIndex, timeLeftSec, steamMultiplier = 1) {
  const idx = Math.max(0, Math.min(IRON_TRESTLE_STATIONS.length - 1, stepIndex));
  const station = IRON_TRESTLE_STATIONS[idx];
  const nextStation = IRON_TRESTLE_STATIONS[Math.min(IRON_TRESTLE_STATIONS.length - 1, idx + 1)];
  const timeRatio = Math.max(0, Math.min(1, timeLeftSec / IRON_TRESTLE_HAUL_ROUTE.durationSec));
  const steamReady = steamMultiplier >= IRON_TRESTLE_HAUL_ROUTE.minSteam;
  const pressureDeficit = Math.max(0, IRON_TRESTLE_HAUL_ROUTE.minSteam - steamMultiplier);
  return {
    routeId: IRON_TRESTLE_HAUL_ROUTE.id,
    currentStation: station.name,
    nextStation: nextStation.name,
    altitudeM: station.altitudeM,
    targetAltitudeM: IRON_TRESTLE_HAUL_ROUTE.altitudeM,
    gradePct: nextStation.gradePct,
    steamReady,
    pressureDeficit,
    urgency: !steamReady ? 'boiler-low' : timeRatio < 0.25 ? 'critical' : timeRatio < 0.5 ? 'hurry' : 'steady',
    dispatchNote: steamReady
      ? nextStation.dispatchNote
      : `Boiler under pressure (${steamMultiplier}×/${IRON_TRESTLE_HAUL_ROUTE.minSteam}×) — hit lit shots to build steam!`,
  };
}

/** Deterministic stage & completion payout breakdown for Iron Trestle Haul. */
export function evaluateIronTrestleHaulPayout(stepIndex, { timeLeftSec = 0, steamMultiplier = 3 } = {}) {
  const rule = IRON_TRESTLE_STAGE_RULES[stepIndex] ?? null;
  if (!rule) return null;
  if (steamMultiplier < IRON_TRESTLE_HAUL_ROUTE.minSteam) {
    return { blockedBySteam: true, requiredSteam: IRON_TRESTLE_HAUL_ROUTE.minSteam, totalPoints: 0 };
  }
  const isFinal = stepIndex === IRON_TRESTLE_STAGE_RULES.length - 1;
  const stepPoints = scaleBySteam(SCORE_VALUES.routeStepHit, steamMultiplier);
  const timeBonus = isFinal ? Math.round(Math.max(0, timeLeftSec)) * SCORE_VALUES.routeTimeBonusPerSec : 0;
  const completionPoints = isFinal ? scaleBySteam(IRON_TRESTLE_HAUL_ROUTE.completionBonus, steamMultiplier) : 0;
  return {
    blockedBySteam: false,
    stage: rule.stage,
    stationCode: rule.stationCode,
    isFinal,
    stepPoints,
    timeBonus,
    completionPoints,
    totalPoints: stepPoints + completionPoints + timeBonus,
    timeExtensionSec: rule.timeExtensionSec,
    steamReward: isFinal ? IRON_TRESTLE_HAUL_ROUTE.steamReward : 0.3,
    madePar: isFinal && (IRON_TRESTLE_HAUL_ROUTE.durationSec - timeLeftSec) <= IRON_TRESTLE_HAUL_ROUTE.parTimeSec,
  };
}
