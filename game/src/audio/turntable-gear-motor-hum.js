// Turntable Gear Motor Hum synthesizer: renders the mechanical DC worm-gear motor spin-up,
// brass bevel-tooth meshing whine, and indexed steel detent lock click whenever SWITCHBACK's
// central locomotive turntable rotates to align the headlamp with a new railway shot.
import { clamp } from '../core/math-and-constants.js';

export const GEAR_MOTOR_SPEC = Object.freeze({
  motorBaseHz: 118,
  gearMeshHarmonic: 3.5,
  defaultSweepSec: 0.34,
  detentClickHz: 940,
});

/**
 * Create the turntable gear-motor & locking-detent synthesizer.
 */
export function createTurntableGearMotorHum(bus) {
  /**
   * Voice a mechanical turntable rotation sweep.
   * Higher `steamMultiplier` subtly raises motor torque pitch & detent crispness.
   */
  function playTurntableSweep({ durationSec = GEAR_MOTOR_SPEC.defaultSweepSec, steamMultiplier = 1, level = 0.14 } = {}) {
    const nodes = bus.getNodes();
    if (!nodes) return false;
    const { ctx, sfx, now } = nodes;
    const dur = clamp(durationSec, 0.18, 0.65);
    const pitchLift = 1 + (clamp(steamMultiplier, 1, 6) - 1) * 0.035;

    // Layer 1: DC gearmotor armature hum ramping up then braking cleanly
    const motor = ctx.createOscillator();
    const motorGain = ctx.createGain();
    const motorFilter = ctx.createBiquadFilter();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(GEAR_MOTOR_SPEC.motorBaseHz * 0.72 * pitchLift, now);
    motor.frequency.linearRampToValueAtTime(GEAR_MOTOR_SPEC.motorBaseHz * 1.18 * pitchLift, now + dur * 0.32);
    motor.frequency.setValueAtTime(GEAR_MOTOR_SPEC.motorBaseHz * 1.12 * pitchLift, now + dur * 0.75);
    motor.frequency.exponentialRampToValueAtTime(GEAR_MOTOR_SPEC.motorBaseHz * 0.58 * pitchLift, now + dur);

    motorFilter.type = 'bandpass';
    motorFilter.frequency.setValueAtTime(360, now);
    motorFilter.frequency.linearRampToValueAtTime(540, now + dur * 0.45);
    motorFilter.Q.value = 2.4;

    motorGain.gain.setValueAtTime(0.001, now);
    motorGain.gain.linearRampToValueAtTime(level, now + 0.04);
    motorGain.gain.setValueAtTime(level * 0.88, now + dur * 0.76);
    motorGain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.02);

    motor.connect(motorFilter);
    motorFilter.connect(motorGain);
    motorGain.connect(sfx);
    motor.start(now);
    motor.stop(now + dur + 0.03);

    // Layer 2: Brass bevel-gear tooth whine
    const gear = ctx.createOscillator();
    const gearGain = ctx.createGain();
    gear.type = 'triangle';
    const meshHz = GEAR_MOTOR_SPEC.motorBaseHz * GEAR_MOTOR_SPEC.gearMeshHarmonic * pitchLift;
    gear.frequency.setValueAtTime(meshHz * 0.82, now);
    gear.frequency.linearRampToValueAtTime(meshHz * 1.15, now + dur * 0.35);
    gear.frequency.linearRampToValueAtTime(meshHz * 0.78, now + dur);
    gearGain.gain.setValueAtTime(0.001, now);
    gearGain.gain.linearRampToValueAtTime(level * 0.45, now + 0.05);
    gearGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    gear.connect(gearGain);
    gearGain.connect(sfx);
    gear.start(now);
    gear.stop(now + dur + 0.02);

    // Layer 3: Indexed steel detent pawl seating click at end of rotation
    const clickAt = now + dur * 0.88;
    const detent = ctx.createOscillator();
    const dg = ctx.createGain();
    detent.type = 'square';
    detent.frequency.setValueAtTime(GEAR_MOTOR_SPEC.detentClickHz * pitchLift, clickAt);
    detent.frequency.exponentialRampToValueAtTime(240, clickAt + 0.028);
    const dlp = ctx.createBiquadFilter();
    dlp.type = 'lowpass';
    dlp.frequency.value = 2100;
    dg.gain.setValueAtTime(level * 0.9, clickAt);
    dg.gain.exponentialRampToValueAtTime(0.001, clickAt + 0.036);
    detent.connect(dlp);
    dlp.connect(dg);
    dg.connect(sfx);
    detent.start(clickAt);
    detent.stop(clickAt + 0.042);

    return true;
  }

  return {
    playTurntableSweep,
  };
}
