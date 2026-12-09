// Alpine Routes Mission Engine: schedules, tracks and resolves the 6 playable Alpine Routes.
// Routes start automatically when entering the Roundhouse scoop or hitting the first lit ramp,
// advance step-by-step on matching shots/banks/lanes, pay hurry-up time bonuses on completion,
// and unlock Summit Wizard Mode once all 6 lines are stamped on the conductor's manifest.
import { ALPINE_ROUTES, getRouteById, routeStepTargets } from './route-catalog-six-lines.js';
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export function createAlpineRoutesEngine() {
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

    state.stepIndex += 1;
    const stepPoints = scaleBySteam(SCORE_VALUES.routeStepHit, steamMultiplier);

    if (state.stepIndex >= route.steps.length) {
      const timeBonus = Math.round(state.timeLeft) * SCORE_VALUES.routeTimeBonusPerSec;
      const completePoints = scaleBySteam(route.completionBonus, steamMultiplier) + timeBonus;
      state.completedIds.add(route.id);
      state.failedIds.delete(route.id);
      state.completedThisBall += 1;
      state.lastCompleted = { id: route.id, name: route.name, totalPoints: stepPoints + completePoints };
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
    state.timeLeft = Math.min(route.durationSec, state.timeLeft + 6);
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
    if (state.timeLeft === 0) {
      const route = activeRoute();
      if (route) state.failedIds.add(route.id);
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
  }

  function snapshot() {
    const route = activeRoute();
    const step = currentStep();
    return {
      active: route !== null,
      activeRoute: route
        ? {
            id: route.id,
            name: route.name,
            elevation: route.elevation,
            brief: route.brief,
            minSteam: route.minSteam,
            stepIndex: state.stepIndex,
            totalSteps: route.steps.length,
            currentStep: step,
            timeLeft: state.timeLeft,
            durationSec: route.durationSec,
            targets: routeStepTargets(step),
          }
        : null,
      completedCount: state.completedIds.size,
      totalRoutes: ALPINE_ROUTES.length,
      completedThisBall: state.completedThisBall,
      allCompleted: state.completedIds.size >= ALPINE_ROUTES.length,
      manifest: ALPINE_ROUTES.map((r) => ({
        id: r.id,
        name: r.name,
        elevation: r.elevation,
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
