// Mechanical playfield actuators: drop-target snap-down, bank reset solenoid clack, Roundhouse
// carriage lock coupling clunk, Brass Drain Bridge pneumatic rise + brass thud, and left Kickback
// plunger firing impulse.

import { createScoopSolenoidKick } from './scoop-solenoid-kick.js';

export function createDropTargetAndLockSounds(bus) {
  const scoopKicker = createScoopSolenoidKick(bus);
  /** Crisp plastic/brass drop target snapping flush into the playfield. */
  function playDropTargetHit(remainingInBank = 3) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;

    const pitch = 420 + (5 - Math.max(0, remainingInBank)) * 55;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.05);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;

    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(lp);
    lp.connect(g);
    g.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /** Heavy multi-target reset solenoid raising a cleared drop bank back into play. */
  function playBankReset() {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    for (let i = 0; i < 3; i += 1) {
      const t = now + i * 0.032;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(175 + i * 30, t);
      osc.frequency.exponentialRampToValueAtTime(70, t + 0.045);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(g);
      g.connect(sfx);
      osc.start(t);
      osc.stop(t + 0.055);
    }
  }

  /** Heavy metallic coupling clunk when a carriage locks at the Roundhouse turntable. */
  function playRoundhouseLock(lockedCount = 1) {
    scoopKicker.playScoopCapture({ level: 0.18 });
    scoopKicker.playScoopKick({ power: 0.9, delaySec: 0.22 });
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;

    // Iron coupler slam
    const low = ctx.createOscillator();
    const lg = ctx.createGain();
    low.type = 'triangle';
    low.frequency.setValueAtTime(140, now);
    low.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    lg.gain.setValueAtTime(0.32, now);
    lg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    low.connect(lg);
    lg.connect(sfx);
    low.start(now);
    low.stop(now + 0.17);

    // Rising brass latch confirmation ping
    const latch = ctx.createOscillator();
    const pg = ctx.createGain();
    latch.type = 'sine';
    const note = 440 * Math.pow(2, (lockedCount * 3) / 12);
    latch.frequency.setValueAtTime(note, now + 0.09);
    latch.frequency.exponentialRampToValueAtTime(note * 1.25, now + 0.24);
    pg.gain.setValueAtTime(0.18, now + 0.09);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    latch.connect(pg);
    pg.connect(sfx);
    latch.start(now + 0.09);
    latch.stop(now + 0.36);
  }

  /** Pneumatic steam vent + heavy brass post lock when Burn Steam raises the Drain Bridge! */
  function playBridgeRaise() {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;

    // Pressurized steam vent hiss (0.18s rise time)
    const buf = bus.getNoiseBuffer();
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100, now);
      bp.frequency.exponentialRampToValueAtTime(3200, now + 0.18);
      bp.Q.value = 1.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.01, now);
      ng.gain.linearRampToValueAtTime(0.26, now + 0.04);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(sfx);
      src.start(now);
      src.stop(now + 0.28);
    }

    // Solid brass post seating clunk at t = 0.16s
    const clunk = ctx.createOscillator();
    const cg = ctx.createGain();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(240, now + 0.15);
    clunk.frequency.exponentialRampToValueAtTime(68, now + 0.27);
    cg.gain.setValueAtTime(0.3, now + 0.15);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
    clunk.connect(cg);
    cg.connect(sfx);
    clunk.start(now + 0.15);
    clunk.stop(now + 0.3);
  }

  /** Metallic brass rebound chime when the raised Bridge Post saves a draining ball. */
  function playBridgeBounce() {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(330, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.08);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  /** High-energy vertical solenoid kickback in the left outlane. */
  function playKickbackFire() {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.09);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1500;
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(lp);
    lp.connect(g);
    g.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** Plunger spring launch swoosh scaled by draw 0..1. */
  function playPlungerLaunch(pull = 0.7) {
    const nodes = bus.getNodes();
    if (!nodes) return;
    const { ctx, sfx, now } = nodes;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120 + pull * 140, now);
    osc.frequency.exponentialRampToValueAtTime(380 + pull * 240, now + 0.09);
    g.gain.setValueAtTime(0.14 + pull * 0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(sfx);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  return {
    playDropTargetHit,
    playBankReset,
    playRoundhouseLock,
    playScoopKick: scoopKicker.playScoopKick,
    playBridgeRaise,
    playBridgeBounce,
    playKickbackFire,
    playPlungerLaunch,
  };
}
