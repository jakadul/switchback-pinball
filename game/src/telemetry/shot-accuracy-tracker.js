// Shot Accuracy Tracker: logs every major shot hit (tunnel, trestle, roundhouse, viaduct, gorge)
// against the active locomotive headlamp target and flipper launch attempts. Computes real lit-shot
// conversion percentages, per-target hit share, strongest/weakest lanes, and accuracy trend.

export const TRACKED_SHOTS = Object.freeze([
  'tunnel',
  'trestle',
  'roundhouse',
  'viaduct',
  'gorge',
  'summitSpiral',
  'coal-bunker',
]);

const SHOT_LABELS = Object.freeze({
  tunnel: 'TUNNEL ORBIT',
  trestle: 'TIMBER TRESTLE',
  roundhouse: 'ROUNDHOUSE',
  viaduct: 'STONE VIADUCT',
  gorge: 'GORGE ORBIT',
  summitSpiral: 'SUMMIT SPIRAL',
  'coal-bunker': 'COAL BUNKER',
});

function createShotBucket(id) {
  return {
    id,
    label: SHOT_LABELS[id] ?? id.toUpperCase(),
    hits: 0,
    litHits: 0,
    unlitHits: 0,
    attemptsWhileLit: 0,
    lastHitTimeSec: -1,
    totalPoints: 0,
  };
}

/**
 * Create the live shot accuracy telemetry module attached to `match-state-machine.js`.
 */
export function createShotAccuracyTracker() {
  const buckets = new Map(TRACKED_SHOTS.map((id) => [id, createShotBucket(id)]));
  const recentWindow = [];
  let totalFlipperShots = 0;
  let totalMajorHits = 0;
  let totalLitHits = 0;
  let lastFlipperStrikeSec = -10;

  function recordFlipperStrike(elapsedSec, litShotId) {
    totalFlipperShots += 1;
    lastFlipperStrikeSec = elapsedSec;
    const bucket = buckets.get(litShotId);
    if (bucket) bucket.attemptsWhileLit += 1;
  }

  function recordMajorShot({ shotId, wasLit = false, points = 0, elapsedSec = 0 }) {
    const bucket = buckets.get(shotId);
    if (!bucket) return;
    bucket.hits += 1;
    if (wasLit) {
      bucket.litHits += 1;
      totalLitHits += 1;
    } else {
      bucket.unlitHits += 1;
    }
    bucket.lastHitTimeSec = elapsedSec;
    bucket.totalPoints += Math.max(0, Math.round(points));
    totalMajorHits += 1;

    const fromFlipper = elapsedSec - lastFlipperStrikeSec <= 2.4;
    recentWindow.push({ shotId, wasLit, fromFlipper, timeSec: elapsedSec });
    if (recentWindow.length > 20) recentWindow.shift();
  }

  function computeSummary() {
    const perShot = TRACKED_SHOTS.map((id) => {
      const b = buckets.get(id);
      const litSharePct = b.hits > 0 ? Math.round((b.litHits / b.hits) * 100) : 0;
      const conversionPct = b.attemptsWhileLit > 0
        ? Math.min(100, Math.round((b.litHits / b.attemptsWhileLit) * 100))
        : b.litHits > 0
          ? 100
          : 0;
      return {
        id: b.id,
        label: b.label,
        hits: b.hits,
        litHits: b.litHits,
        unlitHits: b.unlitHits,
        attemptsWhileLit: b.attemptsWhileLit,
        litSharePct,
        conversionPct,
        totalPoints: b.totalPoints,
      };
    });

    const hitShots = perShot.filter((s) => s.hits > 0);
    const strongest = hitShots.length
      ? [...hitShots].sort((a, b) => b.litHits - a.litHits || b.hits - a.hits)[0]
      : null;
    const weakest = perShot.length
      ? [...perShot].sort((a, b) => a.litHits - b.litHits || a.hits - b.hits)[0]
      : null;

    const litAccuracyPct = totalMajorHits > 0 ? Math.round((totalLitHits / totalMajorHits) * 100) : 0;
    const recentLit = recentWindow.filter((r) => r.wasLit).length;
    const recentAccuracyPct = recentWindow.length > 0 ? Math.round((recentLit / recentWindow.length) * 100) : 0;
    const shotsPerFlip = totalFlipperShots > 0 ? Number((totalMajorHits / totalFlipperShots).toFixed(2)) : 0;

    return {
      totalMajorHits,
      totalLitHits,
      totalFlipperShots,
      litAccuracyPct,
      recentAccuracyPct,
      shotsPerFlip,
      strongestShot: strongest ? strongest.id : null,
      weakestShot: weakest ? weakest.id : null,
      perShot,
    };
  }

  function reset() {
    for (const id of TRACKED_SHOTS) buckets.set(id, createShotBucket(id));
    recentWindow.length = 0;
    totalFlipperShots = 0;
    totalMajorHits = 0;
    totalLitHits = 0;
    lastFlipperStrikeSec = -10;
  }

  return {
    recordFlipperStrike,
    recordMajorShot,
    reset,
    snapshot: computeSummary,
  };
}
