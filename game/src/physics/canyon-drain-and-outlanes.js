// The Canyon Drain and everything that guards it. The retractable brass Bridge post rises between
// the flippers (it takes 0.18 s, so a player must spend steam before the ball gets there) and
// bounces a draining ball back into play while it is up. The left outlane Kickback fires the
// ball back up the lane when armed. A ball past the drain line leaves play and is reported.
import { DRAIN } from '../table/switchback-table-layout.js';
import { collideCircle } from './fixed-step-collision-solver.js';
import { noteContact } from './ball-with-real-weight.js';

export const DRAIN_TUNING = Object.freeze({
  bridgeRiseTime: 0.18,
  bridgeSolidAt: 0.6, // the post blocks once it is 60% raised
  bridgeRestitution: 0.55,
  bridgeMinRebound: 120, // a saved ball always goes back up the table at least this fast
  kickbackFlash: 0.5,
});

const normal = { x: 0, y: 0 };

/** The drain, bridge and kickback state plus their solver family. */
export function createDrainFamily() {
  const bridge = { ...DRAIN.bridge, height: 0, timeLeft: 0, saves: 0 };
  const kickback = { ...DRAIN.kickback, armed: true, flash: 0, fired: 0 };
  const family = {
    kind: 'drain',
    bridge,
    kickback,
    /** Raise the bridge post for `seconds` (extends a raise already running). */
    raiseBridge(seconds) {
      bridge.timeLeft = Math.max(bridge.timeLeft, seconds);
    },
    armKickback(armed = true) {
      kickback.armed = armed;
    },
    isBridgeUp: () => bridge.height >= DRAIN_TUNING.bridgeSolidAt,
    collide(ball, events) {
      if (bridge.height >= DRAIN_TUNING.bridgeSolidAt) {
        const hit = collideCircle(ball, bridge.x, bridge.y, bridge.r, DRAIN_TUNING.bridgeRestitution, 0.05, normal);
        if (hit >= 0) {
          noteContact(ball, 'bridge');
          if (ball.vy < DRAIN_TUNING.bridgeMinRebound && normal.y > 0.2) ball.vy = DRAIN_TUNING.bridgeMinRebound;
          if (hit > 20) {
            bridge.saves += 1;
            events.push({ type: 'bridge-save', id: 'bridge', ballId: ball.id, speed: hit });
          }
        }
      }
      if (kickback.armed && ball.x >= kickback.minX && ball.x <= kickback.maxX && ball.y >= kickback.minY && ball.y <= kickback.maxY && ball.vy < 0) {
        ball.vx = kickback.launch[0];
        ball.vy = kickback.launch[1];
        kickback.armed = false;
        kickback.flash = DRAIN_TUNING.kickbackFlash;
        kickback.fired += 1;
        noteContact(ball, 'kickback');
        events.push({ type: 'kickback', id: 'kickback', ballId: ball.id });
      }
      if (ball.y < DRAIN.y) {
        ball.active = false;
        events.push({ type: 'drain', id: 'canyon', ballId: ball.id, x: ball.x, from: ball.lastContact });
      }
    },
    update(dt) {
      if (bridge.timeLeft > 0) {
        bridge.timeLeft = Math.max(0, bridge.timeLeft - dt);
        bridge.height = Math.min(1, bridge.height + dt / DRAIN_TUNING.bridgeRiseTime);
      } else {
        bridge.height = Math.max(0, bridge.height - dt / DRAIN_TUNING.bridgeRiseTime);
      }
      kickback.flash = Math.max(0, kickback.flash - dt);
    },
  };
  return family;
}

/** Where a draining ball went: 'left'/'right' outlane or straight down the 'center'. */
export function drainSide(x, centerX) {
  if (x < 4) return 'left';
  if (x > centerX * 2 - 4) return 'right';
  return 'center';
}
