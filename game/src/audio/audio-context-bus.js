// Procedural Web Audio master bus: lazy AudioContext creation, safe browser user-gesture unlock,
// master/sfx/ambience gain buses through a soft dynamics compressor, cached noise buffers, and
// mute/volume controls. Degrades cleanly to a silent no-op in headless or Node environments.
import { clamp } from '../core/math-and-constants.js';

function resolveAudioCtor() {
  if (typeof globalThis === 'undefined') return null;
  return globalThis.AudioContext || globalThis.webkitAudioContext || null;
}

/**
 * Create the shared SWITCHBACK Web Audio bus passed into every sound synthesizer module.
 */
export function createAudioBus({ masterVolume = 0.8, sfxVolume = 0.9, ambienceVolume = 0.35 } = {}) {
  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let ambienceGain = null;
  let compressor = null;
  let noiseBuffer = null;

  const state = {
    muted: false,
    unlocked: false,
    masterVolume: clamp(masterVolume, 0, 1),
    sfxVolume: clamp(sfxVolume, 0, 1),
    ambienceVolume: clamp(ambienceVolume, 0, 1),
  };

  function ensureContext() {
    if (ctx) return ctx;
    const Ctor = resolveAudioCtor();
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.14;

      masterGain = ctx.createGain();
      sfxGain = ctx.createGain();
      ambienceGain = ctx.createGain();

      sfxGain.connect(compressor);
      ambienceGain.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      applyGains();
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }

  function applyGains() {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    const m = state.muted ? 0 : state.masterVolume;
    masterGain.gain.setTargetAtTime(m, now, 0.015);
    sfxGain.gain.setTargetAtTime(state.sfxVolume, now, 0.015);
    ambienceGain.gain.setTargetAtTime(state.ambienceVolume, now, 0.03);
  }

  /** Unlock audio safely on first pointer/keyboard interaction. */
  async function unlock() {
    const c = ensureContext();
    if (!c) return false;
    try {
      if (c.state === 'suspended') await c.resume();
      state.unlocked = c.state === 'running';
      return state.unlocked;
    } catch {
      return false;
    }
  }

  /** Shared 2-second white noise buffer for steam hiss, impacts, wind and wooden rail clatter. */
  function getNoiseBuffer() {
    const c = ensureContext();
    if (!c) return null;
    if (noiseBuffer) return noiseBuffer;
    const length = Math.floor(c.sampleRate * 2);
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    // Deterministic PRNG noise so synthesis is reproducible
    let seed = 0x51a7b3c9;
    for (let i = 0; i < length; i += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = (seed / 2147483648) - 1;
    }
    noiseBuffer = buffer;
    return noiseBuffer;
  }

  function setMuted(muted) {
    state.muted = Boolean(muted);
    applyGains();
    return state.muted;
  }

  function toggleMute() {
    return setMuted(!state.muted);
  }

  function setVolumes({ master, sfx, ambience } = {}) {
    if (master !== undefined) state.masterVolume = clamp(master, 0, 1);
    if (sfx !== undefined) state.sfxVolume = clamp(sfx, 0, 1);
    if (ambience !== undefined) state.ambienceVolume = clamp(ambience, 0, 1);
    applyGains();
  }

  function ready() {
    return Boolean(ctx && ctx.state === 'running' && !state.muted);
  }

  function getNodes() {
    const c = ensureContext();
    if (!c || c.state !== 'running' || state.muted) return null;
    return { ctx: c, sfx: sfxGain, ambience: ambienceGain, now: c.currentTime };
  }

  function dispose() {
    if (ctx && typeof ctx.close === 'function') {
      ctx.close().catch(() => {});
    }
    ctx = null;
    masterGain = null;
    sfxGain = null;
    ambienceGain = null;
    compressor = null;
    noiseBuffer = null;
    state.unlocked = false;
  }

  return {
    unlock,
    ready,
    getNodes,
    getNoiseBuffer,
    setMuted,
    toggleMute,
    setVolumes,
    dispose,
    snapshot: () => ({ ...state, available: resolveAudioCtor() !== null }),
  };
}
