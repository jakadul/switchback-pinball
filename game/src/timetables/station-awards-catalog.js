// Catalog & live reward executor for all 72 Alpine Station Awards earned by completing the
// 72 playable Timetable Route Legs (12 mountain railway lines × 6 stations). Every award grants
// a tangible gameplay perk: instant score payout, Steam surge, +1x Bonus Multiplier up to 10x,
// Kickback relight, Spinner 2x boost, Roundhouse Lock qualification, Ball Save, or Bridge Charge.
import { scaleBySteam } from '../rules/scoring-values.js';
import { HIGH_PASS_STATION_AWARDS } from './high-pass-station-awards.js';

function stationAward(id, index, name, perk, value, summary) {
  return Object.freeze({ id, index, name, perk, value, summary });
}

/** Core 36 Alpine Station Awards (Lines 1–6). */
const CORE_STATION_AWARDS = Object.freeze([
  stationAward('award-01-pinehaven-oil', 0, 'PINEHAVEN CYLINDER OIL', 'points', 22_000, '+22,000 × Steam cylinder bonus'),
  stationAward('award-02-larch-coupling', 1, 'LARCH BRASS COUPLER', 'steam', 0.65, '+0.65 Boiler Steam surge'),
  stationAward('award-03-trestle-toll', 2, 'TRESTLE TIMBER TOLL', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  stationAward('award-04-cedar-whistle', 3, 'CEDAR EXPRESS WHISTLE', 'spinner-boost', 18, '18s Dual Spinner 2× Boost'),
  stationAward('award-05-sawmill-boost', 4, 'SAWMILL KICKBACK RELAY', 'kickback', 1, 'Relight Left Canyon Kickback'),
  stationAward('award-06-west-portal-seal', 5, 'WEST PORTAL MASTER SEAL', 'points', 45_000, '+45,000 × Steam line stamp'),
  stationAward('award-07-granite-arch-pass', 6, 'GRANITE ARCH PASS', 'points', 25_000, '+25,000 × Steam masonry pass'),
  stationAward('award-08-canyon-ledge-flare', 7, 'CANYON LEDGE FLARE', 'steam', 0.7, '+0.70 Boiler Steam surge'),
  stationAward('award-09-gorge-rpm-bonus', 8, 'GORGE TURBINE BOOST', 'spinner-boost', 20, '20s Dual Spinner 2× Boost'),
  stationAward('award-10-viaduct-keystone', 9, 'VIADUCT KEYSTONE +1×', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  stationAward('award-11-coal-bunker-ration', 10, 'ANTHRACITE RATION', 'qualify-lock', 1, 'Qualifies Roundhouse Car Lock'),
  stationAward('award-12-gorge-overlook-crest', 11, 'GORGE OVERLOOK CREST', 'points', 50_000, '+50,000 × Steam line stamp'),
  stationAward('award-13-drift-plow-bonus', 12, 'ROTARY SNOWPLOW BONUS', 'points', 28_000, '+28,000 × Steam clear payout'),
  stationAward('award-14-gallery-lantern', 13, 'GALLERY EMERALD LANTERN', 'steam', 0.8, '+0.80 Boiler Steam pressure'),
  stationAward('award-15-snow-wall-clearance', 14, 'SNOW WALL KICKBACK', 'kickback', 1, 'Relight Left Canyon Kickback'),
  stationAward('award-16-helix-momentum', 15, 'SPIRAL HELIX +1×', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  stationAward('award-17-dome-superheat', 16, 'FIVE-DOME SUPERHEAT', 'steam', 0.9, '+0.90 Boiler Steam superheat'),
  stationAward('award-18-snowshed-safe-harbor', 17, 'SNOWSHED SAFE HARBOR', 'ball-save', 6, '+6s Emergency Ball Save grace'),
  stationAward('award-19-yard-throat-key', 18, 'SWITCHYARD MASTER KEY', 'points', 32_000, '+32,000 × Steam dispatch payout'),
  stationAward('award-20-boiler-gate-valve', 19, 'PRESSURE RELIEF VALVE', 'qualify-lock', 1, 'Qualifies Roundhouse Car Lock'),
  stationAward('award-21-hopper-stoker-charge', 20, 'STOKER CHARGE +1×', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  stationAward('award-22-tower-signal-lock', 21, 'SEMAPHORE SPINNER OVERDRIVE', 'spinner-boost', 25, '25s Dual Spinner 2× Boost'),
  stationAward('award-23-bypass-wireform-gold', 22, 'WIREFORM EXPRESS GOLD', 'points', 42_000, '+42,000 × Steam bypass bonus'),
  stationAward('award-24-roundhouse-master-stamp', 23, 'ROUNDHOUSE MARSHAL STAMP', 'points', 60_000, '+60,000 × Steam yard stamp'),
  stationAward('award-25-boiler-grade-mult', 24, 'HIGH GRADE +1× BONUS', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  stationAward('award-26-signal-dome-surge', 25, 'SIGNAL DOME STEAM SURGE', 'steam', 1.0, '+1.00 Boiler Steam bar'),
  stationAward('award-27-iron-crown-haul', 26, 'IRON CROWN FREIGHT', 'points', 45_000, '+45,000 × Steam freight bonus'),
  stationAward('award-28-spiral-overpass-bonus', 27, 'OVERPASS KICKBACK GUARD', 'kickback', 1, 'Relight Left Canyon Kickback'),
  stationAward('award-29-viaduct-freight-clear', 28, 'HIGH VIADUCT LOCK', 'qualify-lock', 1, 'Qualifies Roundhouse Car Lock'),
  stationAward('award-30-iron-pass-seal', 29, 'IRON PASS GOLDEN SEAL', 'points', 72_000, '+72,000 × Steam haul stamp'),
  stationAward('award-31-midnight-pouch', 30, 'MIDNIGHT MAIL POUCH', 'points', 48_000, '+48,000 × Steam express post'),
  stationAward('award-32-glacier-spinner-whip', 31, 'GLACIER SPINNER SURGE', 'spinner-boost', 30, '30s Dual Spinner 2× Boost'),
  stationAward('award-33-summit-pass-mult', 32, 'SUMMIT PASS +1× BONUS', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  stationAward('award-34-observatory-helix', 33, 'OBSERVATORY STEAM CORE', 'steam', 1.2, '+1.20 Boiler Steam core boost'),
  stationAward('award-35-royal-coal-exchange', 34, 'ROYAL COAL SAFE PASSAGE', 'ball-save', 8, '+8s Alpine Crest Ball Save'),
  stationAward('award-36-alpine-crest-laurel', 35, 'ALPINE CREST LAUREL', 'points', 120_000, '+120,000 × Steam Trans-Alpine crown'),
]);

/** All 72 distinct Alpine Station Awards mapped 1-to-1 to the 72 playable route legs. */
export const STATION_AWARDS = Object.freeze([
  ...CORE_STATION_AWARDS,
  ...HIGH_PASS_STATION_AWARDS,
]);

const AWARD_BY_ID = new Map(STATION_AWARDS.map((a) => [a.id, a]));

export function getStationAwardById(id) {
  return AWARD_BY_ID.get(id) ?? null;
}

/**
 * Execute a real Station Award against live rule controllers and return exact applied effects.
 */
export function applyStationAward(awardId, ctx = {}) {
  const award = getStationAwardById(awardId);
  if (!award) return null;
  const mult = ctx.steamMultiplier ?? 1;
  const result = {
    award,
    points: 0,
    steamGain: 0,
    bonusMultDelta: 0,
    kickbackRelit: false,
    lockQualified: false,
    spinnerBoostSec: 0,
    ballSaveSec: 0,
  };

  switch (award.perk) {
    case 'points':
      result.points = scaleBySteam(award.value, mult);
      break;
    case 'steam':
      result.steamGain = award.value;
      result.points = scaleBySteam(15_000, mult);
      break;
    case 'bonus-mult':
      result.bonusMultDelta = award.value;
      result.points = scaleBySteam(18_000, mult);
      break;
    case 'kickback':
      result.kickbackRelit = true;
      result.points = scaleBySteam(15_000, mult);
      break;
    case 'qualify-lock':
      result.lockQualified = true;
      result.points = scaleBySteam(20_000, mult);
      break;
    case 'spinner-boost':
      result.spinnerBoostSec = award.value;
      result.points = scaleBySteam(16_000, mult);
      break;
    case 'ball-save':
      result.ballSaveSec = award.value;
      result.points = scaleBySteam(22_000, mult);
      break;
    case 'bridge-charge':
      result.steamGain = award.value;
      result.points = scaleBySteam(24_000, mult);
      break;
    default:
      result.points = scaleBySteam(15_000, mult);
      break;
  }

  return result;
}
