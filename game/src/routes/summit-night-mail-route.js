// Route 06 — SUMMIT NIGHT MAIL (2,840 m): the crowning 4-stage midnight alpine express run.
// Chains Roundhouse Dispatch -> Timber Trestle -> Stone Viaduct -> Top S-U-M-M-I-T Rollover Lanes,
// paying the highest route bonus (200k x Steam) and unlocking Summit Express Wizard Mode when all
// 6 routes are stamped on the manifest.
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export const SUMMIT_MAIL_STATIONS = Object.freeze([
  Object.freeze({
    code: 'SMT-0',
    name: 'MIDNIGHT MAIL DEPOT',
    altitudeM: 2420,
    gradePct: 4.5,
    kmMark: 0.0,
    dispatchNote: 'Load the sealed Summit Night Mail pouch by shooting the center Roundhouse scoop.',
  }),
  Object.freeze({
    code: 'SMT-1',
    name: 'MOONLIT TIMBER TRESTLE',
    altitudeM: 2540,
    gradePct: 6.2,
    kmMark: 3.6,
    dispatchNote: 'Mail aboard — climb the Timber Trestle under dusk lanterns.',
  }),
  Object.freeze({
    code: 'SMT-2',
    name: 'HIGH ALPINE VIADUCT',
    altitudeM: 2675,
    gradePct: 6.9,
    kmMark: 7.5,
    dispatchNote: 'Cross the Stone Viaduct at full speed to reach the upper dome pass.',
  }),
  Object.freeze({
    code: 'SMT-3',
    name: 'SUMMIT ROLLOVER PASS',
    altitudeM: 2770,
    gradePct: 5.0,
    kmMark: 11.4,
    dispatchNote: 'Send the ball upstairs through an orbit and lane-change all 3 Top Summit lanes!',
  }),
  Object.freeze({
    code: 'SMT-4',
    name: 'SUMMIT OBSERVATORY TERMINUS',
    altitudeM: 2840,
    gradePct: 2.0,
    kmMark: 14.2,
    dispatchNote: 'Summit Night Mail delivered on schedule — Summit Express Wizard Mode awaits!',
  }),
]);

export const SUMMIT_MAIL_STAGE_RULES = Object.freeze([
  Object.freeze({
    stage: 1,
    kind: 'shot',
    target: 'roundhouse',
    label: 'ROUNDHOUSE DISPATCH',
    stationCode: 'SMT-1',
    flipperAdvice: 'Center shot from a settled cradle loads the mail car and kicks straight toward the left flipper.',
    timeExtensionSec: 6,
    headlampColor: 'gold',
  }),
  Object.freeze({
    stage: 2,
    kind: 'shot',
    target: 'trestle',
    label: 'TIMBER TRESTLE',
    stationCode: 'SMT-2',
    flipperAdvice: 'Transfer to right flipper and fire crisp up the Timber Trestle mouth.',
    timeExtensionSec: 6,
    headlampColor: 'emerald',
  }),
  Object.freeze({
    stage: 3,
    kind: 'shot',
    target: 'viaduct',
    label: 'STONE VIADUCT',
    stationCode: 'SMT-3',
    flipperAdvice: 'Sweep across to the elevated Stone Viaduct for the upper-arch crossing.',
    timeExtensionSec: 6,
    headlampColor: 'cyan',
  }),
  Object.freeze({
    stage: 4,
    kind: 'top-lane-set',
    target: 'summit',
    label: 'TOP SUMMIT LANES',
    stationCode: 'SMT-4',
    flipperAdvice: 'Shoot either outer orbit to enter the top arch, then tap flippers to lane-change the 3 Summit lamps.',
    timeExtensionSec: 0,
    headlampColor: 'gold',
  }),
]);

export const SUMMIT_NIGHT_MAIL_ROUTE = Object.freeze({
  id: 'summit-night-mail',
  index: 5,
  name: 'SUMMIT NIGHT MAIL',
  elevation: '2,840 m',
  altitudeM: 2840,
  climbGainM: 420,
  peakGradePct: 6.9,
  routeLengthKm: 14.2,
  telegraphCode: 'SMT-06',
  difficulty: 'Pro',
  parTimeSec: 32,
  brief: 'Dispatch the Night Mail: Roundhouse, Trestle, Viaduct, and Top Summit Lanes.',
  narrative: 'The last alpine mail train climbs into starlit thin air at 2,840 metres. Collect the dispatch at the Roundhouse, cross both twin bridges, and light the S-U-M-M-I-T rollover crown.',
  durationSec: 55,
  minSteam: 1,
  completionBonus: 200_000,
  steamReward: 2.0,
  stations: SUMMIT_MAIL_STATIONS,
  stageRules: SUMMIT_MAIL_STAGE_RULES,
  steps: Object.freeze(SUMMIT_MAIL_STAGE_RULES.map((s) => Object.freeze({ kind: s.kind, target: s.target, label: s.label }))),
});

/** Compute live summit altitude, remaining legs, and guidance for Summit Night Mail. */
export function getSummitNightMailProfile(stepIndex, timeLeftSec) {
  const idx = Math.max(0, Math.min(SUMMIT_MAIL_STATIONS.length - 1, stepIndex));
  const station = SUMMIT_MAIL_STATIONS[idx];
  const nextStation = SUMMIT_MAIL_STATIONS[Math.min(SUMMIT_MAIL_STATIONS.length - 1, idx + 1)];
  const timeRatio = Math.max(0, Math.min(1, timeLeftSec / SUMMIT_NIGHT_MAIL_ROUTE.durationSec));
  return {
    routeId: SUMMIT_NIGHT_MAIL_ROUTE.id,
    currentStation: station.name,
    nextStation: nextStation.name,
    altitudeM: station.altitudeM,
    targetAltitudeM: SUMMIT_NIGHT_MAIL_ROUTE.altitudeM,
    gradePct: nextStation.gradePct,
    legsRemaining: Math.max(0, SUMMIT_MAIL_STAGE_RULES.length - stepIndex),
    urgency: timeRatio < 0.25 ? 'critical' : timeRatio < 0.5 ? 'hurry' : 'steady',
    dispatchNote: nextStation.dispatchNote,
  };
}

/** Deterministic stage & completion payout breakdown for Summit Night Mail. */
export function evaluateSummitNightMailPayout(stepIndex, { timeLeftSec = 0, steamMultiplier = 1 } = {}) {
  const rule = SUMMIT_MAIL_STAGE_RULES[stepIndex] ?? null;
  if (!rule) return null;
  const isFinal = stepIndex === SUMMIT_MAIL_STAGE_RULES.length - 1;
  const stepPoints = scaleBySteam(SCORE_VALUES.routeStepHit, steamMultiplier);
  const timeBonus = isFinal ? Math.round(Math.max(0, timeLeftSec)) * SCORE_VALUES.routeTimeBonusPerSec : 0;
  const completionPoints = isFinal ? scaleBySteam(SUMMIT_NIGHT_MAIL_ROUTE.completionBonus, steamMultiplier) : 0;
  return {
    stage: rule.stage,
    stationCode: rule.stationCode,
    isFinal,
    stepPoints,
    timeBonus,
    completionPoints,
    totalPoints: stepPoints + completionPoints + timeBonus,
    timeExtensionSec: rule.timeExtensionSec,
    steamReward: isFinal ? SUMMIT_NIGHT_MAIL_ROUTE.steamReward : 0.3,
    madePar: isFinal && (SUMMIT_NIGHT_MAIL_ROUTE.durationSec - timeLeftSec) <= SUMMIT_NIGHT_MAIL_ROUTE.parTimeSec,
  };
}
