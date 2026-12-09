// Precision 480Hz Input Buffer & Deterministic Input Replay engine.
// Captures player actions at exact 480Hz physics tick boundaries so live play has sub-frame input
// accuracy and every match or automated physics test can be recorded and replayed bit-for-bit.

export const INPUT_TYPES = Object.freeze({
  flipper: 'flipper',
  plungerHeld: 'plunger-held',
  plungerLaunch: 'plunger-launch',
  bridgeSave: 'bridge-save',
  nudge: 'nudge',
});

/**
 * Create a 240Hz tick-accurate input queue with optional recording into a serializable log.
 */
export function createInputBuffer({ record = false, maxPending = 128 } = {}) {
  const queue = [];
  const recorded = [];
  let recordingEnabled = Boolean(record);

  /** Queue a player command to execute on the very next fixed 240Hz step (or a specific future tick). */
  function enqueue(type, payload = {}, targetTick = null) {
    if (queue.length >= maxPending) queue.shift();
    queue.push({ type, payload, targetTick });
  }

  /**
   * Drain and apply all queued inputs due at `currentTick` onto a `createGameRules` instance.
   * Returns the array of applied commands.
   */
  function flushTick(currentTick, rules) {
    if (!queue.length) return [];
    const applied = [];
    let writeIdx = 0;

    for (let i = 0; i < queue.length; i += 1) {
      const item = queue[i];
      if (item.targetTick !== null && item.targetTick > currentTick) {
        queue[writeIdx] = item;
        writeIdx += 1;
        continue;
      }
      applyInputAction(rules, item.type, item.payload);
      const entry = { tick: currentTick, type: item.type, payload: item.payload };
      applied.push(entry);
      if (recordingEnabled) recorded.push(entry);
    }
    queue.length = writeIdx;
    return applied;
  }

  function setRecording(enabled) {
    recordingEnabled = Boolean(enabled);
  }

  function clear() {
    queue.length = 0;
  }

  function clearRecording() {
    recorded.length = 0;
  }

  function exportReplay({ seed = 1, ballsPerMatch = 3 } = {}) {
    return {
      version: 2,
      hz: 480,
      seed,
      ballsPerMatch,
      events: recorded.map((e) => ({ tick: e.tick, type: e.type, payload: { ...e.payload } })),
    };
  }

  return {
    enqueue,
    flushTick,
    setRecording,
    clear,
    clearRecording,
    exportReplay,
    pendingCount: () => queue.length,
    recordedCount: () => recorded.length,
  };
}

/** Apply a single serialized input command directly to a `createGameRules` engine. */
export function applyInputAction(rules, type, payload = {}) {
  switch (type) {
    case INPUT_TYPES.flipper:
      rules.setFlipper(payload.side, Boolean(payload.pressed));
      break;
    case INPUT_TYPES.plungerHeld:
      rules.setPlungerHeld(Boolean(payload.held));
      break;
    case INPUT_TYPES.plungerLaunch:
      rules.launchPlunger(payload.pull ?? 0.72);
      break;
    case INPUT_TYPES.bridgeSave:
      rules.burnSteamBridge();
      break;
    case INPUT_TYPES.nudge:
      rules.nudge(payload.dx ?? 0, payload.dy ?? 1, payload.strength ?? 1);
      break;
    default:
      break;
  }
}

/**
 * Deterministic replay runner: drives `rules` tick-by-tick through a recorded event log.
 */
export function createReplayDriver(replay) {
  const events = [...(replay?.events ?? [])].sort((a, b) => a.tick - b.tick);
  let cursor = 0;

  function stepTick(rules, currentTick) {
    const fired = [];
    while (cursor < events.length && events[cursor].tick <= currentTick) {
      const ev = events[cursor];
      applyInputAction(rules, ev.type, ev.payload);
      fired.push(ev);
      cursor += 1;
    }
    return fired;
  }

  function runToCompletion(rules, { extraTicks = 120 } = {}) {
    const lastTick = events.length ? events[events.length - 1].tick + extraTicks : extraTicks;
    rules.startMatch({
      seed: replay?.seed ?? 1,
      ballsPerMatch: replay?.ballsPerMatch ?? 3,
    });
    cursor = 0;
    for (let t = 0; t <= lastTick; t += 1) {
      stepTick(rules, t);
      rules.stepFixed();
    }
    return rules.getSnapshot();
  }

  return {
    stepTick,
    runToCompletion,
    reset: () => { cursor = 0; },
    remaining: () => events.length - cursor,
  };
}
