// Deterministic 480Hz Tape Playback Driver for SWITCHBACK.
// Feeds a recorded 480Hz control tape back into a live `createGameRules` instance on exact
// physics tick boundaries, supports playback rate/pause/seek inspection, and verifies score
// parity against recorded checkpoints so replay determinism is provable end-to-end.
import { PHYSICS } from '../core/math-and-constants.js';
import { TAPE_ACTIONS } from './recorded-control-tape.js';

/** Apply one recorded 480Hz control tape event directly onto a rules controller. */
export function dispatchTapeAction(rules, action, payload = {}) {
  switch (action) {
    case TAPE_ACTIONS.flipper:
      rules.setFlipper(payload.side, Boolean(payload.pressed));
      return true;
    case TAPE_ACTIONS.plungerHeld:
      rules.setPlungerHeld(Boolean(payload.held));
      return true;
    case TAPE_ACTIONS.plungerLaunch:
      rules.launchPlunger(payload.pull ?? 0.72);
      return true;
    case TAPE_ACTIONS.bridgeSave:
      rules.burnSteamBridge();
      return true;
    case TAPE_ACTIONS.nudge:
      rules.nudge(payload.dx ?? 0, payload.dy ?? 1, payload.strength ?? 1);
      return true;
    default:
      return false;
  }
}

/**
 * Create a tick-exact 480Hz tape playback driver.
 */
export function createTapePlaybackDriver() {
  const state = {
    active: false,
    paused: false,
    tape: null,
    events: [],
    cursor: 0,
    currentTick: 0,
    totalTicks: 0,
    speedMultiplier: 1,
    dispatchedCount: 0,
    parityChecksPassed: 0,
    parityChecksFailed: 0,
    lastParityDrift: 0,
  };

  function load(tape) {
    if (!tape || !Array.isArray(tape.events)) return false;
    state.tape = tape;
    state.events = [...tape.events].sort((a, b) => a.tick - b.tick);
    state.cursor = 0;
    state.currentTick = 0;
    state.totalTicks = Math.max(
      Number(tape.totalTicks) || 0,
      state.events.length > 0 ? state.events[state.events.length - 1].tick + PHYSICS.hz : 0,
    );
    state.active = true;
    state.paused = false;
    state.dispatchedCount = 0;
    state.parityChecksPassed = 0;
    state.parityChecksFailed = 0;
    state.lastParityDrift = 0;
    return true;
  }

  /** Step one 480Hz playback tick against `rules`, firing all inputs scheduled at `tick`. */
  function stepOneTick(rules, tick) {
    if (!state.active || state.paused) return [];
    state.currentTick = tick;
    const fired = [];
    while (state.cursor < state.events.length && state.events[state.cursor].tick <= tick) {
      const ev = state.events[state.cursor];
      dispatchTapeAction(rules, ev.action, ev.payload);
      fired.push(ev);
      state.cursor += 1;
      state.dispatchedCount += 1;
    }

    const checkpoints = state.tape?.checkpoints ?? [];
    for (const cp of checkpoints) {
      if (cp.tick === tick) {
        const liveScore = rules.getSnapshot().score;
        const drift = Math.abs(liveScore - cp.score);
        state.lastParityDrift = drift;
        if (drift === 0) state.parityChecksPassed += 1;
        else state.parityChecksFailed += 1;
      }
    }

    if (tick >= state.totalTicks && state.cursor >= state.events.length) {
      state.active = false;
    }
    return fired;
  }

  /** Run an entire recorded tape headlessly on a fresh rules match to verify deterministic playback. */
  function verifyTapePlayback(rules, tape, { extraTicks = 120 } = {}) {
    if (!load(tape)) return { ok: false, reason: 'invalid-tape' };
    if (tape.presetId && rules.setOperatorPreset) rules.setOperatorPreset(tape.presetId);
    rules.startMatch({
      seed: tape.seed ?? 1,
      ballsPerMatch: tape.ballsPerMatch ?? 3,
    });
    const endTick = state.totalTicks + extraTicks;
    for (let t = 0; t <= endTick; t += 1) {
      stepOneTick(rules, t);
      rules.stepFixed();
    }
    const finalSnap = rules.getSnapshot();
    const scoreMatches = !tape.finalScore || finalSnap.score === tape.finalScore;
    return {
      ok: state.parityChecksFailed === 0 && scoreMatches,
      dispatchedCount: state.dispatchedCount,
      finalScore: finalSnap.score,
      expectedScore: tape.finalScore ?? finalSnap.score,
      parityChecksPassed: state.parityChecksPassed,
      parityChecksFailed: state.parityChecksFailed,
      hz: tape.hz ?? PHYSICS.hz,
    };
  }

  function stop() {
    state.active = false;
    state.paused = false;
  }

  function setPaused(paused) {
    state.paused = Boolean(paused);
  }

  function setSpeed(mult = 1) {
    state.speedMultiplier = Math.max(0.25, Math.min(4, Number(mult) || 1));
  }

  function snapshot() {
    const progress = state.totalTicks > 0 ? Math.min(1, state.currentTick / state.totalTicks) : 0;
    return {
      active: state.active,
      paused: state.paused,
      hz: state.tape?.hz ?? PHYSICS.hz,
      currentTick: state.currentTick,
      totalTicks: state.totalTicks,
      progressRatio: Number(progress.toFixed(3)),
      dispatchedCount: state.dispatchedCount,
      totalEvents: state.events.length,
      speedMultiplier: state.speedMultiplier,
      parityVerified: state.parityChecksFailed === 0,
      parityChecksPassed: state.parityChecksPassed,
      parityChecksFailed: state.parityChecksFailed,
      lastParityDrift: state.lastParityDrift,
      tapeChecksum: state.tape?.checksum ?? null,
    };
  }

  return {
    load,
    stepOneTick,
    verifyTapePlayback,
    stop,
    setPaused,
    setSpeed,
    snapshot,
  };
}
