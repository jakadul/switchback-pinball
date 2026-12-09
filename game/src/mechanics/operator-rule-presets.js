// Operator Rule Presets: authentic arcade service-menu presets (`standard`, `tournament`,
// `express`) governing balls per match, launch & multiball Ball Save grace timers, plumb-bob
// tilt strictness, boiler steam vent speed, and kickback starting state. Defaults to `standard`,
// matching SWITCHBACK's factory calibration byte-for-byte.
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const OPERATOR_PRESETS = Object.freeze({
  standard: Object.freeze({
    id: 'standard',
    label: 'STANDARD ARCADE',
    shortLabel: 'STANDARD',
    badge: 'FACTORY',
    ballsPerMatch: 3,
    launchBallSaveSec: BALL_SAVE_TUNING.launchGraceSec, // 12s
    multiballBallSaveSec: BALL_SAVE_TUNING.multiballGraceSec, // 15s
    tiltWarningsAllowed: 2,
    steamBleedScale: 1.0,
    bridgeSteamCost: 2,
    startKickbackLit: true,
    fixedSeedMode: false,
    rubberProfile: 'factory-silicone',
    description: 'Factory 3-ball SWITCHBACK rules: 12 s launch save, 2 tilt warnings, 2-bar Brass Bridge.',
  }),
  tournament: Object.freeze({
    id: 'tournament',
    label: 'IFPA TOURNAMENT',
    shortLabel: 'TOURNAMENT',
    badge: 'COMPETITIVE',
    ballsPerMatch: 3,
    launchBallSaveSec: 5.0,
    multiballBallSaveSec: 8.0,
    tiltWarningsAllowed: 1,
    steamBleedScale: 1.25,
    bridgeSteamCost: 2,
    startKickbackLit: false,
    fixedSeedMode: true,
    rubberProfile: 'tournament-firm',
    description: 'Strict competition setup: 5 s save, 1 tilt warning, faster steam bleed, firm rubbers.',
  }),
  express: Object.freeze({
    id: 'express',
    label: 'ALPINE EXPRESS (5-BALL)',
    shortLabel: 'EXPRESS',
    badge: 'CASUAL',
    ballsPerMatch: 5,
    launchBallSaveSec: 16.0,
    multiballBallSaveSec: 20.0,
    tiltWarningsAllowed: 3,
    steamBleedScale: 0.75,
    bridgeSteamCost: 2,
    startKickbackLit: true,
    fixedSeedMode: false,
    rubberProfile: 'classic-natural',
    description: 'Generous 5-ball alpine cruise: 16 s save, slower steam decay, grippy classic rubbers.',
  }),
});

export const OPERATOR_PRESET_IDS = Object.freeze(Object.keys(OPERATOR_PRESETS));

/** Compare any preset against the factory Standard Arcade baseline for operator audit display. */
export function describePresetDelta(presetId) {
  const base = OPERATOR_PRESETS.standard;
  const target = OPERATOR_PRESETS[presetId] ?? base;
  const diffs = [];
  if (target.ballsPerMatch !== base.ballsPerMatch) {
    diffs.push(`Balls/match: ${base.ballsPerMatch} → ${target.ballsPerMatch}`);
  }
  if (target.launchBallSaveSec !== base.launchBallSaveSec) {
    diffs.push(`Launch Ball Save: ${base.launchBallSaveSec}s → ${target.launchBallSaveSec}s`);
  }
  if (target.multiballBallSaveSec !== base.multiballBallSaveSec) {
    diffs.push(`Multiball Save: ${base.multiballBallSaveSec}s → ${target.multiballBallSaveSec}s`);
  }
  if (target.tiltWarningsAllowed !== base.tiltWarningsAllowed) {
    diffs.push(`Tilt warnings: ${base.tiltWarningsAllowed} → ${target.tiltWarningsAllowed}`);
  }
  if (target.steamBleedScale !== base.steamBleedScale) {
    diffs.push(`Steam bleed rate: ${target.steamBleedScale}×`);
  }
  if (target.startKickbackLit !== base.startKickbackLit) {
    diffs.push(`Start Kickback: ${target.startKickbackLit ? 'LIT' : 'DARK'}`);
  }
  return diffs.length ? diffs : ['Factory Standard Arcade calibration (zero overrides)'];
}

/**
 * Create the live Operator Rule Preset controller wired into `match-state-machine.js`.
 */
export function createOperatorPresetController(initialId = 'standard') {
  let activeId = OPERATOR_PRESETS[initialId] ? initialId : 'standard';
  let changesCount = 0;

  function setPreset(id) {
    if (!OPERATOR_PRESETS[id]) return null;
    activeId = id;
    changesCount += 1;
    return OPERATOR_PRESETS[activeId];
  }

  function cyclePreset(delta = 1) {
    const idx = OPERATOR_PRESET_IDS.indexOf(activeId);
    const nextIdx = (idx + delta + OPERATOR_PRESET_IDS.length) % OPERATOR_PRESET_IDS.length;
    return setPreset(OPERATOR_PRESET_IDS[nextIdx]);
  }

  function current() {
    return OPERATOR_PRESETS[activeId];
  }

  function snapshot() {
    return {
      activeId,
      active: OPERATOR_PRESETS[activeId],
      deltasFromFactory: describePresetDelta(activeId),
      changesCount,
      presets: OPERATOR_PRESET_IDS.map((id) => OPERATOR_PRESETS[id]),
    };
  }

  return {
    setPreset,
    cyclePreset,
    current,
    snapshot,
  };
}
