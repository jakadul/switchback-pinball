// Drain descending rumble, plumb-bob Tilt warning buzz, full TILT power-down groan, End-of-Ball
// Bonus Tally musical stepping ticks, and warm alpine Game Over brass cadence.

import { createTiltRelayBuzz } from './tilt-relay-buzz.js';
import { createHighScoreVictoryMelody } from './high-score-victory-melody.js';

export function createDrainTiltAndBonusSounds(bus) {
  const tiltRelay = createTiltRelayBuzz(bus);
  const victoryMelody = createHighScoreVictoryMelody(bus);
  /** Ball falls into the Canyon Drain: hollow falling tone + trough settle clunk. */
  function playDrain() {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.34);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    g.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  /** Metallic plumb-bob ring contact warning buzz (pitch rises on warning 2). */
  function playTiltWarning(warningNumber = 1) {
    tiltRelay.playPlumbBobPing({ warningNumber, level: 0.15 });
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;

    const base = warningNumber >= 2 ? 220 : 165;
    for (let i = 0; i < 2; i += 1) {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base, t);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 820;
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(lp);
      lp.connect(g);
      g.connect(sfx);
      osc.start(t);
      osc.stop(t + 0.095);
    }
  }

  /** Full TILT lockout: harsh relay trip + sagging power-down drone. */
  function playTiltLockout() {
    tiltRelay.playTiltRelayTrip({ durationSec: 0.56, level: 0.2 });
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.65);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 0.65);

    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(lp);
    lp.connect(g);
    g.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  /** Ascending brass arpeggio ping for each revealed line of the End-of-Ball Bonus Tally. */
  function playBonusLineTick(stepIndex = 0) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const scale = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99];
    const freq = scale[Math.min(stepIndex, scale.length - 1)];

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  /** Warm major chord resolution when total multiplied End-of-Ball Bonus pays out. */
  function playBonusTotal(tilted = false) {
    if (tilted) {
      playTiltWarning(1);
      return;
    }
    victoryMelody.playShortTriumphArpeggio({ level: 0.13 });
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g);
      g.connect(sfx);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  /** Dignified alpine railway station closing cadence on Game Over. */
  function playGameOverJingle({ highScore = false } = {}) {
    if (highScore) {
      victoryMelody.playHighScoreMelody({ level: 0.17 });
      return;
    }
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const notes = [
      { f: 523.25, t: 0.0, d: 0.24 },
      { f: 493.88, t: 0.22, d: 0.24 },
      { f: 440.0, t: 0.44, d: 0.26 },
      { f: 392.0, t: 0.7, d: 0.65 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      g.gain.setValueAtTime(0.17, now + n.t);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(g);
      g.connect(sfx);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.03);
    }
  }

  return {
    playDrain,
    playTiltWarning,
    playTiltLockout,
    playBonusLineTick,
    playBonusTotal,
    playGameOverJingle,
    playHighScoreVictory: victoryMelody.playHighScoreMelody,
  };
}
