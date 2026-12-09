// Left outlane Kickback relight logic. The left kickback starts armed at the start of each match.
// Once fired to rescue a ball from the left canyon outlane, it can be relit either by completing
// the S-T-E-A-M drop target bank or by making 2 Tunnel Orbit shots on the left lane.
import { SCORE_VALUES, scaleBySteam } from './scoring-values.js';

export const KICKBACK_TUNING = Object.freeze({
  orbitsToRelight: 2,
  relightFlashSec: 1.1,
});

/**
 * Coordinates kickback state with the physics drain family.
 */
export function createKickbackRelight(drainFamily) {
  const state = {
    armed: true,
    orbitsProgress: 0,
    savesTotal: 0,
    relightsTotal: 0,
    relightFlash: 0,
  };

  drainFamily.armKickback(true);

  function arm(reason, steamMultiplier = 1) {
    if (state.armed) return { relit: false, points: 0, reason };
    state.armed = true;
    state.orbitsProgress = 0;
    state.relightsTotal += 1;
    state.relightFlash = KICKBACK_TUNING.relightFlashSec;
    drainFamily.armKickback(true);
    return {
      relit: true,
      reason,
      points: scaleBySteam(SCORE_VALUES.kickbackRelight, steamMultiplier),
    };
  }

  /** Called when the physics drain family fires the left outlane kickback. */
  function onKickbackFired(steamMultiplier = 1) {
    state.armed = false;
    state.orbitsProgress = 0;
    state.savesTotal += 1;
    return {
      points: scaleBySteam(SCORE_VALUES.kickbackSave, steamMultiplier),
      savesTotal: state.savesTotal,
    };
  }

  /** Called when the ball clears the left Tunnel Orbit sensor. */
  function onLeftOrbit(steamMultiplier = 1) {
    if (state.armed) return { relit: false, progress: KICKBACK_TUNING.orbitsToRelight, points: 0 };
    state.orbitsProgress += 1;
    if (state.orbitsProgress >= KICKBACK_TUNING.orbitsToRelight) {
      return { ...arm('tunnel-orbit', steamMultiplier), progress: KICKBACK_TUNING.orbitsToRelight };
    }
    return { relit: false, progress: state.orbitsProgress, points: 0 };
  }

  /** Completing the S-T-E-A-M 5-drop bank immediately relights the left kickback. */
  function onSteamBankComplete(steamMultiplier = 1) {
    return arm('steam-bank', steamMultiplier);
  }

  function update(dt) {
    state.relightFlash = Math.max(0, state.relightFlash - dt);
    state.armed = drainFamily.kickback.armed;
  }

  function reset({ startArmed = true } = {}) {
    state.armed = startArmed;
    state.orbitsProgress = 0;
    state.relightFlash = 0;
    drainFamily.armKickback(startArmed);
  }

  function resetAll() {
    reset({ startArmed: true });
    state.savesTotal = 0;
    state.relightsTotal = 0;
  }

  function snapshot() {
    return {
      armed: state.armed,
      orbitsProgress: state.orbitsProgress,
      orbitsNeeded: KICKBACK_TUNING.orbitsToRelight,
      savesTotal: state.savesTotal,
      relightsTotal: state.relightsTotal,
      relightFlash: state.relightFlash,
      fireFlash: drainFamily.kickback.flash,
    };
  }

  return {
    arm,
    onKickbackFired,
    onLeftOrbit,
    onSteamBankComplete,
    update,
    reset,
    resetAll,
    snapshot,
  };
}
