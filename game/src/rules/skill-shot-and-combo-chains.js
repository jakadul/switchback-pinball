// Plunger Skill Shot window & Switchback ramp-to-ramp Combo Chain tracker.
// On a manual plunge, rolling through the flashing top lane awards SKILL SHOT (+1 Steam + 30k);
// plunging soft and shooting the lit Timber Trestle or Tunnel Orbit directly within the window
// awards SUPER SKILL SHOT (+1.5 Steam + 60k). Linking lit shots or crossing ramps within 5.5s
// escalates the Switchback Combo counter and produces clean callout events for HUD & audio.
import { SCORE_VALUES, STEAM_DELTAS, comboScoreFor, scaleBySteam } from './scoring-values.js';

export const COMBO_TUNING = Object.freeze({
  windowSec: 5.5, // seconds after a shot to link the next combo leg
  superSkillWindowSec: 4.2, // extra window for plunging straight to a ramp/orbit
  maxRecentCallouts: 6,
});

export function createSkillShotAndCombos() {
  const state = {
    skillWindow: 0,
    superSkillWindow: 0,
    skillShotsThisBall: 0,
    skillShotsTotal: 0,
    comboCount: 0,
    comboTimer: 0,
    lastShotId: null,
    crossRampChain: 0,
    bestCombo: 0,
    totalCombos: 0,
    lastCallout: null,
  };

  function emitCallout(code, title, subtitle, points = 0) {
    state.lastCallout = { code, title, subtitle, points, age: 0 };
    return state.lastCallout;
  }

  /** Called when the plunger launches a ball (manual plunge opens skill shot window). */
  function onLaunch({ auto = false, windowSec = 3.5 } = {}) {
    if (auto) {
      state.skillWindow = 0;
      state.superSkillWindow = 0;
      return;
    }
    state.skillWindow = windowSec;
    state.superSkillWindow = COMBO_TUNING.superSkillWindowSec;
  }

  /** Consume skill-shot window when a top rollover lane is hit first after plunge. */
  function checkTopLaneSkillShot({ isSkillLane, steamMultiplier = 1 }) {
    if (state.skillWindow <= 0) return null;
    state.skillWindow = 0;
    state.superSkillWindow = 0;
    if (!isSkillLane) return null;

    state.skillShotsThisBall += 1;
    state.skillShotsTotal += 1;
    const points = scaleBySteam(SCORE_VALUES.skillShot, steamMultiplier);
    const callout = emitCallout('skill-shot', 'SKILL SHOT!', 'LIT SUMMIT LANE', points);
    return {
      type: 'skill-shot',
      points,
      steamGain: STEAM_DELTAS.skillShot,
      callout,
    };
  }

  /**
   * Register a major shot (`tunnel`, `trestle`, `roundhouse`, `viaduct`, `gorge`).
   * Checks Super Skill Shot first, then advances or starts a Switchback Combo chain.
   */
  function onMajorShot(shotId, { wasLit = false, isRamp = false, steamMultiplier = 1 } = {}) {
    let superSkill = null;
    if (state.superSkillWindow > 0 && (wasLit || isRamp)) {
      state.skillWindow = 0;
      state.superSkillWindow = 0;
      state.skillShotsThisBall += 1;
      state.skillShotsTotal += 1;
      const pts = scaleBySteam(SCORE_VALUES.superSkillShot, steamMultiplier);
      superSkill = {
        type: 'super-skill-shot',
        points: pts,
        steamGain: STEAM_DELTAS.skillShot * 1.5,
        callout: emitCallout('super-skill-shot', 'SUPER SKILL SHOT!', shotId.toUpperCase(), pts),
      };
    } else if (state.skillWindow > 0) {
      // Any other major shot closes the opening skill shot window cleanly.
      state.skillWindow = 0;
      state.superSkillWindow = 0;
    }

    const isCrossRamp =
      state.comboTimer > 0 &&
      ((state.lastShotId === 'trestle' && shotId === 'viaduct') ||
        (state.lastShotId === 'viaduct' && shotId === 'trestle'));

    const linksCombo = state.comboTimer > 0 && shotId !== state.lastShotId && (wasLit || isRamp);
    let comboPoints = 0;
    let comboCallout = null;

    if (linksCombo) {
      state.comboCount += 1;
      state.totalCombos += 1;
      if (state.comboCount > state.bestCombo) state.bestCombo = state.comboCount;
      state.crossRampChain = isCrossRamp ? state.crossRampChain + 1 : 0;
      comboPoints = comboScoreFor(state.comboCount, steamMultiplier);
      if (isCrossRamp) comboPoints = Math.round(comboPoints * 1.25);
      const label = isCrossRamp
        ? `CROSS-RAMP SWITCHBACK ×${state.comboCount}`
        : `SWITCHBACK COMBO ×${state.comboCount}`;
      comboCallout = emitCallout('combo', label, shotId.toUpperCase(), comboPoints);
    } else if (wasLit || isRamp) {
      state.comboCount = 1;
      state.crossRampChain = 0;
    }

    if (wasLit || isRamp) {
      state.comboTimer = COMBO_TUNING.windowSec;
      state.lastShotId = shotId;
    }

    return {
      superSkill,
      comboCount: state.comboCount,
      isCombo: linksCombo,
      isCrossRamp,
      comboPoints,
      callout: superSkill?.callout ?? comboCallout,
    };
  }

  function update(dt) {
    state.skillWindow = Math.max(0, state.skillWindow - dt);
    state.superSkillWindow = Math.max(0, state.superSkillWindow - dt);
    if (state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer === 0) {
        state.comboCount = 0;
        state.crossRampChain = 0;
        state.lastShotId = null;
      }
    }
    if (state.lastCallout) state.lastCallout.age += dt;
  }

  function resetForNewBall() {
    state.skillWindow = 0;
    state.superSkillWindow = 0;
    state.skillShotsThisBall = 0;
    state.comboCount = 0;
    state.comboTimer = 0;
    state.lastShotId = null;
    state.crossRampChain = 0;
    state.lastCallout = null;
  }

  function resetAll() {
    resetForNewBall();
    state.skillShotsTotal = 0;
    state.bestCombo = 0;
    state.totalCombos = 0;
  }

  function snapshot() {
    return {
      skillOpen: state.skillWindow > 0,
      skillWindow: state.skillWindow,
      skillShotsThisBall: state.skillShotsThisBall,
      skillShotsTotal: state.skillShotsTotal,
      comboCount: state.comboCount,
      comboTimer: state.comboTimer,
      comboRatio: state.comboTimer / COMBO_TUNING.windowSec,
      crossRampChain: state.crossRampChain,
      bestCombo: state.bestCombo,
      totalCombos: state.totalCombos,
      lastCallout: state.lastCallout,
    };
  }

  return {
    onLaunch,
    checkTopLaneSkillShot,
    onMajorShot,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
