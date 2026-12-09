// Summit Express Wizard Mode Finale Stages: choreographs the 4 escalating phases inside Summit
// Wizard Mode (Alpine Ascent -> Twin-Bridge Surge -> Grand Summit Dispatch -> Midnight Encore),
// tracking stage milestones, signal lamp choreography, pot escalation, and post-wizard audit.
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export const WIZARD_FINALE_STAGES = Object.freeze([
  Object.freeze({
    id: 'alpine-ascent',
    index: 0,
    title: 'STAGE I · ALPINE ASCENT',
    altitudeM: 2920,
    shotsRequired: 2,
    potBonusRatio: 0.5,
    signalPattern: 'gold-sweep',
    directive: 'Hit any 2 blazing gold shots to charge the Summit Pot.',
  }),
  Object.freeze({
    id: 'twin-bridge-surge',
    index: 1,
    title: 'STAGE II · TWIN-BRIDGE SURGE',
    altitudeM: 3140,
    shotsRequired: 4,
    potBonusRatio: 0.65,
    signalPattern: 'crossing-strobe',
    directive: 'Reach 4 wizard shots to arm the Grand Summit Payout at the Roundhouse.',
  }),
  Object.freeze({
    id: 'grand-summit-dispatch',
    index: 2,
    title: 'STAGE III · GRAND SUMMIT DISPATCH',
    altitudeM: 3380,
    shotsRequired: 1,
    potBonusRatio: 1.0,
    signalPattern: 'roundhouse-beacon',
    directive: 'ROUNDHOUSE BLAZING GOLD — shoot center scoop to collect the Grand Summit Pot (+10s)!',
  }),
  Object.freeze({
    id: 'midnight-encore',
    index: 3,
    title: 'STAGE IV · MIDNIGHT ENCORE',
    altitudeM: 3560,
    shotsRequired: 4,
    potBonusRatio: 1.25,
    signalPattern: 'all-gold-pulse',
    directive: 'Pot cycled! Repeat 4 gold shots for an escalated Encore Grand Payout.',
  }),
]);

/** Resolve which Wizard Finale stage is active from live Wizard counters. */
export function resolveWizardFinaleStage({ shotsMade = 0, grandPayoutReady = false, payoutsCollected = 0 } = {}) {
  if (grandPayoutReady) return WIZARD_FINALE_STAGES[2];
  if (payoutsCollected > 0) return WIZARD_FINALE_STAGES[3];
  if (shotsMade >= WIZARD_FINALE_STAGES[0].shotsRequired) return WIZARD_FINALE_STAGES[1];
  return WIZARD_FINALE_STAGES[0];
}

/**
 * Stateful tracker accompanying `createSummitWizardMode` to record stage transitions,
 * gold signal choreography, grand payout cycles, and finale summary telemetry.
 */
export function createWizardFinaleChoreographer() {
  const state = {
    active: false,
    payoutsCollected: 0,
    stageIndex: 0,
    peakAltitudeM: 2840,
    shotHistory: [],
    lastStageBanner: null,
  };

  function begin() {
    state.active = true;
    state.payoutsCollected = 0;
    state.stageIndex = 0;
    state.peakAltitudeM = WIZARD_FINALE_STAGES[0].altitudeM;
    state.shotHistory.length = 0;
    state.lastStageBanner = WIZARD_FINALE_STAGES[0].title;
    return WIZARD_FINALE_STAGES[0];
  }

  function recordShot(shotId, { shotsMade = 0, grandPayoutReady = false, collectedGrand = false, steamMultiplier = 3 } = {}) {
    if (!state.active) return null;
    if (collectedGrand) state.payoutsCollected += 1;
    const stage = resolveWizardFinaleStage({
      shotsMade,
      grandPayoutReady,
      payoutsCollected: state.payoutsCollected,
    });
    const advancedStage = stage.index !== state.stageIndex;
    state.stageIndex = stage.index;
    if (stage.altitudeM > state.peakAltitudeM) state.peakAltitudeM = stage.altitudeM;
    if (advancedStage) state.lastStageBanner = stage.title;

    const entry = {
      shotId,
      stageId: stage.id,
      steamMultiplier,
      collectedGrand,
      estimatedValue: scaleBySteam(collectedGrand ? SCORE_VALUES.wizardGrandPayout : SCORE_VALUES.wizardShotBase, steamMultiplier),
    };
    state.shotHistory.push(entry);
    if (state.shotHistory.length > 24) state.shotHistory.shift();

    return {
      stage,
      advancedStage,
      payoutsCollected: state.payoutsCollected,
      signalPattern: stage.signalPattern,
    };
  }

  function finish(totalWizardScore = 0) {
    state.active = false;
    return {
      payoutsCollected: state.payoutsCollected,
      peakAltitudeM: state.peakAltitudeM,
      shotsLogged: state.shotHistory.length,
      totalWizardScore,
      highestStage: WIZARD_FINALE_STAGES[state.stageIndex]?.title ?? WIZARD_FINALE_STAGES[0].title,
    };
  }

  function reset() {
    state.active = false;
    state.payoutsCollected = 0;
    state.stageIndex = 0;
    state.peakAltitudeM = 2840;
    state.shotHistory.length = 0;
    state.lastStageBanner = null;
  }

  function snapshot() {
    const stage = WIZARD_FINALE_STAGES[state.stageIndex] ?? WIZARD_FINALE_STAGES[0];
    return {
      active: state.active,
      stageId: stage.id,
      stageTitle: stage.title,
      altitudeM: stage.altitudeM,
      peakAltitudeM: state.peakAltitudeM,
      signalPattern: stage.signalPattern,
      directive: stage.directive,
      payoutsCollected: state.payoutsCollected,
      recentShots: state.shotHistory.slice(-6),
    };
  }

  return {
    begin,
    recordShot,
    finish,
    reset,
    snapshot,
  };
}
