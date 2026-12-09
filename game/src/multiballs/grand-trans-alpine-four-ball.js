// Multiball Mode 6 — GRAND TRANS-ALPINE 4-BALL WIZARD MULTIBALL: the pinnacle 4-ball symphony
// paired with the Grand Trans-Alpine Wizard Finale (or unlocked by conquering 3 distinct earlier
// multiballs). Every major shot feeds the Trans-Alpine Vault, all 3 elevated ramps pay Grand
// Jackpots, and both kickout saucers (Roundhouse + Coal Bunker) cash the Sovereign Finale Vault.
import { scaleBySteam } from '../rules/scoring-values.js';
import { BALL_SAVE_TUNING } from '../rules/ball-save-and-tilt.js';

export const GRAND_TRANS_ALPINE_MB_CONFIG = Object.freeze({
  id: 'grand-trans-alpine-4ball',
  index: 5,
  name: 'GRAND TRANS-ALPINE 4-BALL WIZARD',
  shortName: 'TRANS-ALPINE 4-BALL',
  targetBallCount: 4,
  distinctMultiballsNeeded: 3,
  ballSaveSec: BALL_SAVE_TUNING.multiballGraceSec + 8, // 23s grand wizard grace
  staggerSec: 0.45,
  baseVault: 400_000,
  shotFeedBase: 75_000,
  rampGrandJackpotBase: 140_000,
  allMajorShots: Object.freeze(['tunnel', 'trestle', 'roundhouse', 'viaduct', 'gorge', 'summitSpiral', 'coal-bunker']),
  elevatedRamps: Object.freeze(['trestle', 'viaduct', 'summitSpiral']),
  description: 'Play 3 distinct Multiball Modes (or launch Grand Trans-Alpine Finale) for 4-Ball Wizard chaos.',
});

export function createGrandTransAlpineFourBall() {
  const distinctModesPlayed = new Set();

  const state = {
    active: false,
    qualified: false,
    starts: 0,
    completions: 0,
    elapsed: 0,
    vault: GRAND_TRANS_ALPINE_MB_CONFIG.baseVault,
    shotsScored: 0,
    vaultCashouts: 0,
    vaultLit: false,
    roundScore: 0,
    bestRoundScore: 0,
  };

  /** Track distinct non-wizard multiball modes played toward Grand Trans-Alpine 4-Ball qualification. */
  function recordMultiballPlayed(modeId) {
    if (!modeId || modeId === GRAND_TRANS_ALPINE_MB_CONFIG.id) return false;
    distinctModesPlayed.add(modeId);
    if (distinctModesPlayed.size >= GRAND_TRANS_ALPINE_MB_CONFIG.distinctMultiballsNeeded && !state.qualified) {
      state.qualified = true;
      return true;
    }
    return false;
  }

  function start(currentActiveBalls = 1) {
    if (state.active) return { started: false, ballsToSpawn: 0 };
    state.active = true;
    state.qualified = false;
    state.starts += 1;
    state.elapsed = 0;
    state.vault = GRAND_TRANS_ALPINE_MB_CONFIG.baseVault;
    state.shotsScored = 0;
    state.vaultCashouts = 0;
    state.vaultLit = false;
    state.roundScore = 0;
    return {
      started: true,
      modeId: GRAND_TRANS_ALPINE_MB_CONFIG.id,
      name: GRAND_TRANS_ALPINE_MB_CONFIG.name,
      targetBallCount: GRAND_TRANS_ALPINE_MB_CONFIG.targetBallCount,
      ballsToSpawn: Math.max(0, GRAND_TRANS_ALPINE_MB_CONFIG.targetBallCount - currentActiveBalls),
      ballSaveSec: GRAND_TRANS_ALPINE_MB_CONFIG.ballSaveSec,
      staggerSec: GRAND_TRANS_ALPINE_MB_CONFIG.staggerSec,
    };
  }

  function onShot(shotId, steamMultiplier = 1) {
    if (!state.active) return null;
    if ((shotId === 'roundhouse' || shotId === 'coal-bunker') && state.vaultLit) {
      const points = scaleBySteam(state.vault, steamMultiplier);
      state.vaultLit = false;
      state.vaultCashouts += 1;
      state.roundScore += points;
      state.vault = GRAND_TRANS_ALPINE_MB_CONFIG.baseVault + state.vaultCashouts * 100_000;
      return {
        kind: 'trans-alpine-vault-cashout',
        modeId: GRAND_TRANS_ALPINE_MB_CONFIG.id,
        title: 'GRAND TRANS-ALPINE VAULT!',
        points,
        steamGain: 1.5,
      };
    }

    if (!GRAND_TRANS_ALPINE_MB_CONFIG.allMajorShots.includes(shotId)) return null;
    const isRamp = GRAND_TRANS_ALPINE_MB_CONFIG.elevatedRamps.includes(shotId);
    const base = isRamp ? GRAND_TRANS_ALPINE_MB_CONFIG.rampGrandJackpotBase : GRAND_TRANS_ALPINE_MB_CONFIG.shotFeedBase;
    const points = scaleBySteam(base, steamMultiplier);
    state.shotsScored += 1;
    state.vault += Math.round(points * 0.45);
    state.roundScore += points;
    if (state.shotsScored % 4 === 0) state.vaultLit = true;

    return {
      kind: isRamp ? 'trans-alpine-grand-jackpot' : 'trans-alpine-vault-feed',
      modeId: GRAND_TRANS_ALPINE_MB_CONFIG.id,
      title: isRamp ? 'TRANS-ALPINE RAMP JACKPOT!' : 'VAULT FEED BONUS!',
      points,
      steamGain: 0.4,
      vault: state.vault,
      vaultLit: state.vaultLit,
    };
  }

  function addScore(points) {
    if (state.active) state.roundScore += points;
  }

  function end() {
    if (!state.active) return null;
    state.active = false;
    state.completions += 1;
    if (state.roundScore > state.bestRoundScore) state.bestRoundScore = state.roundScore;
    return {
      modeId: GRAND_TRANS_ALPINE_MB_CONFIG.id,
      name: GRAND_TRANS_ALPINE_MB_CONFIG.name,
      roundScore: state.roundScore,
      vaultCashouts: state.vaultCashouts,
      elapsed: state.elapsed,
    };
  }

  function update(dt) {
    if (state.active) state.elapsed += dt;
  }

  function resetAll() {
    distinctModesPlayed.clear();
    state.active = false;
    state.qualified = false;
    state.starts = 0;
    state.completions = 0;
    state.elapsed = 0;
    state.vault = GRAND_TRANS_ALPINE_MB_CONFIG.baseVault;
    state.shotsScored = 0;
    state.vaultCashouts = 0;
    state.vaultLit = false;
    state.roundScore = 0;
    state.bestRoundScore = 0;
  }

  function snapshot() {
    return {
      id: GRAND_TRANS_ALPINE_MB_CONFIG.id,
      name: GRAND_TRANS_ALPINE_MB_CONFIG.name,
      shortName: GRAND_TRANS_ALPINE_MB_CONFIG.shortName,
      targetBallCount: GRAND_TRANS_ALPINE_MB_CONFIG.targetBallCount,
      active: state.active,
      qualified: state.qualified,
      qualifyProgress: distinctModesPlayed.size,
      qualifyGoal: GRAND_TRANS_ALPINE_MB_CONFIG.distinctMultiballsNeeded,
      vault: state.vault,
      vaultLit: state.vaultLit,
      vaultCashouts: state.vaultCashouts,
      starts: state.starts,
      completions: state.completions,
      elapsed: Number(state.elapsed.toFixed(2)),
      roundScore: state.roundScore,
      bestRoundScore: state.bestRoundScore,
    };
  }

  return {
    config: GRAND_TRANS_ALPINE_MB_CONFIG,
    recordMultiballPlayed,
    start,
    onShot,
    addScore,
    end,
    update,
    resetAll,
    snapshot,
  };
}
