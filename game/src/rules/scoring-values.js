// Single source of truth for every point value, multiplier cap, bonus weight and steam reward on
// the SWITCHBACK table. Both the rules engine and the HUD read from here so displayed point values
// always match what is actually awarded.

export const SCORE_VALUES = Object.freeze({
  // Primary shots (multiplied by current Steam Pressure 1x..6x)
  litShotBase: 25_000,
  unlitRamp: 6_000,
  unlitOrbit: 4_500,
  roundhouseScoop: 7_500,
  roundhouseLock: 35_000,

  // Switchback chains & skill shots
  switchbackStepBonus: 12_500,
  comboBase: 10_000,
  comboIncrement: 7_500,
  skillShot: 30_000,
  superSkillShot: 60_000,

  // Targets, domes, slingshots & spinner
  bumperHit: 1_200,
  bumperLitBonus: 2_400,
  slingshotHit: 600,
  rubberPostHit: 250,
  dropTargetHit: 3_500,
  steamBankComplete: 22_000,
  railBankComplete: 18_000,
  standupTargetHit: 3_000,
  alpineBankComplete: 28_000,
  summitSpiralRamp: 14_000,
  coalBunkerSaucer: 12_000,
  topLaneRollover: 2_500,
  topLaneComplete: 15_000,
  spinnerClickBase: 750,
  spinnerClickBoosted: 1_500,
  fullOrbitLoop: 16_000,

  // Flipper control & saves
  liveCatch: 5_000,
  dropCatch: 3_500,
  postPass: 4_500,
  bridgeSave: 10_000,
  kickbackSave: 4_000,
  kickbackRelight: 8_000,

  // Modes & jackpots
  jackpotBase: 75_000,
  doubleJackpotMultiplier: 2,
  superJackpotBase: 200_000,
  routeStepHit: 18_000,
  routeCompleteBase: 90_000,
  routeTimeBonusPerSec: 1_500,
  wizardShotBase: 50_000,
  wizardGrandPayout: 350_000,
  challengeReward: 25_000,
  trophyReward: 30_000,
  namedComboBase: 18_000,
  stationAwardBase: 20_000,
});

export const MULTIPLIER_LIMITS = Object.freeze({
  steamMin: 1,
  steamMax: 6,
  bonusMin: 1,
  bonusMax: 10,
  comboCap: 12,
});

export const STEAM_DELTAS = Object.freeze({
  litShot: 1.0,
  switchbackChain: 0.35,
  rampUnlit: 0.3,
  orbitLoop: 0.45,
  dropBankComplete: 0.85,
  dropTarget: 0.12,
  bumperHit: 0.05,
  spinnerTenClicks: 0.15,
  skillShot: 1.0,
  bridgeBurnCost: 2.0,
});

export const BONUS_WEIGHTS = Object.freeze({
  rampPerSteam: 4_000,
  routeCompleted: 25_000,
  dropBankCompleted: 12_000,
  spinnerSpin: 250,
  skillShot: 15_000,
  switchbackMaxChain: 8_000,
});

/** Apply current steam multiplier to a base point award, rounded to clean tens. */
export function scaleBySteam(basePoints, steamMultiplier = 1) {
  const mult = Math.max(MULTIPLIER_LIMITS.steamMin, Math.min(MULTIPLIER_LIMITS.steamMax, Math.floor(steamMultiplier)));
  return Math.round((basePoints * mult) / 10) * 10;
}

/** Compute escalating combo award for a given chain length (1-based). */
export function comboScoreFor(chainLength, steamMultiplier = 1) {
  const capped = Math.min(Math.max(1, chainLength), MULTIPLIER_LIMITS.comboCap);
  const raw = SCORE_VALUES.comboBase + (capped - 1) * SCORE_VALUES.comboIncrement;
  return scaleBySteam(raw, steamMultiplier);
}

/** Human-readable HUD summary of key scoring rules, derived strictly from SCORE_VALUES. */
export function describeScoringRules() {
  return Object.freeze({
    litShot: `${SCORE_VALUES.litShotBase.toLocaleString()} × Steam (1x–${MULTIPLIER_LIMITS.steamMax}x)`,
    jackpot: `${SCORE_VALUES.jackpotBase.toLocaleString()} × Steam (2× on Cross-Ramp)`,
    bridgeSaveCost: `${STEAM_DELTAS.bridgeBurnCost} Steam bars → 8s Brass Bridge`,
    bonusCap: `Up to ${MULTIPLIER_LIMITS.bonusMax}× S-U-M-M-I-T Multiplier`,
  });
}
