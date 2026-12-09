// Ramp Velocity Histogram: records entry velocity, climb apex clearance, transit duration, and
// cross-ramp handoff intervals for Timber Trestle and Stone Viaduct. Buckets entry speeds into
// four calibration bands (<180, 180-240, 240-300, 300+ cm/s) for live shot inspection.

export const SPEED_BUCKETS = Object.freeze([
  Object.freeze({ id: 'slow', label: '<180 cm/s', min: 0, max: 180 }),
  Object.freeze({ id: 'climb', label: '180–240 cm/s', min: 180, max: 240 }),
  Object.freeze({ id: 'fast', label: '240–300 cm/s', min: 240, max: 300 }),
  Object.freeze({ id: 'express', label: '300+ cm/s', min: 300, max: Infinity }),
]);

function bucketForSpeed(speedCmS) {
  for (const b of SPEED_BUCKETS) {
    if (speedCmS >= b.min && speedCmS < b.max) return b.id;
  }
  return 'express';
}

function emptyRampStats(id) {
  return {
    id,
    entries: 0,
    completions: 0,
    rejections: 0,
    speedSum: 0,
    peakSpeed: 0,
    minMadeSpeed: Infinity,
    transitSumSec: 0,
    buckets: { slow: 0, climb: 0, fast: 0, express: 0 },
  };
}

/**
 * Create the ramp velocity and climb-clearance telemetry histogram.
 */
export function createRampVelocityHistogram() {
  const ramps = {
    trestle: emptyRampStats('trestle'),
    viaduct: emptyRampStats('viaduct'),
    summitSpiral: emptyRampStats('summitSpiral'),
  };
  const activeEntries = new Map(); // ballId -> { rampId, enterSec, entrySpeed }
  let lastMadeRamp = null;
  let lastMadeSec = -10;
  let crossRampCount = 0;
  let fastestCrossSec = Infinity;

  function recordRampEnter({ rampId, ballId = 1, speed = 0, elapsedSec = 0 }) {
    const r = ramps[rampId];
    if (!r) return;
    const spd = Math.max(0, Number(speed) || 0);
    r.entries += 1;
    r.speedSum += spd;
    if (spd > r.peakSpeed) r.peakSpeed = spd;
    r.buckets[bucketForSpeed(spd)] += 1;
    activeEntries.set(ballId, { rampId, enterSec: elapsedSec, entrySpeed: spd });
  }

  function recordRampMade({ rampId, ballId = 1, speed = 0, elapsedSec = 0 }) {
    const r = ramps[rampId];
    if (!r) return;
    r.completions += 1;
    const entered = activeEntries.get(ballId);
    if (entered && entered.rampId === rampId) {
      const transit = Math.max(0.05, elapsedSec - entered.enterSec);
      r.transitSumSec += transit;
      if (entered.entrySpeed < r.minMadeSpeed) r.minMadeSpeed = entered.entrySpeed;
      activeEntries.delete(ballId);
    } else if (speed > 0) {
      r.entries += 1;
      r.speedSum += speed;
      if (speed > r.peakSpeed) r.peakSpeed = speed;
      if (speed < r.minMadeSpeed) r.minMadeSpeed = speed;
      r.buckets[bucketForSpeed(speed)] += 1;
    }

    if (lastMadeRamp && lastMadeRamp !== rampId) {
      const gap = elapsedSec - lastMadeSec;
      if (gap > 0 && gap <= 6.0) {
        crossRampCount += 1;
        if (gap < fastestCrossSec) fastestCrossSec = gap;
      }
    }
    lastMadeRamp = rampId;
    lastMadeSec = elapsedSec;
  }

  function recordRampReject({ rampId, ballId = 1 }) {
    const r = ramps[rampId];
    if (!r) return;
    r.rejections += 1;
    activeEntries.delete(ballId);
  }

  function formatRamp(r) {
    const clearancePct = r.entries > 0 ? Math.min(100, Math.round((r.completions / r.entries) * 100)) : 0;
    return {
      id: r.id,
      entries: r.entries,
      completions: r.completions,
      rejections: r.rejections,
      clearancePct,
      avgEntrySpeed: r.entries > 0 ? Math.round(r.speedSum / r.entries) : 0,
      peakEntrySpeed: Math.round(r.peakSpeed),
      minMadeSpeed: Number.isFinite(r.minMadeSpeed) ? Math.round(r.minMadeSpeed) : 0,
      avgTransitSec: r.completions > 0 && r.transitSumSec > 0 ? Number((r.transitSumSec / r.completions).toFixed(2)) : 0,
      buckets: { ...r.buckets },
    };
  }

  function snapshot() {
    const t = formatRamp(ramps.trestle);
    const v = formatRamp(ramps.viaduct);
    const s = formatRamp(ramps.summitSpiral);
    const combinedBuckets = {
      slow: t.buckets.slow + v.buckets.slow + s.buckets.slow,
      climb: t.buckets.climb + v.buckets.climb + s.buckets.climb,
      fast: t.buckets.fast + v.buckets.fast + s.buckets.fast,
      express: t.buckets.express + v.buckets.express + s.buckets.express,
    };
    return {
      totalEntries: t.entries + v.entries + s.entries,
      totalCompletions: t.completions + v.completions + s.completions,
      crossRampTransfers: crossRampCount,
      fastestCrossSec: Number.isFinite(fastestCrossSec) ? Number(fastestCrossSec.toFixed(2)) : null,
      combinedBuckets,
      trestle: t,
      viaduct: v,
      summitSpiral: s,
    };
  }

  function reset() {
    ramps.trestle = emptyRampStats('trestle');
    ramps.viaduct = emptyRampStats('viaduct');
    ramps.summitSpiral = emptyRampStats('summitSpiral');
    activeEntries.clear();
    lastMadeRamp = null;
    lastMadeSec = -10;
    crossRampCount = 0;
    fastestCrossSec = Infinity;
  }

  return {
    recordRampEnter,
    recordRampMade,
    recordRampReject,
    reset,
    snapshot,
  };
}
