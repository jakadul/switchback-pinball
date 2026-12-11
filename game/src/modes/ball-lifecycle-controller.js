// Ball Lifecycle, Match Start/Reset, Multiball/Wizard Launchers, Drain Handling, and Drill
// Management extracted cleanly from `match-state-machine.js` so no single mode module becomes
// a monolith while keeping every state transition deterministic at 480Hz.
import { TABLE } from '../core/math-and-constants.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';
import { collectMatchMetrics } from './match-snapshot-builder.js';

/**
 * Create the lifecycle controller bound to the shared SWITCHBACK match context.
 */
export function createBallLifecycleController(ctx) {
  const {
    physics,
    match,
    sequence,
    headlamp,
    steam,
    bridgeSave,
    kickback,
    roundhouse,
    freight,
    ballSaveTilt,
    dropBanks,
    topLanes,
    skillCombo,
    control,
    spinner,
    bonusTally,
    routes,
    multiball,
    wizard,
    challenges,
    drills,
    leaderboard,
    telemetryTrackers,
    telemetryAudit,
    mechanics,
    recentCallouts,
    alpineCombos,
    multiballManager,
    wizardTracker,
    timetables,
    accolades,
    replayTape,
    tapePlayback,
    setSeed,
    emit,
    addCallout,
    addScore,
    syncHeadlampFlags,
  } = ctx;

  function evaluateChallenges(out) {
    if (match.phase === 'drill-mode' || match.phase === 'attract') return;
    const metrics = collectMatchMetrics(ctx);
    const newly = challenges.evaluate(metrics);
    for (const c of newly) {
      addScore(out, c.points, `challenge:${c.id}`);
      addCallout(out, 'challenge', `CHALLENGE: ${c.title}`, c.tier.toUpperCase(), c.points);
      emit(out, { type: 'challenge-complete', challenge: c });
    }
    const newTrophies = accolades.evaluate(metrics, challenges.snapshot().completedIds);
    for (const t of newTrophies) {
      addScore(out, t.points, `trophy:${t.id}`);
      addCallout(out, 'trophy', `TROPHY: ${t.title}`, t.tier.toUpperCase(), t.points);
      emit(out, { type: 'trophy-unlocked', trophy: t });
    }
  }

  function checkAllWizardQualifications(out) {
    const routesDone = routes.snapshot().completedCount;
    const mbTotal = Math.max(roundhouse.snapshot().multiballsStarted, multiballManager.snapshot().totalStarted);
    const legsDone = timetables.snapshot().completedLegs;
    const bankSweeps = dropBanks.snapshot().steam.completions + physics.standups.snapshot().completions;

    if (wizard.checkQualification({ routesCompleted: routesDone, multiballsStarted: mbTotal })) {
      emit(out, { type: 'wizard-qualified', wizardId: 'summit-express' });
    }
    const newly = wizardTracker.checkAllQualifications({
      routesCompleted: routesDone,
      multiballsStarted: mbTotal,
      timetableLegsCompleted: legsDone,
      bankSweeps,
    });
    for (const wz of newly) {
      addCallout(out, 'wizard-ready', `${wz.shortName} QUALIFIED!`, 'SHOOT ROUNDHOUSE OR COAL BUNKER');
      emit(out, { type: 'wizard-qualified', wizardId: wz.id, name: wz.name });
    }
  }

  function spawnAutoMultiballExtra(count, staggerSec) {
    for (let i = 0; i < count; i += 1) {
      const ball = physics.spawnBall(physics.layout.BALL_START.x, physics.layout.BALL_START.y, 0, 0);
      ball.frozen = true;
      physics.plunger.autoLaunch(ball, 0.35 + i * staggerSec);
    }
  }

  function triggerExtraMultiballStart(out, startRes) {
    if (!startRes || !startRes.started) return;
    match.phase = 'multiball';
    const mbGrace = mechanics.operatorPresets.current().multiballBallSaveSec ?? startRes.ballSaveSec;
    ballSaveTilt.armBallSave(mbGrace);
    mechanics.crossingGate.setMode({ multiball: true, wizard: false });
    spawnAutoMultiballExtra(startRes.ballsToSpawn, startRes.staggerSec ?? 0.55);
    addCallout(out, 'multiball-start', `${startRes.name}!`, `${startRes.targetBallCount}-BALL MULTIBALL ACTIVE`);
    emit(out, { type: 'multiball-start', modeId: startRes.modeId, ballsToSpawn: startRes.ballsToSpawn });
    checkAllWizardQualifications(out);
    syncHeadlampFlags();
  }

  function triggerMultiballStart(out) {
    const startRes = multiball.start(physics.activeBalls().length);
    if (!startRes.started) return;
    multiballManager.markExpressStarted();
    match.phase = 'multiball';
    const mbGrace = mechanics.operatorPresets.current().multiballBallSaveSec ?? startRes.ballSaveSec;
    ballSaveTilt.armBallSave(mbGrace);
    mechanics.crossingGate.setMode({ multiball: true, wizard: false });
    spawnAutoMultiballExtra(startRes.ballsToSpawn, startRes.staggerSec);
    addCallout(out, 'multiball-start', '3-BALL EXPRESS MULTIBALL!', 'ALL SIGNALS GREEN — SHOOT RAMPS FOR JACKPOT');
    emit(out, { type: 'multiball-start', modeId: 'roundhouse-3ball-express', ballsToSpawn: startRes.ballsToSpawn });
    checkAllWizardQualifications(out);
    syncHeadlampFlags();
  }

  function triggerWizardStart(out, preferredWizardId = null) {
    const nextMultiWiz = preferredWizardId ?? wizardTracker.nextQualifiedWizard()?.id ?? null;
    if (nextMultiWiz) {
      const wRes = wizardTracker.start(nextMultiWiz, physics.activeBalls().length);
      if (wRes.started) {
        match.phase = 'wizard';
        steam.setFloorBars(wRes.minSteamFloorBars);
        ballSaveTilt.armBallSave(mechanics.operatorPresets.current().multiballBallSaveSec ?? BALL_SAVE_TUNING.multiballGraceSec);
        mechanics.crossingGate.setMode({ multiball: true, wizard: true });
        spawnAutoMultiballExtra(wRes.ballsToSpawn, 0.5);
        addCallout(out, 'wizard-start', `${wRes.name}!`, `GOLD WIZARD MODE · ${wRes.minSteamFloorBars + 1}× STEAM FLOOR`);
        emit(out, { type: 'wizard-start', wizardId: wRes.wizardId, durationSec: wRes.durationSec });
        syncHeadlampFlags();
        return;
      }
    }

    const startRes = wizard.start(physics.activeBalls().length);
    if (!startRes.started) return;
    match.phase = 'wizard';
    steam.setFloorBars(startRes.minSteamFloorBars);
    ballSaveTilt.armBallSave(mechanics.operatorPresets.current().multiballBallSaveSec ?? BALL_SAVE_TUNING.multiballGraceSec);
    mechanics.crossingGate.setMode({ multiball: true, wizard: true });
    spawnAutoMultiballExtra(startRes.ballsToSpawn, 0.55);
    addCallout(out, 'wizard-start', 'SUMMIT EXPRESS WIZARD MODE!', 'ALL SHOTS GOLD · 3× STEAM FLOOR');
    emit(out, { type: 'wizard-start', wizardId: 'summit-express', durationSec: startRes.durationSec });
    syncHeadlampFlags();
  }

  function serveBall(out) {
    physics.clearBalls();
    physics.spawnBall(physics.layout.BALL_START.x, physics.layout.BALL_START.y, 0, 0);
    physics.coalBunker.resetForNewBall();
    physics.standups.resetForNewBall();
    steam.resetForNewBall();
    bridgeSave.resetForNewBall();
    roundhouse.resetForNewBall();
    ballSaveTilt.resetForNewBall();
    dropBanks.resetForNewBall();
    topLanes.resetForNewBall();
    const carriedX = accolades.onNextBall();
    if (carriedX > 1) topLanes.incrementBonusMultiplier(carriedX - 1);
    accolades.syncBonusMultiplier(topLanes.snapshot().bonusMultiplier);
    skillCombo.resetForNewBall();
    alpineCombos.resetForNewBall();
    control.resetForNewBall();
    spinner.resetForNewBall();
    routes.resetForNewBall();
    timetables.resetForNewBall();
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
        if (drill.spawnExtraBalls > 0) spawnAutoMultiballExtra(drill.spawnExtraBalls, 0.35);
        if (drill.startSteamBars > 0 && steam.snapshot().bars < drill.startSteamBars) {
          steam.addSteam(drill.startSteamBars - steam.snapshot().bars, { hold: 20 });
        }
        emit(out, { type: 'drill-retry', drill });
      }
      return;
    }

    const inMbOrWiz = multiball.snapshot().active || multiballManager.isAnyActive() || wizard.snapshot().active || wizardTracker.isActive();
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
        multiballManager.syncActiveBalls(remaining, queued);
        match.phase = remaining > 0 ? 'playing' : 'end-of-ball';
        addCallout(out, 'multiball-end', 'EXPRESS MULTIBALL COMPLETE', `${mbSync.roundScore.toLocaleString()} PTS`);
        emit(out, { type: 'multiball-end', ...mbSync });
        syncHeadlampFlags();
      }
    } else if (multiballManager.isAnyActive()) {
      const extraSync = multiballManager.syncActiveBalls(remaining, queued);
      if (extraSync.ended) {
        match.phase = remaining > 0 ? 'playing' : 'end-of-ball';
        addCallout(out, 'multiball-end', `${extraSync.name ?? 'MULTIBALL'} COMPLETE`, `${(extraSync.roundScore ?? 0).toLocaleString()} PTS`);
        emit(out, { type: 'multiball-end', ...extraSync });
        syncHeadlampFlags();
      }
    }

    if (remaining + queued > 0) return;

    // The last ball is gone with cars still coupled: the train runs away and its load is lost.
    const lost = freight?.runaway(match.ballNumber, steam.multiplier());
    if (lost) {
      addCallout(out, 'freight-runaway', `RUNAWAY! ${lost.cars} CARS LOST`, `${lost.unpaid.toLocaleString()} NEVER DELIVERED`);
      telemetryTrackers.timeline.recordEvent('freight-runaway', `RUNAWAY ${lost.cars} CARS`, {
        ballNumber: match.ballNumber, elapsedSec: match.elapsed, scoreDelta: 0, totalScore: match.score,
      });
      emit(out, { type: 'freight-runaway', ...lost });
    }

    if (wizard.snapshot().active) {
      wizard.forceEnd();
      steam.setFloorBars(0);
    }
    if (wizardTracker.isActive()) {
      wizardTracker.forceEnd();
      steam.setFloorBars(0);
    }

    replayTape.markCheckpoint(match.tick, match.score, match.ballNumber);
    match.phase = 'end-of-ball';
    const result = bonusTally.begin({
      rampsMade: match.rampsThisBall,
      peakSteam: match.peakSteamThisBall,
      routesCompleted: routes.snapshot().completedThisBall,
      dropBanksCompleted: dropBanks.snapshot().totalCompletions + physics.standups.snapshot().completions,
      spinnerSpins: spinner.snapshot().spinsThisBall,
      skillShots: skillCombo.snapshot().skillShotsThisBall,
      bonusMultiplier: topLanes.snapshot().bonusMultiplier,
      tilted: ballSaveTilt.snapshot().tilted,
    });
    emit(out, { type: 'bonus-start', ...result });
  }

  function finishBallAfterTally(out) {
    telemetryTrackers.timeline.closeBall(match.elapsed, match.score);
    if (match.ballNumber >= match.ballsPerMatch) {
      match.phase = 'game-over';
      replayTape.stopRecording(match.tick, match.score);
      accolades.recordMatchEnd(match.score);
      match.lastMatchResult = leaderboard.recordMatch({
        score: match.score,
        routesCompleted: routes.snapshot().completedCount,
        peakSteam: steam.snapshot().peakMultiplier,
        controlSkills: control.snapshot().totalSkills,
        multiballs: Math.max(roundhouse.snapshot().multiballsStarted, multiballManager.snapshot().totalStarted),
        wizardRuns: wizard.snapshot().completedCount + wizardTracker.snapshot().totalCompleted,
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
    setSeed(seed);
    match.ballsPerMatch = ballsPerMatch ?? preset.ballsPerMatch ?? 3;
    match.ballNumber = 1;
    match.score = 0;
    match.tick = 0;
    match.elapsed = 0;
    match.rampsTotal = 0;
    match.summitSpiralsTotal = 0;
    match.litShotsTotal = 0;
    match.lastMatchResult = null;
    recentCallouts.length = 0;

    headlamp.reset(); steam.resetAll(); bridgeSave.resetAll(); kickback.resetAll();
    roundhouse.resetAll(); freight?.resetAll(); ballSaveTilt.resetAll(); dropBanks.resetAll();
    physics.coalBunker.resetAll(); physics.standups.resetAll();
    topLanes.resetAll(); skillCombo.resetAll(); alpineCombos.resetAll();
    control.resetAll(); spinner.resetAll(); bonusTally.reset();
    routes.resetAll(); timetables.resetAll();
    multiball.resetAll(); multiballManager.resetAll();
    wizard.resetAll(); wizardTracker.resetAll();
    challenges.resetMatchHistory(); accolades.resetMatchHistory();
    drills.stop(); telemetryAudit.resetAll();
    mechanics.ballSpin.reset(); mechanics.solenoids.reset(); mechanics.rubber.resetStats();
    mechanics.crossingGate.reset(); mechanics.upperExpress.reset(); mechanics.ballSearch.reset();
    mechanics.calloutQueue.reset(); mechanics.tiltDamper.resetAll();

    tapePlayback.stop();
    replayTape.beginRecording({ seed, ballsPerMatch: match.ballsPerMatch, presetId: preset.id });
    serveBall(out);
    return out;
  }

  function startDrill(drillIdOrIndex) {
    const out = [];
    const drill = drills.start(drillIdOrIndex);
    if (!drill) return null;

    physics.clearBalls();
    physics.coalBunker.resetAll();
    physics.standups.resetAll();
    headlamp.reset(); steam.resetAll(); bridgeSave.resetAll(); ballSaveTilt.resetAll();
    dropBanks.resetAll(); topLanes.resetAll(); skillCombo.resetAll(); alpineCombos.resetAll();
    control.resetAll(); spinner.resetAll(); routes.resetAll(); timetables.resetAll();
    multiball.resetAll(); multiballManager.resetAll(); wizard.resetAll(); wizardTracker.resetAll();

    if (drill.startSteamBars > 0) steam.addSteam(drill.startSteamBars, { hold: 20 });
    sequence.prioritizeShot(drill.litShot);
    headlamp.pointAt(drill.litShot, { countTurn: false });
    physics.spawnBall(drill.spawn.x, drill.spawn.y, drill.spawn.vx, drill.spawn.vy);
    if (drill.spawnExtraBalls > 0) spawnAutoMultiballExtra(drill.spawnExtraBalls, 0.35);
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

  return {
    evaluateChallenges,
    checkAllWizardQualifications,
    spawnAutoMultiballExtra,
    triggerExtraMultiballStart,
    triggerMultiballStart,
    triggerWizardStart,
    serveBall,
    handleDrain,
    finishBallAfterTally,
    startMatch,
    startDrill,
    exitDrill,
  };
}
