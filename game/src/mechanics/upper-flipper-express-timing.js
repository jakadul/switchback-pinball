// Upper Flipper Express Timing: analyzes approaches into SWITCHBACK's third upper-right Express
// Flipper (x=42.4, y=68.0, length=5.4 cm). Detects descending upper-deck feeds, forecasts ideal
// intercept time to the bat plane, and grades upper-flipper drives toward the Timber Trestle or
// Steam Dome pop bumpers.
import { clamp, hypot2 } from '../core/math-and-constants.js';
import { FLIPPERS } from '../table/switchback-table-layout.js';

const EXPRESS_SPEC = FLIPPERS[2];

export const EXPRESS_ZONE = Object.freeze({
  pivotX: EXPRESS_SPEC.x,
  pivotY: EXPRESS_SPEC.y,
  lengthCm: EXPRESS_SPEC.length,
  approachMinX: 35.5,
  approachMaxX: 46.8,
  approachMinY: 64.5,
  approachMaxY: 82.0,
  idealContactY: 67.6,
});

/** Estimate milliseconds until a descending upper-right ball reaches the Express bat intercept plane. */
export function predictExpressInterceptMs(ball) {
  if (!ball || !ball.active || ball.ramp) return null;
  if (ball.x < EXPRESS_ZONE.approachMinX || ball.x > EXPRESS_ZONE.approachMaxX) return null;
  if (ball.y < EXPRESS_ZONE.approachMinY || ball.y > EXPRESS_ZONE.approachMaxY) return null;
  if (ball.vy >= -8) return null;

  const dy = ball.y - EXPRESS_ZONE.idealContactY;
  if (dy < -1.5) return null;
  const sec = clamp(dy / Math.max(15, -ball.vy), 0, 1.2);
  return Math.round(sec * 1000);
}

/**
 * Create the upper-right Express Flipper timing & shot-quality analyzer.
 */
export function createUpperFlipperExpressAnalyzer() {
  const state = {
    approachesDetected: 0,
    contactsMade: 0,
    crispShots: 0,
    bestExitSpeed: 0,
    lastShotQuality: 'none', // 'crisp' | 'solid' | 'glancing' | 'none'
    interceptReadyMs: null,
    activeApproachBallId: null,
  };

  function update(balls = []) {
    let soonestMs = null;
    let soonestBallId = null;

    for (const ball of balls) {
      const ms = predictExpressInterceptMs(ball);
      if (ms !== null && (soonestMs === null || ms < soonestMs)) {
        soonestMs = ms;
        soonestBallId = ball.id;
      }
    }

    if (soonestBallId !== null && soonestBallId !== state.activeApproachBallId) {
      state.approachesDetected += 1;
    }
    state.activeApproachBallId = soonestBallId;
    state.interceptReadyMs = soonestMs;
  }

  function recordExpressContact(ball, eventSpeed = 0) {
    state.contactsMade += 1;
    const speed = Math.max(eventSpeed || 0, ball ? hypot2(ball.vx, ball.vy) : 0);
    if (speed > state.bestExitSpeed) state.bestExitSpeed = speed;

    const drivenCrossTable = ball && ball.vx < -95 && ball.vy > -25;
    if (speed >= 210 && drivenCrossTable) {
      state.crispShots += 1;
      state.lastShotQuality = 'crisp';
    } else if (speed >= 135) {
      state.lastShotQuality = 'solid';
    } else {
      state.lastShotQuality = 'glancing';
    }

    return {
      quality: state.lastShotQuality,
      exitSpeed: Math.round(speed),
      drivenCrossTable: Boolean(drivenCrossTable),
    };
  }

  function reset() {
    state.approachesDetected = 0;
    state.contactsMade = 0;
    state.crispShots = 0;
    state.bestExitSpeed = 0;
    state.lastShotQuality = 'none';
    state.interceptReadyMs = null;
    state.activeApproachBallId = null;
  }

  function snapshot() {
    const conversionPct = state.approachesDetected > 0
      ? Math.min(100, Math.round((state.contactsMade / state.approachesDetected) * 100))
      : 0;
    return {
      approachesDetected: state.approachesDetected,
      contactsMade: state.contactsMade,
      crispShots: state.crispShots,
      conversionPct,
      bestExitSpeed: Math.round(state.bestExitSpeed),
      lastShotQuality: state.lastShotQuality,
      interceptReady: state.interceptReadyMs !== null && state.interceptReadyMs <= 160,
      interceptReadyMs: state.interceptReadyMs,
    };
  }

  return {
    update,
    recordExpressContact,
    reset,
    snapshot,
  };
}
