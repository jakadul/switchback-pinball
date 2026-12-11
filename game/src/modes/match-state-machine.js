// Master SWITCHBACK match state machine & clean public API `createGameRules(layout, options)`.
// Wires the 480Hz physics table, 24 named shots, 94 playfield LED inserts, 96 named combos,
// 12 multiball modes, 4 wizard modes, 72 timetable legs (12 lines) + 72 station awards,
// 80 trophies, 36 conductor ranks (to 25M), 10x bonus ladder, 36 shot drills, and 480Hz replay tape.
import { PHYSICS, mulberry32 } from '../core/math-and-constants.js';
import { createSwitchbackSequence } from '../rules/switchback-route-sequence.js';
import { createHeadlampController } from '../rules/headlamp-picks-the-lit-shot.js';
import { createSteamGauge } from '../rules/steam-pressure-multiplier.js';
import { createBridgeSaveController } from '../rules/burn-steam-bridge-save.js';
import { createKickbackRelight } from '../rules/left-kickback-relight.js';
import { createRoundhouseLocks } from '../rules/roundhouse-car-locks.js';
import { createFreightConsist } from '../rules/freight-consist-haul-or-deliver.js';
import { createBallSaveAndTilt } from '../rules/ball-save-and-tilt.js';
import { createDropBanksLogic } from '../rules/drop-target-banks-logic.js';
import { createTopRolloverLanes } from '../rules/top-rollover-lane-change.js';
import { createSkillShotAndCombos } from '../rules/skill-shot-and-combo-chains.js';
import { createBallControlTracker } from '../rules/live-catch-and-cradle-tracker.js';
import { createSpinnerAndOrbitLoop } from '../rules/spinner-and-orbit-loop.js';
import { createBonusTallyRunner } from '../rules/end-of-ball-bonus-tally.js';
import { createAlpineRoutesEngine } from './alpine-routes-mission-engine.js';
import { createRampJackpotTracker } from './jackpot-on-lit-ramps.js';
import { createExpressMultiball } from './express-multiball.js';
import { createSummitWizardMode } from './summit-wizard-mode.js';
import { createChallengeTracker } from './sixteen-table-challenges.js';
import { createPracticeDrillRunner } from './twelve-practice-shot-drills.js';
import { createConductorLeaderboard } from './conductor-leaderboard-and-grades.js';
import { assemblePhysicsTable } from './table-physics-assembly.js';
import { createPhysicsEventRouter } from './physics-event-router.js';
import { TABLE_SCOPE_COUNTS, buildMatchSnapshot } from './match-snapshot-builder.js';
import { createBallLifecycleController } from './ball-lifecycle-controller.js';
import { createAlpineComboLedger } from '../combos/combo-ledger-tracker.js';
import { createMultiballModeManager } from '../multiballs/multiball-mode-manager.js';
import { createWizardQualificationTracker } from '../wizards/wizard-qualification-tracker.js';
import { createAlpineTimetableEngine } from '../timetables/alpine-timetable-engine.js';
import { createCareerAccoladesLedger } from '../trophies/career-accolades-ledger.js';
import { createRecordedControlTape, TAPE_ACTIONS } from '../replay/recorded-control-tape.js';
import { createTapePlaybackDriver } from '../replay/tape-playback-driver.js';
import { createShotAccuracyTracker } from '../telemetry/shot-accuracy-tracker.js';
import { createFlipperZoneHeatmap } from '../telemetry/flipper-zone-heatmap.js';
import { createRampVelocityHistogram } from '../telemetry/ramp-velocity-histogram.js';
import { createCradleControlAnalytics } from '../telemetry/cradle-control-analytics.js';
import { createDrainForensicsLog } from '../telemetry/drain-forensics-log.js';
import { createSwitchbackStreakRecorder } from '../telemetry/switchback-streak-recorder.js';
import { createBallTimelineLedger } from '../telemetry/ball-timeline-ledger.js';
import { createOperatorAuditAssembler } from '../telemetry/operator-audit-summary.js';
import { createBallSpinAndRailCurveTracker } from '../mechanics/ball-spin-and-rail-curve.js';
import { createSolenoidCoilSnapProfiler } from '../mechanics/solenoid-coil-snap-profile.js';
import { createRubberElasticityController } from '../mechanics/rubber-elasticity-tuning.js';
import { createCrossingRampDiverterGate } from '../mechanics/crossing-ramp-diverter-gate.js';
import { createUpperFlipperExpressAnalyzer } from '../mechanics/upper-flipper-express-timing.js';
import { createBallSearchRecovery } from '../mechanics/ball-search-recovery.js';
import { createOperatorPresetController } from '../mechanics/operator-rule-presets.js';
import { createAttractLightshowSequencer } from '../mechanics/attract-lightshow-sequencer.js';
import { createCalloutPriorityQueue } from '../mechanics/callout-priority-queue.js';
import { createCabinetTiltDamper } from '../mechanics/cabinet-tilt-damper.js';

export { TABLE_SCOPE_COUNTS };

export const GAME_PHASES = Object.freeze([
  'attract', 'ready', 'playing', 'multiball', 'wizard', 'end-of-ball', 'game-over', 'drill-mode',
]);

/** Create the complete SWITCHBACK rules + 480Hz physics engine. */
export function createGameRules(layoutInput = null, options = {}) {
  const dropBanks = createDropBanksLogic(layoutInput?.DROP_BANKS);
  const roundhouse = createRoundhouseLocks(layoutInput?.ROUNDHOUSE);
  const freight = createFreightConsist();
  const physics = assemblePhysicsTable(layoutInput, {
    dropBankFamily: dropBanks.family,
    scoopFamily: roundhouse.family,
  });

  const sequence = createSwitchbackSequence();
  const headlamp = createHeadlampController(sequence, physics.layout);
  const steam = createSteamGauge();
  const bridgeSave = createBridgeSaveController(steam, physics.drain);
  const kickback = createKickbackRelight(physics.drain);
  const ballSaveTilt = createBallSaveAndTilt();
  const topLanes = createTopRolloverLanes(physics.layout.TOP_LANES);
  const skillCombo = createSkillShotAndCombos();
  const control = createBallControlTracker();
  const spinner = createSpinnerAndOrbitLoop();
  const bonusTally = createBonusTallyRunner();

  const routes = createAlpineRoutesEngine();
  const jackpots = createRampJackpotTracker();
  const multiball = createExpressMultiball(jackpots);
  const multiballManager = createMultiballModeManager(multiball);
  const wizard = createSummitWizardMode();
  const wizardTracker = createWizardQualificationTracker();
  const alpineCombos = createAlpineComboLedger();
  const timetables = createAlpineTimetableEngine();
  const accolades = createCareerAccoladesLedger();
  const replayTape = createRecordedControlTape();
  const tapePlayback = createTapePlaybackDriver();
  const leaderboard = createConductorLeaderboard();
  const challenges = createChallengeTracker(leaderboard.snapshot().completedChallenges);
  const drills = createPracticeDrillRunner();

  const telemetryTrackers = {
    accuracy: createShotAccuracyTracker(),
    heatmap: createFlipperZoneHeatmap(),
    ramps: createRampVelocityHistogram(),
    control: createCradleControlAnalytics(),
    drains: createDrainForensicsLog(),
    streaks: createSwitchbackStreakRecorder(),
    timeline: createBallTimelineLedger(),
  };
  const telemetryAudit = createOperatorAuditAssembler(telemetryTrackers);

  const mechanics = {
    ballSpin: createBallSpinAndRailCurveTracker(),
    solenoids: createSolenoidCoilSnapProfiler(),
    rubber: createRubberElasticityController('factory-silicone'),
    crossingGate: createCrossingRampDiverterGate(),
    upperExpress: createUpperFlipperExpressAnalyzer(),
    ballSearch: createBallSearchRecovery(),
    operatorPresets: createOperatorPresetController(options.preset ?? 'standard'),
    attractShow: createAttractLightshowSequencer(),
    calloutQueue: createCalloutPriorityQueue(),
    tiltDamper: createCabinetTiltDamper(),
  };

  const listeners = new Set();
  const recentCallouts = [];
  let rng = mulberry32(options.seed ?? 1);

  const match = {
    phase: 'attract',
    paused: false,
    score: 0,
    ballNumber: 1,
    ballsPerMatch: options.ballsPerMatch ?? 3,
    tick: 0,
    elapsed: 0,
    attractClock: 0,
    ballEnteredPlay: false,
    rampsThisBall: 0,
    rampsTotal: 0,
    summitSpiralsTotal: 0,
    litShotsTotal: 0,
    peakSteamThisBall: 1,
    lastMatchResult: null,
  };

  function emit(out, event) {
    out.push(event);
    for (const fn of listeners) fn(event);
  }

  function addCallout(out, code, title, subtitle = '', points = 0) {
    const item = { code, title, subtitle, points, time: match.elapsed };
    mechanics.calloutQueue.enqueue(item);
    recentCallouts.unshift(item);
    if (recentCallouts.length > 6) recentCallouts.pop();
    emit(out, { type: 'callout', ...item });
  }

  function addScore(out, points, source) {
    if (points <= 0 || ballSaveTilt.snapshot().tilted) return;
    match.score += points;
    if (multiball.snapshot().active) multiball.addScore(points);
    if (multiballManager.isAnyActive()) multiballManager.addScore(points);
    emit(out, { type: 'score', points, total: match.score, source });
  }

  function syncHeadlampFlags() {
    const mb = multiball.snapshot();
    const mbAny = mb.active || multiballManager.isAnyActive();
    const wzAny = wizard.snapshot().active || wizardTracker.isActive();
    const rt = routes.snapshot();
    const rh = roundhouse.snapshot();
    headlamp.setModeFlags({
      allGreen: mbAny,
      goldMode: wzAny,
      lockLit: mb.active ? mb.jackpot.superJackpotLit : rh.lockQualified || headlamp.snapshot().litShotId === 'roundhouse',
      routeTargets: rt.activeRoute ? rt.activeRoute.targets : [],
    });
  }

  const sharedCtx = {
    physics, match, sequence, headlamp, steam, bridgeSave, kickback, roundhouse, freight, ballSaveTilt,
    dropBanks, topLanes, skillCombo, control, spinner, bonusTally, routes, jackpots, multiball,
    multiballManager, wizard, wizardTracker, alpineCombos, timetables, accolades, replayTape,
    tapePlayback, challenges, drills, leaderboard, telemetryTrackers, telemetryAudit, mechanics,
    recentCallouts, setSeed: (seed) => { rng = mulberry32(seed); },
    emit, addCallout, addScore, syncHeadlampFlags,
  };

  const lifecycle = createBallLifecycleController(sharedCtx);

  const router = createPhysicsEventRouter({
    ...sharedCtx,
    telemetry: telemetryTrackers,
    spawnAutoMultiballExtra: lifecycle.spawnAutoMultiballExtra,
    triggerExtraMultiballStart: lifecycle.triggerExtraMultiballStart,
    triggerMultiballStart: lifecycle.triggerMultiballStart,
    triggerWizardStart: lifecycle.triggerWizardStart,
    checkAllWizardQualifications: lifecycle.checkAllWizardQualifications,
    handleDrain: lifecycle.handleDrain,
  });

  function stepFixed(out = []) {
    if (match.paused) return out;
    const dt = PHYSICS.dt;
    match.tick += 1;
    match.elapsed += dt;

    if (tapePlayback.snapshot().active) tapePlayback.stepOneTick(api, match.tick);

    if (match.phase === 'attract') {
      match.attractClock += dt;
      mechanics.attractShow.update(dt, { isAttract: true });
      if (Math.floor(match.attractClock / 2.2) !== Math.floor((match.attractClock - dt) / 2.2)) {
        const shots = physics.layout.SHOTS;
        headlamp.pointAt(shots[Math.floor(match.attractClock / 2.2) % shots.length].id, { countTurn: false });
      }
      headlamp.update(dt);
      return out;
    }

    if (match.phase === 'end-of-ball') {
      headlamp.update(dt);
      const tRes = bonusTally.update(dt);
      if (tRes.event === 'line') emit(out, { type: 'bonus-line', ...tRes });
      else if (tRes.event === 'total') {
        if (!tRes.tilted && tRes.totalBonus > 0) addScore(out, tRes.totalBonus, 'end-of-ball-bonus');
        emit(out, { type: 'bonus-total', ...tRes });
      } else if (tRes.done) lifecycle.finishBallAfterTally(out);
      return out;
    }

    if (match.phase === 'game-over') {
      headlamp.update(dt);
      return out;
    }

    const rawEvents = [];
    physics.solver.stepFixed(physics.balls, rawEvents);
    physics.tickTrails();
    for (const ev of rawEvents) router.processPhysicsEvent(ev, out);

    router.stepSubsystems(dt, out);
    lifecycle.evaluateChallenges(out);
    syncHeadlampFlags();
    return out;
  }

  let accumulator = 0;
  function step(seconds) {
    const out = [];
    if (match.paused) return { steps: 0, events: out, phase: match.phase };
    accumulator = Math.min(accumulator + seconds, PHYSICS.dt * PHYSICS.maxStepsPerFrame);
    let steps = 0;
    while (accumulator >= PHYSICS.dt) {
      stepFixed(out);
      accumulator -= PHYSICS.dt;
      steps += 1;
    }
    return { steps, events: out, phase: match.phase };
  }

  function setFlipper(side, pressed) {
    const out = [];
    if (match.phase === 'end-of-ball' && pressed) {
      const payout = bonusTally.finishImmediately();
      if (payout > 0) addScore(out, payout, 'end-of-ball-bonus');
      lifecycle.finishBallAfterTally(out);
      return out;
    }
    if (ballSaveTilt.snapshot().tilted) {
      physics.flippers.press(side, false);
      return out;
    }
    replayTape.record(match.tick, TAPE_ACTIONS.flipper, { side, pressed: Boolean(pressed) });
    const wasPressed = physics.flippers.flippers.some((f) => f.key === side && f.pressed);
    physics.flippers.press(side, pressed);
    control.onFlipperButton(side, pressed);
    if (pressed && !wasPressed) {
      topLanes.rotate(side);
      mechanics.solenoids.fire(side === 'left' ? 'flipper-left' : 'flipper-right', { hold: true });
      if (side === 'right') mechanics.solenoids.fire('flipper-express', { hold: true });
      telemetryTrackers.control.recordFlipPress(side, match.elapsed);
      telemetryTrackers.accuracy.recordFlipperStrike(match.elapsed, headlamp.snapshot().litShotId);
      emit(out, { type: 'flipper-press', side });
    } else if (!pressed && wasPressed) {
      mechanics.solenoids.release(side === 'left' ? 'flipper-left' : 'flipper-right');
      if (side === 'right') mechanics.solenoids.release('flipper-express');
      emit(out, { type: 'flipper-release', side });
    }
    return out;
  }

  function setPlungerHeld(held) {
    const raw = [];
    const out = [];
    if (match.phase === 'attract' && !held) return lifecycle.startMatch();
    replayTape.record(match.tick, TAPE_ACTIONS.plungerHeld, { held: Boolean(held) });
    physics.plunger.setHeld(held, physics.balls, raw);
    for (const ev of raw) router.processPhysicsEvent(ev, out);
    return out;
  }

  function launchPlunger(pull = 0.72) {
    const raw = [];
    const out = [];
    replayTape.record(match.tick, TAPE_ACTIONS.plungerLaunch, { pull });
    physics.plunger.state.pull = Math.max(0.05, Math.min(1, pull));
    physics.plunger.state.held = true;
    physics.plunger.setHeld(false, physics.balls, raw);
    for (const ev of raw) router.processPhysicsEvent(ev, out);
    return out;
  }

  function burnSteamBridge() {
    const out = [];
    replayTape.record(match.tick, TAPE_ACTIONS.bridgeSave, {});
    const playable = match.phase === 'playing' || match.phase === 'multiball' || match.phase === 'wizard' || match.phase === 'drill-mode';
    const res = bridgeSave.trigger({ playing: playable, tilted: ballSaveTilt.snapshot().tilted });
    if (res.ok) {
      mechanics.solenoids.fire('bridge-actuator', { hold: true });
      telemetryTrackers.streaks.recordSteamBurn();
      addCallout(out, 'bridge-raise', 'BRASS BRIDGE RAISED (8s)', `STEAM ${res.beforeMultiplier}× → ${res.afterMultiplier}×`);
      emit(out, { type: 'bridge-raise', ...res });
    } else {
      emit(out, { type: 'bridge-refused', ...res });
    }
    return res;
  }

  function nudge(dx, dy, strength = 1) {
    const out = [];
    replayTape.record(match.tick, TAPE_ACTIONS.nudge, { dx, dy, strength });
    const res = ballSaveTilt.applyNudge(dx, dy, physics.balls, { strength });
    if (res.ok) { mechanics.tiltDamper.recordNudge(); emit(out, { type: 'nudge', ...res }); }
    if (res.warning) {
      addCallout(out, 'tilt-warning', 'DANGER — TILT WARNING', `${res.warnings}/2`);
      emit(out, { type: 'tilt-warning', warnings: res.warnings });
    } else if (res.tilted) {
      physics.flippers.press('left', false);
      physics.flippers.press('right', false);
      addCallout(out, 'tilt', 'TILT!', 'FLIPPERS LOCKED');
      emit(out, { type: 'tilt' });
    }
    return res;
  }

  function setOperatorPreset(presetId) {
    const preset = mechanics.operatorPresets.setPreset(presetId);
    if (!preset) return null;
    mechanics.rubber.setProfile(preset.rubberProfile);
    if (match.phase === 'attract' || match.phase === 'game-over') match.ballsPerMatch = preset.ballsPerMatch;
    return preset;
  }

  const api = {
    physics,
    startMatch: lifecycle.startMatch,
    startDrill: lifecycle.startDrill,
    exitDrill: lifecycle.exitDrill,
    step,
    stepFixed,
    setFlipper,
    setPlungerHeld,
    launchPlunger,
    burnSteamBridge,
    nudge,
    setOperatorPreset,
    setRubberProfile: (profileId) => mechanics.rubber.setProfile(profileId),
    setPlayerInitials: (initials) => leaderboard.updateInitials(initials, match.score),
    setPaused: (p) => { match.paused = Boolean(p); },
    togglePause: () => { match.paused = !match.paused; return match.paused; },
    exportReplayTape: () => replayTape.exportTape(),
    startReplayPlayback: (tape) => tapePlayback.load(tape),
    stopReplayPlayback: () => tapePlayback.stop(),
    onEvent: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    getSnapshot: () => buildMatchSnapshot(sharedCtx),
    rng: () => rng(),
  };

  return api;
}
