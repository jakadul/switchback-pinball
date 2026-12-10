// 36 focused Practice Shot Drills built on the real 480Hz physics table. Assembles all 36
// dedicated drill modules under `src/drills/` — the 12 core drills, 12 advanced Sprint 3 drills,
// and 12 master Sprint 4 drills (`master-alpine-drills-pack.js`) covering 4-shot grand combos,
// backhand Summit Spiral, 4-ball wizard survival, 12-multiball separation, dual saucer transfer,
// slingshot nudge recovery, Upper Signal Dome churn, and the 6-ramp Trans-Alpine Marathon.
import { FOREHAND_TRESTLE_DRILL, evaluateForehandTrestle } from '../drills/forehand-trestle-drill.js';
import { BACKHAND_VIADUCT_DRILL, evaluateBackhandViaduct } from '../drills/backhand-viaduct-drill.js';
import { CROSS_TRESTLE_SWITCHBACK_DRILL, evaluateCrossTrestleSwitchback } from '../drills/cross-trestle-switchback-drill.js';
import { TUNNEL_ORBIT_WHIP_DRILL, evaluateTunnelOrbitWhip } from '../drills/tunnel-orbit-whip-drill.js';
import { GORGE_ORBIT_FEED_DRILL, evaluateGorgeOrbitFeed } from '../drills/gorge-orbit-feed-drill.js';
import { ROUNDHOUSE_SCOOP_LOCK_DRILL, evaluateRoundhouseScoopLock } from '../drills/roundhouse-scoop-lock-drill.js';
import { PLUNGER_SKILL_SHOT_DRILL, evaluatePlungerSkillShot } from '../drills/plunger-skill-shot-drill.js';
import { BRIDGE_SAVE_TIMING_DRILL, evaluateBridgeSaveTiming } from '../drills/bridge-save-timing-drill.js';
import { LIVE_CATCH_TRAP_DRILL, evaluateLiveCatchTrap } from '../drills/live-catch-trap-drill.js';
import { STEAM_DROP_SWEEP_DRILL, evaluateSteamDropSweep } from '../drills/steam-drop-sweep-drill.js';
import { RAIL_DROP_SWEEP_DRILL, evaluateRailDropSweep } from '../drills/rail-drop-sweep-drill.js';
import { EXPRESS_UPPER_FLIPPER_DRILL, evaluateExpressUpperFlipper } from '../drills/express-upper-flipper-drill.js';
import { SUMMIT_SPIRAL_WIREFORM_DRILL, evaluateSummitSpiralWireform } from '../drills/summit-spiral-wireform-drill.js';
import { COAL_BUNKER_SAUCER_DRILL, evaluateCoalBunkerSaucer } from '../drills/coal-bunker-saucer-drill.js';
import { ALPINE_LEFT_STANDUPS_DRILL, evaluateAlpineLeftStandups } from '../drills/alpine-left-standups-drill.js';
import { ALPINE_RIGHT_STANDUPS_DRILL, evaluateAlpineRightStandups } from '../drills/alpine-right-standups-drill.js';
import { GORGE_SPINNER_WHIP_DRILL, evaluateGorgeSpinnerWhip } from '../drills/gorge-spinner-whip-drill.js';
import { BACKHAND_CROSS_RAMP_DRILL, evaluateBackhandCrossRamp } from '../drills/backhand-cross-ramp-drill.js';
import { COMBO_CHAIN_TRIPLE_DRILL, evaluateComboChainTriple } from '../drills/combo-chain-triple-drill.js';
import { FOUR_BALL_MULTIBALL_CONTROL_DRILL, evaluateFourBallMultiballControl } from '../drills/four-ball-multiball-control-drill.js';
import { UPPER_FLIPPER_SPIRAL_FEED_DRILL, evaluateUpperFlipperSpiralFeed } from '../drills/upper-flipper-spiral-feed-drill.js';
import { FIVE_DOME_STEAM_CHURN_DRILL, evaluateFiveDomeSteamChurn } from '../drills/five-dome-steam-churn-drill.js';
import { DROP_CATCH_POST_PASS_DRILL, evaluateDropCatchPostPass } from '../drills/drop-catch-post-pass-drill.js';
import { SUMMIT_ROLLOVER_LANE_CHANGE_DRILL, evaluateSummitRolloverLaneChange } from '../drills/summit-rollover-lane-change-drill.js';
import { MASTER_TWELVE_DRILLS, MASTER_DRILL_EVALUATORS } from '../drills/master-alpine-drills-pack.js';

export const CORE_TWELVE_DRILLS = Object.freeze([
  FOREHAND_TRESTLE_DRILL,
  BACKHAND_VIADUCT_DRILL,
  CROSS_TRESTLE_SWITCHBACK_DRILL,
  TUNNEL_ORBIT_WHIP_DRILL,
  GORGE_ORBIT_FEED_DRILL,
  ROUNDHOUSE_SCOOP_LOCK_DRILL,
  PLUNGER_SKILL_SHOT_DRILL,
  BRIDGE_SAVE_TIMING_DRILL,
  LIVE_CATCH_TRAP_DRILL,
  STEAM_DROP_SWEEP_DRILL,
  RAIL_DROP_SWEEP_DRILL,
  EXPRESS_UPPER_FLIPPER_DRILL,
]);

export const ALL_TWENTY_FOUR_DRILLS = Object.freeze([
  ...CORE_TWELVE_DRILLS,
  SUMMIT_SPIRAL_WIREFORM_DRILL,
  COAL_BUNKER_SAUCER_DRILL,
  ALPINE_LEFT_STANDUPS_DRILL,
  ALPINE_RIGHT_STANDUPS_DRILL,
  GORGE_SPINNER_WHIP_DRILL,
  BACKHAND_CROSS_RAMP_DRILL,
  COMBO_CHAIN_TRIPLE_DRILL,
  FOUR_BALL_MULTIBALL_CONTROL_DRILL,
  UPPER_FLIPPER_SPIRAL_FEED_DRILL,
  FIVE_DOME_STEAM_CHURN_DRILL,
  DROP_CATCH_POST_PASS_DRILL,
  SUMMIT_ROLLOVER_LANE_CHANGE_DRILL,
]);

export const ALL_THIRTY_SIX_DRILLS = Object.freeze([
  ...ALL_TWENTY_FOUR_DRILLS,
  ...MASTER_TWELVE_DRILLS,
]);

/** Complete export carrying all 36 playable 480Hz shot drills. */
export const PRACTICE_DRILLS = ALL_THIRTY_SIX_DRILLS;

const DRILL_EVALUATORS = Object.freeze({
  'forehand-trestle': evaluateForehandTrestle,
  'backhand-viaduct': evaluateBackhandViaduct,
  'cross-trestle-switchback': evaluateCrossTrestleSwitchback,
  'tunnel-orbit-whip': evaluateTunnelOrbitWhip,
  'gorge-orbit-feed': evaluateGorgeOrbitFeed,
  'roundhouse-scoop-lock': evaluateRoundhouseScoopLock,
  'plunger-skill-shot': evaluatePlungerSkillShot,
  'bridge-save-timing': evaluateBridgeSaveTiming,
  'live-catch-trap': evaluateLiveCatchTrap,
  'steam-drop-sweep': evaluateSteamDropSweep,
  'rail-drop-sweep': evaluateRailDropSweep,
  'express-upper-flipper': evaluateExpressUpperFlipper,
  'summit-spiral-wireform': evaluateSummitSpiralWireform,
  'coal-bunker-saucer': evaluateCoalBunkerSaucer,
  'alpine-left-standups': evaluateAlpineLeftStandups,
  'alpine-right-standups': evaluateAlpineRightStandups,
  'gorge-spinner-whip': evaluateGorgeSpinnerWhip,
  'backhand-cross-ramp': evaluateBackhandCrossRamp,
  'combo-chain-triple': evaluateComboChainTriple,
  'four-ball-multiball-control': evaluateFourBallMultiballControl,
  'upper-flipper-spiral-feed': evaluateUpperFlipperSpiralFeed,
  'five-dome-steam-churn': evaluateFiveDomeSteamChurn,
  'drop-catch-post-pass': evaluateDropCatchPostPass,
  'summit-rollover-lane-change': evaluateSummitRolloverLaneChange,
  ...MASTER_DRILL_EVALUATORS,
});

/** Evaluate a drill attempt using its dedicated drill grading module. */
export function evaluatePracticeDrill(drillId, metrics = {}) {
  const fn = DRILL_EVALUATORS[drillId];
  return fn ? fn(metrics) : null;
}

export function createPracticeDrillRunner() {
  const state = {
    activeDrill: null,
    progress: 0,
    attempts: 0,
    timeLeft: 0,
    passed: false,
    failed: false,
    completedIds: new Set(),
    bestStars: new Map(),
    lastEvaluation: null,
    lastControlTech: 'cradle',
  };

  function start(drillIdOrIndex) {
    const drill =
      typeof drillIdOrIndex === 'number'
        ? PRACTICE_DRILLS[drillIdOrIndex]
        : PRACTICE_DRILLS.find((d) => d.id === drillIdOrIndex);
    if (!drill) return null;
    state.activeDrill = drill;
    state.progress = 0;
    state.attempts = 1;
    state.timeLeft = drill.timeLimitSec;
    state.passed = false;
    state.failed = false;
    state.lastEvaluation = null;
    state.lastControlTech = 'cradle';
    return drill;
  }

  function recordEvent(kind, payload = {}) {
    const d = state.activeDrill;
    if (!d || state.passed || state.failed) return { progressed: false, passed: false };

    const g = d.goal;
    let delta = 0;
    if (g.type === 'ramp' && kind === 'ramp-made' && (g.target === 'any' || payload.id === g.target)) delta = 1;
    else if (g.type === 'cross-ramp' && kind === 'cross-ramp') delta = 1;
    else if (g.type === 'shot' && kind === 'shot' && payload.id === g.target) delta = 1;
    else if (g.type === 'saucer' && kind === 'saucer' && payload.id === g.target) delta = 1;
    else if (g.type === 'standup-bank' && kind === 'standup-target' && (g.target === 'any' || payload.bank === g.target)) delta = 1;
    else if (g.type === 'spinner-clicks' && kind === 'spinner-click' && (g.target === 'any' || payload.spinnerId === g.target)) {
      delta = Math.max(1, Number(payload.clicks) || 1);
    } else if (g.type === 'named-combo' && kind === 'named-combo') delta = 1;
    else if (g.type === 'four-shot-combo' && kind === 'named-combo' && (payload.length ?? 0) >= 4) delta = 1;
    else if (g.type === 'bumper-hits' && kind === 'bumper') delta = 1;
    else if (g.type === 'signal-bumper' && kind === 'bumper' && payload.tier === 'signal') delta = 1;
    else if (g.type === 'saucer-or-scoop' && (kind === 'saucer' || (kind === 'shot' && payload.id === 'roundhouse'))) delta = 1;
    else if (g.type === 'slingshot-recover' && (kind === 'slingshot' || kind === 'live-catch' || kind === 'cradle' || kind === 'drop-catch')) delta = 1;
    else if (g.type === 'top-lane-complete' && kind === 'top-lane-complete') delta = 1;
    else if (g.type === 'skill-shot' && kind === 'skill-shot') delta = 1;
    else if (g.type === 'bridge-save' && kind === 'bridge-save') delta = 1;
    else if (g.type === 'control' && (kind === 'live-catch' || kind === 'cradle' || kind === 'drop-catch' || kind === 'post-pass')) {
      delta = 1;
      state.lastControlTech = kind;
    } else if (g.type === 'drop-bank-hits' && kind === 'drop-target' && payload.bank === g.target) delta = 1;
    else if (g.type === 'bumper-or-ramp' && (kind === 'bumper' || kind === 'ramp-made')) delta = 1;

    if (delta <= 0) return { progressed: false, passed: false };

    state.progress = Math.min(g.count, state.progress + delta);
    if (state.progress >= g.count) {
      state.passed = true;
      state.completedIds.add(d.id);
      const evaluation = evaluatePracticeDrill(d.id, {
        passed: true,
        timeLeftSec: state.timeLeft,
        attempts: state.attempts,
        technique: state.lastControlTech,
        isSuper: Boolean(payload.super),
      });
      state.lastEvaluation = evaluation;
      if (evaluation && evaluation.stars > (state.bestStars.get(d.id) ?? 0)) {
        state.bestStars.set(d.id, evaluation.stars);
      }
      return { progressed: true, passed: true, drill: d, evaluation };
    }
    return { progressed: true, passed: false, drill: d };
  }

  function onDrillDrain() {
    if (!state.activeDrill || state.passed) return false;
    state.attempts += 1;
    return true; // caller re-serves the ball to drill.spawn while timer remains
  }

  function update(dt) {
    if (!state.activeDrill || state.passed || state.failed) return { failed: false };
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft === 0) {
      state.failed = true;
      state.lastEvaluation = evaluatePracticeDrill(state.activeDrill.id, {
        passed: false,
        timeLeftSec: 0,
        attempts: state.attempts,
      });
      return { failed: true, drill: state.activeDrill, evaluation: state.lastEvaluation };
    }
    return { failed: false };
  }

  function stop() {
    state.activeDrill = null;
    state.progress = 0;
    state.timeLeft = 0;
    state.passed = false;
    state.failed = false;
    state.lastEvaluation = null;
  }

  function snapshot() {
    const d = state.activeDrill;
    return {
      active: d !== null,
      drill: d,
      progress: state.progress,
      goalCount: d ? d.goal.count : 0,
      attempts: state.attempts,
      timeLeft: state.timeLeft,
      passed: state.passed,
      failed: state.failed,
      lastEvaluation: state.lastEvaluation,
      completedCount: state.completedIds.size,
      totalDrills: PRACTICE_DRILLS.length,
      catalog: PRACTICE_DRILLS.map((item) => ({
        id: item.id,
        title: item.title,
        difficulty: item.difficulty,
        category: item.category,
        parTimeSec: item.parTimeSec,
        parScore: item.parScore,
        stars: state.bestStars.get(item.id) ?? 0,
        completed: state.completedIds.has(item.id),
      })),
    };
  }

  return {
    start,
    recordEvent,
    onDrillDrain,
    update,
    stop,
    snapshot,
  };
}
