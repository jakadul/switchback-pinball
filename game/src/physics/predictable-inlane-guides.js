// The guide rails that make the table predictable: inlane/outlane separators, orbit lanes and
// their one-way return deflectors, scoop walls and top-lane dividers (all laid out in the table
// file). Every ramp and orbit return is engineered to arrive on a known flipper, and an inlane
// governor trims a ball that arrives too hot so it reaches the flipper at a speed a player can
// trap. The same family reports which flipper each feed is heading for, so the HUD can say so.
import { FEEDS } from '../table/switchback-table-layout.js';
import { MATERIALS, collideSegment } from './fixed-step-collision-solver.js';
import { ballSpeed, noteContact } from './ball-with-real-weight.js';

export const GUIDE_TUNING = Object.freeze({
  inlaneMaxSpeed: 150, // a ball leaves the inlane no faster than this: trappable on the flipper
  governorDamping: 0.82,
  deflectorRestitution: 0.18, // orbit returns slide off the deflector, they do not bounce back up
});

/** Which flipper a feed (sensor id or ramp id) delivers to, or null for none. */
export const feedTarget = (source) => FEEDS[source] ?? null;

/** Slow a ball that hits an inlane too hot, keeping its direction (a rubber-lined wireform). */
export function governInlaneSpeed(ball) {
  const speed = ballSpeed(ball);
  if (speed <= GUIDE_TUNING.inlaneMaxSpeed) return false;
  const k = Math.max(GUIDE_TUNING.inlaneMaxSpeed / speed, GUIDE_TUNING.governorDamping);
  ball.vx *= k;
  ball.vy *= k;
  return true;
}

/**
 * The guide rails as one solver family. `guides` are layout segments; deflectors (oneWay) slide
 * the ball rather than bounce it. Inlane sensor events passing through `sense` trigger the governor.
 */
export function createGuideFamily(guides) {
  const metal = MATERIALS.metal;
  const lastFeed = { left: 0, right: 0 };
  return {
    kind: 'guide',
    guides,
    lastFeed,
    collide(ball) {
      for (const g of guides) {
        const e = g.oneWay ? GUIDE_TUNING.deflectorRestitution : metal.restitution;
        if (collideSegment(ball, g, e, metal.friction) >= 0) noteContact(ball, g.id);
      }
    },
    sense(ball, px, py, events) {
      // Inlane switches sit on the same rails: read the newest events for this ball and govern.
      for (let i = events.length - 1; i >= 0 && i >= events.length - 4; i -= 1) {
        const ev = events[i];
        if (ev.type !== 'sensor' || ev.ballId !== ball.id || ev.governed) continue;
        const target = feedTarget(ev.id);
        if (!target) continue;
        ev.governed = true;
        ev.feeds = target;
        lastFeed[target] = ball.age;
        if (governInlaneSpeed(ball)) events.push({ type: 'inlane-governed', id: ev.id, ballId: ball.id });
      }
    },
  };
}

/**
 * For a ball in play, the flipper it is most likely to reach next: by the lane it is in, else by
 * which half of the table it is falling through. Used by the HUD's feed arrow and practice drills.
 */
export function predictFeed(ball, centerX) {
  if (ball.ramp) return feedTarget(ball.ramp.id);
  if (ball.vy > 0) return null;
  return ball.x < centerX ? 'left' : 'right';
}
