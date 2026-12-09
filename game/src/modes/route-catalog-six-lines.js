// Complete catalog of the 6 original Alpine Railway Routes on SWITCHBACK. Assembles the 6
// dedicated route dossiers under `src/routes/` (Timberline Run, Gorge Viaduct, Snowshed Sprint,
// Signal Switchyard, Iron Trestle Haul, Summit Night Mail) so every route carries station
// narratives, elevation profiles, stage rules, timers, steam rewards, and payout evaluators.
import {
  TIMBERLINE_RUN_ROUTE,
  getTimberlineProgressProfile,
  evaluateTimberlinePayout,
} from '../routes/timberline-run-route.js';
import {
  GORGE_VIADUCT_ROUTE,
  getGorgeViaductProfile,
  evaluateGorgeViaductPayout,
} from '../routes/gorge-viaduct-route.js';
import {
  SNOWSHED_SPRINT_ROUTE,
  getSnowshedSprintProfile,
  evaluateSnowshedSprintPayout,
} from '../routes/snowshed-sprint-route.js';
import {
  SIGNAL_SWITCHYARD_ROUTE,
  getSignalSwitchyardProfile,
  evaluateSignalSwitchyardPayout,
} from '../routes/signal-switchyard-route.js';
import {
  IRON_TRESTLE_HAUL_ROUTE,
  getIronTrestleHaulProfile,
  evaluateIronTrestleHaulPayout,
} from '../routes/iron-trestle-haul-route.js';
import {
  SUMMIT_NIGHT_MAIL_ROUTE,
  getSummitNightMailProfile,
  evaluateSummitNightMailPayout,
} from '../routes/summit-night-mail-route.js';

export const ALPINE_ROUTES = Object.freeze([
  TIMBERLINE_RUN_ROUTE,
  GORGE_VIADUCT_ROUTE,
  SNOWSHED_SPRINT_ROUTE,
  SIGNAL_SWITCHYARD_ROUTE,
  IRON_TRESTLE_HAUL_ROUTE,
  SUMMIT_NIGHT_MAIL_ROUTE,
]);

const PROFILE_RESOLVERS = Object.freeze({
  'timberline-run': getTimberlineProgressProfile,
  'gorge-viaduct': getGorgeViaductProfile,
  'snowshed-sprint': getSnowshedSprintProfile,
  'signal-switchyard': getSignalSwitchyardProfile,
  'iron-trestle-haul': getIronTrestleHaulProfile,
  'summit-night-mail': getSummitNightMailProfile,
});

const PAYOUT_EVALUATORS = Object.freeze({
  'timberline-run': evaluateTimberlinePayout,
  'gorge-viaduct': evaluateGorgeViaductPayout,
  'snowshed-sprint': evaluateSnowshedSprintPayout,
  'signal-switchyard': evaluateSignalSwitchyardPayout,
  'iron-trestle-haul': evaluateIronTrestleHaulPayout,
  'summit-night-mail': evaluateSummitNightMailPayout,
});

export function getRouteById(id) {
  return ALPINE_ROUTES.find((r) => r.id === id) ?? null;
}

/** Return live station, altitude, grade and urgency profile for any active Alpine Route. */
export function getRouteProgressProfile(routeId, stepIndex, timeLeftSec, extra = {}) {
  const fn = PROFILE_RESOLVERS[routeId];
  if (!fn) return null;
  return routeId === 'iron-trestle-haul'
    ? fn(stepIndex, timeLeftSec, extra.steamMultiplier ?? 1)
    : fn(stepIndex, timeLeftSec, extra);
}

/** Evaluate deterministic stage & completion payout breakdown for a route step. */
export function evaluateRouteStagePayout(routeId, stepIndex, context = {}) {
  const fn = PAYOUT_EVALUATORS[routeId];
  return fn ? fn(stepIndex, context) : null;
}

/** Return the list of physical shot IDs the active route step wants illuminated on the playfield. */
export function routeStepTargets(step) {
  if (!step) return [];
  if (step.kind === 'shot') return [step.target];
  return [];
}
