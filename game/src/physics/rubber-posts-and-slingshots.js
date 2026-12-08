// The lower slingshots and the rubber posts. A slingshot is a rubber-faced triangle: a ball that
// strikes the kicking face hard enough fires the solenoid, which throws the ball off the face at
// a fixed speed. The kick is aimed by the face's own normal, and its vertical part is never
// allowed to point down the middle: a slingshot can make the ball lively, never drain it unfairly.
// Rubber posts are lively round bumpers with no solenoid; both flash when struck.
import { MATERIALS, collideCircle, collideSegment } from './fixed-step-collision-solver.js';
import { noteContact } from './ball-with-real-weight.js';

export const SLING_TUNING = Object.freeze({
  kickSpeed: 168, // speed off the face after a kick
  triggerSpeed: 34, // the switch behind the rubber needs a real strike
  minUpward: 24, // a kick always carries the ball up the table at least this fast
  cooldown: 0.12,
  flashTime: 0.14,
  rubberRadius: 0.45,
});

const normal = { x: 0, y: 0 };

/** A slingshot from its layout triangle: face a→c kicks, the two other edges are plain rubber. */
export function createSlingshot(def) {
  const [ax, ay] = def.a;
  const [bx, by] = def.b;
  const [cx, cy] = def.c;
  const ex = cx - ax;
  const ey = cy - ay;
  const len = Math.hypot(ex, ey);
  let nx = -ey / len;
  let ny = ex / len;
  // Point the face normal away from the triangle's third corner.
  if ((bx - ax) * nx + (by - ay) * ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const edge = (id, x0, y0, x1, y1) => ({ id, ax: x0, ay: y0, bx: x1, by: y1, radius: SLING_TUNING.rubberRadius });
  return {
    id: def.id,
    face: edge(`sling:${def.id}`, ax, ay, cx, cy),
    backs: [edge(`sling-back:${def.id}:0`, ax, ay, bx, by), edge(`sling-back:${def.id}:1`, bx, by, cx, cy)],
    nx,
    ny,
    cooldown: 0,
    flash: 0,
    kicks: 0,
  };
}

/** Fire the kicker: set the ball's speed along the face normal, keeping its sideways drift. */
function kick(sling, ball) {
  const T = SLING_TUNING;
  const along = ball.vx * -sling.ny + ball.vy * sling.nx;
  ball.vx = sling.nx * T.kickSpeed + -sling.ny * along * 0.5;
  ball.vy = sling.ny * T.kickSpeed + sling.nx * along * 0.5;
  if (ball.vy < T.minUpward) ball.vy = T.minUpward;
  sling.cooldown = T.cooldown;
  sling.flash = T.flashTime;
  sling.kicks += 1;
}

/** Slingshots and rubber posts as one solver family. */
export function createRubberFamily(slingDefs, postDefs) {
  const slings = slingDefs.map(createSlingshot);
  const posts = postDefs.map((p) => ({ ...p, flash: 0, hits: 0 }));
  const rubber = MATERIALS.rubber;
  return {
    kind: 'rubber',
    slings,
    posts,
    collide(ball, events) {
      for (const s of slings) {
        const hit = collideSegment(ball, s.face, rubber.restitution, rubber.friction);
        if (hit >= 0) {
          noteContact(ball, s.face.id);
          if (hit >= SLING_TUNING.triggerSpeed && s.cooldown <= 0) {
            kick(s, ball);
            events.push({ type: 'slingshot', id: s.id, ballId: ball.id, speed: hit });
          }
        }
        for (const back of s.backs) if (collideSegment(ball, back, rubber.restitution, rubber.friction) >= 0) noteContact(ball, back.id);
      }
      for (const p of posts) {
        const hit = collideCircle(ball, p.x, p.y, p.r, rubber.restitution, rubber.friction, normal);
        if (hit < 0) continue;
        noteContact(ball, `post:${p.id}`);
        if (hit > 40) {
          p.flash = SLING_TUNING.flashTime;
          p.hits += 1;
          events.push({ type: 'rubber-post', id: p.id, ballId: ball.id, speed: hit });
        }
      }
    },
    update(dt) {
      for (const s of slings) {
        s.cooldown = Math.max(0, s.cooldown - dt);
        s.flash = Math.max(0, s.flash - dt);
      }
      for (const p of posts) p.flash = Math.max(0, p.flash - dt);
    },
  };
}
