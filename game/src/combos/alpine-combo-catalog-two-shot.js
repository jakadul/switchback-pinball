// Catalog of 24 named 2-shot Alpine Railway Combo chains for SWITCHBACK.
// Every sequence uses real playfield shots, elevated ramps, kickout saucers, drop banks,
// standup banks, and top rollover lanes so players can discover and master authentic pinball lines.

function twoShot(id, name, from, to, tier, basePoints, steamBonus, windowBonusSec, calloutTag, description) {
  return Object.freeze({
    id,
    name,
    sequence: Object.freeze([from, to]),
    length: 2,
    tier,
    basePoints,
    steamBonus,
    windowBonusSec,
    calloutTag,
    description,
  });
}

export const TWO_SHOT_ALPINE_COMBOS = Object.freeze([
  twoShot('iron-zigzag', 'IRON ZIGZAG', 'trestle', 'viaduct', 'signature', 24_000, 0.45, 1.2, 'CROSS-RAMP', 'Climb Timber Trestle to right inlane, then fire straight up Stone Viaduct.'),
  twoShot('viaduct-double-back', 'VIADUCT DOUBLE-BACK', 'viaduct', 'trestle', 'signature', 24_000, 0.45, 1.2, 'CROSS-RAMP', 'Reverse switchback from Stone Viaduct wireform immediately into Timber Trestle.'),
  twoShot('summit-spiral-switch', 'SUMMIT SPIRAL SWITCH', 'trestle', 'summitSpiral', 'advanced', 28_000, 0.55, 1.4, 'HIGH HELIX', 'Ride Timber Trestle to right feed, then whip into the elevated Summit Spiral.'),
  twoShot('spiral-viaduct-drop', 'SPIRAL VIADUCT DROP', 'summitSpiral', 'viaduct', 'advanced', 28_000, 0.55, 1.4, 'HIGH HELIX', 'Drop off the Summit Spiral wireform and backhand Stone Viaduct cleanly.'),
  twoShot('canyon-crossfire', 'CANYON CROSSFIRE', 'tunnel', 'gorge', 'classic', 20_000, 0.35, 1.0, 'DUAL ORBIT', 'Rip left Tunnel Orbit past the spinner, then blast right Gorge Orbit.'),
  twoShot('gorge-tunnel-return', 'GORGE TUNNEL RETURN', 'gorge', 'tunnel', 'classic', 20_000, 0.35, 1.0, 'DUAL ORBIT', 'Loop the right Gorge Canyon and whip straight back through Tunnel Orbit.'),
  twoShot('tunnel-trestle-climb', 'TUNNEL TRESTLE CLIMB', 'tunnel', 'trestle', 'classic', 19_000, 0.35, 1.0, 'WEST LINE', 'Exit the west tunnel loop and climb the Timber Trestle without breaking stride.'),
  twoShot('gorge-viaduct-leap', 'GORGE VIADUCT LEAP', 'gorge', 'viaduct', 'classic', 19_000, 0.35, 1.0, 'EAST LINE', 'Thread the east gorge loop and sweep right onto the Stone Viaduct arches.'),
  twoShot('trestle-roundhouse-dock', 'TRESTLE ROUNDHOUSE DOCK', 'trestle', 'roundhouse', 'classic', 22_000, 0.4, 1.0, 'COACH LOCK', 'Cross Timber Trestle and bury the ball straight into the Roundhouse scoop.'),
  twoShot('viaduct-roundhouse-dock', 'VIADUCT ROUNDHOUSE DOCK', 'viaduct', 'roundhouse', 'classic', 22_000, 0.4, 1.0, 'COACH LOCK', 'Descend Stone Viaduct to left flipper and fire dead-center into Roundhouse.'),
  twoShot('spiral-roundhouse-crown', 'SPIRAL ROUNDHOUSE CROWN', 'summitSpiral', 'roundhouse', 'advanced', 29_000, 0.55, 1.3, 'CROWN DOCK', 'Complete the high Summit Spiral helix and couple cleanly at the Roundhouse.'),
  twoShot('roundhouse-coal-transfer', 'ROUNDHOUSE COAL TRANSFER', 'roundhouse', 'coal-bunker', 'advanced', 25_000, 0.45, 1.2, 'DUAL SAUCER', 'Take the Roundhouse kickout cleanly and bank up into the Coal Bunker Saucer.'),
  twoShot('coal-spiral-express', 'COAL SPIRAL EXPRESS', 'coal-bunker', 'summitSpiral', 'advanced', 30_000, 0.6, 1.5, 'STOKER HELIX', 'Ride the Coal Bunker kickout straight across into the Summit Spiral wireform.'),
  twoShot('coal-trestle-haul', 'COAL TRESTLE HAUL', 'coal-bunker', 'trestle', 'classic', 23_000, 0.4, 1.1, 'FUEL RUN', 'Stoke the Coal Bunker saucer and haul fuel immediately across Timber Trestle.'),
  twoShot('coal-viaduct-glide', 'COAL VIADUCT GLIDE', 'coal-bunker', 'viaduct', 'classic', 23_000, 0.4, 1.1, 'FUEL RUN', 'Catch the Coal Bunker kickout on the left bat and fire up Stone Viaduct.'),
  twoShot('tunnel-spiral-whip', 'TUNNEL SPIRAL WHIP', 'tunnel', 'summitSpiral', 'advanced', 27_000, 0.5, 1.3, 'UPPER EXPRESS', 'Whip the left orbit and use the upper express return to hit Summit Spiral.'),
  twoShot('gorge-coal-bunker', 'GORGE COAL FEED', 'gorge', 'coal-bunker', 'classic', 21_000, 0.35, 1.0, 'EAST SIDING', 'Spin the Gorge Canyon orbit and drop straight into the Coal Bunker Saucer.'),
  twoShot('steam-roundhouse-lock', 'BOILER LOCK COUPLER', 'steam-bank', 'roundhouse', 'signature', 26_000, 0.5, 1.3, 'INSTANT LOCK', 'Clear the S-T-E-A-M drop bank and immediately shoot the newly lit Roundhouse.'),
  twoShot('rail-tunnel-spinner', 'RAIL SIDING RIP', 'rail-bank', 'tunnel', 'classic', 21_000, 0.4, 1.1, 'SPINNER BOOST', 'Clear R-A-I-L to double spinner scoring, then rip straight up Tunnel Orbit.'),
  twoShot('alpine-left-trestle', 'WEST CLIFF BANK SHOT', 'alpine-left', 'trestle', 'classic', 20_000, 0.35, 1.0, 'ALP STANDUPS', 'Tag the A-L-P west standup targets and climb directly up Timber Trestle.'),
  twoShot('alpine-right-viaduct', 'EAST RIDGE BANK SHOT', 'alpine-right', 'viaduct', 'classic', 20_000, 0.35, 1.0, 'INE STANDUPS', 'Tag the I-N-E east standup targets and swing right onto Stone Viaduct.'),
  twoShot('alpine-cross-wall', 'CANYON WALL RICOCHET', 'alpine-left', 'alpine-right', 'advanced', 24_000, 0.45, 1.2, 'A-L-P-I-N-E', 'Strike west A-L-P standups and fire directly across to east I-N-E standups.'),
  twoShot('summit-lanes-spiral', 'SUMMIT CREST HELIX', 'summit-lanes', 'summitSpiral', 'advanced', 26_000, 0.5, 1.3, 'CREST LINE', 'Complete S-U-M-M-I-T rollover lanes and immediately launch up Summit Spiral.'),
  twoShot('double-spiral-climb', 'TWIN SUMMIT HELIX', 'summitSpiral', 'summitSpiral', 'master', 32_000, 0.65, 1.5, 'DOUBLE HELIX', 'Back-to-back climbs around the elevated Summit Spiral wireform without a miss.'),
]);

const TWO_SHOT_INDEX = new Map(TWO_SHOT_ALPINE_COMBOS.map((c) => [`${c.sequence[0]}->${c.sequence[1]}`, c]));

/** Look up a named 2-shot Alpine combo from two consecutive normalized shot IDs. */
export function findTwoShotCombo(firstShot, secondShot) {
  return TWO_SHOT_INDEX.get(`${firstShot}->${secondShot}`) ?? null;
}
