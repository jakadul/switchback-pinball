// Route 04 — SIGNAL SWITCHYARD (2,180 m): tactical interlocking route combining drop-target bank
// clearing (either center S-T-E-A-M or left R-A-I-L) with two live headlamp-guided Switchback hits.
// Teaches players to clear banks deliberately before following the rotating turntable beam.
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export const SWITCHYARD_STATIONS = Object.freeze([
  Object.freeze({
    code: 'SWY-0',
    name: 'INTERLOCKING TOWER',
    altitudeM: 1890,
    gradePct: 3.4,
    kmMark: 0.0,
    dispatchNote: 'Throw the yard switches by sweeping either the 5-target S-T-E-A-M or 4-target R-A-I-L bank.',
  }),
  Object.freeze({
    code: 'SWY-1',
    name: 'RELAY BRIDGE NORTH',
    altitudeM: 2010,
    gradePct: 4.8,
    kmMark: 3.8,
    dispatchNote: 'Yard interlocking cleared — follow the green locomotive headlamp beam on its active shot.',
  }),
  Object.freeze({
    code: 'SWY-2',
    name: 'SEMAPHORE JUNCTION',
    altitudeM: 2105,
    gradePct: 5.3,
    kmMark: 7.4,
    dispatchNote: 'Turntable pivoted to the next semaphore signal; punch one more lit Switchback shot.',
  }),
  Object.freeze({
    code: 'SWY-3',
    name: 'HIGH MAINLINE CLEAR',
    altitudeM: 2180,
    gradePct: 4.1,
    kmMark: 11.1,
    dispatchNote: 'All yard semaphores green — high-elevation mainline unlocked.',
  }),
]);

export const SWITCHYARD_STAGE_RULES = Object.freeze([
  Object.freeze({
    stage: 1,
    kind: 'bank',
    target: 'any',
    label: 'S-T-E-A-M OR R-A-I-L BANK',
    stationCode: 'SWY-1',
    acceptedBanks: Object.freeze(['steam', 'rail']),
    flipperAdvice: 'R-A-I-L (4 targets on left wall) clears fastest; S-T-E-A-M (5 center) also relights Kickback & Lock.',
    timeExtensionSec: 6,
    headlampColor: 'amber',
  }),
  Object.freeze({
    stage: 2,
    kind: 'lit-shot',
    target: 'any-lit',
    label: 'HEADLAMP LIT SHOT',
    stationCode: 'SWY-2',
    flipperAdvice: 'Check the sweeping locomotive beam and score whichever shot currently glows emerald.',
    timeExtensionSec: 6,
    headlampColor: 'emerald',
  }),
  Object.freeze({
    stage: 3,
    kind: 'lit-shot',
    target: 'any-lit',
    label: 'HEADLAMP LIT SHOT',
    stationCode: 'SWY-3',
    flipperAdvice: 'Track the rotated turntable immediately and land the next green headlamp shot.',
    timeExtensionSec: 0,
    headlampColor: 'gold',
  }),
]);

export const SIGNAL_SWITCHYARD_ROUTE = Object.freeze({
  id: 'signal-switchyard',
  index: 3,
  name: 'SIGNAL SWITCHYARD',
  elevation: '2,180 m',
  altitudeM: 2180,
  climbGainM: 290,
  peakGradePct: 5.3,
  routeLengthKm: 11.1,
  telegraphCode: 'SWY-04',
  difficulty: 'Intermediate',
  parTimeSec: 25,
  brief: 'Clear either drop-target bank, then punch two headlamp-lit shots.',
  narrative: 'Inside the alpine switchyard, brass semaphore arms stay locked until the yardman trips a full drop-target interlocking bank and proves two consecutive green-beam routes.',
  durationSec: 48,
  minSteam: 1,
  completionBonus: 135_000,
  steamReward: 1.25,
  stations: SWITCHYARD_STATIONS,
  stageRules: SWITCHYARD_STAGE_RULES,
  steps: Object.freeze(SWITCHYARD_STAGE_RULES.map((s) => Object.freeze({ kind: s.kind, target: s.target, label: s.label }))),
});

/** Compute interlocking relay state and station profile for Signal Switchyard. */
export function getSignalSwitchyardProfile(stepIndex, timeLeftSec, { steamDown = 0, railDown = 0 } = {}) {
  const idx = Math.max(0, Math.min(SWITCHYARD_STATIONS.length - 1, stepIndex));
  const station = SWITCHYARD_STATIONS[idx];
  const nextStation = SWITCHYARD_STATIONS[Math.min(SWITCHYARD_STATIONS.length - 1, idx + 1)];
  const timeRatio = Math.max(0, Math.min(1, timeLeftSec / SIGNAL_SWITCHYARD_ROUTE.durationSec));
  return {
    routeId: SIGNAL_SWITCHYARD_ROUTE.id,
    currentStation: station.name,
    nextStation: nextStation.name,
    altitudeM: station.altitudeM,
    targetAltitudeM: SIGNAL_SWITCHYARD_ROUTE.altitudeM,
    gradePct: nextStation.gradePct,
    interlockReady: stepIndex >= 1,
    closestBank: (5 - steamDown) <= (4 - railDown) ? 'steam' : 'rail',
    urgency: timeRatio < 0.25 ? 'critical' : timeRatio < 0.5 ? 'hurry' : 'steady',
    dispatchNote: nextStation.dispatchNote,
  };
}

/** Deterministic stage & completion payout breakdown for Signal Switchyard. */
export function evaluateSignalSwitchyardPayout(stepIndex, { timeLeftSec = 0, steamMultiplier = 1 } = {}) {
  const rule = SWITCHYARD_STAGE_RULES[stepIndex] ?? null;
  if (!rule) return null;
  const isFinal = stepIndex === SWITCHYARD_STAGE_RULES.length - 1;
  const stepPoints = scaleBySteam(SCORE_VALUES.routeStepHit, steamMultiplier);
  const timeBonus = isFinal ? Math.round(Math.max(0, timeLeftSec)) * SCORE_VALUES.routeTimeBonusPerSec : 0;
  const completionPoints = isFinal ? scaleBySteam(SIGNAL_SWITCHYARD_ROUTE.completionBonus, steamMultiplier) : 0;
  return {
    stage: rule.stage,
    stationCode: rule.stationCode,
    isFinal,
    stepPoints,
    timeBonus,
    completionPoints,
    totalPoints: stepPoints + completionPoints + timeBonus,
    timeExtensionSec: rule.timeExtensionSec,
    steamReward: isFinal ? SIGNAL_SWITCHYARD_ROUTE.steamReward : 0.3,
    madePar: isFinal && (SIGNAL_SWITCHYARD_ROUTE.durationSec - timeLeftSec) <= SIGNAL_SWITCHYARD_ROUTE.parTimeSec,
  };
}
