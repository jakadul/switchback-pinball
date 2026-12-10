// Expanded Systems Router & Fixed-Step Ticker for SWITCHBACK's real hardware & depth layers:
// routes Coal Bunker Saucer, A-L-P-I-N-E Standup Targets, 96 Named Combos (including 4-shot
// Grand Switchback chains), 72 Timetable Legs & 72 Station Awards (12 lines), 12 Multiball Modes,
// and 4 Wizard Modes, stepping all 480Hz subsystems cleanly without bloating `match-state-machine.js`.
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

export function createExpandedSystemsRouter(ctx) {
  const {
    physics, match, headlamp, steam, bridgeSave, kickback, roundhouse, ballSaveTilt,
    dropBanks, topLanes, skillCombo, control, spinner, routes, multiball, multiballManager,
    wizard, wizardTracker, alpineCombos, timetables, accolades, drills, telemetry, mechanics,
    emit, addCallout, addScore, syncHeadlampFlags, triggerExtraMultiballStart,
    triggerWizardStart, checkAllWizardQualifications, checkDrillProgress,
  } = ctx;

  function applyTimetableProgress(out, event, mult) {
    if (match.phase === 'drill-mode' || match.phase === 'attract') return;
    const res = timetables.onEvent(event, { steamMultiplier: mult });
    if (!res?.completed) return;
    addScore(out, res.points, `timetable-leg:${res.leg.id}`);
    if (res.steamReward > 0) steam.addSteam(res.steamReward);
    const aw = res.awardOutcome;
    if (aw?.bonusMultDelta > 0) {
      const inc = topLanes.incrementBonusMultiplier(aw.bonusMultDelta);
      accolades.syncBonusMultiplier(inc.bonusMultiplier);
    }
    if (aw?.kickbackRelit) kickback.onSteamBankComplete(mult);
    if (aw?.lockQualified) roundhouse.qualifyLock();
    if (aw?.spinnerBoostSec > 0) spinner.boostSpinner(aw.spinnerBoostSec);
    if (aw?.ballSaveSec > 0) ballSaveTilt.armBallSave(aw.ballSaveSec);
    emit(out, { type: 'timetable-leg-complete', leg: res.leg, award: aw?.award ?? null, points: res.points });
    if (res.lineCompleted) {
      addCallout(out, 'timetable-line', `LINE COMPLETE: ${res.leg.stationName}`, `${res.completedCount}/${res.totalLegs} LEGS`, res.points);
    }
    if (match.phase === 'playing') {
      const nmRes = multiballManager.onTimetableLegComplete(physics.activeBalls().length);
      if (nmRes.started) triggerExtraMultiballStart(out, nmRes);
    }
    checkAllWizardQualifications(out);
  }

  function processNamedCombo(out, shotKey, mult) {
    const res = alpineCombos.recordShot(shotKey, {
      steamMultiplier: mult,
      tick: match.tick,
      elapsedSec: match.elapsed,
    });
    if (!res.matched) return;
    addScore(out, res.points, `named-combo:${res.combo.id}`);
    if (res.steamBonus > 0) steam.addSteam(res.steamBonus);
    addCallout(out, res.callout.code, res.callout.title, res.callout.subtitle, res.points);
    emit(out, { type: 'named-combo', combo: res.combo, points: res.points, isNewDiscovery: res.isNewDiscovery });
    if (match.phase === 'drill-mode') checkDrillProgress(out, 'named-combo', { id: res.combo.id, length: res.combo.length });
  }

  function routeModeShot(out, shotId, { isRamp = false, mult = 1 } = {}) {
    if (wizard.snapshot().active) {
      const wRes = wizard.onShot(shotId, mult);
      if (wRes) {
        addScore(out, wRes.points, wRes.kind);
        addCallout(out, wRes.kind, wRes.kind === 'grand-summit-payout' ? 'GRAND SUMMIT PAYOUT!' : 'SUMMIT WIZARD SHOT', shotId.toUpperCase(), wRes.points);
        emit(out, { type: wRes.kind, ...wRes });
      }
    } else if (wizardTracker.isActive()) {
      const wRes = wizardTracker.onShot(shotId, mult);
      if (wRes) {
        addScore(out, wRes.points, wRes.kind);
        addCallout(out, wRes.kind, wRes.title ?? 'WIZARD SHOT', shotId.toUpperCase(), wRes.points);
        emit(out, { type: wRes.kind, ...wRes });
      }
    }

    if (multiball.snapshot().active && isRamp) {
      const jp = multiball.onRampMade(shotId, mult);
      if (jp) {
        addScore(out, jp.points, jp.kind);
        addCallout(out, jp.kind, jp.kind === 'double-jackpot' ? 'DOUBLE JACKPOT!' : 'EXPRESS JACKPOT!', `${mult}× STEAM`, jp.points);
        emit(out, { type: jp.kind, ...jp });
      }
    } else if (multiballManager.isAnyActive()) {
      const extraJp = multiballManager.onShot(shotId, mult);
      if (extraJp) {
        addScore(out, extraJp.points, extraJp.kind);
        if (extraJp.steamGain > 0) steam.addSteam(extraJp.steamGain);
        addCallout(out, extraJp.kind, extraJp.title, `${mult}× STEAM`, extraJp.points);
        emit(out, { type: extraJp.kind, ...extraJp });
      }
    }
  }

  function handleStandupTarget(ev, out, mult) {
    const pts = scaleBySteam(SCORE_VALUES.standupTargetHit, mult);
    addScore(out, pts, `standup:${ev.bank}`);
    steam.addSteam(0.1);
    multiballManager.onStandupHit();
    processNamedCombo(out, ev.bank, steam.multiplier());
    applyTimetableProgress(out, { kind: 'standup', target: ev.bank }, steam.multiplier());
    if (match.phase === 'drill-mode') checkDrillProgress(out, 'standup-target', { bank: ev.bank });
    if (!ev.bankCompleted) return;
    const bonusPts = scaleBySteam(SCORE_VALUES.alpineBankComplete, steam.multiplier());
    addScore(out, bonusPts, 'alpine-bank-complete');
    steam.addSteam(0.8);
    const inc = topLanes.incrementBonusMultiplier(1);
    accolades.syncBonusMultiplier(inc.bonusMultiplier);
    addCallout(out, 'alpine-complete', 'A-L-P-I-N-E COMPLETE!', `BONUS ${inc.bonusMultiplier}× · SWITCHYARD PROGRESS`, bonusPts);
    emit(out, { type: 'alpine-bank-complete', points: bonusPts, bonusMultiplier: inc.bonusMultiplier });
    if (match.phase === 'playing') {
      const mbRes = multiballManager.onBankComplete('alpine', physics.activeBalls().length);
      if (mbRes.started) triggerExtraMultiballStart(out, mbRes);
    }
    checkAllWizardQualifications(out);
  }

  function handleCoalBunkerSaucer(out, mult) {
    alpineCombos.onTransitEvent('saucer-capture');
    const pts = scaleBySteam(SCORE_VALUES.coalBunkerSaucer, mult);
    addScore(out, pts, 'coal-bunker-saucer');
    steam.addSteam(0.35);
    telemetry?.accuracy.recordMajorShot({ shotId: 'coal-bunker', wasLit: false, points: pts, elapsedSec: match.elapsed });
    if (wizardTracker.isActive()) {
      const wRes = wizardTracker.onShot('coal-bunker', mult);
      if (wRes) {
        addScore(out, wRes.points, wRes.kind);
        addCallout(out, wRes.kind, wRes.title, 'COAL BUNKER SAUCER', wRes.points);
      }
    } else if (multiballManager.isAnyActive()) {
      const mRes = multiballManager.onShot('coal-bunker', mult);
      if (mRes) {
        addScore(out, mRes.points, mRes.kind);
        if (mRes.steamGain > 0) steam.addSteam(mRes.steamGain);
        addCallout(out, mRes.kind, mRes.title, `${mult}× STEAM`, mRes.points);
      }
    } else if (wizardTracker.nextQualifiedWizard() && match.phase === 'playing') {
      triggerWizardStart(out);
    } else if (match.phase === 'playing') {
      const mbRes = multiballManager.onCoalBunkerHit(physics.activeBalls().length);
      if (mbRes.started) triggerExtraMultiballStart(out, mbRes);
      else addCallout(out, 'coal-bunker', 'COAL BUNKER STOKED', `${mbRes.qualifyProgress ?? 1}/${mbRes.qualifyGoal ?? 3} → STOKER MULTIBALL`, pts);
    }
    processNamedCombo(out, 'coal-bunker', steam.multiplier());
    applyTimetableProgress(out, { kind: 'saucer', target: 'coal-bunker' }, steam.multiplier());
    if (match.phase === 'drill-mode') checkDrillProgress(out, 'saucer', { id: 'coal-bunker' });
  }

  /** Step all fixed-rate 480Hz rule, mode, telemetry, and hardware mechanics timers. */
  function stepSubsystems(dt, out) {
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
    alpineCombos.setCaptured(roundhouse.snapshot().holdingBall || physics.coalBunker.snapshot().holdingBall);
    alpineCombos.update(dt);
    timetables.update(dt, { activePlay });
    control.update(dt, physics.flippers.flippers, physics.balls);
    mechanics.ballSpin.update(dt, physics.balls);
    mechanics.solenoids.update(dt);
    mechanics.crossingGate.update(dt);
    mechanics.upperExpress.update(physics.balls);
    mechanics.calloutQueue.update(dt);
    mechanics.attractShow.update(dt, { isAttract: false });

    const anyFlipperHeld = physics.flippers.flippers.some((f) => f.pressed);
    const searchRes = mechanics.ballSearch.update(dt, { balls: physics.balls, flippersHeld: anyFlipperHeld, activePlay });
    if (searchRes.triggered && searchRes.stage) {
      mechanics.solenoids.fire(searchRes.stage.coil);
      emit(out, { type: 'ball-search', stage: searchRes.stage, freedBallId: searchRes.freedBallId });
    }

    const ctrlSnap = control.snapshot();
    telemetry.control.update(dt, { activePlay, isCradled: Boolean(ctrlSnap.cradlingSide || ctrlSnap.cradling) });
    telemetry.streaks.update(dt, { activePlay, steamMultiplier: steam.multiplier() });

    const spinRes = spinner.update(dt, steam.multiplier());
    if (spinRes.clicks > 0) {
      addScore(out, spinRes.points, 'spinner');
      if (spinRes.steamGain > 0) steam.addSteam(spinRes.steamGain);
      const spMb = multiballManager.onSpinnerClicks(spinRes.clicks, physics.activeBalls().length);
      if (match.phase === 'playing' && spMb.started) triggerExtraMultiballStart(out, spMb);
      applyTimetableProgress(out, { kind: 'spinner', target: spinRes.spinnerId }, steam.multiplier());
      emit(out, { type: 'spinner-click', clicks: spinRes.clicks, spinnerId: spinRes.spinnerId, points: spinRes.points, boosted: spinRes.boosted });
      if (match.phase === 'drill-mode') checkDrillProgress(out, 'spinner-click', { clicks: spinRes.clicks, spinnerId: spinRes.spinnerId });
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
    if (multiballManager.isAnyActive()) multiballManager.update(dt);

    if (wizard.snapshot().active) {
      const wTick = wizard.update(dt, physics.activeBalls().length);
      if (wTick.ended) {
        steam.setFloorBars(0);
        match.phase = physics.activeBalls().length > 0 ? 'playing' : 'end-of-ball';
        addCallout(out, 'wizard-end', 'SUMMIT WIZARD COMPLETE!', `${wTick.totalWizardScore.toLocaleString()} PTS`);
        emit(out, { type: 'wizard-end', ...wTick });
        syncHeadlampFlags();
      }
    } else if (wizardTracker.isActive()) {
      const wTick = wizardTracker.update(dt, physics.activeBalls().length);
      if (wTick.ended) {
        steam.setFloorBars(0);
        match.phase = physics.activeBalls().length > 0 ? 'playing' : 'end-of-ball';
        addCallout(out, 'wizard-end', `${wTick.name} COMPLETE!`, `${wTick.totalWizardScore.toLocaleString()} PTS`);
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
  }

  return {
    applyTimetableProgress,
    processNamedCombo,
    routeModeShot,
    handleStandupTarget,
    handleCoalBunkerSaucer,
    stepSubsystems,
  };
}
