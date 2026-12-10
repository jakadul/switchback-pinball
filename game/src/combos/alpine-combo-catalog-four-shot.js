// Catalog of 24 legendary 4-shot Grand Switchback chains for SWITCHBACK, assembled together with
// the 24 two-shot, 24 three-shot, and 24 expanded combos to form all 96 named Alpine Railway Combos!
import { TWO_SHOT_ALPINE_COMBOS } from './alpine-combo-catalog-two-shot.js';
import { THREE_SHOT_ALPINE_COMBOS } from './alpine-combo-catalog-three-shot.js';
import { EXPANDED_ALPINE_COMBOS } from './alpine-combo-catalog-expanded.js';

function fourShot(id, name, a, b, c, d, basePoints, steamBonus, windowBonusSec, calloutTag, description) {
  return Object.freeze({
    id,
    name,
    sequence: Object.freeze([a, b, c, d]),
    length: 4,
    tier: 'legendary',
    basePoints,
    steamBonus,
    windowBonusSec,
    calloutTag,
    description,
  });
}

export const FOUR_SHOT_ALPINE_COMBOS = Object.freeze([
  fourShot('grand-trans-alpine-quartet', 'GRAND TRANS-ALPINE QUARTET', 'trestle', 'viaduct', 'summitSpiral', 'roundhouse', 110_000, 1.4, 2.2, '4-SHOT LEGEND', 'All 3 elevated ramps crowned directly in the center Roundhouse Scoop.'),
  fourShot('four-peak-switchback-crown', 'FOUR-PEAK SWITCHBACK CROWN', 'tunnel', 'trestle', 'viaduct', 'gorge', 96_000, 1.2, 2.0, '4-SHOT SWEEP', 'Full left-to-right mountain traverse from Tunnel through both crossing ramps to Gorge.'),
  fourShot('reverse-peak-switchback-crown', 'REVERSE PEAK SWITCHBACK', 'gorge', 'viaduct', 'trestle', 'tunnel', 96_000, 1.2, 2.0, '4-SHOT SWEEP', 'Full right-to-left mountain traverse from Gorge through Viaduct & Trestle to Tunnel.'),
  fourShot('double-cross-ramp-finale', 'DOUBLE CROSS-RAMP FINALE', 'trestle', 'viaduct', 'trestle', 'viaduct', 105_000, 1.35, 2.1, '4× ZIGZAG', 'Four uninterrupted back-and-forth climbs across Timber Trestle and Stone Viaduct.'),
  fourShot('reverse-double-cross-ramp', 'VIADUCT-TRESTLE QUADRUPLE', 'viaduct', 'trestle', 'viaduct', 'trestle', 105_000, 1.35, 2.1, '4× ZIGZAG', 'Four unbroken alternating climbs starting from the high Stone Viaduct.'),
  fourShot('dual-saucer-summit-loop', 'DUAL SAUCER SUMMIT LOOP', 'coal-bunker', 'summitSpiral', 'viaduct', 'roundhouse', 115_000, 1.45, 2.3, 'SAUCER CROWN', 'Coal Bunker eject through Summit Spiral and Viaduct straight into Roundhouse.'),
  fourShot('roundhouse-spiral-coal-trestle', 'SOVEREIGN DISPATCH CIRCUIT', 'roundhouse', 'summitSpiral', 'coal-bunker', 'trestle', 112_000, 1.4, 2.2, 'GRAND CIRCUIT', 'Depart Roundhouse around Summit Spiral into Coal Bunker and down Timber Trestle.'),
  fourShot('triple-spiral-roundhouse', 'TRIPLE HELIX SOVEREIGN', 'summitSpiral', 'summitSpiral', 'summitSpiral', 'roundhouse', 135_000, 1.6, 2.5, 'TRIPLE HELIX', 'Three straight climbs around the 12.4 cm Summit Spiral crowned at Roundhouse.'),
  fourShot('twin-orbit-twin-ramp', 'CANYON EXPRESS QUARTET', 'tunnel', 'gorge', 'trestle', 'viaduct', 98_000, 1.25, 2.0, 'ORBIT + RAMP', 'Spin both outer canyon orbits then weave Timber Trestle into Stone Viaduct.'),
  fourShot('twin-ramp-twin-orbit', 'BRIDGE-TO-CANYON QUARTET', 'trestle', 'viaduct', 'tunnel', 'gorge', 98_000, 1.25, 2.0, 'RAMP + ORBIT', 'Cross both elevated bridges then rip Tunnel and Gorge canyon orbits.'),
  fourShot('stoker-trident-express', 'STOKER TRIDENT EXPRESS', 'coal-bunker', 'trestle', 'viaduct', 'summitSpiral', 118_000, 1.5, 2.3, 'ALL 3 + COAL', 'Fuel at Coal Bunker Saucer then conquer all 3 elevated ramps back-to-back.'),
  fourShot('boiler-yard-grand-slam', 'BOILER YARD GRAND SLAM', 'steam-bank', 'roundhouse', 'trestle', 'viaduct', 104_000, 1.3, 2.1, 'LOCK SLAM', 'Sweep S-T-E-A-M, couple at Roundhouse, and immediately weave Trestle → Viaduct.'),
  fourShot('rail-spinner-grand-slam', 'SIGNAL YARD GRAND SLAM', 'rail-bank', 'tunnel', 'trestle', 'summitSpiral', 108_000, 1.35, 2.2, 'SPINNER SLAM', 'Sweep R-A-I-L, rip Tunnel Spinner, climb Timber Trestle, and launch Summit Spiral.'),
  fourShot('alpine-walls-cross-ramps', 'ALPINE WALLS QUARTET', 'alpine-left', 'alpine-right', 'trestle', 'viaduct', 102_000, 1.3, 2.1, 'WALL TO RAMP', 'Ricochet both A-L-P-I-N-E walls then execute an Iron Zigzag cross-ramp.'),
  fourShot('glacier-night-mail-quartet', 'GLACIER NIGHT MAIL QUARTET', 'tunnel', 'summitSpiral', 'coal-bunker', 'roundhouse', 120_000, 1.5, 2.4, 'NIGHT MAIL', 'Tunnel Orbit through Summit Spiral and Coal Bunker into Roundhouse Terminus.'),
  fourShot('avalanche-rescue-quartet', 'AVALANCHE RESCUE QUARTET', 'gorge', 'summitSpiral', 'trestle', 'roundhouse', 116_000, 1.45, 2.3, 'RESCUE RUN', 'Gorge Orbit through Summit Spiral and Timber Trestle into Roundhouse shelter.'),
  fourShot('crest-lanes-grand-trident', 'SUMMIT CREST TRIDENT', 'summit-lanes', 'trestle', 'viaduct', 'summitSpiral', 114_000, 1.45, 2.3, 'CREST TRIDENT', 'Complete S-U-M-M-I-T rollover lanes then climb all three 3D elevated ramps.'),
  fourShot('coal-double-helix-viaduct', 'ANTHRACITE DOUBLE HELIX', 'coal-bunker', 'summitSpiral', 'summitSpiral', 'viaduct', 126_000, 1.55, 2.4, 'DOUBLE HELIX', 'Coal Bunker into twin Summit Spiral wireforms finished across Stone Viaduct.'),
  fourShot('iron-trestle-marathon', 'IRON TRESTLE MARATHON', 'trestle', 'trestle', 'trestle', 'roundhouse', 95_000, 1.2, 2.0, '3× TRESTLE', 'Triple Timber Trestle climbs sealed dead-center at the Roundhouse Scoop.'),
  fourShot('stone-viaduct-marathon', 'STONE VIADUCT MARATHON', 'viaduct', 'viaduct', 'viaduct', 'roundhouse', 95_000, 1.2, 2.0, '3× VIADUCT', 'Triple Stone Viaduct climbs sealed dead-center at the Roundhouse Scoop.'),
  fourShot('canyon-infinity-loop', 'CANYON INFINITY LOOP', 'tunnel', 'gorge', 'tunnel', 'gorge', 92_000, 1.15, 1.9, '4× ORBIT', 'Four alternating high-RPM canyon orbit whips across both spinners.'),
  fourShot('viaduct-spiral-trestle-coal', 'HIGH PASS GRAND TOUR', 'viaduct', 'summitSpiral', 'trestle', 'coal-bunker', 116_000, 1.45, 2.3, 'HIGH TOUR', 'All 3 ramps starting from Viaduct finishing inside the Coal Bunker Saucer.'),
  fourShot('west-cliff-sovereign', 'WEST CLIFF SOVEREIGN', 'alpine-left', 'trestle', 'summitSpiral', 'roundhouse', 110_000, 1.4, 2.2, 'WEST CROWN', 'West A-L-P standups into Trestle, Summit Spiral, and center Roundhouse.'),
  fourShot('east-ridge-sovereign', 'EAST RIDGE SOVEREIGN', 'alpine-right', 'viaduct', 'coal-bunker', 'summitSpiral', 112_000, 1.4, 2.2, 'EAST CROWN', 'East I-N-E standups into Viaduct, Coal Bunker, and Summit Spiral.'),
]);

/** Master catalog of all 96 named Alpine Railway Combos (24 two-shot + 24 three-shot + 24 expanded + 24 four-shot). */
export const ALL_NINETY_SIX_ALPINE_COMBOS = Object.freeze([
  ...TWO_SHOT_ALPINE_COMBOS,
  ...THREE_SHOT_ALPINE_COMBOS,
  ...EXPANDED_ALPINE_COMBOS,
  ...FOUR_SHOT_ALPINE_COMBOS,
]);

const FOUR_SHOT_INDEX = new Map(FOUR_SHOT_ALPINE_COMBOS.map((c) => [c.sequence.join('->'), c]));

/** Look up a legendary 4-shot Alpine combo from four consecutive normalized shot IDs. */
export function findFourShotCombo(a, b, c, d) {
  return FOUR_SHOT_INDEX.get(`${a}->${b}->${c}->${d}`) ?? null;
}
