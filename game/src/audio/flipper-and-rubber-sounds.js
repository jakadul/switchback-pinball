// Tactile mechanical sounds for the flippers, slingshots, rubber posts and steel ball clicks.
// Every voice is 100% procedural Web Audio synthesis shaped by real impact speed so soft cradles
// sound gentle and full-stroke snaps kick with crisp electromechanical authority.
import { clamp } from '../core/math-and-constants.js';

export function createFlipperAndRubberSounds(bus) {
  /** Solenoid upstroke clack: sharp metallic transient + warm coil thump. */
  function playFlipperUp(side = 'left') {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const panShift = side === 'left' ? 0.96 : 1.04;

    // Low solenoid coil thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195 * panShift, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.055);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.07);

    // Crisp mechanical stop clack (short bandpass burst)
    const buf = bus.getNoiseBuffer();
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1850 * panShift;
      filter.Q.value = 2.4;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(sfx);
      src.start(now);
      src.stop(now + 0.032);
    }
  }

  /** Softer return spring settle when releasing a flipper. */
  function playFlipperDown() {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.04);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Punchy rubber-faced slingshot kick (solenoid snap + elastic membrane thump). */
  function playSlingshot(speed = 120) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const intensity = clamp(speed / 180, 0.45, 1.0);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.085);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(950, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + 0.085);

    gain.gain.setValueAtTime(0.28 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Elastic rubber post bounce scaled by impact speed. */
  function playRubberBounce(speed = 90) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const intensity = clamp((speed - 25) / 220, 0.18, 0.85);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220 + intensity * 110, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.055);
    gain.gain.setValueAtTime(0.2 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /** Crisp steel-on-steel click during multiball collisions or ball-flipper impact. */
  function playSteelClick(speed = 100) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const intensity = clamp(speed / 240, 0.15, 0.75);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2600 + intensity * 900, now);
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.022);
    gain.gain.setValueAtTime(0.14 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);
    osc.connect(gain);
    gain.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  return {
    playFlipperUp,
    playFlipperDown,
    playSlingshot,
    playRubberBounce,
    playSteelClick,
  };
}
