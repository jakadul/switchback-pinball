// Flipper Zone Heatmap: quantizes every real ball-to-flipper impact along each bat's physical
// length (base 0..25%, mid 25..55%, sweet-spot 55..82%, tip 82..100%) for Left, Right, and
// Upper Express flippers. Computes contact heat density, average exit speed, and sweet-spot %.
import { clamp, hypot2 } from '../core/math-and-constants.js';

export const FLIPPER_ZONES = Object.freeze([
  Object.freeze({ id: 'base', label: 'BASE / CRADLE', min: 0.0, max: 0.25 }),
  Object.freeze({ id: 'mid', label: 'MID-BAT', min: 0.25, max: 0.55 }),
  Object.freeze({ id: 'sweet', label: 'SWEET SPOT', min: 0.55, max: 0.82 }),
  Object.freeze({ id: 'tip', label: 'OUTER TIP', min: 0.82, max: 1.01 }),
]);

const BAT_IDS = Object.freeze(['left', 'right', 'express']);

function emptyBatStats(id) {
  return {
    id,
    contacts: 0,
    zones: { base: 0, mid: 0, sweet: 0, tip: 0 },
    speedSum: 0,
    peakSpeed: 0,
    lastRatio: 0,
  };
}

/** Classify normalized contact parameter `t` in [0, 1] along the flipper bat. */
export function classifyFlipperZone(ratio) {
  const r = clamp(ratio, 0, 1);
  for (const z of FLIPPER_ZONES) {
    if (r >= z.min && r < z.max) return z.id;
  }
  return 'tip';
}

/**
 * Create the flipper impact zone heatmap tracker.
 */
export function createFlipperZoneHeatmap() {
  const bats = new Map(BAT_IDS.map((id) => [id, emptyBatStats(id)]));
  const recentContacts = [];
  let totalContacts = 0;

  /**
   * Record a real physics flipper contact using flipper pivot/angle/length and ball coordinates.
   */
  function recordContact({ flipper, ball, eventSpeed = 0, elapsedSec = 0 }) {
    if (!flipper || !ball) return null;
    const bucket = bats.get(flipper.id) ?? bats.get(flipper.key) ?? null;
    if (!bucket) return null;

    const ux = Math.cos(flipper.angle);
    const uy = Math.sin(flipper.angle);
    const proj = (ball.x - flipper.x) * ux + (ball.y - flipper.y) * uy;
    const ratio = clamp(proj / Math.max(1, flipper.length), 0, 1);
    const zone = classifyFlipperZone(ratio);
    const exitSpeed = Math.max(eventSpeed || 0, hypot2(ball.vx || 0, ball.vy || 0));

    bucket.contacts += 1;
    bucket.zones[zone] += 1;
    bucket.speedSum += exitSpeed;
    if (exitSpeed > bucket.peakSpeed) bucket.peakSpeed = exitSpeed;
    bucket.lastRatio = ratio;
    totalContacts += 1;

    const sample = {
      flipperId: bucket.id,
      zone,
      ratio: Number(ratio.toFixed(2)),
      exitSpeed: Math.round(exitSpeed),
      timeSec: Number(elapsedSec.toFixed(2)),
    };
    recentContacts.push(sample);
    if (recentContacts.length > 24) recentContacts.shift();
    return sample;
  }

  function snapshot() {
    const totals = { base: 0, mid: 0, sweet: 0, tip: 0 };
    const byFlipper = {};

    for (const id of BAT_IDS) {
      const b = bats.get(id);
      totals.base += b.zones.base;
      totals.mid += b.zones.mid;
      totals.sweet += b.zones.sweet;
      totals.tip += b.zones.tip;
      const denom = Math.max(1, b.contacts);
      byFlipper[id] = {
        contacts: b.contacts,
        avgExitSpeed: b.contacts > 0 ? Math.round(b.speedSum / b.contacts) : 0,
        peakExitSpeed: Math.round(b.peakSpeed),
        sweetSpotPct: b.contacts > 0 ? Math.round((b.zones.sweet / denom) * 100) : 0,
        zones: { ...b.zones },
        heatPct: {
          base: Math.round((b.zones.base / denom) * 100),
          mid: Math.round((b.zones.mid / denom) * 100),
          sweet: Math.round((b.zones.sweet / denom) * 100),
          tip: Math.round((b.zones.tip / denom) * 100),
        },
      };
    }

    const overallDenom = Math.max(1, totalContacts);
    return {
      totalContacts,
      sweetSpotPct: totalContacts > 0 ? Math.round((totals.sweet / overallDenom) * 100) : 0,
      zoneTotals: totals,
      byFlipper,
      recentContacts: recentContacts.slice(-8),
    };
  }

  function reset() {
    for (const id of BAT_IDS) bats.set(id, emptyBatStats(id));
    recentContacts.length = 0;
    totalContacts = 0;
  }

  return {
    recordContact,
    reset,
    snapshot,
  };
}
