// Routes core 480Hz physics solver events (ramps, sensors, bumpers, drop targets, Roundhouse scoop,
// kickback, bridge save, flipper catches, drains) and delegates expanded hardware/depth rules to
// `expanded-systems-router.js`.
import { SCORE_VALUES, STEAM_DELTAS, scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';
import { createExpandedSystemsRouter } from './expanded-systems-router.js';

export function createPhysicsEventRouter(ctx) {
  const {
    physics, match, headlamp, steam, bridgeSave, kickback, roundhouse, freight, ballSaveTilt,
    dropBanks, topLanes, skillCombo, control, spinner, routes, multiball, wizard, drills,
    alpineCombos, multiballManager, wizardTracker, accolades, telemetry, mechanics,
    emit, addCallout, addScore, syncHeadlampFlags, spawnAutoMultiballExtra,
    triggerExtraMultiballStart, triggerMultiballStart, triggerWizardStart,
    checkAllWizardQualifications, handleDrain,
  } = ctx;

  function checkDrillProgress(out, kind, payload = {}) {
    const res = drills.recordEvent(kind, payload);
    if (!res.progressed) return;
    emit(out, { type: 'drill-progress', drill: res.drill, passed: res.passed });
    if (res.passed) {
      addCallout(out, 'drill-pass', `DRILL COMPLETE: ${res.drill.title}`, 'WELL EXECUTED!');
      emit(out, { type: 'drill-pass', drill: res.drill });
    }
  }

  const expanded = createExpandedSystemsRouter({ ...ctx, checkDrillProgress });

  function handleRouteResult(out, rt) {
    if (!rt || !rt.advanced) return;
    addScore(out, rt.points, rt.completed ? `route-complete:${rt.route.id}` : `route-step:${rt.route.id}`);
    if (rt.steamReward) steam.addSteam(rt.steamReward);
    if (rt.completed) {
      addCallout(out, 'route-complete', `ROUTE COMPLETE: ${rt.route.name}`, `+${rt.timeBonus.toLocaleString()} TIME BONUS`, rt.points);
      telemetry?.timeline.recordEvent('route-complete', `ROUTE: ${rt.route.name}`, {
        ballNumber: match.ballNumber, elapsedSec: match.elapsed, scoreDelta: rt.points, totalScore: match.score,
      });
      emit(out, { type: 'route-complete', route: rt.route, points: rt.points });
      checkAllWizardQualifications(out);
      const avStart = multiballManager.checkAvalancheQualification({
        routesCompleted: routes.snapshot().completedCount,
        bridgeSaves: bridgeSave.snapshot().savesTotal,
        currentActiveBalls: physics.activeBalls().length,
      });
      if (avStart.started) triggerExtraMultiballStart(out, avStart);
    } else {
      emit(out, { type: 'route-step', route: rt.route, nextStep: rt.nextStep, points: rt.points });
    }
  }

  function handleMajorShot(out, shotId, { isRamp = false } = {}) {
    const mult = steam.multiplier();
    const res = headlamp.handleShot(shotId, { isRamp });
    if (res.wasLit) match.litShotsTotal += 1;
    if (res.turntableTurned) {
      telemetry?.streaks.recordTurntableTurn();
      emit(out, { type: 'turntable-turn', from: shotId, to: res.newLitShot, angle: res.targetAngle });
    }

    expanded.routeModeShot(out, shotId, { isRamp, mult });

    const base = res.wasLit
      ? SCORE_VALUES.litShotBase
      : shotId === 'summitSpiral'
        ? SCORE_VALUES.summitSpiralRamp
        : isRamp
          ? SCORE_VALUES.unlitRamp
          : shotId === 'roundhouse'
            ? SCORE_VALUES.roundhouseScoop
            : SCORE_VALUES.unlitOrbit;

    const shotPoints = scaleBySteam(base, mult);
    addScore(out, shotPoints, res.wasLit ? `lit-shot:${shotId}` : `shot:${shotId}`);
    telemetry?.accuracy.recordMajorShot({ shotId, wasLit: res.wasLit, points: shotPoints, elapsedSec: match.elapsed });

    const steamGain = res.wasLit ? STEAM_DELTAS.litShot : isRamp ? STEAM_DELTAS.rampUnlit : 0;
    if (steamGain > 0) {
      const sg = steam.addSteam(steamGain);
      if (sg.multiplier > match.peakSteamThisBall) match.peakSteamThisBall = sg.multiplier;
      emit(out, { type: 'steam-change', delta: sg.delta, multiplier: sg.multiplier, leveledUp: sg.leveledUp });
    }

    if (res.wasLit) {
      telemetry?.streaks.recordLitShot({ streak: res.streak, completedLap: res.completedLap, elapsedSec: match.elapsed });
      telemetry?.timeline.recordEvent('lit-shot', `SWITCHBACK ${shotId.toUpperCase()}`, {
        ballNumber: match.ballNumber, elapsedSec: match.elapsed, scoreDelta: shotPoints, totalScore: match.score,
      });
      addCallout(out, 'lit-shot', `SWITCHBACK: ${shotId.toUpperCase()}`, `STEAM ${steam.multiplier()}× → ${res.newLitShot.toUpperCase()}`, shotPoints);
      emit(out, { type: 'lit-shot', shotId, nextLitShot: res.newLitShot, streak: res.streak, completedLap: res.completedLap });
    } else if (isRamp) {
      telemetry?.streaks.recordStreakBroken();
    }

    const combo = skillCombo.onMajorShot(shotId, { wasLit: res.wasLit, isRamp, steamMultiplier: steam.multiplier() });
    if (combo.superSkill) {
      addScore(out, combo.superSkill.points, 'super-skill-shot');
      steam.addSteam(combo.superSkill.steamGain);
      addCallout(out, 'super-skill-shot', combo.superSkill.callout.title, combo.superSkill.callout.subtitle, combo.superSkill.points);
      emit(out, { type: 'skill-shot', super: true, points: combo.superSkill.points });
      if (match.phase === 'drill-mode') checkDrillProgress(out, 'skill-shot');
    }
    if (combo.isCombo) {
      addScore(out, combo.comboPoints, 'combo');
      steam.addSteam(STEAM_DELTAS.switchbackChain);
      addCallout(out, 'combo', combo.callout.title, combo.callout.subtitle, combo.comboPoints);
      emit(out, { type: 'combo', count: combo.comboCount, isCrossRamp: combo.isCrossRamp, points: combo.comboPoints });
      if (match.phase === 'drill-mode' && combo.isCrossRamp) checkDrillProgress(out, 'cross-ramp');
    }

    expanded.processNamedCombo(out, shotId, steam.multiplier());
    expanded.applyTimetableProgress(out, { kind: 'shot', target: shotId }, steam.multiplier());

    if (match.phase === 'playing') {
      if (!routes.activeRoute() && (res.wasLit || isRamp)) {
        const started = routes.startRoute();
        if (started) {
          addCallout(out, 'route-start', `ROUTE: ${started.name}`, started.brief);
          emit(out, { type: 'route-start', route: started });
        }
      }
      handleRouteResult(out, routes.onProgressEvent({ kind: 'shot', target: shotId, wasLit: res.wasLit, steamMultiplier: steam.multiplier() }));
    }

    if (match.phase === 'drill-mode') {
      checkDrillProgress(out, 'shot', { id: shotId });
      if (isRamp) checkDrillProgress(out, 'ramp-made', { id: shotId });
    }
    syncHeadlampFlags();
  }

  /** The signature rule: every ramp made couples one more freight car behind the ball. */
  function coupleFreightCar(out, rampId) {
    const c = freight.couple(rampId);
    if (!c.coupled) return;
    addCallout(out, 'freight-couple', `CAR ${c.cars} COUPLED · ${c.cargoName}`, `HAULING ${c.cars} CARS · ${c.cargo.toLocaleString()} CARGO · DELIVER AT THE ROUNDHOUSE`);
    emit(out, { type: 'freight-couple', ...c });
  }

  /** The Roundhouse takes delivery of the whole consist at the live steam multiplier. */
  function deliverFreight(out, mult) {
    const d = freight.deliver(mult);
    if (!d) return;
    addScore(out, d.points, 'freight-delivery');
    addCallout(out, 'freight-delivery', `DELIVERED! ${d.cars} CARS`, `${d.cargo.toLocaleString()} CARGO × ${mult} STEAM`, d.points);
    telemetry?.timeline.recordEvent('freight-delivery', `DELIVERED ${d.cars} CARS`, {
      ballNumber: match.ballNumber, elapsedSec: match.elapsed, scoreDelta: d.points, totalScore: match.score,
    });
    emit(out, { type: 'freight-delivery', ...d });
  }

  function processPhysicsEvent(ev, out) {
    emit(out, ev);
    if (ballSaveTilt.snapshot().tilted && ev.type !== 'drain') return;
    const mult = steam.multiplier();

    switch (ev.type) {
      case 'launch':
        skillCombo.onLaunch({ auto: ev.id === 'auto', windowSec: 3.5 });
        if (match.phase === 'ready') {
          match.phase = 'playing';
          const grace = mechanics?.operatorPresets.current().launchBallSaveSec ?? BALL_SAVE_TUNING.launchGraceSec;
          ballSaveTilt.armBallSave(grace);
        }
        break;
      case 'bumper':
        mechanics?.solenoids.fire(ev.id);
        addScore(out, scaleBySteam(SCORE_VALUES.bumperHit, mult), 'bumper');
        steam.addSteam(STEAM_DELTAS.bumperHit);
        if (ev.id === 'dome-signal-west' || ev.id === 'dome-signal-east') {
          expanded.processNamedCombo(out, ev.id, steam.multiplier());
        }
        expanded.applyTimetableProgress(out, { kind: 'bumper', tier: ev.tier ?? 'main' }, mult);
        if (match.phase === 'playing') {
          const mbRes = multiballManager.onBumperHit({ steamMultiplier: steam.multiplier(), currentActiveBalls: physics.activeBalls().length });
          if (mbRes.started) triggerExtraMultiballStart(out, mbRes);
        }
        if (match.phase === 'drill-mode') checkDrillProgress(out, 'bumper', { id: ev.id, tier: ev.tier ?? 'main' });
        break;
      case 'slingshot':
        mechanics?.solenoids.fire(ev.id === 'left' ? 'sling-left' : 'sling-right');
        mechanics?.rubber.recordRubberImpact('slingshot', ev);
        mechanics?.ballSpin.onTangentialImpact(ev.ballId, ev.speed, ev.id === 'left' ? 1 : -1);
        addScore(out, scaleBySteam(SCORE_VALUES.slingshotHit, mult), 'slingshot');
        expanded.processNamedCombo(out, ev.id === 'left' ? 'sling-left' : 'sling-right', steam.multiplier());
        if (match.phase === 'drill-mode') checkDrillProgress(out, 'slingshot', { id: ev.id });
        break;
      case 'rubber-post':
        mechanics?.rubber.recordRubberImpact('rubber-post', ev);
        mechanics?.ballSpin.onTangentialImpact(ev.ballId, ev.speed, 1);
        addScore(out, scaleBySteam(SCORE_VALUES.rubberPostHit, mult), 'rubber-post');
        break;
      case 'ramp-enter':
        alpineCombos.onTransitEvent('ramp-enter');
        mechanics?.crossingGate.onRampEnter(ev.id);
        telemetry?.ramps.recordRampEnter({ rampId: ev.id, ballId: ev.ballId, speed: ev.speed, elapsedSec: match.elapsed });
        break;
      case 'ramp-reject':
        mechanics?.crossingGate.onRampReject(ev.id);
        telemetry?.ramps.recordRampReject({ rampId: ev.id, ballId: ev.ballId });
        break;
      case 'ramp-made':
        match.rampsThisBall += 1;
        match.rampsTotal += 1;
        if (ev.id === 'summitSpiral') match.summitSpiralsTotal += 1;
        mechanics?.crossingGate.onRampMade(ev.id);
        telemetry?.ramps.recordRampMade({ rampId: ev.id, ballId: ev.ballId, speed: ev.speed, elapsedSec: match.elapsed });
        handleMajorShot(out, ev.id, { isRamp: true });
        coupleFreightCar(out, ev.id);
        if (match.phase === 'playing') {
          const rampMb = multiballManager.onRampMade(ev.id, physics.activeBalls().length);
          if (rampMb.started) triggerExtraMultiballStart(out, rampMb);
        }
        break;
      case 'standup-target':
        expanded.handleStandupTarget(ev, out, mult);
        break;
      case 'coal-bunker-saucer':
        expanded.handleCoalBunkerSaucer(out, mult);
        break;
      case 'saucer-eject':
        mechanics?.solenoids.fire('coal-bunker-eject');
        break;
      case 'drop-target': {
        const res = dropBanks.onTargetHit(ev.id, mult);
        if (!res) break;
        addScore(out, res.points, `drop-target:${res.bank}`);
        steam.addSteam(res.steamGain);
        if (match.phase === 'drill-mode') checkDrillProgress(out, 'drop-target', { bank: res.bank });
        if (res.bankCompleted) {
          emit(out, { type: 'drop-bank-complete', bank: res.bank, points: res.points });
          addCallout(out, 'bank-complete', `${res.bank.toUpperCase()} BANK COMPLETE!`, res.bank === 'steam' ? 'KICKBACK & LOCK LIT' : 'SPINNER 2× BOOST', res.points);
          if (res.relightKickback) {
            const kb = kickback.onSteamBankComplete(mult);
            if (kb.relit) { addScore(out, kb.points, 'kickback-relight'); emit(out, { type: 'kickback-relight', reason: 'steam-bank' }); }
          }
          if (res.qualifyLock) {
            roundhouse.qualifyLock();
            if (multiball.snapshot().active && multiball.tryAddABall(physics.activeBalls().length)) {
              spawnAutoMultiballExtra(1, 0.4);
              addCallout(out, 'add-a-ball', 'ADD-A-BALL!', 'EXTRA EXPRESS CAR DISPATCHED');
            }
          }
          if (res.boostSpinner) spinner.boostSpinner();
          expanded.processNamedCombo(out, res.bank === 'steam' ? 'steam-bank' : 'rail-bank', steam.multiplier());
          expanded.applyTimetableProgress(out, { kind: 'bank', target: res.bank }, steam.multiplier());
          if (match.phase === 'playing') {
            handleRouteResult(out, routes.onProgressEvent({ kind: 'bank', target: res.bank, steamMultiplier: steam.multiplier() }));
            const mbRes = multiballManager.onBankComplete(res.bank, physics.activeBalls().length);
            if (mbRes.started) triggerExtraMultiballStart(out, mbRes);
          }
          checkAllWizardQualifications(out);
          syncHeadlampFlags();
        }
        break;
      }
      case 'roundhouse-scoop': {
        alpineCombos.onTransitEvent('saucer-capture');
        deliverFreight(out, mult);
        if ((wizard.snapshot().qualified || wizardTracker.nextQualifiedWizard()) && !wizard.snapshot().active && !wizardTracker.isActive()) {
          triggerWizardStart(out);
          break;
        }
        if (multiball.snapshot().active) {
          const sj = multiball.onRoundhouseHit(mult);
          if (sj) {
            addScore(out, sj.points, 'super-jackpot');
            addCallout(out, 'super-jackpot', 'SUPER JACKPOT!', `${mult}× STEAM ROUNDHOUSE`, sj.points);
            emit(out, { type: 'super-jackpot', ...sj });
          }
          handleMajorShot(out, 'roundhouse', { isRamp: false });
          break;
        }
        const headlampAtRh = headlamp.snapshot().litShotId === 'roundhouse';
        const lockRes = roundhouse.onScoopEntered({ headlampAtRoundhouse: headlampAtRh, inMultiball: multiballManager.isAnyActive(), steamMultiplier: mult });
        if (lockRes.locked) {
          addScore(out, lockRes.points, 'car-lock');
          addCallout(out, 'car-locked', `LOCKED: ${lockRes.carName}`, `${lockRes.lockedCars}/3 CARRIAGES`, lockRes.points);
          telemetry?.timeline.recordEvent('car-locked', `LOCKED ${lockRes.carName}`, {
            ballNumber: match.ballNumber, elapsedSec: match.elapsed, scoreDelta: lockRes.points, totalScore: match.score,
          });
          emit(out, { type: 'car-locked', ...lockRes });
          if (lockRes.startMultiball) triggerMultiballStart(out);
        }
        handleMajorShot(out, 'roundhouse', { isRamp: false });
        break;
      }
      case 'sensor':
        handleSensor(ev, out, mult);
        break;
      case 'bridge-save': {
        const res = bridgeSave.onBridgeSaveEvent();
        addScore(out, res.points, 'bridge-save');
        telemetry?.drains.recordSave('bridge');
        telemetry?.timeline.recordEvent('bridge-save', 'BRASS BRIDGE SAVE', {
          ballNumber: match.ballNumber, elapsedSec: match.elapsed, scoreDelta: res.points, totalScore: match.score,
        });
        addCallout(out, 'bridge-save', 'BRASS BRIDGE SAVE!', 'STEAM WELL SPENT', res.points);
        if (match.phase === 'playing') {
          const avStart = multiballManager.checkAvalancheQualification({
            routesCompleted: routes.snapshot().completedCount,
            bridgeSaves: bridgeSave.snapshot().savesTotal,
            currentActiveBalls: physics.activeBalls().length,
          });
          if (avStart.started) triggerExtraMultiballStart(out, avStart);
        }
        if (match.phase === 'drill-mode') checkDrillProgress(out, 'bridge-save');
        break;
      }
      case 'scoop-eject':
        mechanics?.solenoids.fire('roundhouse-eject');
        break;
      case 'kickback': {
        mechanics?.solenoids.fire('kickback-plunger');
        const res = kickback.onKickbackFired(mult);
        addScore(out, res.points, 'kickback');
        telemetry?.drains.recordSave('kickback');
        telemetry?.timeline.recordEvent('kickback', 'CANYON KICKBACK', {
          ballNumber: match.ballNumber, elapsedSec: match.elapsed, scoreDelta: res.points, totalScore: match.score,
        });
        addCallout(out, 'kickback', 'CANYON KICKBACK!', 'RELIGHT VIA S-T-E-A-M OR TUNNEL', res.points);
        break;
      }
      case 'live-catch': {
        const tech = control.onLiveCatch(ev.id, mult);
        if (tech) {
          addScore(out, tech.points, 'live-catch');
          telemetry?.control.recordTechnique('live-catch');
          addCallout(out, 'live-catch', 'LIVE CATCH!', `${ev.id.toUpperCase()} FLIPPER`, tech.points);
          if (match.phase === 'drill-mode') checkDrillProgress(out, 'live-catch');
        }
        break;
      }
      case 'cradle':
        control.onCradle(ev.id);
        telemetry?.control.recordTechnique('cradle');
        if (match.phase === 'drill-mode') checkDrillProgress(out, 'cradle');
        break;
      case 'flipper': {
        const ball = physics.findBall(ev.ballId);
        const bat = physics.flippers.get(ev.id);
        telemetry?.heatmap.recordContact({ flipper: bat, ball, eventSpeed: ev.speed, elapsedSec: match.elapsed });
        mechanics?.ballSpin.onTangentialImpact(ev.ballId, ev.speed, ev.id === 'left' ? 1 : -1);
        if (ev.id === 'express') mechanics?.upperExpress.recordExpressContact(ball, ev.speed);
        const techs = control.onFlipperContact(ev, ball, mult);
        for (const tech of techs) {
          addScore(out, tech.points, tech.kind);
          telemetry?.control.recordTechnique(tech.kind);
          addCallout(out, tech.kind, tech.kind === 'drop-catch' ? 'DROP CATCH!' : 'POST PASS!', `${ev.id.toUpperCase()} FLIPPER`, tech.points);
          emit(out, { type: tech.kind, ...tech });
          if (match.phase === 'drill-mode') checkDrillProgress(out, tech.kind);
        }
        break;
      }
      case 'drain':
        handleDrain(out, ev);
        break;
      default:
        break;
    }
  }

  function handleSensor(ev, out, mult) {
    if (ev.id === 'shooter-exit') {
      match.ballEnteredPlay = true;
      if (match.phase === 'ready') {
        match.phase = 'playing';
        ballSaveTilt.armBallSave(BALL_SAVE_TUNING.launchGraceSec);
      }
    } else if (ev.id === 'orbit-left-entry') {
      spinner.onOrbitEntry('left', ev.ballId, ev.speed);
      const kb = kickback.onLeftOrbit(mult);
      if (kb.relit) {
        addScore(out, kb.points, 'kickback-relight');
        addCallout(out, 'kickback-relight', 'KICKBACK RELIT!', 'TUNNEL ORBIT');
        emit(out, { type: 'kickback-relight', reason: 'tunnel-orbit' });
      }
      handleMajorShot(out, 'tunnel', { isRamp: false });
    } else if (ev.id === 'orbit-right-entry') {
      spinner.onOrbitEntry('right', ev.ballId, ev.speed);
      handleMajorShot(out, 'gorge', { isRamp: false });
    } else if (ev.id === 'orbit-summit') {
      const loop = spinner.onOrbitSummit(ev.ballId, mult);
      if (loop?.completed) {
        addScore(out, loop.points, 'orbit-loop');
        steam.addSteam(loop.steamGain);
        addCallout(out, 'orbit-loop', 'FULL ORBIT LOOP!', loop.side.toUpperCase(), loop.points);
        emit(out, { type: 'orbit-loop', ...loop });
      }
    } else if (ev.id === 'lane-west' || ev.id === 'lane-summit' || ev.id === 'lane-east') {
      const laneRes = topLanes.onLaneRollover(ev.id, mult);
      if (!laneRes) return;
      addScore(out, laneRes.points, 'top-lane');
      emit(out, { type: 'top-lane', ...laneRes });
      expanded.processNamedCombo(out, ev.id, steam.multiplier());
      const sk = skillCombo.checkTopLaneSkillShot({ isSkillLane: laneRes.isSkillLane, steamMultiplier: mult });
      if (sk) {
        addScore(out, sk.points, 'skill-shot');
        steam.addSteam(sk.steamGain);
        addCallout(out, 'skill-shot', sk.callout.title, sk.callout.subtitle, sk.points);
        emit(out, { type: 'skill-shot', super: false, points: sk.points });
        if (match.phase === 'drill-mode') checkDrillProgress(out, 'skill-shot');
      }
      if (laneRes.completedSet) {
        accolades.syncBonusMultiplier(laneRes.bonusMultiplier);
        addCallout(out, 'top-lane-complete', `BONUS ${laneRes.bonusMultiplier}×`, `S-U-M-M-I-T (${laneRes.summitLetter})`, laneRes.points);
        emit(out, { type: 'top-lane-complete', bonusMultiplier: laneRes.bonusMultiplier, letter: laneRes.summitLetter });
        expanded.processNamedCombo(out, 'summit-lanes', steam.multiplier());
        expanded.applyTimetableProgress(out, { kind: 'top-lane-set', target: 'summit' }, steam.multiplier());
        if (match.phase === 'drill-mode') checkDrillProgress(out, 'top-lane-complete');
        if (match.phase === 'playing') {
          handleRouteResult(out, routes.onProgressEvent({ kind: 'top-lane-set', target: 'summit', steamMultiplier: steam.multiplier() }));
        }
      }
    }
  }

  return { processPhysicsEvent, stepSubsystems: expanded.stepSubsystems };
}
