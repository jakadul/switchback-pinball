// Metallic Brass Bell & Steam Dome Pop-Bumper Chimes.
// Uses classic bell-partial ratios (1 : 2.0 : 2.756 : 4.07) so pop bumpers ring like warm alpine
// brass domes and signal chimes climb a crisp major-pentatonic scale as Switchback combos mount.
import { clamp } from '../core/math-and-constants.js';
import { createReplayKnockerBang } from './replay-knocker-bang.js';

const PENTATONIC_SEMITONES = Object.freeze([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]);

export function createBrassBellAndChimes(bus) {
  const knocker = createReplayKnockerBang(bus);
  function playBellVoice(baseFreq, { duration = 0.42, level = 0.2, strikeNoise = 0.08 } = {}) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;

    const partials = [
      { ratio: 1.0, amp: 1.0, decay: duration },
      { ratio: 2.0, amp: 0.45, decay: duration * 0.65 },
      { ratio: 2.756, amp: 0.28, decay: duration * 0.45 },
      { ratio: 4.07, amp: 0.14, decay: duration * 0.25 },
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * p.ratio, now);
      gain.gain.setValueAtTime(level * p.amp, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + p.decay);
      osc.connect(gain);
      gain.connect(sfx);
      osc.start(now);
      osc.stop(now + p.decay + 0.02);
    }

    if (strikeNoise > 0) {
      const buf = bus.getNoiseBuffer();
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 3200;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(strikeNoise, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
        src.connect(hp);
        hp.connect(ng);
        ng.connect(sfx);
        src.start(now);
        src.stop(now + 0.024);
      }
    }
  }

  /** Steam Dome pop-bumper hit: brass bell ring + brief solenoid kick thump. */
  function playBumperHit(domeId = 'dome-summit', steamMultiplier = 1) {
    const domePitch = domeId === 'dome-west' ? 523.25 : domeId === 'dome-east' ? 587.33 : 659.25;
    const multLift = 1 + (clamp(steamMultiplier, 1, 6) - 1) * 0.04;
    playBellVoice(domePitch * multLift, { duration: 0.34, level: 0.17, strikeNoise: 0.09 });

    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const thump = ctx.createOscillator();
    const g = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(160, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.06);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    thump.connect(g);
    g.connect(sfx);
    thump.start(now);
    thump.stop(now + 0.07);
  }

  /** Railway signal bell whose pitch climbs musically with Switchback combo step. */
  function playSignalChime(comboStep = 1) {
    const idx = clamp(comboStep - 1, 0, PENTATONIC_SEMITONES.length - 1);
    const freq = 587.33 * Math.pow(2, PENTATONIC_SEMITONES[idx] / 12);
    playBellVoice(freq, { duration: 0.55, level: 0.2, strikeNoise: 0.06 });
  }

  /** Crisp rollover ping for top S-U-M-M-I-T lanes (higher chord when completing all 3). */
  function playTopLanePing(laneIndex = 1, completedSet = false) {
    const freqs = [659.25, 783.99, 880.0];
    const base = freqs[clamp(laneIndex, 0, freqs.length - 1)];
    playBellVoice(base, { duration: completedSet ? 0.65 : 0.24, level: completedSet ? 0.22 : 0.13, strikeNoise: 0.03 });
    if (completedSet) {
      playBellVoice(base * 1.5, { duration: 0.7, level: 0.16, strikeNoise: 0.0 });
      knocker.playKnockerBang({ intensity: 0.72, delaySec: 0.04 });
    }
  }

  /** Rapid metallic tick as the Signal Spinner blade whips past the switch. */
  function playSpinnerTick(boosted = false, omega = 60) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const pitch = (boosted ? 1560 : 1120) + clamp(omega, 0, 150) * 4.5;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, now + 0.025);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(g);
    g.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  return {
    playBumperHit,
    playSignalChime,
    playTopLanePing,
    playSpinnerTick,
    playReplayKnocker: knocker.playKnockerBang,
    playDoubleKnocker: knocker.playDoubleKnocker,
  };
}
