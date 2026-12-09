// Alpine Routes Mission Engine: schedules, tracks and resolves the 6 playable Alpine Routes.
// Routes start automatically when entering the Roundhouse scoop or hitting the first lit ramp,
// advance step-by-step on matching shots/banks/lanes, pay hurry-up time bonuses on completion,
// and unlock Summit Wizard Mode once all 6 lines are stamped on the conductor's manifest.
import {
  ALPINE_ROUTES,
  getRouteById,
  getRouteProgressProfile,
  evaluateRouteStagePayout,
  routeStepTargets,
} from './route-catalog-six-lines.js';
import { createAlpineDispatchTelegraph } from '../routes/alpine-dispatch-telegraph.js';
import { WIZARD_FINALE_STAGES } from '../routes/summit-wizard-finale-stages.js';
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export function createAlpineRoutesEngine() {
  const telegraph = createAlpineDispatchTelegraph();
  const state = {
    activeRouteId: null,
    stepIndex: 0,
    timeLeft: 0,
    completedIds: new Set(),
    completedThisBall: 0,
    failedIds: new Set(),
    nextSelectIndex: 0,
    lastCompleted: null,
    timerPaused: false,
  };

  function nextUncompletedRoute() {
    for (let offset = 0; offset < ALPINE_ROUTES.length; offset += 1) {
      const idx = (state.nextSelectIndex + offset) % ALPINE_ROUTES.length;
      const candidate = ALPINE_ROUTES[idx];
      if (!state.completedIds.has(candidate.id)) return candidate;
    }
    return null;
  }

  /** Start a specific route (or the next uncompleted route in the manifest). */
  function startRoute(routeId = null) {
    if (state.activeRouteId) return null;
    const route = routeId ? getRouteById(routeId) : nextUncompletedRoute();
    if (!route) return null;
    state.activeRouteId = route.id;
    state.stepIndex = 0;
    state.timeLeft = route.durationSec;
    state.nextSelectIndex = (route.index + 1) % ALPINE_ROUTES.length;
    telegraph.onRouteDeparted(route);
    return route;
  }

  function activeRoute() {
    return state.activeRouteId ? getRouteById(state.activeRouteId) : null;
  }

  function currentStep() {
    const route = activeRoute();
    return route ? route.steps[state.stepIndex] ?? null : null;
  }

  /**
   * Feed a gameplay event into the active route (`{ kind: 'shot'|'bank'|'top-lane-set', target, wasLit, steamMultiplier }`).
   */
  function onProgressEvent({ kind, target, wasLit = false, steamMultiplier = 1 }) {
    const route = activeRoute();
    if (!route) return null;
    const step = route.steps[state.stepIndex];
    if (!step) return null;

    if (steamMultiplier < route.minSteam) {
      telegraph.onSteamBlocked(route, steamMultiplier);
      return {
        advanced: false,
        completed: false,
        blockedBySteam: true,
        requiredSteam: route.minSteam,
        points: 0,
      };
    }

    let matched = false;
    if (step.kind === 'shot' && kind === 'shot' && target === step.target) matched = true;
    else if (step.kind === 'lit-shot' && kind === 'shot' && wasLit) matched = true;
    else if (step.kind === 'bank' && kind === 'bank') matched = true;
    else if (step.kind === 'top-lane-set' && kind === 'top-lane-set') matched = true;

    if (!matched) return null;

    const prevStepIdx = state.stepIndex;
    const payout = evaluateRouteStagePayout(route.id, prevStepIdx, {
      timeLeftSec: state.timeLeft,
      steamMultiplier,
    });
    state.stepIndex += 1;
    const stepPoints = payout?.stepPoints ?? scaleBySteam(SCORE_VALUES.routeStepHit, steamMultiplier);

    if (state.stepIndex >= route.steps.length) {
      const timeBonus = payout?.timeBonus ?? Math.round(state.timeLeft) * SCORE_VALUES.routeTimeBonusPerSec;
      const completePoints = (payout?.completionPoints ?? scaleBySteam(route.completionBonus, steamMultiplier)) + timeBonus;
      state.completedIds.add(route.id);
      state.failedIds.delete(route.id);
      state.completedThisBall += 1;
      state.lastCompleted = { id: route.id, name: route.name, totalPoints: stepPoints + completePoints, madePar: Boolean(payout?.madePar) };
      telegraph.onRouteCompleted(route, stepPoints + completePoints, state.completedIds.size, ALPINE_ROUTES.length);
      state.activeRouteId = null;
      state.stepIndex = 0;
      state.timeLeft = 0;
      return {
        advanced: true,
        completed: true,
        route,
        points: stepPoints + completePoints,
        timeBonus,
        steamReward: route.steamReward,
        allRoutesComplete: state.completedIds.size >= ALPINE_ROUTES.length,
      };
    }

    // Small time extension on step progress keeps momentum rewarding
    state.timeLeft = Math.min(route.durationSec, state.timeLeft + (payout?.timeExtensionSec ?? 6));
    telegraph.onStageCheckpoint(route, state.stepIndex, route.steps[state.stepIndex]);
    return {
      advanced: true,
      completed: false,
      route,
      nextStep: route.steps[state.stepIndex],
      points: stepPoints,
      steamReward: 0.3,
    };
  }

  function setTimerPaused(paused) {
    state.timerPaused = paused;
  }

  function update(dt) {
    if (!state.activeRouteId || state.timerPaused) return { expired: false, route: null };
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    const route = activeRoute();
    if (state.timeLeft > 0 && state.timeLeft <= 10 && route) {
      telegraph.onLowTimeAdvisory(route, state.timeLeft);
    }
    if (state.timeLeft === 0) {
      if (route) {
        state.failedIds.add(route.id);
        telegraph.onRouteExpired(route);
      }
      state.activeRouteId = null;
      state.stepIndex = 0;
      return { expired: true, route };
    }
    return { expired: false, route: null };
  }

  function resetForNewBall() {
    // Active timed route ends on drain, but completed routes remain stamped for Wizard progress
    state.activeRouteId = null;
    state.stepIndex = 0;
    state.timeLeft = 0;
    state.completedThisBall = 0;
    state.timerPaused = false;
  }

  function resetAll() {
    resetForNewBall();
    state.completedIds.clear();
    state.failedIds.clear();
    state.nextSelectIndex = 0;
    state.lastCompleted = null;
    telegraph.reset();
  }

  function snapshot() {
    const route = activeRoute();
    const step = currentStep();
    const profile = route ? getRouteProgressProfile(route.id, state.stepIndex, state.timeLeft) : null;
    return {
      active: route !== null,
      activeRoute: route
        ? {
            id: route.id,
            name: route.name,
            elevation: route.elevation,
            brief: route.brief,
            narrative: route.narrative,
            telegraphCode: route.telegraphCode,
            minSteam: route.minSteam,
            stepIndex: state.stepIndex,
            totalSteps: route.steps.length,
            currentStep: step,
            timeLeft: state.timeLeft,
            durationSec: route.durationSec,
            targets: routeStepTargets(step),
            profile,
          }
        : null,
      completedCount: state.completedIds.size,
      totalRoutes: ALPINE_ROUTES.length,
      completedThisBall: state.completedThisBall,
      allCompleted: state.completedIds.size >= ALPINE_ROUTES.length,
      wizardFinaleStages: WIZARD_FINALE_STAGES.length,
      telegraph: telegraph.snapshot(),
      manifest: ALPINE_ROUTES.map((r) => ({
        id: r.id,
        name: r.name,
        elevation: r.elevation,
        telegraphCode: r.telegraphCode,
        completed: state.completedIds.has(r.id),
        active: state.activeRouteId === r.id,
      })),
      lastCompleted: state.lastCompleted,
    };
  }

  return {
    startRoute,
    activeRoute,
    currentStep,
    onProgressEvent,
    setTimerPaused,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
