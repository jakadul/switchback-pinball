// High Score Victory Melody synthesizer: celebratory alpine railway melody combining bright
// glockenspiel station chimes with warm brass-triad accompaniment when a player completes a big
// bonus payout or claims a Top-5 berth on the Grand Conductor Leaderboard.
import { clamp } from '../core/math-and-constants.js';

export const VICTORY_MELODY_NOTES = Object.freeze([
  Object.freeze({ freq: 523.25, t: 0.0, dur: 0.16 }), // C5
  Object.freeze({ freq: 659.25, t: 0.15, dur: 0.16 }), // E5
  Object.freeze({ freq: 783.99, t: 0.30, dur: 0.18 }), // G5
  Object.freeze({ freq: 1046.5, t: 0.47, dur: 0.28 }), // C6
  Object.freeze({ freq: 880.0, t: 0.72, dur: 0.18 }), // A5
  Object.freeze({ freq: 1046.5, t: 0.90, dur: 0.62 }), // C6 resolve
]);

/**
 * Create the celebratory High Score / Top-5 Victory Melody synthesizer.
 */
export function createHighScoreVictoryMelody(bus) {
  function playChimeNote(freq, startSec, durSec, level) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const t0 = now + Math.max(0, startSec);

    const fundamental = ctx.createOscillator();
    const sparkle = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();

    fundamental.type = 'triangle';
    fundamental.frequency.setValueAtTime(freq, t0);
    g1.gain.setValueAtTime(0.001, t0);
    g1.gain.linearRampToValueAtTime(level, t0 + 0.012);
    g1.gain.exponentialRampToValueAtTime(0.0008, t0 + durSec);

    sparkle.type = 'sine';
    sparkle.frequency.setValueAtTime(freq * 2.0, t0);
    g2.gain.setValueAtTime(0.001, t0);
    g2.gain.linearRampToValueAtTime(level * 0.35, t0 + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0008, t0 + durSec * 0.6);

    fundamental.connect(g1);
    sparkle.connect(g2);
    g1.connect(sfx);
    g2.connect(sfx);

    fundamental.start(t0);
    sparkle.start(t0);
    fundamental.stop(t0 + durSec + 0.02);
    sparkle.stop(t0 + durSec * 0.65 + 0.02);
  }

  /** Play the full 6-note High Score victory fanfare with harmonic chord bed. */
  function playHighScoreMelody({ level = 0.17 } = {}) {
    const nodes = bus.getNodes();
    if (!nodes) return false;
    const { ctx, sfx, now } = nodes;
    const amp = clamp(level, 0.06, 0.28);

    for (const n of VICTORY_MELODY_NOTES) {
      playChimeNote(n.freq, n.t, n.dur, amp);
    }

    // Warm resolving C-major alpine pad under the final C6 peak
    const padStart = now + 0.9;
    const chord = [261.63, 329.63, 392.0];
    for (const freq of chord) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, padStart);
      g.gain.setValueAtTime(0.001, padStart);
      g.gain.linearRampToValueAtTime(amp * 0.42, padStart + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0008, padStart + 0.72);
      osc.connect(g);
      g.connect(sfx);
      osc.start(padStart);
      osc.stop(padStart + 0.75);
    }
    return true;
  }

  /** Shorter 3-note triumph arpeggio for crisp bonus/milestone highlights. */
  function playShortTriumphArpeggio({ level = 0.14 } = {}) {
    const amp = clamp(level, 0.05, 0.25);
    playChimeNote(587.33, 0.0, 0.16, amp);
    playChimeNote(739.99, 0.09, 0.18, amp);
    playChimeNote(880.0, 0.18, 0.34, amp * 1.1);
    return true;
  }

  return {
    playHighScoreMelody,
    playShortTriumphArpeggio,
  };
}
