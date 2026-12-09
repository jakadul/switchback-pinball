// Multi-pipe harmonic Alpine Locomotive Steam Whistle synthesizer.
// Layers three detuned brass whistle chimes (classic railway minor-sixth / major triad voicing)
// with breathy bandpass steam air rush and natural pressure-drop pitch bend. Used for lit
// Switchbacks, 3-Ball Express Multiball departure, Ramp Jackpots and Summit Wizard fanfare.

import { createTurntableGearMotorHum } from './turntable-gear-motor-hum.js';
import { createWizardFanfareBrass } from './wizard-fanfare-brass.js';

export function createSteamWhistleSynth(bus) {
  const gearMotor = createTurntableGearMotorHum(bus);
  const wizardBrass = createWizardFanfareBrass(bus);
  function playPipeChord(freqs, { duration = 0.48, level = 0.2, glide = 0.97, breath = 0.12, delay = 0 } = {}) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const t0 = now + delay;

    const busGain = ctx.createGain();
    busGain.gain.setValueAtTime(0.001, t0);
    busGain.gain.linearRampToValueAtTime(level, t0 + 0.045);
    busGain.gain.setValueAtTime(level * 0.92, t0 + Math.max(0.06, duration - 0.12));
    busGain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(2600, t0);
    toneFilter.frequency.exponentialRampToValueAtTime(1400, t0 + duration);

    toneFilter.connect(busGain);
    busGain.connect(sfx);

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * 0.985, t0);
      osc.frequency.linearRampToValueAtTime(f, t0 + 0.05);
      osc.frequency.linearRampToValueAtTime(f * glide, t0 + duration);

      // Gentle steam wobble via harmonic companion
      const overtone = ctx.createOscillator();
      const oGain = ctx.createGain();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(f * 2.004, t0);
      oGain.gain.value = 0.22;

      osc.connect(toneFilter);
      overtone.connect(oGain);
      oGain.connect(toneFilter);

      osc.start(t0);
      overtone.start(t0);
      osc.stop(t0 + duration + 0.02);
      overtone.stop(t0 + duration + 0.02);
    }

    // Breathy escaping steam rush through whistle fipple
    const buf = bus.getNoiseBuffer();
    if (buf && breath > 0) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freqs[0] * 2.5;
      bp.Q.value = 3.2;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, t0);
      nGain.gain.linearRampToValueAtTime(breath * level, t0 + 0.03);
      nGain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(sfx);
      src.start(t0);
      src.stop(t0 + duration + 0.02);
    }
  }

  /** Crisp single-note alpine whistle toot that climbs gently with current Steam multiplier (1x..6x). */
  function playSwitchbackWhistle(steamMultiplier = 1) {
    gearMotor.playTurntableSweep({ steamMultiplier, level: 0.12 });
    const scale = Math.pow(2, (Math.min(6, Math.max(1, steamMultiplier)) - 1) * 1.5 / 12);
    playPipeChord([440 * scale, 554.37 * scale, 659.25 * scale], {
      duration: 0.34,
      level: 0.16,
      glide: 0.985,
      breath: 0.45,
    });
  }

  /** Classic two-long, one-short locomotive departure blast for 3-Ball Express Multiball! */
  function playMultiballDeparture() {
    const chord = [392.0, 493.88, 587.33, 739.99]; // Rich alpine G-major-7 chime
    playPipeChord(chord, { duration: 0.42, level: 0.24, delay: 0.0, breath: 0.6 });
    playPipeChord(chord, { duration: 0.22, level: 0.22, delay: 0.46, breath: 0.55 });
    playPipeChord([440.0, 554.37, 659.25, 880.0], { duration: 0.65, level: 0.26, delay: 0.72, breath: 0.65 });
  }

  /** High-pressure celebratory blast for Jackpot / Double Jackpot / Super Jackpot. */
  function playJackpotBlast({ superJackpot = false } = {}) {
    const chord = superJackpot ? [523.25, 659.25, 783.99, 1046.5] : [493.88, 622.25, 739.99];
    playPipeChord(chord, { duration: superJackpot ? 0.72 : 0.44, level: 0.23, glide: 1.01, breath: 0.5 });
  }

  /** Ascending Summit Wizard Mode brass locomotive fanfare. */
  function playWizardFanfare() {
    wizardBrass.playSummitBrassFanfare({ level: 0.16 });
    playPipeChord([392.0, 493.88, 587.33], { duration: 0.25, level: 0.2, delay: 0 });
    playPipeChord([440.0, 554.37, 659.25], { duration: 0.25, level: 0.22, delay: 0.24 });
    playPipeChord([523.25, 659.25, 783.99, 1046.5], { duration: 0.85, level: 0.28, delay: 0.48, glide: 1.005 });
  }

  return {
    playSwitchbackWhistle,
    playMultiballDeparture,
    playJackpotBlast,
    playWizardFanfare,
    playTurntableSweep: gearMotor.playTurntableSweep,
  };
}
