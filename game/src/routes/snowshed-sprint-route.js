// Route 03 — SNOWSHED SPRINT (1,960 m): high-tempo alternating cross-ramp weave across the timber
// avalanche galleries (Trestle -> Viaduct -> Trestle). Rewards unbroken cross-table flow where
// every ramp return feeds the exact flipper needed for the opposing elevated span.
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export const SNOWSHED_STATIONS = Object.freeze([
  Object.freeze({
    code: 'SNW-0',
    name: 'AVALANCHE GALLERY SOUTH',
    altitudeM: 1640,
    gradePct: 4.0,
    kmMark: 0.0,
    dispatchNote: 'Storm front closing in — launch onto the Timber Trestle to open the cross-ramp weave.',
  }),
  Object.freeze({
    code: 'SNW-1',
    name: 'NORTHBOUND TRESTLE SHED',
    altitudeM: 1755,
    gradePct: 6.1,
    kmMark: 3.4,
    dispatchNote: 'Trestle wireform drops straight into the right inlane; post-pass or fire backhand/forehand across.',
  }),
  Object.freeze({
    code: 'SNW-2',
    name: 'VIADUCT SNOWBRIDGE',
    altitudeM: 1865,
    gradePct: 6.4,
    kmMark: 6.9,
    dispatchNote: 'Viaduct return drops cleanly to the left inlane — swing right back up the Timber Trestle!',
  }),
  Object.freeze({
    code: 'SNW-3',
    name: 'WEST SNOWSHED SUMMIT',
    altitudeM: 1960,
    gradePct: 5.2,
    kmMark: 10.2,
    dispatchNote: 'Full cross-ramp sprint logged before the alpine drifts seal the gallery.',
  }),
]);

export const SNOWSHED_STAGE_RULES = Object.freeze([
  Object.freeze({
    stage: 1,
    kind: 'shot',
    target: 'trestle',
    label: 'TIMBER TRESTLE',
    stationCode: 'SNW-1',
    flipperAdvice: 'Right-flipper forehand climbs Timber Trestle and feeds the opposite side.',
    timeExtensionSec: 6,
    crossComboWindowSec: 4.5,
    minEntrySpeedCmS: 225,
    headlampColor: 'emerald',
  }),
  Object.freeze({
    stage: 2,
    kind: 'shot',
    target: 'viaduct',
    label: 'STONE VIADUCT',
    stationCode: 'SNW-2',
    flipperAdvice: 'Transfer to left flipper (or sharp right backhand) and hammer the Stone Viaduct.',
    timeExtensionSec: 6,
    crossComboWindowSec: 4.5,
    minEntrySpeedCmS: 245,
    headlampColor: 'cyan',
  }),
  Object.freeze({
    stage: 3,
    kind: 'shot',
    target: 'trestle',
    label: 'TIMBER TRESTLE',
    stationCode: 'SNW-3',
    flipperAdvice: 'Ride the Viaduct return or right-flipper recovery straight back up the Timber Trestle.',
    timeExtensionSec: 0,
    crossComboWindowSec: 4.5,
    minEntrySpeedCmS: 225,
    headlampColor: 'gold',
  }),
]);

export const SNOWSHED_SPRINT_ROUTE = Object.freeze({
  id: 'snowshed-sprint',
  index: 2,
  name: 'SNOWSHED SPRINT',
  elevation: '1,960 m',
  altitudeM: 1960,
  climbGainM: 320,
  peakGradePct: 6.4,
  routeLengthKm: 10.2,
  telegraphCode: 'SNW-03',
  difficulty: 'Intermediate',
  parTimeSec: 21,
  brief: 'Chain alternating Trestle → Viaduct → Trestle ramps before the drifts close.',
  narrative: 'Blizzard gusts sweep across the high snowsheds. Only an alternating Trestle-Viaduct-Trestle switchback weave keeps the locomotive turntable hot and the tracks clear.',
  durationSec: 45,
  minSteam: 1,
  completionBonus: 120_000,
  steamReward: 1.25,
  stations: SNOWSHED_STATIONS,
  stageRules: SNOWSHED_STAGE_RULES,
  steps: Object.freeze(SNOWSHED_STAGE_RULES.map((s) => Object.freeze({ kind: s.kind, target: s.target, label: s.label }))),
});

/** Compute live snowdrift pressure, tempo window, and station profile for Snowshed Sprint. */
export function getSnowshedSprintProfile(stepIndex, timeLeftSec) {
  const idx = Math.max(0, Math.min(SNOWSHED_STATIONS.length - 1, stepIndex));
  const station = SNOWSHED_STATIONS[idx];
  const nextStation = SNOWSHED_STATIONS[Math.min(SNOWSHED_STATIONS.length - 1, idx + 1)];
  const timeRatio = Math.max(0, Math.min(1, timeLeftSec / SNOWSHED_SPRINT_ROUTE.durationSec));
  const driftDepthCm = Math.round((1 - timeRatio) * 85);
  return {
    routeId: SNOWSHED_SPRINT_ROUTE.id,
    currentStation: station.name,
    nextStation: nextStation.name,
    altitudeM: station.altitudeM,
    targetAltitudeM: SNOWSHED_SPRINT_ROUTE.altitudeM,
    gradePct: nextStation.gradePct,
    driftDepthCm,
    urgency: timeRatio < 0.25 ? 'critical' : timeRatio < 0.5 ? 'hurry' : 'steady',
    dispatchNote: nextStation.dispatchNote,
  };
}

/** Deterministic stage & completion payout breakdown for Snowshed Sprint. */
export function evaluateSnowshedSprintPayout(stepIndex, { timeLeftSec = 0, steamMultiplier = 1, crossChain = false } = {}) {
  const rule = SNOWSHED_STAGE_RULES[stepIndex] ?? null;
  if (!rule) return null;
  const isFinal = stepIndex === SNOWSHED_STAGE_RULES.length - 1;
  const stepPoints = scaleBySteam(SCORE_VALUES.routeStepHit, steamMultiplier);
  const timeBonus = isFinal ? Math.round(Math.max(0, timeLeftSec)) * SCORE_VALUES.routeTimeBonusPerSec : 0;
  const completionPoints = isFinal ? scaleBySteam(SNOWSHED_SPRINT_ROUTE.completionBonus, steamMultiplier) : 0;
  return {
    stage: rule.stage,
    stationCode: rule.stationCode,
    isFinal,
    stepPoints,
    timeBonus,
    completionPoints,
    totalPoints: stepPoints + completionPoints + timeBonus,
    crossRampFlowBonusEligible: crossChain,
    timeExtensionSec: rule.timeExtensionSec,
    steamReward: isFinal ? SNOWSHED_SPRINT_ROUTE.steamReward : 0.3,
    madePar: isFinal && (SNOWSHED_SPRINT_ROUTE.durationSec - timeLeftSec) <= SNOWSHED_SPRINT_ROUTE.parTimeSec,
  };
}
