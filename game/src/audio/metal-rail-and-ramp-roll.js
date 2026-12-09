// Steel ball rolling resonance on elevated rails: warm woody clatter over the Timber Trestle
// ties and bright metallic wireform hum along the Stone Viaduct, modulated continuously by real
// ramp ball speed, plus crisp ramp entry whoosh and inlane drop landing thump.
import { clamp } from '../core/math-and-constants.js';

export function createMetalRailAndRampRoll(bus) {
  let active = null; // { src, filter, gain, lfo, lfoGain, rampId }

  /** Crisp steel-on-rail entry clack when a ball mounts a ramp mouth. */
  function playRampEnter(rampId = 'trestle', speed = 220) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const isTrestle = rampId === 'trestle';

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isTrestle ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isTrestle ? 280 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(isTrestle ? 540 : 1240, now + 0.12);
    const level = clamp(speed / 300, 0.35, 0.9) * 0.16;
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /** Begin continuous ramp rolling loop while a ball rides an elevated rail. */
  function startRampRoll(rampId = 'trestle', speed = 180) {
    stopRampRoll();
    const nodes = bus.getNodes();
    const buf = bus.getNoiseBuffer();
    if (!nodes || !buf) return;
    const { ctx, sfx, now } = nodes;
    const isTrestle = rampId === 'trestle';

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isTrestle ? 520 : 1480;
    filter.Q.value = isTrestle ? 2.2 : 6.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.05);

    // Timber Trestle gets rhythmic wooden sleeper tie modulation; Viaduct gets subtle rail hum
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = isTrestle ? clamp(speed / 12, 6, 26) : clamp(speed / 18, 4, 16);
    lfoGain.gain.value = isTrestle ? 0.05 : 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfx);

    src.start(now);
    lfo.start(now);
    active = { src, filter, gain, lfo, lfoGain, rampId };
  }

  /** Modulate rolling pitch & rhythm live as the ball climbs toward the apex and drops back down. */
  function updateRampRoll(rampId, speed, heightZ = 0) {
    if (!active) {
      startRampRoll(rampId, speed);
      return;
    }
    const nodes = bus.getNodes();
    if (!nodes) {
      stopRampRoll();
      return;
    }
    const { ctx, now } = nodes;
    const isTrestle = active.rampId === 'trestle';
    const spd = clamp(Math.abs(speed), 10, 360);
    const freq = isTrestle ? 360 + spd * 1.4 + heightZ * 18 : 1050 + spd * 2.8 + heightZ * 32;
    const level = clamp(spd / 240, 0.04, 0.16);
    active.filter.frequency.setTargetAtTime(freq, now, 0.03);
    active.gain.gain.setTargetAtTime(level, now, 0.03);
    active.lfo.frequency.setTargetAtTime(isTrestle ? clamp(spd / 11, 5, 28) : clamp(spd / 18, 4, 18), now, 0.04);
  }

  function stopRampRoll() {
    if (!active) return;
    const nodes = bus.getNodes();
    try {
      const t = nodes ? nodes.now : 0;
      if (nodes) active.gain.gain.setTargetAtTime(0.0001, t, 0.02);
      active.src.stop(t + 0.05);
      active.lfo.stop(t + 0.05);
    } catch {
      // Ignore already-stopped nodes
    }
    active = null;
  }

  /** Satisfying wireform drop-out thump when the ball lands onto an inlane feed. */
  function playRampLand(speed = 140) {
    stopRampRoll();
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.09);
    g.gain.setValueAtTime(clamp(speed / 180, 0.35, 0.9) * 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  return {
    playRampEnter,
    startRampRoll,
    updateRampRoll,
    stopRampRoll,
    playRampLand,
  };
}
