// Catalog of 24 named 3-shot Alpine Railway Combo chains for SWITCHBACK, paired with the 24
// 2-shot combos to form 48 distinct, playable Alpine Railway combo sequences tracked live.
import { TWO_SHOT_ALPINE_COMBOS } from './alpine-combo-catalog-two-shot.js';

function threeShot(id, name, a, b, c, tier, basePoints, steamBonus, windowBonusSec, calloutTag, description) {
  return Object.freeze({
    id,
    name,
    sequence: Object.freeze([a, b, c]),
    length: 3,
    tier,
    basePoints,
    steamBonus,
    windowBonusSec,
    calloutTag,
    description,
  });
}

export const THREE_SHOT_ALPINE_COMBOS = Object.freeze([
  threeShot('night-mail-express', 'NIGHT MAIL EXPRESS', 'tunnel', 'trestle', 'viaduct', 'master', 48_000, 0.75, 1.6, '3-SHOT EXPRESS', 'Tunnel Orbit straight into Timber Trestle and across Stone Viaduct.'),
  threeShot('trans-alpine-trident', 'TRANS-ALPINE TRIDENT', 'trestle', 'viaduct', 'summitSpiral', 'master', 58_000, 0.9, 1.8, 'ALL 3 RAMPS', 'Conquer all three elevated 3D ramps in a single unbroken chain.'),
  threeShot('grand-switchback-weave', 'GRAND SWITCHBACK WEAVE', 'trestle', 'viaduct', 'roundhouse', 'signature', 52_000, 0.8, 1.6, 'SWITCHBACK', 'Classic cross-ramp zigzag culminating directly in the Roundhouse scoop.'),
  threeShot('reverse-switchback-weave', 'REVERSE SWITCHBACK WEAVE', 'viaduct', 'trestle', 'roundhouse', 'signature', 52_000, 0.8, 1.6, 'SWITCHBACK', 'Stone Viaduct to Timber Trestle back into center Roundhouse lock.'),
  threeShot('glacier-helix-loop', 'GLACIER HELIX LOOP', 'viaduct', 'summitSpiral', 'trestle', 'master', 56_000, 0.85, 1.8, '3-RAMP LOOP', 'Stone Viaduct into Summit Spiral helix and down onto Timber Trestle.'),
  threeShot('canyon-crown-sprint', 'CANYON CROWN SPRINT', 'tunnel', 'gorge', 'roundhouse', 'signature', 45_000, 0.7, 1.5, 'ORBIT CROWN', 'Link both outer canyon orbits and finish dead-center at Roundhouse.'),
  threeShot('stoker-firebox-run', 'STOKER FIREBOX RUN', 'trestle', 'coal-bunker', 'summitSpiral', 'master', 55_000, 0.85, 1.7, 'STOKER LINE', 'Cross Timber Trestle, stoke Coal Bunker Saucer, then launch Summit Spiral.'),
  threeShot('coal-express-trilogy', 'COAL EXPRESS TRILOGY', 'coal-bunker', 'viaduct', 'trestle', 'advanced', 50_000, 0.75, 1.6, 'FUEL EXPRESS', 'Take the Coal Bunker eject and weave Viaduct into Timber Trestle.'),
  threeShot('avalanche-bypass', 'AVALANCHE BYPASS', 'gorge', 'trestle', 'summitSpiral', 'advanced', 51_000, 0.8, 1.6, 'RESCUE LINE', 'Bypass snowslides via Gorge Orbit, Timber Trestle, and Summit Spiral.'),
  threeShot('timberline-triple', 'TIMBERLINE FREIGHT TRIPLE', 'trestle', 'trestle', 'tunnel', 'signature', 46_000, 0.7, 1.5, 'TIMBERLINE', 'Double Timber Trestle climbs capped by a full-speed Tunnel Orbit whip.'),
  threeShot('viaduct-triple-crown', 'VIADUCT TRIPLE CROWN', 'viaduct', 'viaduct', 'gorge', 'signature', 46_000, 0.7, 1.5, 'VIADUCT', 'Back-to-back Stone Viaduct climbs sealed with a Gorge Orbit loop.'),
  threeShot('summit-spiral-hattrick', 'SUMMIT HELIX HAT-TRICK', 'summitSpiral', 'summitSpiral', 'roundhouse', 'master', 64_000, 1.0, 2.0, 'DOUBLE HELIX', 'Twin Summit Spiral wireform climbs docked directly at Roundhouse.'),
  threeShot('boiler-lock-express', 'BOILER LOCK EXPRESS', 'steam-bank', 'roundhouse', 'trestle', 'advanced', 49_000, 0.8, 1.6, 'STEAM LOCK', 'Sweep S-T-E-A-M, lock a coach at Roundhouse, and climb Timber Trestle.'),
  threeShot('signal-yard-sweep', 'SIGNAL YARD SWEEP', 'rail-bank', 'tunnel', 'viaduct', 'advanced', 47_000, 0.75, 1.5, 'YARD SWEEP', 'Clear R-A-I-L, rip the boosted Tunnel Spinner, and climb Stone Viaduct.'),
  threeShot('alpine-gorge-slalom', 'ALPINE GORGE SLALOM', 'alpine-left', 'trestle', 'gorge', 'advanced', 44_000, 0.7, 1.5, 'ALP SLALOM', 'Tag A-L-P standups, cross Timber Trestle, and rip Gorge Canyon Orbit.'),
  threeShot('ridge-to-coal-haul', 'RIDGE TO COAL HAUL', 'alpine-right', 'viaduct', 'coal-bunker', 'advanced', 46_000, 0.7, 1.5, 'INE HAUL', 'Tag I-N-E standups, ride Stone Viaduct, and bank into Coal Bunker.'),
  threeShot('double-orbit-spiral', 'DOUBLE ORBIT SPIRAL', 'tunnel', 'gorge', 'summitSpiral', 'master', 54_000, 0.85, 1.7, 'ORBIT HELIX', 'Spin both Tunnel and Gorge orbits before ascending Summit Spiral.'),
  threeShot('roundhouse-grand-tour', 'ROUNDHOUSE GRAND TOUR', 'roundhouse', 'trestle', 'viaduct', 'signature', 50_000, 0.8, 1.6, 'GRAND TOUR', 'Depart the Roundhouse kickout straight into Trestle and Stone Viaduct.'),
  threeShot('coal-bunker-lock-chain', 'COAL-TO-COACH COUPLER', 'coal-bunker', 'steam-bank', 'roundhouse', 'master', 53_000, 0.85, 1.7, 'DUAL SAUCER', 'Hit Coal Bunker, drop S-T-E-A-M bank, and couple at Roundhouse scoop.'),
  threeShot('summit-lanes-switchback', 'CREST-TO-VALLEY SWITCHBACK', 'summit-lanes', 'trestle', 'viaduct', 'advanced', 49_000, 0.75, 1.6, 'SUMMIT CREST', 'Roll S-U-M-M-I-T bonus lanes and weave straight across Trestle & Viaduct.'),
  threeShot('west-wall-helix', 'WEST WALL HELIX', 'alpine-left', 'summitSpiral', 'coal-bunker', 'master', 55_000, 0.85, 1.7, 'CROSS-TABLE', 'West A-L-P standups to Summit Spiral and right into Coal Bunker Saucer.'),
  threeShot('east-wall-tunnel', 'EAST WALL TUNNEL EXPRESS', 'alpine-right', 'gorge', 'tunnel', 'advanced', 44_000, 0.7, 1.5, 'PERIMETER', 'East I-N-E standups into Gorge Orbit and across to Tunnel Orbit.'),
  threeShot('iron-mountain-circuit', 'IRON MOUNTAIN CIRCUIT', 'trestle', 'summitSpiral', 'coal-bunker', 'master', 57_000, 0.9, 1.8, 'HIGH CIRCUIT', 'Climb Trestle, circle Summit Spiral, and dock in the upper Coal Bunker.'),
  threeShot('alpine-sovereign-chain', 'ALPINE SOVEREIGN CHAIN', 'tunnel', 'summitSpiral', 'roundhouse', 'master', 60_000, 0.95, 1.9, 'SOVEREIGN', 'Tunnel Orbit speed into Summit Spiral wireform and center Roundhouse.'),
]);

/** Complete catalog of all 48 named Alpine Railway Combos (24 two-shot + 24 three-shot). */
export const ALL_ALPINE_COMBOS = Object.freeze([
  ...TWO_SHOT_ALPINE_COMBOS,
  ...THREE_SHOT_ALPINE_COMBOS,
]);

const THREE_SHOT_INDEX = new Map(
  THREE_SHOT_ALPINE_COMBOS.map((c) => [`${c.sequence[0]}->${c.sequence[1]}->${c.sequence[2]}`, c]),
);

/** Look up a named 3-shot Alpine combo from three consecutive normalized shot IDs. */
export function findThreeShotCombo(firstShot, secondShot, thirdShot) {
  return THREE_SHOT_INDEX.get(`${firstShot}->${secondShot}->${thirdShot}`) ?? null;
}
