// The three brass Steam Dome pop bumpers. Touching a dome's skirt fires its ring: the ball leaves
// radially at the kick speed whatever speed it arrived with, so the domes churn the ball around
// the top of the table. A short cooldown stops one touch firing twice. Each dome keeps the state
// its 3D model and steam puffs animate from: ring push-down, lamp flash and a puff counter.
import { collideCircle } from './fixed-step-collision-solver.js';
import { noteContact } from './ball-with-real-weight.js';

export const DOME_TUNING = Object.freeze({
  kickSpeed: 205, // ball speed leaving a fired dome
  restitution: 0.4, // the cap itself, between kicks
  friction: 0.05,
  cooldown: 0.06,
  ringTime: 0.09, // ring stroke down and back
  flashTime: 0.32,
  puffTime: 0.9,
});

const normal = { x: 0, y: 0 };

/** One dome from its layout entry. */
export function createSteamDome(def) {
  return { ...def, cooldown: 0, ring: 0, flash: 0, puff: 0, puffAngle: 0, hits: 0 };
}

/** Throw the ball straight out from the dome's centre at the kick speed, keeping a little spin-off. */
function fire(dome, ball) {
  const T = DOME_TUNING;
  const tangent = ball.vx * -normal.y + ball.vy * normal.x;
  ball.vx = normal.x * T.kickSpeed + -normal.y * tangent * 0.25;
  ball.vy = normal.y * T.kickSpeed + normal.x * tangent * 0.25;
  dome.cooldown = T.cooldown;
  dome.ring = T.ringTime;
  dome.flash = T.flashTime;
  dome.puff = T.puffTime;
  dome.puffAngle = Math.atan2(normal.y, normal.x);
  dome.hits += 1;
}

/** The domes as one solver family. */
export function createBumperFamily(defs) {
  const domes = defs.map(createSteamDome);
  return {
    kind: 'bumper',
    domes,
    collide(ball, events) {
      for (const d of domes) {
        const hit = collideCircle(ball, d.x, d.y, d.r, DOME_TUNING.restitution, DOME_TUNING.friction, normal);
        if (hit < 0) continue;
        noteContact(ball, `dome:${d.id}`);
        if (d.cooldown > 0) continue;
        fire(d, ball);
        events.push({ type: 'bumper', id: d.id, ballId: ball.id, x: d.x, y: d.y, speed: hit });
      }
    },
    update(dt) {
      for (const d of domes) {
        d.cooldown = Math.max(0, d.cooldown - dt);
        d.ring = Math.max(0, d.ring - dt);
        d.flash = Math.max(0, d.flash - dt);
        d.puff = Math.max(0, d.puff - dt);
      }
    },
  };
}

/** 0..1 how far the dome's ring is pulled down right now (a quick down-and-up stroke). */
export function ringStroke(dome) {
  const t = dome.ring / DOME_TUNING.ringTime;
  return t <= 0 ? 0 : Math.sin(t * Math.PI);
}

/** 0..1 lamp brightness of a dome: a flash on every fire, settling to a steady idle glow. */
export const domeGlow = (dome) => 0.35 + 0.65 * (dome.flash / DOME_TUNING.flashTime);
