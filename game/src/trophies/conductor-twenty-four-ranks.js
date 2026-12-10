// Complete 36-tier Alpine Conductor Rank Ladder from Rank 1 (Apprentice Oiler, 0 pts) up to
// Rank 36 (Supreme Trans-Alpine Sovereign, 25,000,000 pts). Computes exact current rank, next
// rank milestone, progress ratio, railway insignia, and match grade from live score.
import { clamp } from '../core/math-and-constants.js';

function rank(tier, title, shortCode, minScore, grade, insignia) {
  return Object.freeze({ tier, title, shortCode, minScore, grade, insignia });
}

/** All 36 Alpine Conductor Ranks peaking at 25,000,000 points. */
export const CONDUCTOR_RANKS = Object.freeze([
  rank(1, 'APPRENTICE OILER', 'OIL', 0, 'C', 'Bronze Oilcan'),
  rank(2, 'YARD COUPLER', 'CPL', 40_000, 'C', 'Iron Link'),
  rank(3, 'COAL SHOVELER', 'SHV', 90_000, 'C', 'Anthracite Scoop'),
  rank(4, 'SWITCHMAN THIRD CLASS', 'SW3', 160_000, 'C', 'Hand Lantern'),
  rank(5, 'MOUNTAIN FIREMAN', 'FRM', 250_000, 'C', 'Brass Pressure Gauge'),
  rank(6, 'BRAKEMAN SECOND CLASS', 'BR2', 360_000, 'B', 'Brake Wheel'),
  rank(7, 'SWITCHYARD BRAKEMAN', 'SWB', 500_000, 'B', 'Double Semaphore'),
  rank(8, 'TIMBERLINE FLAGMAN', 'FLG', 680_000, 'B', 'Emerald Signal Flag'),
  rank(9, 'GORGE DISPATCHER', 'GRG', 880_000, 'B', 'Telegraph Key'),
  rank(10, 'TUNNEL PILOTEER', 'TNL', 1_120_000, 'B', 'Tunnel Headlamp'),
  rank(11, 'SNOWSHED WATCHMAN', 'SNW', 1_400_000, 'A', 'Drift Plow Crest'),
  rank(12, 'TIMBERLINE ENGINEER', 'TMB', 1_720_000, 'A', 'Silver Throttle'),
  rank(13, 'COAL BUNKER FOREMAN', 'CBM', 2_080_000, 'A', 'Stoker Badge'),
  rank(14, 'VIADUCT MASTER', 'VDT', 2_500_000, 'A', 'Keystone Arch'),
  rank(15, 'SPIRAL HELIX PILOT', 'HLX', 3_000_000, 'A', 'Helix Compass'),
  rank(16, 'ROUNDHOUSE SUPERINTENDENT', 'RHS', 3_550_000, 'S', 'Turntable Gear'),
  rank(17, 'SUMMIT EXPRESS CHIEF', 'SEC', 4_200_000, 'S', 'Gold Whistle'),
  rank(18, 'GLACIER NIGHT CONDUCTOR', 'GNC', 4_900_000, 'S', 'Ice Star Emblem'),
  rank(19, 'GRAND ALPINE CONDUCTOR', 'GAC', 5_650_000, 'S', 'Alpine Laurel'),
  rank(20, 'AVALANCHE RELIEF CAPTAIN', 'ARC', 6_450_000, 'S', 'Rescue Cross'),
  rank(21, 'IRON PASS INSPECTOR', 'IPI', 7_300_000, 'S+', 'Platinum Rail'),
  rank(22, 'TRANS-ALPINE DIRECTOR', 'TAD', 8_200_000, 'S+', 'Crown Locomotive'),
  rank(23, 'SOVEREIGN SUMMIT MASTER', 'SSM', 9_100_000, 'S+', 'Gilded Summit Crest'),
  rank(24, 'GRAND TRANS-ALPINE MARSHAL', 'GTM', 10_000_000, 'S+', 'Trans-Alpine Marshal Star'),
  rank(25, 'GLACIER COGWHEEL ADMIRAL', 'GCA', 11_000_000, 'S+', 'Cogwheel Compass'),
  rank(26, 'CHAMOIS PASS OVERSEER', 'CPO', 12_100_000, 'S+', 'Alpine Horn Crest'),
  rank(27, 'EDELWEISS ARCH CHANCELLOR', 'EAC', 13_250_000, 'S+', 'Edelweiss Keystone'),
  rank(28, 'SNOWPLOW VANGUARD GENERAL', 'SVG', 14_500_000, 'S+', 'Steel Wedge Shield'),
  rank(29, 'MIDNIGHT MAIL COMMANDER', 'MMC', 15_800_000, 'S+', 'Starlight Mail Seal'),
  rank(30, 'IRON PASS HIGH WARDEN', 'IPW', 17_100_000, 'S+', 'Storm Signal Crown'),
  rank(31, 'HELIX SUMMIT GOVERNOR', 'HSG', 18_400_000, 'S+', 'Triple Helix Crest'),
  rank(32, 'TWELVE-LINE IMPERIAL MARSHAL', 'TLM', 19_700_000, 'S+', 'Twelve-Line Laurel'),
  rank(33, 'CONTINENTAL RAILWAY MAGNATE', 'CRM', 21_000_000, 'S+', 'Continental Medallion'),
  rank(34, 'ALPINE CROWN ARCH-ENGINEER', 'ACA', 22_300_000, 'S+', 'Diamond Boiler Star'),
  rank(35, 'ETERNAL SWITCHBACK MONARCH', 'ESM', 23_650_000, 'S+', 'Sovereign Turntable'),
  rank(36, 'SUPREME TRANS-ALPINE SOVEREIGN', 'STS', 25_000_000, 'S+', 'Supreme Alpine Crown'),
]);

/** Resolve live rank, next milestone, and normalized progress ratio for any numeric score. */
export function resolveConductorRank(score = 0) {
  const safeScore = Math.max(0, Math.round(score));
  let currentIndex = 0;
  for (let i = 0; i < CONDUCTOR_RANKS.length; i += 1) {
    if (safeScore >= CONDUCTOR_RANKS[i].minScore) currentIndex = i;
    else break;
  }
  const current = CONDUCTOR_RANKS[currentIndex];
  const next = CONDUCTOR_RANKS[currentIndex + 1] ?? null;
  const span = next ? Math.max(1, next.minScore - current.minScore) : 1;
  const progressRatio = next ? clamp((safeScore - current.minScore) / span, 0, 1) : 1;
  return {
    totalRanks: CONDUCTOR_RANKS.length,
    peakScoreTarget: CONDUCTOR_RANKS[CONDUCTOR_RANKS.length - 1].minScore,
    current,
    next,
    pointsToNext: next ? Math.max(0, next.minScore - safeScore) : 0,
    progressRatio: Number(progressRatio.toFixed(3)),
    isMaxRank: next === null,
  };
}
