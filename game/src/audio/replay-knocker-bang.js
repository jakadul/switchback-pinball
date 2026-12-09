// Arcade Cabinet Replay Knocker Bang synthesizer: models the unmistakable Williams/Bally 50V DC
// knocker plunger slamming upward into the birch backbox wood wall, followed by cabinet body
// cavity resonance and brass return-spring click. Used for High Score, Replay, and major milestones.
import { clamp } from '../core/math-and-constants.js';

export const KNOCKER_TUNING = Object.freeze({
  woodBodyHz: 148,
  cavityResonanceHz: 312,
  metalStrikeHz: 1850,
  springReturnDelaySec: 0.088,
  defaultLevel: 0.34,
});

/**
 * Create the wooden cabinet Replay Knocker voice attached to the shared Web Audio bus.
 */
export function createReplayKnockerBang(bus) {
  /** Fire one crisp mechanical cabinet knocker strike at `delaySec` with intensity `0.4..1.2`. */
  function playKnockerBang({ intensity = 1.0, delaySec = 0 } = {}) {
    const nodes = bus.getNodes();
    if (!nodes) return false;
    const { ctx, sfx, now } = nodes;
    const t0 = now + Math.max(0, delaySec);
    const scale = clamp(intensity, 0.4, 1.25);
    const level = KNOCKER_TUNING.defaultLevel * scale;

    // Layer 1: Hard birch-plywood body slap transient (filtered noise burst)
    const buf = bus.getNoiseBuffer();
    if (buf) {
      const slap = ctx.createBufferSource();
      slap.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1420, t0);
      bp.frequency.exponentialRampToValueAtTime(520, t0 + 0.032);
      bp.Q.value = 1.8;

      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.001, t0);
      sg.gain.linearRampToValueAtTime(level * 1.15, t0 + 0.002);
      sg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.042);

      slap.connect(bp);
      bp.connect(sg);
      sg.connect(sfx);
      slap.start(t0);
      slap.stop(t0 + 0.05);
    }

    // Layer 2: Low wooden cabinet thump (fundamental pitch drop)
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(KNOCKER_TUNING.woodBodyHz * 1.45, t0);
    thump.frequency.exponentialRampToValueAtTime(54, t0 + 0.095);
    tg.gain.setValueAtTime(level * 0.95, t0);
    tg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.11);
    thump.connect(tg);
    tg.connect(sfx);
    thump.start(t0);
    thump.stop(t0 + 0.12);

    // Layer 3: Hollow backbox wood cavity resonance
    const cavity = ctx.createOscillator();
    const cg = ctx.createGain();
    cavity.type = 'sine';
    cavity.frequency.setValueAtTime(KNOCKER_TUNING.cavityResonanceHz, t0);
    cavity.frequency.exponentialRampToValueAtTime(215, t0 + 0.07);
    cg.gain.setValueAtTime(level * 0.55, t0);
    cg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.085);
    cavity.connect(cg);
    cg.connect(sfx);
    cavity.start(t0);
    cavity.stop(t0 + 0.095);

    // Layer 4: Plunger rod metallic ring + return spring drop click at +88 ms
    const clickTime = t0 + KNOCKER_TUNING.springReturnDelaySec;
    const spring = ctx.createOscillator();
    const spg = ctx.createGain();
    spring.type = 'square';
    spring.frequency.setValueAtTime(KNOCKER_TUNING.metalStrikeHz, clickTime);
    spring.frequency.exponentialRampToValueAtTime(640, clickTime + 0.022);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    spg.gain.setValueAtTime(level * 0.28, clickTime);
    spg.gain.exponentialRampToValueAtTime(0.001, clickTime + 0.026);
    spring.connect(lp);
    lp.connect(spg);
    spg.connect(sfx);
    spring.start(clickTime);
    spring.stop(clickTime + 0.032);
    return true;
  }

  /** Classic arcade double-knocker salute for extra credit / top-rank record. */
  function playDoubleKnocker() {
    playKnockerBang({ intensity: 1.0, delaySec: 0 });
    playKnockerBang({ intensity: 1.12, delaySec: 0.24 });
  }

  return {
    playKnockerBang,
    playDoubleKnocker,
  };
}
