// Deterministic 480Hz Control Tape Recorder for SWITCHBACK.
// Captures every live player input (left/right flipper press & release, plunger hold/release/launch,
// Burn Steam Brass Bridge activation, cabinet nudges) stamped with its exact 480Hz simulation tick,
// computes a rolling FNV-1a tape checksum, and exports compact JSON-safe replay tapes.
import { PHYSICS } from '../core/math-and-constants.js';

export const TAPE_VERSION = 2;

export const TAPE_ACTIONS = Object.freeze({
  flipper: 'flipper',
  plungerHeld: 'plunger-held',
  plungerLaunch: 'plunger-launch',
  bridgeSave: 'bridge-save',
  nudge: 'nudge',
});

/** Deterministic 32-bit FNV-1a checksum across recorded tape entries for bit-exact parity checks. */
export function computeTapeChecksum(entries = [], seed = 1) {
  let hash = (0x811c9dc5 ^ (seed >>> 0)) >>> 0;
  for (let i = 0; i < entries.length; i += 1) {
    const e = entries[i];
    const line = `${e.tick}|${e.action}|${JSON.stringify(e.payload ?? {})}`;
    for (let k = 0; k < line.length; k += 1) {
      hash ^= line.charCodeAt(k);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
  }
  return hash.toString(16).padStart(8, '0').toUpperCase();
}

/**
 * Create a live 480Hz deterministic input tape recorder bound to a match.
 */
export function createRecordedControlTape({ maxEvents = 40_000 } = {}) {
  const entries = [];
  const checkpoints = [];

  const meta = {
    version: TAPE_VERSION,
    hz: PHYSICS.hz,
    seed: 1,
    ballsPerMatch: 3,
    presetId: 'standard',
    recording: false,
    lastTick: 0,
    finalScore: 0,
    actionCounts: {
      flipper: 0,
      'plunger-held': 0,
      'plunger-launch': 0,
      'bridge-save': 0,
      nudge: 0,
    },
  };

  function beginRecording({ seed = 1, ballsPerMatch = 3, presetId = 'standard' } = {}) {
    entries.length = 0;
    checkpoints.length = 0;
    meta.hz = PHYSICS.hz;
    meta.seed = seed;
    meta.ballsPerMatch = ballsPerMatch;
    meta.presetId = presetId;
    meta.recording = true;
    meta.lastTick = 0;
    meta.finalScore = 0;
    for (const k of Object.keys(meta.actionCounts)) meta.actionCounts[k] = 0;
  }

  /** Record a single input action at exact 480Hz tick `tick`. */
  function record(tick, action, payload = {}) {
    if (!meta.recording || entries.length >= maxEvents) return false;
    const safeTick = Math.max(meta.lastTick, Math.floor(tick || 0));
    meta.lastTick = safeTick;
    entries.push({ tick: safeTick, action, payload: { ...payload } });
    if (action in meta.actionCounts) meta.actionCounts[action] += 1;
    return true;
  }

  /** Record a deterministic verification checkpoint (e.g. end of ball or score milestone). */
  function markCheckpoint(tick, score, ballNumber) {
    if (!meta.recording) return;
    meta.lastTick = Math.max(meta.lastTick, Math.floor(tick || 0));
    meta.finalScore = Math.max(0, Math.round(score || 0));
    checkpoints.push({
      tick: Math.floor(tick || 0),
      score: meta.finalScore,
      ballNumber: ballNumber ?? 1,
    });
    if (checkpoints.length > 32) checkpoints.shift();
  }

  function stopRecording(finalTick = meta.lastTick, finalScore = meta.finalScore) {
    meta.recording = false;
    meta.lastTick = Math.max(meta.lastTick, Math.floor(finalTick || 0));
    meta.finalScore = Math.max(meta.finalScore, Math.round(finalScore || 0));
  }

  /** Export a complete, self-contained, JSON-serializable 480Hz input tape. */
  function exportTape() {
    return {
      version: meta.version,
      hz: meta.hz,
      seed: meta.seed,
      ballsPerMatch: meta.ballsPerMatch,
      presetId: meta.presetId,
      totalTicks: meta.lastTick,
      durationSec: Number((meta.lastTick / meta.hz).toFixed(2)),
      finalScore: meta.finalScore,
      checksum: computeTapeChecksum(entries, meta.seed),
      checkpoints: checkpoints.map((c) => ({ ...c })),
      events: entries.map((e) => ({ tick: e.tick, action: e.action, payload: { ...e.payload } })),
    };
  }

  function stateSummary(currentTick = meta.lastTick) {
    const tickSpan = Math.max(currentTick, meta.lastTick);
    const last = entries.length > 0 ? entries[entries.length - 1] : null;
    return {
      recording: meta.recording,
      hz: meta.hz,
      seed: meta.seed,
      eventCount: entries.length,
      totalTicks: tickSpan,
      durationSec: Number((tickSpan / meta.hz).toFixed(2)),
      actionCounts: { ...meta.actionCounts },
      checkpointCount: checkpoints.length,
      lastEvent: last ? { tick: last.tick, action: last.action } : null,
      checksum: computeTapeChecksum(entries.slice(-64), meta.seed),
    };
  }

  return {
    beginRecording,
    record,
    markCheckpoint,
    stopRecording,
    exportTape,
    stateSummary,
  };
}
