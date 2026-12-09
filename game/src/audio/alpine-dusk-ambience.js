// Subtle Alpine Dusk ambience bed: gentle mountain canyon wind sweeping slowly through pines
// paired with a soft locomotive boiler steam hiss whose warmth and pressure rise smoothly as the
// player builds Boiler Steam from 1x up to 6x. Runs on the ambience bus so it never crowds SFX.
import { clamp } from '../core/math-and-constants.js';

export function createAlpineDuskAmbience(bus) {
  let running = false;
  let windSrc = null;
  let windFilter = null;
  let windGain = null;
  let windLfo = null;
  let windLfoGain = null;

  let boilerSrc = null;
  let boilerFilter = null;
  let boilerGain = null;

  function start() {
    if (running) return true;
    const nodes = bus.getNodes();
    const buf = bus.getNoiseBuffer();
    if (!nodes || !buf) return false;
    const { ctx, ambience, now } = nodes;

    // Layer 1: Gentle canyon wind (slowly swept low-mid bandpass noise)
    windSrc = ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;

    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 310;
    windFilter.Q.value = 1.8;

    windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.11; // ~9-second mountain gust swell
    windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 120;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.001, now);
    windGain.gain.linearRampToValueAtTime(0.08, now + 0.8);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ambience);

    // Layer 2: Locomotive boiler steam simmer (high-shelved soft hiss modulated by Steam 1x..6x)
    boilerSrc = ctx.createBufferSource();
    boilerSrc.buffer = buf;
    boilerSrc.loop = true;

    boilerFilter = ctx.createBiquadFilter();
    boilerFilter.type = 'bandpass';
    boilerFilter.frequency.value = 1900;
    boilerFilter.Q.value = 1.4;

    boilerGain = ctx.createGain();
    boilerGain.gain.setValueAtTime(0.001, now);
    boilerGain.gain.linearRampToValueAtTime(0.018, now + 0.8);

    boilerSrc.connect(boilerFilter);
    boilerFilter.connect(boilerGain);
    boilerGain.connect(ambience);

    windSrc.start(now);
    windLfo.start(now);
    boilerSrc.start(now);
    running = true;
    return true;
  }

  /** Modulate boiler hiss brightness & gain from current Steam fillRatio (0..1) and multiball intensity. */
  function update({ steamFillRatio = 0, multiball = false, active = true } = {}) {
    if (!running) return;
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { now } = nodes;
    const ratio = clamp(steamFillRatio, 0, 1);

    const targetWind = active ? (multiball ? 0.11 : 0.075) : 0.05;
    const targetBoiler = active ? 0.015 + ratio * 0.065 + (multiball ? 0.02 : 0) : 0.01;
    const targetBoilerFreq = 1750 + ratio * 1550;

    windGain.gain.setTargetAtTime(targetWind, now, 0.25);
    boilerGain.gain.setTargetAtTime(targetBoiler, now, 0.18);
    boilerFilter.frequency.setTargetAtTime(targetBoilerFreq, now, 0.18);
  }

  function stop() {
    if (!running) return;
    const nodes = bus.getNodes();
    const t = nodes ? nodes.now : 0;
    try {
      if (nodes && windGain && boilerGain) {
        windGain.gain.setTargetAtTime(0.0001, t, 0.08);
        boilerGain.gain.setTargetAtTime(0.0001, t, 0.08);
      }
      windSrc?.stop(t + 0.15);
      windLfo?.stop(t + 0.15);
      boilerSrc?.stop(t + 0.15);
    } catch {
      // Ignore already-stopped nodes
    }
    windSrc = null;
    windFilter = null;
    windGain = null;
    windLfo = null;
    windLfoGain = null;
    boilerSrc = null;
    boilerFilter = null;
    boilerGain = null;
    running = false;
  }

  return {
    start,
    update,
    stop,
    isRunning: () => running,
  };
}
