// The spring plunger in the shooter lane. Holding the launch button draws the rod back over
// about a second; releasing it fires the ball at a speed set by how far it was drawn (a soft
// curve, so fine control lives in the middle of the pull). The plunger tip is a solid floor the
// ball rests on. A skill-shot window opens at launch: the rules award it if the lit top lane is
// the first lane the ball rolls through. Multiball and ball saves use the auto-plunger.
import { PLUNGER } from '../table/switchback-table-layout.js';
import { clamp, lerp } from '../core/math-and-constants.js';
import { collideSegment } from './fixed-step-collision-solver.js';
import { noteContact } from './ball-with-real-weight.js';

export const PLUNGER_TUNING = Object.freeze({
  pullRate: 1.1, // full draw in about 0.9 s
  skillWindow: 3.5, // seconds after launch the skill shot can still be made
  autoPull: 0.86, // the auto-plunger's fixed draw: round the arch into the left orbit
  autoDelay: 0.45,
  restContact: 2.2, // the ball must be this close to the tip to be launched
});

/** Launch speed for a draw of 0..1: an eased curve between the lane's minimum and maximum. */
export function launchSpeedFor(pull) {
  const p = clamp(pull, 0, 1);
  return lerp(PLUNGER.minSpeed, PLUNGER.maxSpeed, p * (0.35 + 0.65 * p));
}

/** The plunger: draw state, a tip collider, launches, the auto-plunger queue and the skill window. */
export function createPlungerFamily() {
  const state = {
    pull: 0,
    held: false,
    tipY: PLUNGER.restY,
    lastLaunch: null, // { speed, pull, auto }
    skillOpen: 0,
    autoQueue: [], // balls waiting for the auto-plunger, with their delay
  };
  const tip = { id: 'plunger-tip', ax: PLUNGER.x - 1.7, ay: PLUNGER.restY, bx: PLUNGER.x + 1.7, by: PLUNGER.restY, radius: 0.3 };

  const restingOnTip = (ball) => Math.abs(ball.x - PLUNGER.x) < 1.2 && ball.y - state.tipY < PLUNGER_TUNING.restContact && !ball.ramp;

  function fire(ball, pull, auto, events) {
    const speed = launchSpeedFor(pull);
    ball.vx = 0;
    ball.vy = speed;
    ball.frozen = false;
    state.lastLaunch = { speed, pull, auto };
    state.skillOpen = auto ? 0 : PLUNGER_TUNING.skillWindow;
    events.push({ type: 'launch', id: auto ? 'auto' : 'plunger', ballId: ball.id, speed, pull });
  }

  return {
    kind: 'plunger',
    state,
    /** Hold or release the launch button. Releasing fires every ball resting on the tip. */
    setHeld(held, balls, events) {
      if (held === state.held) return;
      state.held = held;
      if (held) return;
      const pull = state.pull;
      state.pull = 0;
      state.tipY = PLUNGER.restY;
      if (pull < 0.04) return;
      for (const b of balls) if (b.active && restingOnTip(b)) fire(b, pull, false, events);
    },
    /** Queue a ball (already placed in the lane) for the auto-plunger. */
    autoLaunch(ball, delay = PLUNGER_TUNING.autoDelay) {
      state.autoQueue.push({ ball, delay });
    },
    skillShotOpen: () => state.skillOpen > 0,
    closeSkillShot() {
      state.skillOpen = 0;
    },
    collide(ball) {
      tip.ay = tip.by = state.tipY;
      if (collideSegment(ball, tip, 0.05, 0.2) >= 0) noteContact(ball, tip.id);
    },
    update(dt, events = []) {
      if (state.held) state.pull = Math.min(1, state.pull + PLUNGER_TUNING.pullRate * dt);
      state.tipY = PLUNGER.restY - state.pull * PLUNGER.travel;
      state.skillOpen = Math.max(0, state.skillOpen - dt);
      for (let i = state.autoQueue.length - 1; i >= 0; i -= 1) {
        const q = state.autoQueue[i];
        q.delay -= dt;
        if (q.delay <= 0) {
          fire(q.ball, PLUNGER_TUNING.autoPull, true, events);
          state.autoQueue.splice(i, 1);
        }
      }
    },
  };
}
