// Solenoid Coil Snap Profile: models SWITCHBACK's 12 electromechanical 50V DC playfield coils
// (FL-11629 flipper power/hold windings, AE-26-1200 pop-bumper & slingshot coils, SA-23-850
// scoop/kickback/bridge actuators). Tracks live firing counts, coil thermal rise, and bus voltage.
import { clamp } from '../core/math-and-constants.js';

export const SOLENOID_COIL_CATALOG = Object.freeze({
  'flipper-left': Object.freeze({ code: 'FL-11629', label: 'LEFT FLIPPER', pulseMs: 28, peakAmps: 7.4, holdAmps: 0.42 }),
  'flipper-right': Object.freeze({ code: 'FL-11629', label: 'RIGHT FLIPPER', pulseMs: 28, peakAmps: 7.4, holdAmps: 0.42 }),
  'flipper-express': Object.freeze({ code: 'FL-15411', label: 'UPPER EXPRESS', pulseMs: 22, peakAmps: 5.6, holdAmps: 0.35 }),
  'dome-west': Object.freeze({ code: 'AE-26-1200', label: 'WEST STEAM DOME', pulseMs: 18, peakAmps: 4.8, holdAmps: 0 }),
  'dome-east': Object.freeze({ code: 'AE-26-1200', label: 'EAST STEAM DOME', pulseMs: 18, peakAmps: 4.8, holdAmps: 0 }),
  'dome-summit': Object.freeze({ code: 'AE-26-1200', label: 'SUMMIT STEAM DOME', pulseMs: 18, peakAmps: 4.8, holdAmps: 0 }),
  'dome-signal-west': Object.freeze({ code: 'AE-26-1200', label: 'UPPER SIGNAL WEST', pulseMs: 16, peakAmps: 4.6, holdAmps: 0 }),
  'dome-signal-east': Object.freeze({ code: 'AE-26-1200', label: 'UPPER SIGNAL EAST', pulseMs: 16, peakAmps: 4.6, holdAmps: 0 }),
  'sling-left': Object.freeze({ code: 'AE-26-1200', label: 'LEFT SLINGSHOT', pulseMs: 16, peakAmps: 4.5, holdAmps: 0 }),
  'sling-right': Object.freeze({ code: 'AE-26-1200', label: 'RIGHT SLINGSHOT', pulseMs: 16, peakAmps: 4.5, holdAmps: 0 }),
  'roundhouse-eject': Object.freeze({ code: 'SA-23-850', label: 'ROUNDHOUSE KICKER', pulseMs: 32, peakAmps: 6.2, holdAmps: 0 }),
  'coal-bunker-eject': Object.freeze({ code: 'SA-23-850', label: 'COAL BUNKER KICKER', pulseMs: 28, peakAmps: 5.9, holdAmps: 0 }),
  'bridge-actuator': Object.freeze({ code: 'SA-23-850', label: 'BRASS BRIDGE LIFT', pulseMs: 180, peakAmps: 5.1, holdAmps: 0.65 }),
  'kickback-plunger': Object.freeze({ code: 'AE-23-800', label: 'CANYON KICKBACK', pulseMs: 26, peakAmps: 6.8, holdAmps: 0 }),
  'drop-bank-reset': Object.freeze({ code: 'AE-24-900', label: 'DROP BANK RESET', pulseMs: 38, peakAmps: 6.0, holdAmps: 0 }),
});

const NOMINAL_BUS_VOLTS = 50.0;
const AMBIENT_TEMP_C = 24.0;

/**
 * Create the live solenoid telemetry & coil snap profiler.
 */
export function createSolenoidCoilSnapProfiler() {
  const coils = new Map();
  for (const [id, spec] of Object.entries(SOLENOID_COIL_CATALOG)) {
    coils.set(id, {
      id,
      spec,
      activations: 0,
      held: false,
      pulseLeftSec: 0,
      tempC: AMBIENT_TEMP_C,
    });
  }

  let busVolts = NOMINAL_BUS_VOLTS;
  let totalActivations = 0;

  function fire(coilId, { hold = false } = {}) {
    const c = coils.get(coilId);
    if (!c) return null;
    c.activations += 1;
    totalActivations += 1;
    c.pulseLeftSec = c.spec.pulseMs / 1000;
    c.held = Boolean(hold && c.spec.holdAmps > 0);
    c.tempC = Math.min(72, c.tempC + (c.spec.peakAmps * c.spec.pulseMs) / 420);
    return {
      coilId,
      code: c.spec.code,
      snapFactor: Number(clamp(busVolts / NOMINAL_BUS_VOLTS, 0.88, 1.02).toFixed(3)),
    };
  }

  function release(coilId) {
    const c = coils.get(coilId);
    if (c) c.held = false;
  }

  function update(dt) {
    let drawAmps = 0;
    for (const c of coils.values()) {
      if (c.pulseLeftSec > 0) {
        c.pulseLeftSec = Math.max(0, c.pulseLeftSec - dt);
        drawAmps += c.spec.peakAmps;
      } else if (c.held) {
        drawAmps += c.spec.holdAmps;
        c.tempC = Math.min(68, c.tempC + c.spec.holdAmps * dt * 0.45);
      } else if (c.tempC > AMBIENT_TEMP_C) {
        c.tempC = Math.max(AMBIENT_TEMP_C, c.tempC - (c.tempC - AMBIENT_TEMP_C) * dt * 0.14);
      }
    }
    const targetVolts = clamp(NOMINAL_BUS_VOLTS - drawAmps * 0.24, 45.2, NOMINAL_BUS_VOLTS);
    busVolts += (targetVolts - busVolts) * Math.min(1, dt * 28);
  }

  function reset() {
    for (const c of coils.values()) {
      c.activations = 0;
      c.held = false;
      c.pulseLeftSec = 0;
      c.tempC = AMBIENT_TEMP_C;
    }
    busVolts = NOMINAL_BUS_VOLTS;
    totalActivations = 0;
  }

  function snapshot() {
    let hottest = null;
    const summary = {};
    for (const [id, c] of coils.entries()) {
      const temp = Number(c.tempC.toFixed(1));
      if (!hottest || temp > hottest.tempC) hottest = { id, label: c.spec.label, tempC: temp };
      summary[id] = {
        code: c.spec.code,
        activations: c.activations,
        tempC: temp,
        active: c.pulseLeftSec > 0 || c.held,
      };
    }
    return {
      busVolts: Number(busVolts.toFixed(2)),
      nominalVolts: NOMINAL_BUS_VOLTS,
      totalActivations,
      hottestCoil: hottest,
      coils: summary,
    };
  }

  return {
    fire,
    release,
    update,
    reset,
    snapshot,
  };
}
