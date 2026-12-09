// Attract Lightshow Sequencer: deterministic multi-pattern playfield lamp choreography for
// SWITCHBACK's attract mode (`alpine-wave`, `headlamp-sweep`, `steam-cascade`, `summit-chase`).
// Computes per-shot signal intensities, top-lane blinks, and boiler bar chase patterns cleanly
// from `attractClock` without touching DOM or Three.js directly.
import { clamp } from '../core/math-and-constants.js';

export const ATTRACT_PATTERNS = Object.freeze([
  Object.freeze({ id: 'alpine-wave', label: 'ALPINE WAVE', durationSec: 5.5 }),
  Object.freeze({ id: 'headlamp-sweep', label: 'HEADLAMP SWEEP', durationSec: 5.0 }),
  Object.freeze({ id: 'steam-cascade', label: 'STEAM CASCADE', durationSec: 4.5 }),
  Object.freeze({ id: 'summit-chase', label: 'SUMMIT EXPRESS CHASE', durationSec: 5.0 }),
]);

const SHOT_IDS = Object.freeze(['tunnel', 'trestle', 'roundhouse', 'viaduct', 'gorge']);
const TOP_LANE_IDS = Object.freeze(['lane-west', 'lane-summit', 'lane-east']);

const TOTAL_CYCLE_SEC = ATTRACT_PATTERNS.reduce((sum, p) => sum + p.durationSec, 0);

/** Compute deterministic attract-mode lamp matrix at timestamp `clockSec`. */
export function evaluateAttractLightshow(clockSec = 0) {
  const t = ((clockSec % TOTAL_CYCLE_SEC) + TOTAL_CYCLE_SEC) % TOTAL_CYCLE_SEC;
  let elapsed = 0;
  let active = ATTRACT_PATTERNS[0];
  let localT = 0;

  for (const pat of ATTRACT_PATTERNS) {
    if (t < elapsed + pat.durationSec) {
      active = pat;
      localT = t - elapsed;
      break;
    }
    elapsed += pat.durationSec;
  }

  const shotLamps = {};
  const topLaneLamps = {};
  const steamBars = [];

  for (let i = 0; i < SHOT_IDS.length; i += 1) {
    let level = 0;
    if (active.id === 'alpine-wave') {
      level = 0.5 + 0.5 * Math.sin(localT * 4.2 - i * 0.9);
    } else if (active.id === 'headlamp-sweep') {
      const sweepPos = (Math.sin(localT * 2.1) * 0.5 + 0.5) * (SHOT_IDS.length - 1);
      level = clamp(1 - Math.abs(sweepPos - i) * 0.65, 0.08, 1);
    } else if (active.id === 'steam-cascade') {
      const distFromCenter = Math.abs(i - 2);
      level = 0.5 + 0.5 * Math.cos(localT * 5.0 - distFromCenter * 1.3);
    } else {
      const step = Math.floor(localT * 6.5) % SHOT_IDS.length;
      level = step === i ? 1.0 : ((step + SHOT_IDS.length - 1) % SHOT_IDS.length === i ? 0.45 : 0.12);
    }
    shotLamps[SHOT_IDS[i]] = Number(clamp(level, 0, 1).toFixed(2));
  }

  for (let i = 0; i < TOP_LANE_IDS.length; i += 1) {
    const pulse = Math.floor(localT * 4.5 + i) % 3 === 0 ? 1 : 0.25;
    topLaneLamps[TOP_LANE_IDS[i]] = pulse;
  }

  const litSteamCount = active.id === 'steam-cascade'
    ? (Math.floor(localT * 4.0) % 7)
    : Math.round((0.5 + 0.5 * Math.sin(localT * 2.4)) * 6);
  for (let b = 0; b < 6; b += 1) {
    steamBars.push(b < litSteamCount ? 1 : 0);
  }

  return {
    patternId: active.id,
    patternLabel: active.label,
    cycleProgress: Number((localT / active.durationSec).toFixed(2)),
    shotLamps,
    topLaneLamps,
    steamBars,
    bridgeBeacon: Number((0.5 + 0.5 * Math.sin(clockSec * 3.6)).toFixed(2)),
  };
}

/**
 * Create stateful attract-lightshow sequencer driven by `match-state-machine.js`.
 */
export function createAttractLightshowSequencer() {
  let clockSec = 0;
  let active = true;
  let frame = evaluateAttractLightshow(0);

  function update(dt, { isAttract = false } = {}) {
    active = Boolean(isAttract);
    if (!active) return frame;
    clockSec += dt;
    frame = evaluateAttractLightshow(clockSec);
    return frame;
  }

  function reset() {
    clockSec = 0;
    frame = evaluateAttractLightshow(0);
  }

  function snapshot() {
    return {
      active,
      clockSec: Number(clockSec.toFixed(2)),
      ...frame,
    };
  }

  return {
    update,
    reset,
    snapshot,
  };
}
