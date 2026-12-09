// Scoop Solenoid Kick synthesizer: models the under-playfield Roundhouse saucer capture cup
// settle, brief magnetic coil pre-load hum, sharp SA-23-850 vertical kicker punch, and metallic
// chute exit rattle when a steel ball locks or ejects from the Roundhouse scoop.
import { clamp } from '../core/math-and-constants.js';

export const SCOOP_AUDIO_SPEC = Object.freeze({
  cupThudHz: 185,
  kickerPunchStartHz: 260,
  kickerPunchEndHz: 62,
  chuteRattleHz: 2650,
  defaultLevel: 0.26,
});

/**
 * Create the Roundhouse scoop capture & solenoid eject synthesizer.
 */
export function createScoopSolenoidKick(bus) {
  /** Soft hollow cup drop when the steel ball seats inside the Roundhouse saucer. */
  function playScoopCapture({ level = 0.2 } = {}) {
    const nodes = bus.getNodes();
    if (!nodes) return false;
    const { ctx, sfx, now } = nodes;

    const cup = ctx.createOscillator();
    const g = ctx.createGain();
    cup.type = 'sine';
    cup.frequency.setValueAtTime(SCOOP_AUDIO_SPEC.cupThudHz, now);
    cup.frequency.exponentialRampToValueAtTime(78, now + 0.075);
    g.gain.setValueAtTime(clamp(level, 0.05, 0.4), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    cup.connect(g);
    g.connect(sfx);
    cup.start(now);
    cup.stop(now + 0.1);
    return true;
  }

  /** Heavy vertical saucer kicker firing the ball back out of the Roundhouse chute. */
  function playScoopKick({ power = 1.0, delaySec = 0 } = {}) {
    const nodes = bus.getNodes();
    if (!nodes) return false;
    const { ctx, sfx, now } = nodes;
    const t0 = now + Math.max(0, delaySec);
    const amp = SCOOP_AUDIO_SPEC.defaultLevel * clamp(power, 0.5, 1.3);

    // Layer 1: Under-playfield solenoid armature thump
    const coil = ctx.createOscillator();
    const cg = ctx.createGain();
    coil.type = 'triangle';
    coil.frequency.setValueAtTime(SCOOP_AUDIO_SPEC.kickerPunchStartHz, t0);
    coil.frequency.exponentialRampToValueAtTime(SCOOP_AUDIO_SPEC.kickerPunchEndHz, t0 + 0.085);
    cg.gain.setValueAtTime(amp, t0);
    cg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.095);
    coil.connect(cg);
    cg.connect(sfx);
    coil.start(t0);
    coil.stop(t0 + 0.11);

    // Layer 2: Steel kicker blade snap against the 27 mm steel ball
    const snap = ctx.createOscillator();
    const sg = ctx.createGain();
    snap.type = 'square';
    snap.frequency.setValueAtTime(1320, t0);
    snap.frequency.exponentialRampToValueAtTime(410, t0 + 0.025);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2800;
    sg.gain.setValueAtTime(amp * 0.48, t0);
    sg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.032);
    snap.connect(lp);
    lp.connect(sg);
    sg.connect(sfx);
    snap.start(t0);
    snap.stop(t0 + 0.04);

    // Layer 3: Brief metal guide chute rattle as ball exits southwest toward left flipper
    const buf = bus.getNoiseBuffer();
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(SCOOP_AUDIO_SPEC.chuteRattleHz, t0 + 0.015);
      bp.Q.value = 3.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t0 + 0.01);
      ng.gain.linearRampToValueAtTime(amp * 0.4, t0 + 0.024);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(sfx);
      src.start(t0 + 0.01);
      src.stop(t0 + 0.1);
    }

    return true;
  }

  return {
    playScoopCapture,
    playScoopKick,
  };
}
