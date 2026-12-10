// Master Pack of 12 Advanced 480Hz Alpine Shot Drills (Drills #25–#36) expanding SWITCHBACK
// from 24 to 36 playable Practice Shot Drills: 4-shot grand combos, backhand Summit Spiral,
// upper-flipper trap & transfer, drop-catch recovery, 4-ball wizard survival, 12-multiball
// separation, Twin-Boiler & Viaduct rhythms, dual saucer transfer, slingshot nudge control,
// Upper Signal Dome churn, and the 6-ramp Trans-Alpine Marathon.
import { GRAND_FOUR_SHOT_COMBO_DRILL, evaluateGrandFourShotCombo } from './grand-four-shot-combo-drill.js';
import { BACKHAND_SUMMIT_SPIRAL_DRILL, evaluateBackhandSummitSpiral } from './backhand-summit-spiral-drill.js';
import { UPPER_FLIPPER_TRAP_TRANSFER_DRILL, evaluateUpperFlipperTrapTransfer } from './upper-flipper-trap-transfer-drill.js';
import { DROP_CATCH_RECOVERY_DRILL, evaluateDropCatchRecovery } from './drop-catch-recovery-drill.js';
import { WIZARD_MODE_SURVIVAL_DRILL, evaluateWizardModeSurvival } from './wizard-mode-survival-drill.js';
import { TWELVE_MULTIBALL_SEPARATION_DRILL, evaluateTwelveMultiballSeparation } from './twelve-multiball-separation-drill.js';
import { TWIN_BOILER_TRESTLE_RHYTHM_DRILL, evaluateTwinBoilerTrestleRhythm } from './twin-boiler-trestle-rhythm-drill.js';
import { VIADUCT_ARCHWAY_FLOW_DRILL, evaluateViaductArchwayFlow } from './viaduct-archway-flow-drill.js';
import { DUAL_SAUCER_TRANSFER_DRILL, evaluateDualSaucerTransfer } from './dual-saucer-transfer-drill.js';
import { SLINGSHOT_NUDGE_CONTROL_DRILL, evaluateSlingshotNudgeControl } from './slingshot-nudge-control-drill.js';
import { SIGNAL_DOME_CHURN_DRILL, evaluateSignalDomeChurn } from './signal-dome-churn-drill.js';
import { TRANS_ALPINE_MARATHON_DRILL, evaluateTransAlpineMarathon } from './trans-alpine-marathon-drill.js';

/** 12 Master-tier 480Hz Practice Shot Drills (indices 24..35). */
export const MASTER_TWELVE_DRILLS = Object.freeze([
  GRAND_FOUR_SHOT_COMBO_DRILL,
  BACKHAND_SUMMIT_SPIRAL_DRILL,
  UPPER_FLIPPER_TRAP_TRANSFER_DRILL,
  DROP_CATCH_RECOVERY_DRILL,
  WIZARD_MODE_SURVIVAL_DRILL,
  TWELVE_MULTIBALL_SEPARATION_DRILL,
  TWIN_BOILER_TRESTLE_RHYTHM_DRILL,
  VIADUCT_ARCHWAY_FLOW_DRILL,
  DUAL_SAUCER_TRANSFER_DRILL,
  SLINGSHOT_NUDGE_CONTROL_DRILL,
  SIGNAL_DOME_CHURN_DRILL,
  TRANS_ALPINE_MARATHON_DRILL,
]);

/** Dedicated grading evaluators keyed by drill ID for all 12 Master-tier drills. */
export const MASTER_DRILL_EVALUATORS = Object.freeze({
  'grand-four-shot-combo': evaluateGrandFourShotCombo,
  'backhand-summit-spiral': evaluateBackhandSummitSpiral,
  'upper-flipper-trap-transfer': evaluateUpperFlipperTrapTransfer,
  'drop-catch-recovery': evaluateDropCatchRecovery,
  'wizard-mode-survival': evaluateWizardModeSurvival,
  'twelve-multiball-separation': evaluateTwelveMultiballSeparation,
  'twin-boiler-trestle-rhythm': evaluateTwinBoilerTrestleRhythm,
  'viaduct-archway-flow': evaluateViaductArchwayFlow,
  'dual-saucer-transfer': evaluateDualSaucerTransfer,
  'slingshot-nudge-control': evaluateSlingshotNudgeControl,
  'signal-dome-churn': evaluateSignalDomeChurn,
  'trans-alpine-marathon': evaluateTransAlpineMarathon,
});
