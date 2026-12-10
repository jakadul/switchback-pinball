// Expanded catalog of 24 additional real 2-shot and 3-shot Alpine Railway Combos covering
// SWITCHBACK's expanded 24 named shots (West/Summit/East top rollovers, Left/Right slingshots,
// Upper Signal West & East bumpers, dual saucers, standups, and elevated ramps).

function combo(id, name, sequence, tier, basePoints, steamBonus, windowBonusSec, calloutTag, description) {
  return Object.freeze({
    id,
    name,
    sequence: Object.freeze(sequence),
    length: sequence.length,
    tier,
    basePoints,
    steamBonus,
    windowBonusSec,
    calloutTag,
    description,
  });
}

export const EXPANDED_ALPINE_COMBOS = Object.freeze([
  // 12 additional 2-shot combos across new named hardware triggers
  combo('west-lane-trestle', 'WEST PASS TRESTLE', ['lane-west', 'trestle'], 'classic', 22_000, 0.4, 1.1, 'TOP LANE', 'Drop from West Summit Rollover straight into Timber Trestle.'),
  combo('east-lane-viaduct', 'EAST PASS VIADUCT', ['lane-east', 'viaduct'], 'classic', 22_000, 0.4, 1.1, 'TOP LANE', 'Drop from East Summit Rollover cleanly onto Stone Viaduct.'),
  combo('summit-lane-roundhouse', 'CREST TO ROUNDHOUSE', ['lane-summit', 'roundhouse'], 'signature', 26_000, 0.45, 1.2, 'CENTER LINE', 'Roll Center Summit Lane and bury straight into Roundhouse.'),
  combo('signal-west-spiral', 'WEST SIGNAL HELIX', ['signal-dome-west', 'summitSpiral'], 'advanced', 28_000, 0.5, 1.3, 'SIGNAL DOME', 'Kick off Upper Signal West Bumper straight into Summit Spiral.'),
  combo('signal-east-coal', 'EAST SIGNAL BUNKER', ['signal-dome-east', 'coal-bunker'], 'advanced', 26_000, 0.45, 1.2, 'SIGNAL DOME', 'Ricochet off Upper Signal East Bumper into Coal Bunker Saucer.'),
  combo('sling-left-viaduct', 'WEST SLING VIADUCT', ['sling-left', 'viaduct'], 'classic', 21_000, 0.35, 1.0, 'SLING SHOT', 'Recover a Left Canyon Slingshot kick directly up Stone Viaduct.'),
  combo('sling-right-trestle', 'EAST SLING TRESTLE', ['sling-right', 'trestle'], 'classic', 21_000, 0.35, 1.0, 'SLING SHOT', 'Recover a Right Canyon Slingshot kick cleanly up Timber Trestle.'),
  combo('coal-roundhouse-swap', 'DUAL SAUCER EXPRESS', ['coal-bunker', 'roundhouse'], 'signature', 29_000, 0.55, 1.4, 'DUAL SAUCER', 'Link Coal Bunker Saucer directly into center Roundhouse Scoop.'),
  combo('alpine-right-left', 'EAST-TO-WEST RICOCHET', ['alpine-right', 'alpine-left'], 'advanced', 25_000, 0.45, 1.2, 'A-L-P-I-N-E', 'Cross-table strike from east I-N-E standups to west A-L-P standups.'),
  combo('rail-bank-spiral', 'RAIL SIDING HELIX', ['rail-bank', 'summitSpiral'], 'advanced', 27_000, 0.5, 1.3, 'YARD HELIX', 'Sweep R-A-I-L drop targets and whip straight into Summit Spiral.'),
  combo('steam-bank-coal', 'BOILER TO BUNKER', ['steam-bank', 'coal-bunker'], 'advanced', 27_000, 0.5, 1.3, 'STOKER RUN', 'Clear S-T-E-A-M drop targets and stoke Coal Bunker Saucer.'),
  combo('viaduct-coal-bunker', 'VIADUCT COAL SIDING', ['viaduct', 'coal-bunker'], 'classic', 24_000, 0.4, 1.1, 'EAST FUEL', 'Ride Stone Viaduct to left bat and bank into Coal Bunker Saucer.'),

  // 12 additional 3-shot combos across the 24 named shots
  combo('trestle-coal-roundhouse', 'TRESTLE STOKER LOCK', ['trestle', 'coal-bunker', 'roundhouse'], 'master', 54_000, 0.85, 1.7, 'STOKER LOCK', 'Climb Trestle, stoke Coal Bunker, and couple at Roundhouse Scoop.'),
  combo('viaduct-coal-spiral', 'VIADUCT STOKER HELIX', ['viaduct', 'coal-bunker', 'summitSpiral'], 'master', 58_000, 0.9, 1.8, 'HIGH STOKER', 'Stone Viaduct into Coal Bunker Saucer and up Summit Spiral.'),
  combo('tunnel-rail-trestle', 'WEST CANYON SWITCHER', ['tunnel', 'rail-bank', 'trestle'], 'advanced', 48_000, 0.75, 1.6, 'WEST LINE', 'Tunnel Orbit through R-A-I-L drop bank and across Timber Trestle.'),
  combo('gorge-alpine-viaduct', 'EAST RIDGE SWITCHER', ['gorge', 'alpine-right', 'viaduct'], 'advanced', 48_000, 0.75, 1.6, 'EAST LINE', 'Gorge Orbit into east I-N-E standups and up Stone Viaduct.'),
  combo('west-center-east-lanes', 'S-U-M-M-I-T TRIPLE ROLL', ['lane-west', 'lane-summit', 'lane-east'], 'signature', 50_000, 0.8, 1.6, 'TOP SWEEP', 'Roll West, Center, and East Summit top lanes in one live window.'),
  combo('sling-cross-trestle', 'SLINGSHOT DOUBLE CROSS', ['sling-left', 'sling-right', 'trestle'], 'advanced', 45_000, 0.7, 1.5, 'CANYON SAVE', 'Survive both Canyon Slingshots and fire straight up Timber Trestle.'),
  combo('signal-twin-spiral', 'TWIN SIGNAL HELIX', ['signal-dome-west', 'signal-dome-east', 'summitSpiral'], 'master', 56_000, 0.85, 1.7, '5-DOME LINE', 'Bounce both Upper Signal Bumpers then launch up Summit Spiral.'),
  combo('spiral-trestle-viaduct', 'HELIX GRAND WEAVE', ['summitSpiral', 'trestle', 'viaduct'], 'master', 60_000, 0.95, 1.9, '3-RAMP CROWN', 'Descend Summit Spiral into an immediate Timber Trestle → Viaduct weave.'),
  combo('coal-tunnel-gorge', 'STOKER DUAL ORBIT', ['coal-bunker', 'tunnel', 'gorge'], 'advanced', 50_000, 0.8, 1.6, 'ORBIT RUN', 'Eject from Coal Bunker Saucer and rip both outer canyon orbits.'),
  combo('roundhouse-spiral-viaduct', 'TURNTABLE HELIX DROP', ['roundhouse', 'summitSpiral', 'viaduct'], 'master', 56_000, 0.9, 1.8, 'TURNTABLE', 'Depart Roundhouse straight up Summit Spiral and across Stone Viaduct.'),
  combo('alpine-steam-roundhouse', 'SWITCHYARD TRIPLE LOCK', ['alpine-left', 'steam-bank', 'roundhouse'], 'master', 54_000, 0.85, 1.7, 'YARD MASTER', 'West standups into S-T-E-A-M bank and immediate Roundhouse lock.'),
  combo('gorge-viaduct-roundhouse', 'GORGE ARCHWAY DOCK', ['gorge', 'viaduct', 'roundhouse'], 'signature', 49_000, 0.75, 1.6, 'EAST DOCK', 'Gorge Canyon Orbit straight over Stone Viaduct into Roundhouse.'),
]);

const EXPANDED_INDEX = new Map(EXPANDED_ALPINE_COMBOS.map((c) => [c.sequence.join('->'), c]));

/** Look up an expanded 2-shot or 3-shot Alpine combo from normalized shot IDs. */
export function findExpandedCombo(shots) {
  return EXPANDED_INDEX.get(shots.join('->')) ?? null;
}
