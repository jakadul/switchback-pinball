// Wizard Fanfare Brass synthesizer: heroic alpine horn & brass-section flourish layered beneath
// Summit Express Wizard Mode and Grand Summit Payouts. Combines warm sawtooth brass formants
// through a swelling low-pass filter envelope with deep timpani accents.
import { clamp } from '../core/math-and-constants.js';

export const ALPINE_FANFARE_SCORE = Object.freeze([
  Object.freeze({ freqs: [261.63, 392.0, 523.25], startSec: 0.0, durSec: 0.22, accent: 0.85 }),
  Object.freeze({ freqs: [293.66, 440.0, 587.33], startSec: 0.21, durSec: 0.22, accent: 0.92 }),
  Object.freeze({ freqs: [329.63, 493.88, 659.25], startSec: 0.42, durSec: 0.24, accent: 0.96 }),
  Object.freeze({ freqs: [392.0, 523.25, 659.25, 783.99], startSec: 0.66, durSec: 0.95, accent: 1.15 }),
]);

/**
 * Create the Summit Wizard Mode alpine brass section synthesizer.
 */
export function createWizardFanfareBrass(bus) {
  function playBrassChord(freqs, { startSec = 0, durSec = 0.4, level = 0.16 } = {}) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const t0 = now + Math.max(0, startSec);

    const busGain = ctx.createGain();
    busGain.gain.setValueAtTime(0.001, t0);
    busGain.gain.linearRampToValueAtTime(level, t0 + 0.045);
    busGain.gain.setValueAtTime(level * 0.88, t0 + Math.max(0.06, durSec - 0.14));
    busGain.gain.exponentialRampToValueAtTime(0.001, t0 + durSec);

    // Classic brass filter bloom: starts muted and flares brighter on attack
    const brassFilter = ctx.createBiquadFilter();
    brassFilter.type = 'lowpass';
    brassFilter.frequency.setValueAtTime(620, t0);
    brassFilter.frequency.exponentialRampToValueAtTime(2850, t0 + 0.09);
    brassFilter.frequency.exponentialRampToValueAtTime(1450, t0 + durSec);
    brassFilter.Q.value = 1.9;

    brassFilter.connect(busGain);
    busGain.connect(sfx);

    const perVoice = 1 / Math.max(1, freqs.length);
    for (const f of freqs) {
      const main = ctx.createOscillator();
      const detuned = ctx.createOscillator();
      const vGain = ctx.createGain();
      main.type = 'sawtooth';
      detuned.type = 'sawtooth';
      main.frequency.setValueAtTime(f, t0);
      detuned.frequency.setValueAtTime(f * 1.0045, t0);
      vGain.gain.value = perVoice;

      main.connect(vGain);
      detuned.connect(vGain);
      vGain.connect(brassFilter);

      main.start(t0);
      detuned.start(t0);
      main.stop(t0 + durSec + 0.03);
      detuned.stop(t0 + durSec + 0.03);
    }
  }

  function playTimpaniHit(freqHz, startSec, level = 0.2) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const t0 = now + Math.max(0, startSec);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqHz * 1.18, t0);
    osc.frequency.exponentialRampToValueAtTime(freqHz, t0 + 0.06);
    g.gain.setValueAtTime(level, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.36);
    osc.connect(g);
    g.connect(sfx);
    osc.start(t0);
    osc.stop(t0 + 0.38);
  }

  /** Play the full 4-bar Summit Express Wizard brass fanfare with timpani punctuation. */
  function playSummitBrassFanfare({ level = 0.17 } = {}) {
    const base = clamp(level, 0.06, 0.3);
    for (const bar of ALPINE_FANFARE_SCORE) {
      playBrassChord(bar.freqs, {
        startSec: bar.startSec,
        durSec: bar.durSec,
        level: base * bar.accent,
      });
    }
    playTimpaniHit(98.0, 0.0, base * 1.1);
    playTimpaniHit(110.0, 0.42, base * 1.15);
    playTimpaniHit(130.81, 0.66, base * 1.35);
    return true;
  }

  return {
    playSummitBrassFanfare,
  };
}
