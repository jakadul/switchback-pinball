// Callout Formatter & Chain Escalation Presenter for SWITCHBACK's 48 named Alpine Railway Combos.
// Converts raw matcher outputs into crisp, readable pinball callout banners, tier badges,
// sequence arrows (e.g. "TRESTLE → VIADUCT → SPIRAL"), and telemetry digest lines.

const SHORT_SHOT_NAMES = Object.freeze({
  tunnel: 'TUNNEL',
  trestle: 'TRESTLE',
  viaduct: 'VIADUCT',
  summitSpiral: 'SPIRAL',
  gorge: 'GORGE',
  roundhouse: 'ROUNDHOUSE',
  'coal-bunker': 'COAL BUNKER',
  'steam-bank': 'S-T-E-A-M',
  'rail-bank': 'R-A-I-L',
  'alpine-left': 'A-L-P',
  'alpine-right': 'I-N-E',
  'summit-lanes': 'S-U-M-M-I-T',
  'lane-west': 'WEST LANE',
  'lane-summit': 'SUMMIT LANE',
  'lane-east': 'EAST LANE',
  'signal-dome-west': 'SIG WEST',
  'signal-dome-east': 'SIG EAST',
  'sling-left': 'L-SLING',
  'sling-right': 'R-SLING',
});

const TIER_PRIORITY = Object.freeze({
  classic: 1,
  signature: 2,
  advanced: 3,
  master: 4,
  legendary: 5,
});

const TIER_BADGES = Object.freeze({
  classic: 'ALPINE COMBO',
  signature: 'SIGNATURE SWITCHBACK',
  advanced: 'EXPRESS CHAIN',
  master: 'MASTER RAILWAY COMBO',
  legendary: 'LEGENDARY 4-SHOT QUARTET',
});

/** Render a shot ID sequence cleanly as e.g. "TRESTLE → VIADUCT → SPIRAL". */
export function formatComboSequence(sequence = []) {
  return sequence.map((id) => SHORT_SHOT_NAMES[id] ?? String(id).toUpperCase()).join(' → ');
}

/**
 * Build a structured HUD/audio callout object for a newly triggered named Alpine Railway combo.
 */
export function formatComboCallout({
  combo,
  points = 0,
  escalation = 1,
  namedChainCount = 1,
  isNewDiscovery = false,
  discoveredCount = 0,
  totalCatalog = 96,
}) {
  if (!combo) return null;
  const chainSuffix = namedChainCount > 1 ? ` ×${escalation.toFixed(2).replace(/\.00$/, '')}` : '';
  const discoveryTag = isNewDiscovery ? `NEW ${discoveredCount}/${totalCatalog} · ` : '';
  const seqLine = formatComboSequence(combo.sequence);
  return {
    code: combo.length >= 4 ? 'named-combo-quad' : combo.length >= 3 ? 'named-combo-triple' : 'named-combo',
    comboId: combo.id,
    title: `${combo.name}${chainSuffix}`,
    subtitle: `${discoveryTag}${seqLine}`,
    badge: TIER_BADGES[combo.tier] ?? 'ALPINE COMBO',
    calloutTag: combo.calloutTag,
    tier: combo.tier,
    priority: TIER_PRIORITY[combo.tier] ?? 1,
    points,
    sequenceText: seqLine,
    isNewDiscovery,
  };
}

/** Format a compact single-line telemetry summary of combo mastery for HUD and almanac views. */
export function formatComboLedgerDigest({ discoveredCount = 0, totalCatalog = 48, bestChain = 0, totalCombosHit = 0 }) {
  const pct = totalCatalog > 0 ? Math.round((discoveredCount / totalCatalog) * 100) : 0;
  return `${discoveredCount}/${totalCatalog} NAMED COMBOS (${pct}%) · ${totalCombosHit} HIT · BEST CHAIN ${bestChain}`;
}
