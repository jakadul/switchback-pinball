// Complete catalog of 80 Playable Alpine Trophies & Achievements for SWITCHBACK:
// combines the 16 original Table Challenges, 24 Core Mastery Trophies, and 40 Grand Mastery
// Trophies spanning all 24 named shots, 72 timetable legs (12 lines), 72 station awards,
// 12 multiballs, 4 wizards, 96 named combos, 480Hz replay tapes, and 25M score milestones.
import { TABLE_CHALLENGES } from '../modes/sixteen-table-challenges.js';
import { ALPINE_GRAND_TROPHIES } from './alpine-trophies-master-catalog.js';

function masterTrophy(id, title, tier, category, metric, goal, points, desc) {
  return Object.freeze({
    id,
    title,
    tier,
    category,
    metric,
    goal,
    points,
    desc,
    source: 'master-trophy',
  });
}

export const ALPINE_MASTER_TROPHIES = Object.freeze([
  masterTrophy('summit-spiral-maiden', 'SUMMIT SPIRAL ACE', 'Bronze', 'Hardware', 'summitSpirals', 1, 25_000, 'Complete your first climb around the 3rd elevated Summit Spiral wireform.'),
  masterTrophy('summit-spiral-master', 'HELIX SOVEREIGN', 'Gold', 'Hardware', 'summitSpirals', 5, 50_000, 'Complete 5 Summit Spiral wireform ramp climbs in one match.'),
  masterTrophy('coal-bunker-stoker', 'COAL BUNKER STOKER', 'Bronze', 'Hardware', 'coalBunkers', 2, 25_000, 'Sink 2 shots into the upper-right Coal Bunker Saucer.'),
  masterTrophy('coal-bunker-multiball', 'FIREBOX IGNITION', 'Silver', 'Multiball', 'coalStokerStarts', 1, 35_000, 'Trigger Coal Bunker 2-Ball Stoker Multiball.'),
  masterTrophy('alpine-standup-sweep', 'A-L-P-I-N-E SWEEP', 'Silver', 'Hardware', 'alpineSweeps', 1, 35_000, 'Light all 6 A-L-P-I-N-E wall standup targets on left & right rails.'),
  masterTrophy('gorge-spinner-storm', 'GORGE WHIRLWIND', 'Bronze', 'Hardware', 'gorgeSpinnerSpins', 20, 25_000, 'Rack up 20 clicks on the right Gorge Canyon Spinner.'),
  masterTrophy('dual-spinner-symphony', 'DUAL SPINNER STORM', 'Silver', 'Hardware', 'spinnerSpins', 60, 40_000, 'Score 60 combined clicks across both Tunnel and Gorge spinners.'),
  masterTrophy('upper-signal-bumpers', 'UPPER SIGNAL SURGE', 'Bronze', 'Hardware', 'signalDomeHits', 8, 25_000, 'Fire the 2 Upper Signal Bumpers 8 times in one match.'),
  masterTrophy('five-dome-frenzy', 'OVERPRESSURE FRENZY', 'Gold', 'Multiball', 'overpressureStarts', 1, 55_000, 'Reach 6× Steam + 15 Dome hits to start Overpressure 3-Ball Frenzy.'),
  masterTrophy('switchyard-four-ball', 'SWITCHYARD 4-BALL', 'Gold', 'Multiball', 'switchyardStarts', 1, 60_000, 'Clear S-T-E-A-M, R-A-I-L & A-L-P-I-N-E for 4-Ball Switchyard Crossing.'),
  masterTrophy('avalanche-four-ball', 'AVALANCHE RESCUER', 'Gold', 'Multiball', 'avalancheStarts', 1, 65_000, 'Trigger 4-Ball Avalanche Rescue Multiball.'),
  masterTrophy('multiball-collector', 'MULTIBALL ENGINEER', 'Platinum', 'Multiball', 'distinctMultiballs', 3, 85_000, 'Play 3 distinct Multiball Modes in a single match.'),
  masterTrophy('named-combo-scout', 'SWITCHBACK SCOUT', 'Bronze', 'Combos', 'namedCombosDiscovered', 3, 25_000, 'Discover 3 distinct named Alpine Railway Combos.'),
  masterTrophy('named-combo-conductor', 'COMBO VIRTUOSO', 'Silver', 'Combos', 'namedCombosDiscovered', 10, 45_000, 'Discover 10 distinct named Alpine Railway Combos in one match.'),
  masterTrophy('three-shot-master', 'TRIPLE LINE MASTER', 'Gold', 'Combos', 'threeShotCombos', 3, 55_000, 'Execute 3 distinct 3-shot named Alpine Combos.'),
  masterTrophy('timetable-voyager', 'TIMETABLE VOYAGER', 'Bronze', 'Timetables', 'timetableLegsCompleted', 6, 30_000, 'Complete 6 Alpine Timetable station legs (1 full mountain line).'),
  masterTrophy('timetable-mountaineer', 'HIGH PASS DISPATCHER', 'Silver', 'Timetables', 'timetableLegsCompleted', 18, 50_000, 'Complete 18 Alpine Timetable station legs (3 full mountain lines).'),
  masterTrophy('timetable-sovereign', '36-STATION SOVEREIGN', 'Platinum', 'Timetables', 'timetableLegsCompleted', 36, 120_000, 'Conquer 36 Alpine Route Legs (6 complete mountain lines) and their Station Awards.'),
  masterTrophy('bonus-ladder-8x', 'BONUS HOLD 8×', 'Silver', 'Bonus', 'peakBonusMultiplier', 8, 40_000, 'Climb the end-of-ball bonus multiplier ladder to 8×.'),
  masterTrophy('bonus-ladder-10x', 'TEN-FOLD SOVEREIGN', 'Gold', 'Bonus', 'peakBonusMultiplier', 10, 65_000, 'Max out the end-of-ball bonus multiplier ladder at 10×.'),
  masterTrophy('glacier-wizard-clear', 'GLACIER MIDNIGHT ACE', 'Gold', 'Wizards', 'glacierWizardRuns', 1, 70_000, 'Reach Glacier Midnight Express Mini-Wizard Mode.'),
  masterTrophy('avalanche-wizard-clear', 'AVALANCHE COMMANDER', 'Gold', 'Wizards', 'avalancheWizardRuns', 1, 75_000, 'Reach Avalanche Rescue Run Mini-Wizard Mode.'),
  masterTrophy('grand-finale-wizard', 'TRANS-ALPINE LEGEND', 'Platinum', 'Wizards', 'grandFinaleRuns', 1, 100_000, 'Reach Grand Trans-Alpine Finale 4-Ball Wizard Mode.'),
  masterTrophy('ten-million-marshal', 'GRAND MARSHAL 10M', 'Platinum', 'Score', 'score', 10_000_000, 150_000, 'Cross 10,000,000 points to earn Grand Trans-Alpine Marshal rank.'),
]);

const BASE_CHALLENGE_TROPHIES = TABLE_CHALLENGES.map((c) =>
  Object.freeze({
    id: c.id,
    title: c.title,
    tier: c.tier,
    category: 'Core Table',
    metric: c.metric,
    goal: c.goal,
    points: 25_000,
    desc: c.desc,
    source: 'table-challenge',
  }),
);

/** All 64 non-challenge trophies evaluated directly by the Trophy Progress Evaluator. */
export const EVALUABLE_ALPINE_TROPHIES = Object.freeze([
  ...ALPINE_MASTER_TROPHIES,
  ...ALPINE_GRAND_TROPHIES,
]);

/** Complete unified list of all 80 Playable Alpine Trophies & Achievements. */
export const ALL_ALPINE_TROPHIES = Object.freeze([
  ...BASE_CHALLENGE_TROPHIES,
  ...ALPINE_MASTER_TROPHIES,
  ...ALPINE_GRAND_TROPHIES,
]);
