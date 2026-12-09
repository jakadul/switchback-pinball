// Real-time Shot Chain Matcher for SWITCHBACK's 48 named Alpine Railway Combos.
// Normalizes raw shot, ramp, saucer, drop-bank, standup-bank, and top-lane identifiers into a
// rolling 3-shot buffer, prioritizes 3-shot master chains over 2-shot links, and computes an
// escalating chain multiplier (1.0x up to 3.5x) plus steam-scaled payouts.
import { clamp } from '../core/math-and-constants.js';
import { scaleBySteam } from '../rules/scoring-values.js';
import { findTwoShotCombo } from './alpine-combo-catalog-two-shot.js';
import { findThreeShotCombo } from './alpine-combo-catalog-three-shot.js';

const SHOT_ALIASES = Object.freeze({
  tunnel: 'tunnel',
  'orbit-left-entry': 'tunnel',
  'tunnel-orbit': 'tunnel',
  trestle: 'trestle',
  'timber-trestle': 'trestle',
  viaduct: 'viaduct',
  'stone-viaduct': 'viaduct',
  summitSpiral: 'summitSpiral',
  'summit-spiral': 'summitSpiral',
  gorge: 'gorge',
  'orbit-right-entry': 'gorge',
  'gorge-orbit': 'gorge',
  roundhouse: 'roundhouse',
  'roundhouse-scoop': 'roundhouse',
  'coal-bunker': 'coal-bunker',
  coalBunker: 'coal-bunker',
  'steam-bank': 'steam-bank',
  steam: 'steam-bank',
  'rail-bank': 'rail-bank',
  rail: 'rail-bank',
  'alpine-left': 'alpine-left',
  'alpine-right': 'alpine-right',
  'summit-lanes': 'summit-lanes',
  summit: 'summit-lanes',
});

export const CHAIN_ESCALATION = Object.freeze({
  stepBonus: 0.25, // +25% payout per consecutive combo link in the same chain
  maxMultiplier: 3.5,
  threeShotBonusFactor: 1.15,
});

/** Normalize any layout/event shot ID to its canonical combo catalog shot key. */
export function normalizeComboShotId(rawId) {
  if (!rawId) return null;
  return SHOT_ALIASES[rawId] ?? null;
}

/**
 * Create a rolling 2-shot and 3-shot chain matcher bound to the 48 named Alpine Railway Combos.
 */
export function createComboChainMatcher() {
  const history = [];
  let activeChainLength = 0;
  let activeNamedChainCount = 0;
  let lastMatchedId = null;

  /** Compute current chain escalation factor (1.0x..3.5x). */
  function escalationMultiplier(namedHitsInChain) {
    return Number(
      clamp(1 + Math.max(0, namedHitsInChain - 1) * CHAIN_ESCALATION.stepBonus, 1, CHAIN_ESCALATION.maxMultiplier).toFixed(2),
    );
  }

  /**
   * Push a new shot into the active chain and check for a 3-shot or 2-shot named combo match.
   * Caller passes `windowOpen: true` when the previous shot's timing window is still active.
   */
  function pushShot(rawShotId, { windowOpen = false, steamMultiplier = 1, tick = 0 } = {}) {
    const shotId = normalizeComboShotId(rawShotId);
    if (!shotId) return { accepted: false, matched: null };

    if (!windowOpen) {
      history.length = 0;
      activeChainLength = 0;
      activeNamedChainCount = 0;
      lastMatchedId = null;
    }

    history.push({ shotId, tick });
    if (history.length > 4) history.shift();
    activeChainLength += 1;

    let matched = null;
    const n = history.length;
    if (n >= 3) {
      matched = findThreeShotCombo(history[n - 3].shotId, history[n - 2].shotId, history[n - 1].shotId);
    }
    if (!matched && n >= 2) {
      matched = findTwoShotCombo(history[n - 2].shotId, history[n - 1].shotId);
    }

    if (!matched) {
      return {
        accepted: true,
        shotId,
        matched: null,
        chainLength: activeChainLength,
        namedChainCount: activeNamedChainCount,
        escalation: escalationMultiplier(activeNamedChainCount),
        points: 0,
        steamBonus: 0,
        windowBonusSec: 0,
      };
    }

    activeNamedChainCount += 1;
    lastMatchedId = matched.id;
    const escalation = escalationMultiplier(activeNamedChainCount);
    const lengthFactor = matched.length >= 3 ? CHAIN_ESCALATION.threeShotBonusFactor : 1.0;
    const rawPoints = Math.round(matched.basePoints * escalation * lengthFactor);
    const points = scaleBySteam(rawPoints, steamMultiplier);

    return {
      accepted: true,
      shotId,
      matched,
      chainLength: activeChainLength,
      namedChainCount: activeNamedChainCount,
      escalation,
      points,
      steamBonus: matched.steamBonus,
      windowBonusSec: matched.windowBonusSec,
    };
  }

  function resetChain() {
    history.length = 0;
    activeChainLength = 0;
    activeNamedChainCount = 0;
    lastMatchedId = null;
  }

  function snapshot() {
    return {
      recentShots: history.map((h) => h.shotId),
      chainLength: activeChainLength,
      namedChainCount: activeNamedChainCount,
      escalation: escalationMultiplier(activeNamedChainCount),
      lastMatchedId,
    };
  }

  return {
    pushShot,
    resetChain,
    snapshot,
  };
}
