// Tilt Relay Buzz synthesizer: recreates the authentic electromechanical 60 Hz AC tilt-hold
// relay chatter, brass plumb-bob contact ring ping, and main solenoid interlock cutoff clack
// inside a real pinball cabinet when nudges push the pendulum onto the tilt ring.
import { clamp } from '../core/math-and-constants.js';

export const TILT_RELAY_SPEC = Object.freeze({
  mainsHumHz: 60,
  chatterRateHz: 18,
  brassRingHz: 1480,
  relayClackHz: 340,
});

/**
 * Create the electromechanical tilt-ring & relay-buzz audio instrument.
 */
export function createTiltRelayBuzz(bus) {
  /** Metallic brass plumb-bob ring contact ping + brief AC warning chatter. */
  function playPlumbBobPing({ warningNumber = 1, level = 0.16 } = {}) {
    const nodes = bus.getNodes();
    if (!nodes) return false;
    const { ctx, sfx, now } = nodes;
    const pitchScale = warningNumber >= 2 ? 1.18 : 1.0;

    // Brass tilt ring metallic ping (two inharmonic ring partials)
    const freqs = [TILT_RELAY_SPEC.brassRingHz * pitchScale, TILT_RELAY_SPEC.brassRingHz * 1.63 * pitchScale];
    for (let i = 0; i < freqs.length; i += 1) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[i], now);
      g.gain.setValueAtTime(level * (i === 0 ? 0.75 : 0.35), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(sfx);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    // Short 120 Hz full-wave rectified coil buzz
    const buzz = ctx.createOscillator();
    const bg = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(TILT_RELAY_SPEC.mainsHumHz * 2, now);
    lp.type = 'lowpass';
    lp.frequency.value = 540;
    bg.gain.setValueAtTime(level * 0.6, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    buzz.connect(lp);
    lp.connect(bg);
    bg.connect(sfx);
    buzz.start(now);
    buzz.stop(now + 0.16);
    return true;
  }

  /** Heavy tilt-hold relay latch clack + sustained 60 Hz transformer buzz on full TILT lockout. */
  function playTiltRelayTrip({ durationSec = 0.58, level = 0.22 } = {}) {
    const nodes = bus.getNodes();
    if (!nodes) return false;
    const { ctx, sfx, now } = nodes;
    const dur = clamp(durationSec, 0.25, 0.9);

    // Layer 1: Relay armature mechanical trip clack
    const clack = ctx.createOscillator();
    const cg = ctx.createGain();
    clack.type = 'square';
    clack.frequency.setValueAtTime(TILT_RELAY_SPEC.relayClackHz, now);
    clack.frequency.exponentialRampToValueAtTime(92, now + 0.045);
    const clp = ctx.createBiquadFilter();
    clp.type = 'lowpass';
    clp.frequency.value = 1100;
    cg.gain.setValueAtTime(level * 1.05, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    clack.connect(clp);
    clp.connect(cg);
    cg.connect(sfx);
    clack.start(now);
    clack.stop(now + 0.06);

    // Layer 2: Modulated 60 Hz / 120 Hz relay chatter decaying as playfield power drops
    const carrier = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const mainGain = ctx.createGain();
    const bp = ctx.createBiquadFilter();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(TILT_RELAY_SPEC.mainsHumHz * 2, now + 0.02);
    carrier.frequency.exponentialRampToValueAtTime(TILT_RELAY_SPEC.mainsHumHz * 0.9, now + dur);

    lfo.type = 'square';
    lfo.frequency.value = TILT_RELAY_SPEC.chatterRateHz;
    lfoGain.gain.value = level * 0.25;
    lfo.connect(lfoGain);
    lfoGain.connect(mainGain.gain);

    bp.type = 'bandpass';
    bp.frequency.value = 260;
    bp.Q.value = 1.6;

    mainGain.gain.setValueAtTime(level * 0.72, now + 0.02);
    mainGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    carrier.connect(bp);
    bp.connect(mainGain);
    mainGain.connect(sfx);
    carrier.start(now + 0.02);
    lfo.start(now + 0.02);
    carrier.stop(now + dur + 0.02);
    lfo.stop(now + dur + 0.02);
    return true;
  }

  return {
    playPlumbBobPing,
    playTiltRelayTrip,
  };
}
