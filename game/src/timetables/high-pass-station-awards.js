// High-Pass Station Awards #37–#72 paired 1-to-1 with Mountain Railway Lines 7–12
// (Glacier Cogwheel, Chamois Switchyard, Edelweiss Viaduct, Avalanche Snowplow, Midnight Mail
// Coach, Trans-Alpine Express). Combined with Awards #1–#36 in `station-awards-catalog.js`
// to form all 72 real playable Station Awards on SWITCHBACK.

function highPassAward(id, index, name, perk, value, summary) {
  return Object.freeze({ id, index, name, perk, value, summary });
}

export const HIGH_PASS_STATION_AWARDS = Object.freeze([
  highPassAward('award-37-rack-pinion-torque', 36, 'RACK PINION TORQUE', 'points', 46_000, '+46,000 × Steam rack-grade payout'),
  highPassAward('award-38-glacier-shelf-steam', 37, 'GLACIER SHELF STEAM', 'steam', 0.85, '+0.85 Boiler Steam pressure'),
  highPassAward('award-39-ice-gallery-rpm', 38, 'ICE GALLERY TURBINE', 'spinner-boost', 24, '24s Dual Spinner 2× Boost'),
  highPassAward('award-40-crevasse-helix-mult', 39, 'CREVASSE HELIX +1×', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  highPassAward('award-41-moraine-kickback', 40, 'MORAINE KICKBACK RELAY', 'kickback', 1, 'Relight Left Canyon Kickback'),
  highPassAward('award-42-glacier-crest-stamp', 41, 'GLACIER CREST STAMP', 'points', 78_000, '+78,000 × Steam Glacier line crown'),
  highPassAward('award-43-chamois-west-key', 42, 'CHAMOIS WEST KEY', 'points', 44_000, '+44,000 × Steam turnout bonus'),
  highPassAward('award-44-chamois-east-charge', 43, 'CHAMOIS BRIDGE CHARGE', 'bridge-charge', 1.2, '+1.20 Steam Brass Bridge reserve'),
  highPassAward('award-45-chamois-spinner-surge', 44, 'CHAMOIS SPINNER SURGE', 'spinner-boost', 26, '26s Dual Spinner 2× Boost'),
  highPassAward('award-46-chamois-lock-light', 45, 'CHAMOIS LOCK RELAY', 'qualify-lock', 1, 'Qualifies Roundhouse Car Lock'),
  highPassAward('award-47-chamois-bonus-mult', 46, 'CHAMOIS GRADE +1×', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  highPassAward('award-48-chamois-yard-crown', 47, 'CHAMOIS YARD CROWN', 'points', 82_000, '+82,000 × Steam switchyard seal'),
  highPassAward('award-49-edelweiss-arch-gold', 48, 'EDELWEISS ARCH GOLD', 'points', 48_000, '+48,000 × Steam archway bonus'),
  highPassAward('award-50-edelweiss-gorge-whip', 49, 'EDELWEISS GORGE OVERDRIVE', 'spinner-boost', 28, '28s Dual Spinner 2× Boost'),
  highPassAward('award-51-edelweiss-steam-burst', 50, 'EDELWEISS STEAM BURST', 'steam', 0.95, '+0.95 Boiler Steam burst'),
  highPassAward('award-52-edelweiss-bonus-x', 51, 'EDELWEISS RIDGE +1×', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  highPassAward('award-53-edelweiss-bridge-charge', 52, 'EDELWEISS BRIDGE FUEL', 'bridge-charge', 1.4, '+1.40 Steam Brass Bridge fuel'),
  highPassAward('award-54-edelweiss-crest-laurel', 53, 'EDELWEISS CREST LAUREL', 'points', 88_000, '+88,000 × Steam viaduct crown'),
  highPassAward('award-55-plow-blade-bonus', 54, 'ROTARY BLADE BONUS', 'points', 50_000, '+50,000 × Steam drift clearance'),
  highPassAward('award-56-east-drift-kickback', 55, 'EAST DRIFT KICKBACK', 'kickback', 1, 'Relight Left Canyon Kickback'),
  highPassAward('award-57-snowbank-steam-blast', 56, 'SNOWBANK SUPERHEAT', 'steam', 1.0, '+1.00 Boiler Steam superheat'),
  highPassAward('award-58-slide-ball-save', 57, 'AVALANCHE SAFE GUARD', 'ball-save', 8, '+8s Emergency Ball Save grace'),
  highPassAward('award-59-storm-bypass-mult', 58, 'STORM BYPASS +1×', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  highPassAward('award-60-avalanche-plow-medal', 59, 'AVALANCHE PLOW MEDAL', 'points', 94_000, '+94,000 × Steam rescue crest'),
  highPassAward('award-61-midnight-tender-gold', 60, 'MIDNIGHT TENDER GOLD', 'points', 55_000, '+55,000 × Steam postal tender'),
  highPassAward('award-62-starlight-spinner-boost', 61, 'STARLIGHT TURBINE', 'spinner-boost', 30, '30s Dual Spinner 2× Boost'),
  highPassAward('award-63-moonlit-lock-qualify', 62, 'MOONLIT COACH LOCK', 'qualify-lock', 1, 'Qualifies Roundhouse Car Lock'),
  highPassAward('award-64-midnight-bonus-mult', 63, 'MIDNIGHT CREST +1×', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  highPassAward('award-65-midnight-steam-surge', 64, 'MIDNIGHT BOILER SURGE', 'steam', 1.25, '+1.25 Boiler Steam pressure'),
  highPassAward('award-66-royal-mail-seal', 65, 'ROYAL MAIL GOLD SEAL', 'points', 105_000, '+105,000 × Steam midnight crown'),
  highPassAward('award-67-continental-gate-gold', 66, 'CONTINENTAL GATE GOLD', 'points', 65_000, '+65,000 × Steam divide entry'),
  highPassAward('award-68-grand-trestle-mult', 67, 'GRAND TRESTLE +1×', 'bonus-mult', 1, '+1× End-of-Ball Bonus Multiplier'),
  highPassAward('award-69-grand-viaduct-save', 68, 'CONTINENTAL BALL SAVE', 'ball-save', 10, '+10s Continental Ball Save'),
  highPassAward('award-70-sovereign-helix-steam', 69, 'SOVEREIGN HELIX STEAM', 'steam', 1.5, '+1.50 Boiler Steam max surge'),
  highPassAward('award-71-apex-coal-bridge', 70, 'APEX BRIDGE RESERVE', 'bridge-charge', 2.0, '+2.00 Steam full Brass Bridge charge'),
  highPassAward('award-72-trans-alpine-sovereign', 71, 'TRANS-ALPINE SOVEREIGN', 'points', 200_000, '+200,000 × Steam 72-Station Grand Crown'),
]);
