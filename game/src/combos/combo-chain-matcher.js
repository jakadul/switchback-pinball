// Real-time Shot Chain Matcher for SWITCHBACK's 96 named Alpine Railway Combos.
// Normalizes all 24 playfield shot triggers into a rolling 4-shot buffer, prioritizes 4-shot
// legendary chains over 3-shot and 2-shot links, and computes an escalating multiplier (1.0x..4.0x).
import { clamp } from '../core/math-and-constants.js';
import { scaleBySteam } from '../rules/scoring-values.js';
import { findTwoShotCombo } from './alpine-combo-catalog-two-shot.js';
import { findThreeShotCombo } from './alpine-combo-catalog-three-shot.js';
import { findExpandedCombo } from './alpine-combo-catalog-expanded.js';
import { findFourShotCombo } from './alpine-combo-catalog-four-shot.js';

const SHOT_ALIASES = Object.freeze({
  tunnel: 'tunnel',
  'orbit-left-entry': 'tunnel',
  'tunnel-orbit': 'tunnel',
  'tunnel-spinner': 'tunnel',
  trestle: 'trestle',
  'timber-trestle': 'trestle',
  viaduct: 'viaduct',
  'stone-viaduct': 'viaduct',
  summitSpiral: 'summitSpiral',
  'summit-spiral': 'summitSpiral',
  gorge: 'gorge',
  'orbit-right-entry': 'gorge',
  'gorge-orbit': 'gorge',
  'gorge-spinner': 'gorge',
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
  'lane-west': 'lane-west',
  'lane-summit': 'lane-summit',
  'lane-east': 'lane-east',
  'signal-dome-west': 'signal-dome-west',
  'dome-signal-west': 'signal-dome-west',
  'signal-dome-east': 'signal-dome-east',
  'dome-signal-east': 'signal-dome-east',
  'sling-left': 'sling-left',
  'sling-right': 'sling-right',
});

export const CHAIN_ESCALATION = Object.freeze({
  stepBonus: 0.25,
  maxMultiplier: 4.0,
  threeShotBonusFactor: 1.15,
  fourShotBonusFactor: 1.35,
});

/** Normalize any layout/event shot ID to its canonical combo catalog shot key. */
export function normalizeComboShotId(rawId) {
  if (!rawId) return null;
  return SHOT_ALIASES[rawId] ?? null;
}

/**
 * Create a rolling 2-shot, 3-shot, and 4-shot chain matcher bound to all 96 Alpine Railway Combos.
 */
export function createComboChainMatcher() {
  const history = [];
  let activeChainLength = 0;
  let activeNamedChainCount = 0;
  let lastMatchedId = null;

  function escalationMultiplier(namedHitsInChain) {
    return Number(
      clamp(1 + Math.max(0, namedHitsInChain - 1) * CHAIN_ESCALATION.stepBonus, 1, CHAIN_ESCALATION.maxMultiplier).toFixed(2),
    );
  }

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
    if (history.length > 5) history.shift();
    activeChainLength += 1;

    let matched = null;
    const n = history.length;
    if (n >= 4) {
      matched = findFourShotCombo(
        history[n - 4].shotId,
        history[n - 3].shotId,
        history[n - 2].shotId,
        history[n - 1].shotId,
      );
    }
    if (!matched && n >= 3) {
      const seq3 = [history[n - 3].shotId, history[n - 2].shotId, history[n - 1].shotId];
      matched = findThreeShotCombo(seq3[0], seq3[1], seq3[2]) ?? findExpandedCombo(seq3);
    }
    if (!matched && n >= 2) {
      const seq2 = [history[n - 2].shotId, history[n - 1].shotId];
      matched = findTwoShotCombo(seq2[0], seq2[1]) ?? findExpandedCombo(seq2);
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
    const lengthFactor =
      matched.length >= 4
        ? CHAIN_ESCALATION.fourShotBonusFactor
        : matched.length >= 3
          ? CHAIN_ESCALATION.threeShotBonusFactor
          : 1.0;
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
