// Drain Forensics Log: classifies every steel ball drain by lane geometry (center-canyon,
// left-outlane, right-outlane, tilt-drain, or ball-saved), records exit velocity, unused Steam
// bars that could have funded a Brass Bridge Save, and generates clear post-ball diagnostics.
import { TABLE } from '../core/math-and-constants.js';

export const DRAIN_ZONES = Object.freeze({
  leftOutlaneMaxX: 4.5,
  rightOutlaneMinX: TABLE.playWidth - 4.5,
  centerMinX: 16.5,
  centerMaxX: TABLE.playWidth - 16.5,
});

/** Classify the physical drain channel from the ball's last x-coordinate and tilt flag. */
export function classifyDrainChannel({ x = TABLE.centerX, tilted = false, ballSaved = false } = {}) {
  if (ballSaved) return 'ball-saved';
  if (tilted) return 'tilt-drain';
  if (x <= DRAIN_ZONES.leftOutlaneMaxX) return 'left-outlane';
  if (x >= DRAIN_ZONES.rightOutlaneMinX) return 'right-outlane';
  if (x >= DRAIN_ZONES.centerMinX && x <= DRAIN_ZONES.centerMaxX) return 'center-canyon';
  return x < TABLE.centerX ? 'left-sling-drain' : 'right-sling-drain';
}

function diagnoseDrain({ channel, steamBars = 0, bridgeActive = false, kickbackLit = false }) {
  if (channel === 'ball-saved') return 'Auto-Express Ball Save prevented an early loss.';
  if (channel === 'tilt-drain') return 'Plumb-bob TILT locked flippers and forfeited end-of-ball bonus.';
  if (channel === 'center-canyon') {
    if (!bridgeActive && steamBars >= 2) {
      return `Avoidable center drain: ${Math.floor(steamBars)} Steam bars were available for a Brass Bridge Save [B]!`;
    }
    return 'Straight center canyon drop — aim off-center on S-T-E-A-M targets to deflect returns safely.';
  }
  if (channel === 'left-outlane') {
    return kickbackLit
      ? 'Left outlane entered with Kickback armed.'
      : 'Left outlane drain with Kickback dark — clear S-T-E-A-M or shoot Tunnel Orbit to relight Kickback.';
  }
  if (channel === 'right-outlane') {
    return 'Right outlane drain — nudge left [X] gently as the ball brushes the right separator post.';
  }
  return 'Late flipper tip miss — trap inlane feeds briefly before firing cross-table shots.';
}

/**
 * Create the drain forensics logger attached to the match state machine.
 */
export function createDrainForensicsLog() {
  const entries = [];
  const counts = {
    'center-canyon': 0,
    'left-outlane': 0,
    'right-outlane': 0,
    'left-sling-drain': 0,
    'right-sling-drain': 0,
    'tilt-drain': 0,
    'ball-saved': 0,
  };
  let avoidableCenterDrains = 0;
  let wastedSteamBarsTotal = 0;
  let bridgeSavesLogged = 0;
  let kickbackSavesLogged = 0;

  function recordSave(kind) {
    if (kind === 'bridge') bridgeSavesLogged += 1;
    else if (kind === 'kickback') kickbackSavesLogged += 1;
  }

  function recordDrain({
    ballNumber = 1,
    x = TABLE.centerX,
    speed = 0,
    elapsedSec = 0,
    steamBars = 0,
    bridgeActive = false,
    kickbackLit = false,
    tilted = false,
    ballSaved = false,
    lastContact = '',
  } = {}) {
    const channel = classifyDrainChannel({ x, tilted, ballSaved });
    counts[channel] = (counts[channel] ?? 0) + 1;
    const couldHaveBridged = channel === 'center-canyon' && !bridgeActive && steamBars >= 2;
    if (couldHaveBridged) {
      avoidableCenterDrains += 1;
      wastedSteamBarsTotal += Math.floor(steamBars);
    }

    const record = {
      ballNumber,
      channel,
      x: Number(x.toFixed(1)),
      speed: Math.round(speed),
      timeSec: Number(elapsedSec.toFixed(2)),
      steamBarsAtDrain: Number(steamBars.toFixed(1)),
      couldHaveBridged,
      lastContact: lastContact || 'open-playfield',
      diagnosis: diagnoseDrain({ channel, steamBars, bridgeActive, kickbackLit }),
    };
    entries.push(record);
    if (entries.length > 24) entries.shift();
    return record;
  }

  function reset() {
    entries.length = 0;
    for (const k of Object.keys(counts)) counts[k] = 0;
    avoidableCenterDrains = 0;
    wastedSteamBarsTotal = 0;
    bridgeSavesLogged = 0;
    kickbackSavesLogged = 0;
  }

  function snapshot() {
    const totalDrains = entries.filter((e) => e.channel !== 'ball-saved').length;
    const totalSaves = bridgeSavesLogged + kickbackSavesLogged + counts['ball-saved'];
    return {
      totalDrains,
      totalSaves,
      bridgeSavesLogged,
      kickbackSavesLogged,
      avoidableCenterDrains,
      wastedSteamBarsTotal,
      counts: { ...counts },
      lastDrain: entries[entries.length - 1] ?? null,
      entries: entries.slice(-6),
    };
  }

  return {
    recordSave,
    recordDrain,
    reset,
    snapshot,
  };
}
