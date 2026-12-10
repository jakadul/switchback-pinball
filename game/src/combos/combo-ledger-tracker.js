// Master Alpine Railway Combo Ledger & Tracker wiring all 96 named 2-shot, 3-shot, and 4-shot
// combos, dynamic timing window, shot-chain matcher, discovery registry, and callout formatter
// into one cohesive subsystem exposed directly on `getSnapshot().combos`.
import { ALL_NINETY_SIX_ALPINE_COMBOS as ALL_ALPINE_COMBOS } from './alpine-combo-catalog-four-shot.js';
import { createComboTimingWindow, COMBO_WINDOW_TUNING } from './combo-timing-window.js';
import { createComboChainMatcher } from './combo-chain-matcher.js';
import { formatComboCallout, formatComboLedgerDigest, formatComboSequence } from './combo-callout-formatter.js';

/**
 * Create the complete 96-combo Alpine Railway ledger engine.
 */
export function createAlpineComboLedger() {
  const windowCtrl = createComboTimingWindow();
  const matcher = createComboChainMatcher();

  const discoveredIds = new Set();
  const hitCountsById = new Map();
  const recentFeed = [];

  const state = {
    totalCombosHit: 0,
    combosThisBall: 0,
    twoShotHits: 0,
    threeShotHits: 0,
    fourShotHits: 0,
    bestNamedChain: 0,
    bestShotChain: 0,
    totalComboPoints: 0,
    highestSinglePayout: 0,
    lastCallout: null,
  };

  /**
   * Feed any major shot, elevated ramp, saucer, drop-bank, standup-bank, or top-lane completion.
   * Returns `{ matched, callout, points, steamBonus, isNewDiscovery }` when a named combo lands.
   */
  function recordShot(rawShotId, { steamMultiplier = 1, tick = 0, elapsedSec = 0 } = {}) {
    const windowWasOpen = windowCtrl.isActive();
    const res = matcher.pushShot(rawShotId, {
      windowOpen: windowWasOpen,
      steamMultiplier,
      tick,
    });
    if (!res.accepted) return { matched: false, points: 0, steamBonus: 0, callout: null };

    if (res.chainLength > state.bestShotChain) state.bestShotChain = res.chainLength;
    windowCtrl.open(res.windowBonusSec ?? 0);

    if (!res.matched) {
      return { matched: false, shotId: res.shotId, chainLength: res.chainLength, points: 0, steamBonus: 0, callout: null };
    }

    const combo = res.matched;
    const isNewDiscovery = !discoveredIds.has(combo.id);
    discoveredIds.add(combo.id);
    hitCountsById.set(combo.id, (hitCountsById.get(combo.id) ?? 0) + 1);

    state.totalCombosHit += 1;
    state.combosThisBall += 1;
    if (combo.length >= 4) state.fourShotHits += 1;
    else if (combo.length >= 3) state.threeShotHits += 1;
    else state.twoShotHits += 1;
    if (res.namedChainCount > state.bestNamedChain) state.bestNamedChain = res.namedChainCount;
    state.totalComboPoints += res.points;
    if (res.points > state.highestSinglePayout) state.highestSinglePayout = res.points;

    const callout = formatComboCallout({
      combo,
      points: res.points,
      escalation: res.escalation,
      namedChainCount: res.namedChainCount,
      isNewDiscovery,
      discoveredCount: discoveredIds.size,
      totalCatalog: ALL_ALPINE_COMBOS.length,
    });
    state.lastCallout = callout;

    recentFeed.unshift({
      id: combo.id,
      name: combo.name,
      length: combo.length,
      tier: combo.tier,
      sequenceText: formatComboSequence(combo.sequence),
      points: res.points,
      escalation: res.escalation,
      isNewDiscovery,
      timeSec: Number(elapsedSec.toFixed(2)),
    });
    if (recentFeed.length > 8) recentFeed.pop();

    return {
      matched: true,
      combo,
      callout,
      points: res.points,
      steamBonus: res.steamBonus,
      escalation: res.escalation,
      namedChainCount: res.namedChainCount,
      isNewDiscovery,
      discoveredCount: discoveredIds.size,
    };
  }

  /** Extend combo window while ball climbs a ramp or rests inside a kickout saucer. */
  function onTransitEvent(kind) {
    if (kind === 'ramp-enter') windowCtrl.extend(COMBO_WINDOW_TUNING.rampTransitBonusSec);
    else if (kind === 'saucer-capture') windowCtrl.extend(COMBO_WINDOW_TUNING.saucerHoldBonusSec);
  }

  function update(dt) {
    const res = windowCtrl.update(dt);
    if (res.expired) matcher.resetChain();
    return res;
  }

  function resetForNewBall() {
    windowCtrl.clear();
    matcher.resetChain();
    state.combosThisBall = 0;
  }

  function resetAll() {
    windowCtrl.resetAll();
    matcher.resetChain();
    discoveredIds.clear();
    hitCountsById.clear();
    recentFeed.length = 0;
    state.totalCombosHit = 0;
    state.combosThisBall = 0;
    state.twoShotHits = 0;
    state.threeShotHits = 0;
    state.fourShotHits = 0;
    state.bestNamedChain = 0;
    state.bestShotChain = 0;
    state.totalComboPoints = 0;
    state.highestSinglePayout = 0;
    state.lastCallout = null;
  }

  function snapshot() {
    const chain = matcher.snapshot();
    const win = windowCtrl.snapshot();
    return {
      totalCatalog: ALL_ALPINE_COMBOS.length,
      discoveredCount: discoveredIds.size,
      discoveredIds: [...discoveredIds],
      totalCombosHit: state.totalCombosHit,
      combosThisBall: state.combosThisBall,
      twoShotHits: state.twoShotHits,
      threeShotHits: state.threeShotHits,
      fourShotHits: state.fourShotHits,
      bestNamedChain: state.bestNamedChain,
      bestShotChain: state.bestShotChain,
      totalComboPoints: state.totalComboPoints,
      highestSinglePayout: state.highestSinglePayout,
      activeChain: chain,
      window: win,
      lastCallout: state.lastCallout,
      recent: recentFeed.slice(0, 6),
      digest: formatComboLedgerDigest({
        discoveredCount: discoveredIds.size,
        totalCatalog: ALL_ALPINE_COMBOS.length,
        bestChain: state.bestNamedChain,
        totalCombosHit: state.totalCombosHit,
      }),
    };
  }

  return {
    recordShot,
    onTransitEvent,
    setCaptured: windowCtrl.setCaptured,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
