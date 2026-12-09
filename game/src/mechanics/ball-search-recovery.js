// Ball Search Recovery: authentic arcade pinball stuck-ball detection and staged solenoid
// recovery sequence. Watches active playfield balls (ignoring shooter lane, held-flipper cradles,
// and elevated ramp rides) for prolonged zero displacement (>12 s) and fires deterministic coil
// pulses (scoop kick -> drop-bank cycle -> dome pulse -> gentle playfield release) to free them.
import { TABLE, hypot2 } from '../core/math-and-constants.js';

export const BALL_SEARCH_TUNING = Object.freeze({
  stuckThresholdSec: 12.0,
  minDisplacementCm: 1.2,
  pulseIntervalSec: 0.75,
  maxSequenceSteps: 4,
  releaseImpulseCmS: 48,
});

export const SEARCH_STAGES = Object.freeze([
  Object.freeze({ step: 0, coil: 'roundhouse-eject', label: 'ROUNDHOUSE SCOOP PULSE' }),
  Object.freeze({ step: 1, coil: 'drop-bank-reset', label: 'DROP TARGET BANK CYCLE' }),
  Object.freeze({ step: 2, coil: 'dome-summit', label: 'STEAM DOME COIL PULSE' }),
  Object.freeze({ step: 3, coil: 'playfield-release', label: 'DIRECT BALL RELEASE' }),
]);

/**
 * Create the deterministic Ball Search recovery supervisor.
 */
export function createBallSearchRecovery() {
  const anchors = new Map(); // ballId -> { x, y, stillSec }
  const state = {
    searching: false,
    stageIndex: 0,
    stageCooldown: 0,
    recoveriesCount: 0,
    lastRecoveredBallId: null,
  };

  function update(dt, { balls = [], flippersHeld = false, activePlay = false } = {}) {
    if (!activePlay || flippersHeld) {
      state.searching = false;
      state.stageIndex = 0;
      state.stageCooldown = 0;
      return { triggered: false, stage: null, freedBallId: null };
    }

    let stuckBall = null;
    const seen = new Set();

    for (const ball of balls) {
      if (!ball.active || ball.frozen || ball.ramp) continue;
      seen.add(ball.id);

      // Ignore balls legitimately waiting in the shooter lane
      if (ball.x >= TABLE.playWidth - 0.5) {
        anchors.delete(ball.id);
        continue;
      }

      const prev = anchors.get(ball.id);
      if (!prev) {
        anchors.set(ball.id, { x: ball.x, y: ball.y, stillSec: 0 });
        continue;
      }

      const moved = hypot2(ball.x - prev.x, ball.y - prev.y);
      if (moved >= BALL_SEARCH_TUNING.minDisplacementCm) {
        prev.x = ball.x;
        prev.y = ball.y;
        prev.stillSec = 0;
      } else {
        prev.stillSec += dt;
        if (prev.stillSec >= BALL_SEARCH_TUNING.stuckThresholdSec) {
          stuckBall = ball;
        }
      }
    }

    for (const id of anchors.keys()) {
      if (!seen.has(id)) anchors.delete(id);
    }

    if (!stuckBall) {
      state.searching = false;
      state.stageIndex = 0;
      state.stageCooldown = 0;
      return { triggered: false, stage: null, freedBallId: null };
    }

    state.searching = true;
    state.stageCooldown -= dt;
    if (state.stageCooldown > 0) {
      return { triggered: false, stage: null, freedBallId: null };
    }

    const stage = SEARCH_STAGES[state.stageIndex % SEARCH_STAGES.length];
    state.stageIndex = (state.stageIndex + 1) % BALL_SEARCH_TUNING.maxSequenceSteps;
    state.stageCooldown = BALL_SEARCH_TUNING.pulseIntervalSec;

    // On final stage (or every pulse for genuinely wedged balls), impart a deterministic gentle downward nudge
    let freedBallId = null;
    if (stage.coil === 'playfield-release') {
      const dirX = stuckBall.x < TABLE.centerX ? 0.45 : -0.45;
      stuckBall.vx += dirX * BALL_SEARCH_TUNING.releaseImpulseCmS;
      stuckBall.vy -= BALL_SEARCH_TUNING.releaseImpulseCmS * 0.85;
      anchors.set(stuckBall.id, { x: stuckBall.x, y: stuckBall.y, stillSec: 0 });
      state.recoveriesCount += 1;
      state.lastRecoveredBallId = stuckBall.id;
      freedBallId = stuckBall.id;
    }

    return { triggered: true, stage, freedBallId };
  }

  function reset() {
    anchors.clear();
    state.searching = false;
    state.stageIndex = 0;
    state.stageCooldown = 0;
    state.lastRecoveredBallId = null;
  }

  function snapshot() {
    let maxStillSec = 0;
    for (const a of anchors.values()) {
      if (a.stillSec > maxStillSec) maxStillSec = a.stillSec;
    }
    return {
      searching: state.searching,
      activeStage: state.searching ? SEARCH_STAGES[state.stageIndex % SEARCH_STAGES.length].label : null,
      maxBallStillSec: Number(maxStillSec.toFixed(1)),
      stuckThresholdSec: BALL_SEARCH_TUNING.stuckThresholdSec,
      recoveriesCount: state.recoveriesCount,
      lastRecoveredBallId: state.lastRecoveredBallId,
    };
  }

  return {
    update,
    reset,
    snapshot,
  };
}
