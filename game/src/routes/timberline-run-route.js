// Route 01 — TIMBERLINE RUN (1,420 m): opening alpine freight climb through pine trestles and
// into the west granite tunnel portal. Defines station narrative, elevation/grade waypoints,
// per-stage shot rules, hurry-up time curves, headlamp hints, and steam-scaled payout calculation.
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export const TIMBERLINE_STATIONS = Object.freeze([
  Object.freeze({
    code: 'TMB-0',
    name: 'PINEHAVEN DEPOT',
    altitudeM: 1120,
    gradePct: 2.1,
    kmMark: 0.0,
    dispatchNote: 'Depart Pinehaven Depot with boiler warm; clear lower timber switches.',
  }),
  Object.freeze({
    code: 'TMB-1',
    name: 'LOWER TIMBER TRESTLE',
    altitudeM: 1245,
    gradePct: 4.4,
    kmMark: 2.8,
    dispatchNote: 'First climb across the larch timber span from the right flipper forehand.',
  }),
  Object.freeze({
    code: 'TMB-2',
    name: 'CEDAR CREST SPUR',
    altitudeM: 1355,
    gradePct: 5.1,
    kmMark: 5.4,
    dispatchNote: 'Catch the right-inlane wireform return and repeat the Timber Trestle climb.',
  }),
  Object.freeze({
    code: 'TMB-3',
    name: 'WEST TUNNEL PORTAL',
    altitudeM: 1420,
    gradePct: 3.2,
    kmMark: 7.9,
    dispatchNote: 'Whip full-speed through the far-left Tunnel Orbit to seal the route stamp.',
  }),
]);

export const TIMBERLINE_STAGE_RULES = Object.freeze([
  Object.freeze({
    stage: 1,
    kind: 'shot',
    target: 'trestle',
    label: 'TIMBER TRESTLE',
    stationCode: 'TMB-1',
    flipperAdvice: 'Trap on right flipper, snap slightly early to enter the 4.2 cm Trestle mouth.',
    timeExtensionSec: 6,
    hurryFloorRatio: 0.35,
    minEntrySpeedCmS: 215,
    headlampColor: 'emerald',
  }),
  Object.freeze({
    stage: 2,
    kind: 'shot',
    target: 'trestle',
    label: 'TIMBER TRESTLE',
    stationCode: 'TMB-2',
    flipperAdvice: 'Let the Trestle return settle in the right inlane, then repeat the forehand rhythm.',
    timeExtensionSec: 6,
    hurryFloorRatio: 0.4,
    minEntrySpeedCmS: 220,
    headlampColor: 'emerald',
  }),
  Object.freeze({
    stage: 3,
    kind: 'shot',
    target: 'tunnel',
    label: 'TUNNEL ORBIT',
    stationCode: 'TMB-3',
    flipperAdvice: 'Late right-flipper drive up the far-left granite chute past the Signal Spinner.',
    timeExtensionSec: 0,
    hurryFloorRatio: 0.5,
    minEntrySpeedCmS: 205,
    headlampColor: 'amber',
  }),
]);

export const TIMBERLINE_RUN_ROUTE = Object.freeze({
  id: 'timberline-run',
  index: 0,
  name: 'TIMBERLINE RUN',
  elevation: '1,420 m',
  altitudeM: 1420,
  climbGainM: 300,
  peakGradePct: 5.1,
  routeLengthKm: 7.9,
  telegraphCode: 'TMB-01',
  difficulty: 'Starter',
  parTimeSec: 18,
  brief: 'Climb the Timber Trestle twice, then whip through Tunnel Orbit.',
  narrative: 'The dawn logging consist leaves Pinehaven Depot beneath towering alpine larches. Two clean climbs over the Timber Trestle build headwater steam before punching into the West Tunnel Portal.',
  durationSec: 42,
  minSteam: 1,
  completionBonus: 90_000,
  steamReward: 1.0,
  stations: TIMBERLINE_STATIONS,
  stageRules: TIMBERLINE_STAGE_RULES,
  steps: Object.freeze(TIMBERLINE_STAGE_RULES.map((s) => Object.freeze({ kind: s.kind, target: s.target, label: s.label }))),
});

/** Compute live elevation & remaining climb along Timberline Run from current stage index. */
export function getTimberlineProgressProfile(stepIndex, timeLeftSec) {
  const idx = Math.max(0, Math.min(TIMBERLINE_STATIONS.length - 1, stepIndex));
  const station = TIMBERLINE_STATIONS[idx];
  const nextStation = TIMBERLINE_STATIONS[Math.min(TIMBERLINE_STATIONS.length - 1, idx + 1)];
  const timeRatio = Math.max(0, Math.min(1, timeLeftSec / TIMBERLINE_RUN_ROUTE.durationSec));
  return {
    routeId: TIMBERLINE_RUN_ROUTE.id,
    currentStation: station.name,
    nextStation: nextStation.name,
    altitudeM: station.altitudeM,
    targetAltitudeM: TIMBERLINE_RUN_ROUTE.altitudeM,
    gradePct: nextStation.gradePct,
    urgency: timeRatio < 0.25 ? 'critical' : timeRatio < 0.5 ? 'hurry' : 'steady',
    dispatchNote: nextStation.dispatchNote,
  };
}

/** Deterministic stage & completion payout breakdown for Timberline Run. */
export function evaluateTimberlinePayout(stepIndex, { timeLeftSec = 0, steamMultiplier = 1 } = {}) {
  const rule = TIMBERLINE_STAGE_RULES[stepIndex] ?? null;
  if (!rule) return null;
  const isFinal = stepIndex === TIMBERLINE_STAGE_RULES.length - 1;
  const stepPoints = scaleBySteam(SCORE_VALUES.routeStepHit, steamMultiplier);
  const timeBonus = isFinal ? Math.round(Math.max(0, timeLeftSec)) * SCORE_VALUES.routeTimeBonusPerSec : 0;
  const completionPoints = isFinal ? scaleBySteam(TIMBERLINE_RUN_ROUTE.completionBonus, steamMultiplier) : 0;
  return {
    stage: rule.stage,
    stationCode: rule.stationCode,
    isFinal,
    stepPoints,
    timeBonus,
    completionPoints,
    totalPoints: stepPoints + completionPoints + timeBonus,
    timeExtensionSec: rule.timeExtensionSec,
    steamReward: isFinal ? TIMBERLINE_RUN_ROUTE.steamReward : 0.3,
    madePar: isFinal && (TIMBERLINE_RUN_ROUTE.durationSec - timeLeftSec) <= TIMBERLINE_RUN_ROUTE.parTimeSec,
  };
}
