// Route 02 — GORGE VIADUCT (1,680 m): high-altitude stone arch crossing on the upper eastern cliff.
// Mirrors the Timberline rhythm onto the left flipper, teaching clean Stone Viaduct climbs and
// fast Gorge Orbit loops with elevation telemetry, stage rules, and time-bonus evaluation.
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export const GORGE_VIADUCT_STATIONS = Object.freeze([
  Object.freeze({
    code: 'GRG-0',
    name: 'EAST CANYON SIDING',
    altitudeM: 1360,
    gradePct: 2.8,
    kmMark: 0.0,
    dispatchNote: 'Hold left flipper to settle the ball before launching onto the Stone Viaduct.',
  }),
  Object.freeze({
    code: 'GRG-1',
    name: 'GRANITE ARCH SPAN',
    altitudeM: 1490,
    gradePct: 5.4,
    kmMark: 3.1,
    dispatchNote: 'Drive across the elevated 11 cm Stone Viaduct crossing over the Timber Trestle.',
  }),
  Object.freeze({
    code: 'GRG-2',
    name: 'VIADUCT KEYSTONE PIER',
    altitudeM: 1595,
    gradePct: 5.8,
    kmMark: 6.2,
    dispatchNote: 'Collect the left-inlane wireform return and climb the Stone Viaduct a second time.',
  }),
  Object.freeze({
    code: 'GRG-3',
    name: 'GORGE OVERLOOK LOOP',
    altitudeM: 1680,
    gradePct: 3.9,
    kmMark: 9.0,
    dispatchNote: 'Late left-flipper rip up the right Gorge Orbit to stamp the manifest.',
  }),
]);

export const GORGE_VIADUCT_STAGE_RULES = Object.freeze([
  Object.freeze({
    stage: 1,
    kind: 'shot',
    target: 'viaduct',
    label: 'STONE VIADUCT',
    stationCode: 'GRG-1',
    flipperAdvice: 'Mid-bat strike off the left flipper sends the steel ball cleanly up the higher arch.',
    timeExtensionSec: 6,
    hurryFloorRatio: 0.35,
    minEntrySpeedCmS: 235,
    headlampColor: 'emerald',
  }),
  Object.freeze({
    stage: 2,
    kind: 'shot',
    target: 'viaduct',
    label: 'STONE VIADUCT',
    stationCode: 'GRG-2',
    flipperAdvice: 'Use the predictable left-inlane feed off the Viaduct wireform to double-tap the span.',
    timeExtensionSec: 6,
    hurryFloorRatio: 0.4,
    minEntrySpeedCmS: 240,
    headlampColor: 'emerald',
  }),
  Object.freeze({
    stage: 3,
    kind: 'shot',
    target: 'gorge',
    label: 'GORGE ORBIT',
    stationCode: 'GRG-3',
    flipperAdvice: 'Hold a fraction longer on the left flipper to thread the far-right Gorge Orbit.',
    timeExtensionSec: 0,
    hurryFloorRatio: 0.5,
    minEntrySpeedCmS: 215,
    headlampColor: 'amber',
  }),
]);

export const GORGE_VIADUCT_ROUTE = Object.freeze({
  id: 'gorge-viaduct',
  index: 1,
  name: 'GORGE VIADUCT',
  elevation: '1,680 m',
  altitudeM: 1680,
  climbGainM: 320,
  peakGradePct: 5.8,
  routeLengthKm: 9.0,
  telegraphCode: 'GRG-02',
  difficulty: 'Starter',
  parTimeSec: 19,
  brief: 'Cross the Stone Viaduct twice, then clear the Gorge Orbit.',
  narrative: 'Twin masonry arches leap 110 metres above the glacial torrent. The Stone Viaduct rides 3.6 cm above the Timber Trestle, demanding crisp climb momentum before sweeping the Gorge Orbit.',
  durationSec: 42,
  minSteam: 1,
  completionBonus: 100_000,
  steamReward: 1.0,
  stations: GORGE_VIADUCT_STATIONS,
  stageRules: GORGE_VIADUCT_STAGE_RULES,
  steps: Object.freeze(GORGE_VIADUCT_STAGE_RULES.map((s) => Object.freeze({ kind: s.kind, target: s.target, label: s.label }))),
});

/** Compute live gorge altitude, wind exposure, and station guidance for Gorge Viaduct. */
export function getGorgeViaductProfile(stepIndex, timeLeftSec) {
  const idx = Math.max(0, Math.min(GORGE_VIADUCT_STATIONS.length - 1, stepIndex));
  const station = GORGE_VIADUCT_STATIONS[idx];
  const nextStation = GORGE_VIADUCT_STATIONS[Math.min(GORGE_VIADUCT_STATIONS.length - 1, idx + 1)];
  const timeRatio = Math.max(0, Math.min(1, timeLeftSec / GORGE_VIADUCT_ROUTE.durationSec));
  return {
    routeId: GORGE_VIADUCT_ROUTE.id,
    currentStation: station.name,
    nextStation: nextStation.name,
    altitudeM: station.altitudeM,
    targetAltitudeM: GORGE_VIADUCT_ROUTE.altitudeM,
    gradePct: nextStation.gradePct,
    crosswindKph: idx >= 1 ? 38 : 22,
    urgency: timeRatio < 0.25 ? 'critical' : timeRatio < 0.5 ? 'hurry' : 'steady',
    dispatchNote: nextStation.dispatchNote,
  };
}

/** Deterministic stage & completion payout breakdown for Gorge Viaduct. */
export function evaluateGorgeViaductPayout(stepIndex, { timeLeftSec = 0, steamMultiplier = 1 } = {}) {
  const rule = GORGE_VIADUCT_STAGE_RULES[stepIndex] ?? null;
  if (!rule) return null;
  const isFinal = stepIndex === GORGE_VIADUCT_STAGE_RULES.length - 1;
  const stepPoints = scaleBySteam(SCORE_VALUES.routeStepHit, steamMultiplier);
  const timeBonus = isFinal ? Math.round(Math.max(0, timeLeftSec)) * SCORE_VALUES.routeTimeBonusPerSec : 0;
  const completionPoints = isFinal ? scaleBySteam(GORGE_VIADUCT_ROUTE.completionBonus, steamMultiplier) : 0;
  return {
    stage: rule.stage,
    stationCode: rule.stationCode,
    isFinal,
    stepPoints,
    timeBonus,
    completionPoints,
    totalPoints: stepPoints + completionPoints + timeBonus,
    timeExtensionSec: rule.timeExtensionSec,
    steamReward: isFinal ? GORGE_VIADUCT_ROUTE.steamReward : 0.3,
    madePar: isFinal && (GORGE_VIADUCT_ROUTE.durationSec - timeLeftSec) <= GORGE_VIADUCT_ROUTE.parTimeSec,
  };
}
