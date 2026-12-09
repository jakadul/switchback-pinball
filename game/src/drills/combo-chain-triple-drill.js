// Drill 19 — COMBO CHAIN TRIPLE: link named Alpine Railway combos inside the 5.5s dynamic
// combo window to practice discovering SWITCHBACK's 48 named 2-shot and 3-shot chains.
import { clamp } from '../core/math-and-constants.js';

export const COMBO_CHAIN_TARGET = Object.freeze({
  shotId: 'named-combo',
  exampleLine: Object.freeze(['trestle', 'viaduct', 'summitSpiral']),
  windowSec: 5.5,
  catalogSize: 48,
});

export const COMBO_CHAIN_TIMING = Object.freeze({
  flipper: 'both',
  batContactRatioMin: 0.35,
  batContactRatioMax: 0.7,
  idealWindowMs: 50,
  feedRollTimeMs: 410,
  targetExitAngleDeg: 90,
  angleToleranceDeg: 8.0,
});

export const COMBO_CHAIN_COACHING = Object.freeze({
  setup: 'Ball drops to the right inlane; every valid ramp, orbit, saucer or bank extends your live combo clock.',
  aimCue: 'Link Trestle → Viaduct → Summit Spiral (or Tunnel → Gorge → Roundhouse) to trigger escalating named combos.',
  recoveryTip: 'Entering any elevated ramp grants a +1.35s transit extension on your combo clock.',
  commonMistakes: Object.freeze([
    'Trapping longer than 4 seconds lets the combo timing window expire between legs.',
    'Repeating an unlinked center bumper rebound breaks chain rhythm.',
  ]),
});

export const COMBO_CHAIN_TRIPLE_DRILL = Object.freeze({
  id: 'combo-chain-triple',
  index: 18,
  title: 'NAMED COMBO CHAINING',
  difficulty: 'Pro',
  category: 'Switchback Combos',
  hint: 'Land 2 named Alpine Railway combos back-to-back inside the dynamic combo window.',
  litShot: 'trestle',
  startSteamBars: 3,
  spawn: Object.freeze({ x: 43.1, y: 27.5, vx: 0, vy: -75 }),
  goal: Object.freeze({ type: 'named-combo', target: 'any', count: 2 }),
  timeLimitSec: 42,
  parTimeSec: 17,
  parScore: 220_000,
  targetZone: COMBO_CHAIN_TARGET,
  timingWindow: COMBO_CHAIN_TIMING,
  coaching: COMBO_CHAIN_COACHING,
});

export function evaluateComboChainTriple({ passed = false, timeLeftSec = 0, attempts = 1 } = {}) {
  const elapsedSec = Math.max(0.1, COMBO_CHAIN_TRIPLE_DRILL.timeLimitSec - timeLeftSec);
  const timeBonus = Math.round(clamp(timeLeftSec, 0, COMBO_CHAIN_TRIPLE_DRILL.timeLimitSec) * 3_800);
  const score = passed ? Math.max(45_000, 135_000 + timeBonus - Math.max(0, attempts - 1) * 18_000) : 0;
  const stars = !passed ? 0 : elapsedSec <= COMBO_CHAIN_TRIPLE_DRILL.parTimeSec && attempts === 1 ? 3 : elapsedSec <= 28 ? 2 : 1;
  return {
    drillId: COMBO_CHAIN_TRIPLE_DRILL.id,
    passed,
    stars,
    grade: ['RETRY', 'BRONZE', 'SILVER', 'GOLD'][stars],
    score,
    parScore: COMBO_CHAIN_TRIPLE_DRILL.parScore,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    parDeltaSec: Number((elapsedSec - COMBO_CHAIN_TRIPLE_DRILL.parTimeSec).toFixed(2)),
    feedback: stars === 3 ? 'Seamless railway combo mastery! Chase all 48 named combos in live play.' : 'Chain wireform returns on the fly to keep the combo escalation multiplier climbing.',
  };
}
