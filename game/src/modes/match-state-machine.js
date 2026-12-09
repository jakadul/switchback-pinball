// Master SWITCHBACK match state machine & clean public API `createGameRules(layout, options)`.
// Wires the 240Hz physics table, all 14 rule modules, and all game modes (Express Multiball,
// 6 Alpine Routes, Summit Wizard Mode, 16 Challenges, 12 Practice Drills, Conductor Leaderboard).
// Phases: 'attract' | 'ready' | 'playing' | 'multiball' | 'wizard' | 'end-of-ball' | 'game-over' | 'drill-mode'.
import { PHYSICS, TABLE, mulberry32 } from '../core/math-and-constants.js';
import { predictFeed } from '../physics/predictable-inlane-guides.js';
import { createSwitchbackSequence } from '../rules/switchback-route-sequence.js';
import { createHeadlampController } from '../rules/headlamp-picks-the-lit-shot.js';
import { createSteamGauge } from '../rules/steam-pressure-multiplier.js';
import { createBridgeSaveController } from '../rules/burn-steam-bridge-save.js';
import { createKickbackRelight } from '../rules/left-kickback-relight.js';
import { createRoundhouseLocks } from '../rules/roundhouse-car-locks.js';
import { createBallSaveAndTilt, BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';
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

export const GAME_PHASES = Object.freeze([
  'attract', 'ready', 'playing', 'multiball', 'wizard', 'end-of-ball', 'game-over', 'drill-mode',
]);

/** Create the complete SWITCHBACK rules + 240Hz physics engine. */
export function createGameRules(layoutInput = null, options = {}) {
  const dropBanks = createDropBanksLogic(layoutInput?.DROP_BANKS);
  const roundhouse = createRoundhouseLocks(layoutInput?.ROUNDHOUSE);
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
  const wizard = createSummitWizardMode();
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
    emit(out, { type: 'score', points, total: match.score, source });
  }

  function syncHeadlampFlags() {
    const mb = multiball.snapshot();
    const wz = wizard.snapshot();
    const rt = routes.snapshot();
    const rh = roundhouse.snapshot();
    headlamp.setModeFlags({
      allGreen: mb.active,
      goldMode: wz.active,
      lockLit: mb.active ? mb.jackpot.superJackpotLit : rh.lockQualified || headlamp.snapshot().litShotId === 'roundhouse',
      routeTargets: rt.activeRoute ? rt.activeRoute.targets : [],
    });
  }

  function collectMetrics() {
    const st = steam.snapshot();
    const db = dropBanks.snapshot();
    const ctrl = control.snapshot();
    const sp = spinner.snapshot();
    const sk = skillCombo.snapshot();
    const rh = roundhouse.snapshot();
    const br = bridgeSave.snapshot();
    const kb = kickback.snapshot();
    const jp = jackpots.snapshot();
    const seq = sequence.snapshot();
    const wz = wizard.snapshot();
    return {
      litShots: match.litShotsTotal,
      switchbackLaps: seq.laps,
      peakSteam: st.peakMultiplier,
      bridgeSaves: br.savesTotal,
      kickbackRelights: kb.relightsTotal,
      steamBanks: db.steam.completions,
      railBanks: db.rail.completions,
      skillShots: sk.skillShotsTotal,
      controlSkills: ctrl.totalSkills,
      bestCombo: sk.bestCombo,
      spinnerSpins: sp.spinsTotal,
      carsLocked: rh.totalLocksAllGame,
      multiballs: rh.multiballsStarted,
      doubleJackpots: jp.doubleJackpotsCollected,
      wizardRuns: wz.completedCount + (wz.active ? 1 : 0),
    };
  }

  function evaluateChallenges(out) {
    if (match.phase === 'drill-mode' || match.phase === 'attract') return;
    const newly = challenges.evaluate(collectMetrics());
    for (const c of newly) {
      addScore(out, c.points, `challenge:${c.id}`);
      addCallout(out, 'challenge', `CHALLENGE: ${c.title}`, c.tier.toUpperCase(), c.points);
      emit(out, { type: 'challenge-complete', challenge: c });
    }
  }

  function spawnAutoMultiballExtra(count, staggerSec) {
    for (let i = 0; i < count; i += 1) {
      const ball = physics.spawnBall(physics.layout.BALL_START.x, physics.layout.BALL_START.y, 0, 0);
      ball.frozen = true;
      physics.plunger.autoLaunch(ball, 0.35 + i * staggerSec);
    }
  }

  function triggerMultiballStart(out) {
    const startRes = multiball.start(physics.activeBalls().length);
    if (!startRes.started) return;
    match.phase = 'multiball';
    const mbGrace = mechanics.operatorPresets.current().multiballBallSaveSec ?? startRes.ballSaveSec;
    ballSaveTilt.armBallSave(mbGrace);
    mechanics.crossingGate.setMode({ multiball: true, wizard: false });
    spawnAutoMultiballExtra(startRes.ballsToSpawn, startRes.staggerSec);
    addCallout(out, 'multiball-start', '3-BALL EXPRESS MULTIBALL!', 'ALL SIGNALS GREEN — SHOOT RAMPS FOR JACKPOT');
    emit(out, { type: 'multiball-start', ballsToSpawn: startRes.ballsToSpawn });
    if (wizard.checkQualification({ routesCompleted: routes.snapshot().completedCount, multiballsStarted: roundhouse.snapshot().multiballsStarted })) {
      emit(out, { type: 'wizard-qualified' });
    }
    syncHeadlampFlags();
  }

  function triggerWizardStart(out) {
    const startRes = wizard.start(physics.activeBalls().length);
    if (!startRes.started) return;
    match.phase = 'wizard';
    steam.setFloorBars(startRes.minSteamFloorBars);
    ballSaveTilt.armBallSave(mechanics.operatorPresets.current().multiballBallSaveSec ?? BALL_SAVE_TUNING.multiballGraceSec);
    mechanics.crossingGate.setMode({ multiball: true, wizard: true });
    spawnAutoMultiballExtra(startRes.ballsToSpawn, 0.55);
    addCallout(out, 'wizard-start', 'SUMMIT EXPRESS WIZARD MODE!', 'ALL SHOTS GOLD · 3× STEAM FLOOR');
    emit(out, { type: 'wizard-start', durationSec: startRes.durationSec });
    syncHeadlampFlags();
  }

  function serveBall(out) {
    physics.clearBalls();
    physics.spawnBall(physics.layout.BALL_START.x, physics.layout.BALL_START.y, 0, 0);
    steam.resetForNewBall();
    bridgeSave.resetForNewBall();
    roundhouse.resetForNewBall();
    ballSaveTilt.resetForNewBall();
    dropBanks.resetForNewBall();
    topLanes.resetForNewBall();
    skillCombo.resetForNewBall();
    control.resetForNewBall();
    spinner.resetForNewBall();
    routes.resetForNewBall();
    mechanics.tiltDamper.resetForNewBall();
    mechanics.ballSearch.reset();
    mechanics.crossingGate.setMode({ multiball: false, wizard: false });
    match.ballEnteredPlay = false;
    match.rampsThisBall = 0;
    match.peakSteamThisBall = 1;
    match.phase = 'ready';
    syncHeadlampFlags();
    telemetryTrackers.timeline.beginBall(match.ballNumber, match.elapsed, match.score);
    emit(out, { type: 'ball-start', ballNumber: match.ballNumber, ballsPerMatch: match.ballsPerMatch });
  }

  function handleDrain(out, drainEvent = null) {
    if (match.phase === 'drill-mode') {
      const drill = drills.snapshot().drill;
      if (drill && drills.onDrillDrain()) {
        physics.clearBalls();
        physics.spawnBall(drill.spawn.x, drill.spawn.y, drill.spawn.vx, drill.spawn.vy);
        if (drill.startSteamBars > 0 && steam.snapshot().bars < drill.startSteamBars) {
          steam.addSteam(drill.startSteamBars - steam.snapshot().bars, { hold: 20 });
        }
        emit(out, { type: 'drill-retry', drill });
      }
      return;
    }

    const inMbOrWiz = multiball.snapshot().active || wizard.snapshot().active;
    const drainBall = drainEvent?.ballId ? physics.findBall(drainEvent.ballId) : null;
    if (ballSaveTilt.consumeBallSaveIfActive({ inMultiball: inMbOrWiz })) {
      telemetryTrackers.drains.recordDrain({
        ballNumber: match.ballNumber,
        x: drainEvent?.x ?? drainBall?.x ?? TABLE.centerX,
        speed: drainEvent?.speed ?? 0,
        elapsedSec: match.elapsed,
        steamBars: steam.snapshot().bars,
        bridgeActive: bridgeSave.snapshot().active,
        kickbackLit: kickback.snapshot().lit,
        tilted: ballSaveTilt.snapshot().tilted,
        ballSaved: true,
        lastContact: drainBall?.lastContact ?? '',
      });
      const saved = physics.spawnBall(physics.layout.BALL_START.x, physics.layout.BALL_START.y, 0, 0);
      saved.frozen = true;
      physics.plunger.autoLaunch(saved, 0.35);
      addCallout(out, 'ball-save', 'BALL SAVED!', 'AUTO-EXPRESS RELAUNCH');
      emit(out, { type: 'ball-save' });
      return;
    }

    telemetryTrackers.drains.recordDrain({
      ballNumber: match.ballNumber,
      x: drainEvent?.x ?? drainBall?.x ?? TABLE.centerX,
      speed: drainEvent?.speed ?? 0,
      elapsedSec: match.elapsed,
      steamBars: steam.snapshot().bars,
      bridgeActive: bridgeSave.snapshot().active,
      kickbackLit: kickback.snapshot().lit,
      tilted: ballSaveTilt.snapshot().tilted,
      ballSaved: false,
      lastContact: drainBall?.lastContact ?? '',
    });

    const remaining = physics.activeBalls().length;
    const queued = physics.plunger.state.autoQueue.length;

    if (multiball.snapshot().active) {
      const mbSync = multiball.syncActiveBalls(remaining, queued);
      if (mbSync.ended) {
        match.phase = remaining > 0 ? 'playing' : 'end-of-ball';
        addCallout(out, 'multiball-end', 'EXPRESS MULTIBALL COMPLETE', `${mbSync.roundScore.toLocaleString()} PTS`);
        emit(out, { type: 'multiball-end', ...mbSync });
        syncHeadlampFlags();
      }
    }

    if (remaining + queued > 0) return;

    if (wizard.snapshot().active) {
      wizard.forceEnd();
      steam.setFloorBars(0);
    }
    match.phase = 'end-of-ball';
    const result = bonusTally.begin({
      rampsMade: match.rampsThisBall,
      peakSteam: match.peakSteamThisBall,
      routesCompleted: routes.snapshot().completedThisBall,
      dropBanksCompleted: dropBanks.snapshot().totalCompletions,
      spinnerSpins: spinner.snapshot().spinsThisBall,
      skillShots: skillCombo.snapshot().skillShotsThisBall,
      bonusMultiplier: topLanes.snapshot().bonusMultiplier,
      tilted: ballSaveTilt.snapshot().tilted,
    });
    emit(out, { type: 'bonus-start', ...result });
  }

  const { processPhysicsEvent } = createPhysicsEventRouter({
    physics, match, headlamp, steam, bridgeSave, kickback, roundhouse, ballSaveTilt,
    dropBanks, topLanes, skillCombo, control, spinner, routes, multiball, wizard, drills,
    telemetry: telemetryTrackers,
    mechanics,
    emit, addCallout, addScore, syncHeadlampFlags, spawnAutoMultiballExtra,
    triggerMultiballStart, triggerWizardStart, handleDrain,
  });

  function finishBallAfterTally(out) {
    telemetryTrackers.timeline.closeBall(match.elapsed, match.score);
    if (match.ballNumber >= match.ballsPerMatch) {
      match.phase = 'game-over';
      match.lastMatchResult = leaderboard.recordMatch({
        score: match.score,
        routesCompleted: routes.snapshot().completedCount,
        peakSteam: steam.snapshot().peakMultiplier,
        controlSkills: control.snapshot().totalSkills,
        multiballs: roundhouse.snapshot().multiballsStarted,
        wizardRuns: wizard.snapshot().completedCount,
        completedChallenges: challenges.snapshot().completedIds,
        completedDrills: drills.snapshot().catalog.filter((d) => d.completed).map((d) => d.id),
      });
      telemetryTrackers.timeline.recordEvent('game-over', `FINAL · GRADE ${match.lastMatchResult.grade}`, {
        ballNumber: match.ballNumber,
        elapsedSec: match.elapsed,
        totalScore: match.score,
      });
      emit(out, { type: 'game-over', score: match.score, result: match.lastMatchResult });
    } else {
      match.ballNumber += 1;
      serveBall(out);
    }
  }

  function startMatch({ ballsPerMatch = null, seed = 1 } = {}) {
    const out = [];
    const preset = mechanics.operatorPresets.current();
    rng = mulberry32(seed);
    match.ballsPerMatch = ballsPerMatch ?? preset.ballsPerMatch ?? 3;
    match.ballNumber = 1;
    match.score = 0;
    match.tick = 0;
    match.elapsed = 0;
    match.rampsTotal = 0;
    match.litShotsTotal = 0;
    match.lastMatchResult = null;
    recentCallouts.length = 0;

    headlamp.reset(); steam.resetAll(); bridgeSave.resetAll(); kickback.resetAll();
    roundhouse.resetAll(); ballSaveTilt.resetAll(); dropBanks.resetAll();
    topLanes.resetAll(); skillCombo.resetAll(); control.resetAll(); spinner.resetAll();
    bonusTally.reset(); routes.resetAll(); multiball.resetAll(); wizard.resetAll();
    challenges.resetMatchHistory(); drills.stop(); telemetryAudit.resetAll();
    mechanics.ballSpin.reset(); mechanics.solenoids.reset(); mechanics.rubber.resetStats();
    mechanics.crossingGate.reset(); mechanics.upperExpress.reset(); mechanics.ballSearch.reset();
    mechanics.calloutQueue.reset(); mechanics.tiltDamper.resetAll();

    serveBall(out);
    return out;
  }

  function startDrill(drillIdOrIndex) {
    const out = [];
    const drill = drills.start(drillIdOrIndex);
    if (!drill) return null;

    physics.clearBalls();
    headlamp.reset(); steam.resetAll(); bridgeSave.resetAll(); ballSaveTilt.resetAll();
    dropBanks.resetAll(); topLanes.resetAll(); skillCombo.resetAll(); control.resetAll();
    spinner.resetAll(); routes.resetAll(); multiball.resetAll(); wizard.resetAll();

    if (drill.startSteamBars > 0) steam.addSteam(drill.startSteamBars, { hold: 20 });
    sequence.prioritizeShot(drill.litShot);
    headlamp.pointAt(drill.litShot, { countTurn: false });
    physics.spawnBall(drill.spawn.x, drill.spawn.y, drill.spawn.vx, drill.spawn.vy);
    match.phase = 'drill-mode';
    match.ballEnteredPlay = drill.spawn.x < TABLE.playWidth;
    syncHeadlampFlags();
    addCallout(out, 'drill-start', `DRILL: ${drill.title}`, drill.hint);
    emit(out, { type: 'drill-start', drill });
    return drill;
  }

  function exitDrill() {
    drills.stop();
    physics.clearBalls();
    match.phase = 'attract';
  }

  function stepFixed(out = []) {
    if (match.paused) return out;
    const dt = PHYSICS.dt;
    match.tick += 1;
    match.elapsed += dt;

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
      } else if (tRes.done) finishBallAfterTally(out);
      return out;
    }

    if (match.phase === 'game-over') {
      headlamp.update(dt);
      return out;
    }

    const rawEvents = [];
    physics.solver.stepFixed(physics.balls, rawEvents);
    physics.tickTrails();
    for (const ev of rawEvents) processPhysicsEvent(ev, out);

    headlamp.update(dt);
    const activePlay = match.phase === 'playing' || match.phase === 'multiball' || match.phase === 'wizard';
    steam.update(dt, { activePlay });
    bridgeSave.update(dt);
    kickback.update(dt);
    for (const name of dropBanks.update(dt)) {
      mechanics.solenoids.fire('drop-bank-reset');
      emit(out, { type: 'drop-bank-reset', bank: name });
    }
    topLanes.update(dt);
    skillCombo.update(dt);
    control.update(dt, physics.flippers.flippers, physics.balls);
    mechanics.ballSpin.update(dt, physics.balls);
    mechanics.solenoids.update(dt);
    mechanics.crossingGate.update(dt);
    mechanics.upperExpress.update(physics.balls);
    mechanics.calloutQueue.update(dt);
    mechanics.attractShow.update(dt, { isAttract: false });
    const anyFlipperHeld = physics.flippers.flippers.some((f) => f.pressed);
    const searchRes = mechanics.ballSearch.update(dt, {
      balls: physics.balls,
      flippersHeld: anyFlipperHeld,
      activePlay,
    });
    if (searchRes.triggered && searchRes.stage) {
      mechanics.solenoids.fire(searchRes.stage.coil);
      emit(out, { type: 'ball-search', stage: searchRes.stage, freedBallId: searchRes.freedBallId });
    }
    const ctrlSnap = control.snapshot();
    telemetryTrackers.control.update(dt, {
      activePlay,
      isCradled: Boolean(ctrlSnap.cradlingSide || ctrlSnap.cradling),
    });
    telemetryTrackers.streaks.update(dt, {
      activePlay,
      steamMultiplier: steam.multiplier(),
    });

    const spinRes = spinner.update(dt, steam.multiplier());
    if (spinRes.clicks > 0) {
      addScore(out, spinRes.points, 'spinner');
      if (spinRes.steamGain > 0) steam.addSteam(spinRes.steamGain);
      emit(out, { type: 'spinner-click', clicks: spinRes.clicks, points: spinRes.points, boosted: spinRes.boosted });
    }

    const tiltUpdate = ballSaveTilt.update(dt, { ballInPlay: match.ballEnteredPlay });
    mechanics.tiltDamper.update(dt, ballSaveTilt.snapshot());
    if (tiltUpdate.warning) {
      addCallout(out, 'tilt-warning', 'DANGER — TILT WARNING', `${ballSaveTilt.snapshot().warnings}/2`);
      emit(out, { type: 'tilt-warning', warnings: tiltUpdate.warnings });
    } else if (tiltUpdate.tilted) {
      physics.flippers.press('left', false);
      physics.flippers.press('right', false);
      addCallout(out, 'tilt', 'TILT!', 'FLIPPERS LOCKED · BONUS FORFEITED');
      emit(out, { type: 'tilt' });
    }

    if (match.phase === 'playing') {
      const rtTick = routes.update(dt);
      if (rtTick.expired && rtTick.route) {
        addCallout(out, 'route-expired', `ROUTE EXPIRED: ${rtTick.route.name}`, 'TRY AGAIN AT NEXT RAMP');
        emit(out, { type: 'route-expired', route: rtTick.route });
      }
    }

    if (multiball.snapshot().active) multiball.update(dt);

    if (wizard.snapshot().active) {
      const wTick = wizard.update(dt, physics.activeBalls().length);
      if (wTick.ended) {
        steam.setFloorBars(0);
        match.phase = physics.activeBalls().length > 0 ? 'playing' : 'end-of-ball';
        addCallout(out, 'wizard-end', 'SUMMIT WIZARD COMPLETE!', `${wTick.totalWizardScore.toLocaleString()} PTS`);
        emit(out, { type: 'wizard-end', ...wTick });
        syncHeadlampFlags();
      }
    }

    if (match.phase === 'drill-mode') {
      const dTick = drills.update(dt);
      if (dTick.failed) {
        addCallout(out, 'drill-fail', `TIME UP: ${dTick.drill.title}`, 'PRESS ENTER TO RETRY');
        emit(out, { type: 'drill-fail', drill: dTick.drill });
      }
    }

    evaluateChallenges(out);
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
      finishBallAfterTally(out);
      return out;
    }
    if (ballSaveTilt.snapshot().tilted) {
      physics.flippers.press(side, false);
      return out;
    }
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
    if (match.phase === 'attract' && !held) return startMatch();
    physics.plunger.setHeld(held, physics.balls, raw);
    for (const ev of raw) processPhysicsEvent(ev, out);
    return out;
  }

  function launchPlunger(pull = 0.72) {
    const raw = [];
    const out = [];
    physics.plunger.state.pull = Math.max(0.05, Math.min(1, pull));
    physics.plunger.state.held = true;
    physics.plunger.setHeld(false, physics.balls, raw);
    for (const ev of raw) processPhysicsEvent(ev, out);
    return out;
  }

  function burnSteamBridge() {
    const out = [];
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
    const res = ballSaveTilt.applyNudge(dx, dy, physics.balls, { strength });
    if (res.ok) {
      mechanics.tiltDamper.recordNudge();
      emit(out, { type: 'nudge', ...res });
    }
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

  function getSnapshot() {
    const active = physics.activeBalls();
    const primaryBall = active[0] ?? null;
    const metrics = collectMetrics();
    return {
      phase: match.phase,
      paused: match.paused,
      score: match.score,
      ballNumber: match.ballNumber,
      ballsPerMatch: match.ballsPerMatch,
      activeBallCount: active.length,
      tick: match.tick,
      elapsed: match.elapsed,
      predictedFeed: primaryBall ? predictFeed(primaryBall, TABLE.centerX) : null,
      balls: active.map((b) => ({
        id: b.id, x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy,
        ramp: b.ramp ? { ...b.ramp } : null,
        rollAngle: b.rollAngle, rollAxisX: b.rollAxisX, rollAxisY: b.rollAxisY,
      })),
      headlamp: headlamp.snapshot(),
      switchback: sequence.snapshot(),
      steam: steam.snapshot(),
      bridge: bridgeSave.snapshot(),
      kickback: kickback.snapshot(),
      roundhouse: roundhouse.snapshot(),
      tilt: ballSaveTilt.snapshot(),
      dropBanks: dropBanks.snapshot(),
      topLanes: topLanes.snapshot(),
      combo: skillCombo.snapshot(),
      control: control.snapshot(),
      spinner: spinner.snapshot(),
      bonus: bonusTally.snapshot(),
      routes: routes.snapshot(),
      multiball: multiball.snapshot(),
      wizard: wizard.snapshot(),
      challenges: challenges.snapshot(metrics),
      drills: drills.snapshot(),
      leaderboard: leaderboard.snapshot(match.score),
      lastMatchResult: match.lastMatchResult,
      callouts: recentCallouts.slice(0, 4),
      telemetry: telemetryAudit.buildAudit({
        score: match.score,
        elapsedSec: match.elapsed,
        routesCompleted: routes.snapshot().completedCount,
        peakSteam: steam.snapshot().peakMultiplier,
        controlSkills: control.snapshot().totalSkills,
        multiballs: roundhouse.snapshot().multiballsStarted,
        wizardRuns: wizard.snapshot().completedCount,
      }),
      mechanics: {
        ballSpin: mechanics.ballSpin.snapshot(primaryBall?.id ?? null),
        solenoids: mechanics.solenoids.snapshot(),
        rubber: mechanics.rubber.snapshot(),
        crossingGate: mechanics.crossingGate.snapshot(),
        upperExpress: mechanics.upperExpress.snapshot(),
        ballSearch: mechanics.ballSearch.snapshot(),
        operatorPresets: mechanics.operatorPresets.snapshot(),
        attractShow: mechanics.attractShow.snapshot(),
        calloutQueue: mechanics.calloutQueue.snapshot(),
        tiltDamper: mechanics.tiltDamper.snapshot(),
      },
    };
  }

  function setOperatorPreset(presetId) {
    const preset = mechanics.operatorPresets.setPreset(presetId);
    if (!preset) return null;
    mechanics.rubber.setProfile(preset.rubberProfile);
    if (match.phase === 'attract' || match.phase === 'game-over') {
      match.ballsPerMatch = preset.ballsPerMatch;
    }
    return preset;
  }

  function setRubberProfile(profileId) {
    return mechanics.rubber.setProfile(profileId);
  }

  return {
    physics,
    startMatch,
    startDrill,
    exitDrill,
    step,
    stepFixed,
    setFlipper,
    setPlungerHeld,
    launchPlunger,
    burnSteamBridge,
    nudge,
    setOperatorPreset,
    setRubberProfile,
    setPlayerInitials: (initials) => leaderboard.updateInitials(initials, match.score),
    setPaused: (p) => { match.paused = Boolean(p); },
    togglePause: () => { match.paused = !match.paused; return match.paused; },
    onEvent: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    getSnapshot,
    rng: () => rng(),
  };
}
