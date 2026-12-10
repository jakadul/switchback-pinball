// Extended catalog of 40 Grand Mastery Alpine Trophies for SWITCHBACK (trophies #41–#80).
// Covers all 12 Multiball Modes, 4 Wizard Modes (including Iron Pass Snowstorm), 96 Named Combos
// and legendary 4-shot chains, 72 Alpine Timetable legs across 12 mountain lines, 72 Station
// Awards, 24 named playfield shots, 480Hz replay tape recording, and scores up to 25,000,000.

function grandTrophy(id, title, tier, category, metric, goal, points, desc) {
  return Object.freeze({
    id,
    title,
    tier,
    category,
    metric,
    goal,
    points,
    desc,
    source: 'grand-trophy',
  });
}

/** 40 Grand Mastery trophies evaluated live from real match metrics (combining with Core 40 → 80 total). */
export const ALPINE_GRAND_TROPHIES = Object.freeze([
  // 10 Multiball Mastery Trophies (covering all 6 new Sprint 4 multiball modes & full collection)
  grandTrophy('twin-boiler-ignition', 'TWIN-BOILER ENGINEER', 'Silver', 'Multiball', 'twinBoilerStarts', 1, 40_000, 'Climb Timber Trestle 7 times to launch Timber Trestle Twin-Boiler 2-Ball.'),
  grandTrophy('viaduct-archway-express', 'VIADUCT ARCHWAY PILOT', 'Silver', 'Multiball', 'viaductArchwayStarts', 1, 45_000, 'Climb Stone Viaduct 7 times to trigger Stone Viaduct Archway 3-Ball.'),
  grandTrophy('spiral-overdrive-ace', 'SPIRAL OVERDRIVE ACE', 'Gold', 'Multiball', 'spiralOverdriveStarts', 1, 60_000, 'Conquer 3 Summit Spiral climbs to ignite Summit Spiral Overdrive 3-Ball.'),
  grandTrophy('alpine-stampede-breaker', 'ALPINE WALL STAMPEDE', 'Gold', 'Multiball', 'alpineStampedeStarts', 1, 60_000, 'Sweep A-L-P-I-N-E twice to unleash Alpine Standup Stampede 3-Ball.'),
  grandTrophy('gorge-whirlwind-captain', 'WHIRLWIND SPINNER 4-BALL', 'Gold', 'Multiball', 'spinnerWhirlwindStarts', 1, 70_000, 'Rack 55 combined spinner clicks to trigger Gorge Spinner Whirlwind 4-Ball.'),
  grandTrophy('night-mail-dispatch-4ball', 'NIGHT MAIL EXPRESS 4-BALL', 'Gold', 'Multiball', 'nightMailStarts', 1, 75_000, 'Complete 10 Alpine Timetable legs to launch Night Mail Express 4-Ball.'),
  grandTrophy('five-multiball-blitz', 'FIVE-TRAIN DISPATCHER', 'Silver', 'Multiball', 'multiballs', 5, 55_000, 'Launch 5 total Multiball runs within a single match.'),
  grandTrophy('six-multiball-conductor', 'HALF-FLEET CONDUCTOR', 'Gold', 'Multiball', 'distinctMultiballs', 6, 90_000, 'Experience 6 distinct Multiball Modes out of 12 in one match.'),
  grandTrophy('nine-multiball-director', 'NINE-FLEET DIRECTOR', 'Platinum', 'Multiball', 'distinctMultiballs', 9, 130_000, 'Launch 9 distinct Multiball Modes in a single heroic run.'),
  grandTrophy('all-twelve-multiballs', 'TWELVE-FLEET SOVEREIGN', 'Platinum', 'Multiball', 'distinctMultiballs', 12, 200_000, 'Master all 12 playable SWITCHBACK Multiball Modes.'),

  // 3 Expanded Wizard Mode Trophies (including 4th Wizard: Iron Pass Snowstorm)
  grandTrophy('iron-pass-snowstorm-hero', 'IRON PASS STORM HERO', 'Gold', 'Wizards', 'ironPassWizardRuns', 1, 85_000, 'Qualify and enter the 4-ball Iron Pass Snowstorm Wizard Mode.'),
  grandTrophy('twin-wizard-conqueror', 'DUAL WIZARD CONQUEROR', 'Gold', 'Wizards', 'distinctWizardsPlayed', 2, 110_000, 'Reach 2 distinct Wizard Modes in a single match.'),
  grandTrophy('quad-wizard-sovereign', 'FOUR-WIZARD SOVEREIGN', 'Platinum', 'Wizards', 'distinctWizardsPlayed', 4, 220_000, 'Enter all 4 distinct Wizard Modes (Glacier, Avalanche, Iron Pass, Grand Finale).'),

  // 8 Named Combo & 4-Shot Grand Chain Trophies (96-combo catalog)
  grandTrophy('four-shot-legend-first', 'GRAND QUARTET INITIATE', 'Silver', 'Combos', 'fourShotCombos', 1, 50_000, 'Link your first legendary 4-shot Grand Switchback combo chain.'),
  grandTrophy('four-shot-legend-trio', 'GRAND QUARTET VIRTUOSO', 'Gold', 'Combos', 'fourShotCombos', 3, 85_000, 'Land 3 legendary 4-shot Grand Switchback chains in one match.'),
  grandTrophy('four-shot-grandmaster', 'QUARTET GRANDMASTER', 'Platinum', 'Combos', 'fourShotCombos', 8, 140_000, 'Execute 8 legendary 4-shot chains at 480Hz precision.'),
  grandTrophy('combo-catalog-24', 'QUARTER-ATLAS COMBOS', 'Silver', 'Combos', 'namedCombosDiscovered', 24, 55_000, 'Discover 24 of the 96 named Alpine Railway Combos.'),
  grandTrophy('combo-catalog-48', 'HALF-ATLAS COMBOS', 'Gold', 'Combos', 'namedCombosDiscovered', 48, 95_000, 'Discover 48 distinct named Alpine Railway Combos.'),
  grandTrophy('combo-catalog-72', 'MASTER COMBO ATLAS', 'Platinum', 'Combos', 'namedCombosDiscovered', 72, 160_000, 'Discover 72 of the 96 named Alpine Railway Combos.'),
  grandTrophy('eight-shot-cascade', 'EIGHT-CAR CASCADE', 'Gold', 'Combos', 'bestCombo', 8, 70_000, 'Sustain an unbroken 8-shot live combo streak.'),
  grandTrophy('triple-combo-octad', 'TRIPLE-CHAIN OCTAD', 'Gold', 'Combos', 'threeShotCombos', 8, 80_000, 'Land 8 distinct 3-shot named Alpine combos in one match.'),

  // 8 Alpine Timetable & Station Award Trophies (12 lines / 72 legs / 72 awards)
  grandTrophy('three-lines-cleared', 'THREE-LINE DISPATCHER', 'Silver', 'Timetables', 'completedTimetableLines', 3, 50_000, 'Complete 3 full 6-station Alpine Mountain Railway Lines.'),
  grandTrophy('six-lines-cleared', 'SIX-LINE SUPERINTENDENT', 'Gold', 'Timetables', 'completedTimetableLines', 6, 90_000, 'Complete 6 full Alpine Railway Lines (36 station legs).'),
  grandTrophy('nine-lines-cleared', 'NINE-LINE HIGH MARSHAL', 'Gold', 'Timetables', 'completedTimetableLines', 9, 135_000, 'Complete 9 of 12 Alpine Railway Lines (54 station legs).'),
  grandTrophy('all-twelve-lines-cleared', 'TWELVE-LINE EMPEROR', 'Platinum', 'Timetables', 'completedTimetableLines', 12, 225_000, 'Complete all 12 Mountain Railway Lines across the Alpine massif.'),
  grandTrophy('fifty-four-stations', 'HIGH-PASS VOYAGER 54', 'Gold', 'Timetables', 'timetableLegsCompleted', 54, 120_000, 'Clear 54 of the 72 playable Alpine Timetable station legs.'),
  grandTrophy('seventy-two-station-emperor', '72-STATION SOVEREIGN', 'Platinum', 'Timetables', 'timetableLegsCompleted', 72, 250_000, 'Conquer all 72 Alpine Route Legs and claim all 72 Station Awards.'),
  grandTrophy('station-award-collector', 'AWARD MANIFEST 24', 'Silver', 'Timetables', 'stationAwardsClaimed', 24, 55_000, 'Claim 24 distinct mechanical Station Awards in live play.'),
  grandTrophy('summit-altitude-4000m', '4,000 m GLACIER CREST', 'Gold', 'Timetables', 'peakElevationM', 4000, 95_000, 'Climb past 4,000 m altitude on the Alpine Timetable manifest.'),

  // 7 Playfield Hardware & 24-Shot Precision Trophies
  grandTrophy('ten-ramp-climber', 'IRON BRIDGE CLIMBER', 'Bronze', 'Hardware', 'rampsTotal', 10, 30_000, 'Complete 10 total elevated 3D ramp climbs in a single match.'),
  grandTrophy('twenty-five-ramp-express', 'ELEVATED RAIL EXPRESS', 'Gold', 'Hardware', 'rampsTotal', 25, 75_000, 'Complete 25 total elevated ramp climbs across all 3 ramps.'),
  grandTrophy('ten-spiral-ascents', 'TEN-HELIX ASCENSION', 'Platinum', 'Hardware', 'summitSpirals', 10, 110_000, 'Ascend the 3rd Summit Spiral Wireform Ramp 10 times in one match.'),
  grandTrophy('coal-bunker-master', 'MASTER STOKER', 'Silver', 'Hardware', 'coalBunkers', 6, 45_000, 'Sink 6 shots into the upper-right Coal Bunker kickout saucer.'),
  grandTrophy('triple-alpine-sweep', 'A-L-P-I-N-E FORTRESS', 'Gold', 'Hardware', 'alpineSweeps', 3, 65_000, 'Complete 3 full 6-target A-L-P-I-N-E standup bank sweeps.'),
  grandTrophy('signal-dome-barrage', 'SIGNAL DOME BARRAGE', 'Silver', 'Hardware', 'signalDomeHits', 20, 40_000, 'Trigger 20 high-voltage hits on the Upper Signal West & East bumpers.'),
  grandTrophy('gorge-spinner-50', 'GORGE CANYON TURBINE', 'Silver', 'Hardware', 'gorgeSpinnerSpins', 50, 45_000, 'Spin 50 clicks through the right Gorge Canyon Spinner.'),

  // 2 480Hz Replay Tape & Control Trophies
  grandTrophy('replay-tape-recorder', '480 Hz TAPE ARCHIVIST', 'Bronze', 'Control', 'replayEventsRecorded', 25, 25_000, 'Record 25 deterministic 480Hz control inputs onto a live replay tape.'),
  grandTrophy('replay-tape-virtuoso', '480 Hz TAPE VIRTUOSO', 'Silver', 'Control', 'replayEventsRecorded', 100, 45_000, 'Record 100 deterministic 480Hz control inputs in a single match.'),

  // 2 Pinnacle Score Milestones (15M & 25M Rank 36)
  grandTrophy('fifteen-million-director', 'VANGUARD 15 MILLION', 'Platinum', 'Score', 'score', 15_000_000, 175_000, 'Break 15,000,000 points to overtake the Snowplow Vanguard General.'),
  grandTrophy('twenty-five-million-sovereign', 'SOVEREIGN 25 MILLION', 'Platinum', 'Score', 'score', 25_000_000, 300_000, 'Surpass 25,000,000 points to claim Rank 36: Supreme Trans-Alpine Sovereign.'),
]);
