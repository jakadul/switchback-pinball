// Assembles the complete 240Hz SWITCHBACK physics table from the layout blueprint and rule-owned
// interactive families (drop-target banks and Roundhouse scoop), plus the solid Turntable stone
// pier collider. Keeps solver wiring and ball lifecycle clean for match-state-machine.js.
import * as defaultLayout from '../table/switchback-table-layout.js';
import { createBall, placeBall, noteContact, recordTrail } from '../physics/ball-with-real-weight.js';
import {
  MATERIALS,
  collideCircle,
  createSegmentFamily,
  createSensorFamily,
  createSolver,
} from '../physics/fixed-step-collision-solver.js';
import { createFlipperFamily } from '../physics/flippers-that-snap.js';
import { createRubberFamily } from '../physics/rubber-posts-and-slingshots.js';
import { createBumperFamily } from '../physics/steam-dome-pop-bumpers.js';
import { createRampFamily } from '../physics/trestle-and-viaduct-ramp-rails.js';
import { createGuideFamily } from '../physics/predictable-inlane-guides.js';
import { createDrainFamily } from '../physics/canyon-drain-and-outlanes.js';
import { createPlungerFamily } from '../physics/plunger-and-skill-lane.js';

/** Solid stone pier beneath the central locomotive turntable. */
function createTurntablePierFamily(turntable) {
  return {
    kind: 'pier',
    turntable,
    collide(ball, events) {
      const hit = collideCircle(
        ball,
        turntable.x,
        turntable.y,
        turntable.pierRadius,
        MATERIALS.wood.restitution,
        MATERIALS.wood.friction,
      );
      if (hit >= 0) {
        noteContact(ball, 'turntable-pier');
        if (hit > 35) events.push({ type: 'pier-hit', id: 'turntable-pier', ballId: ball.id, speed: hit });
      }
    },
  };
}

/**
 * Build the complete 240Hz solver and all table families from layout + rule-owned families.
 */
export function assemblePhysicsTable(layoutInput, { dropBankFamily, scoopFamily }) {
  const layout = { ...defaultLayout, ...(layoutInput || {}) };

  const walls = createSegmentFamily('wall', layout.CABINET_WALLS, { eventSpeed: 45 });
  const flippers = createFlipperFamily(layout.FLIPPERS);
  const rubber = createRubberFamily(layout.SLINGSHOTS, layout.RUBBER_POSTS);
  const bumpers = createBumperFamily(layout.POP_BUMPERS);
  const ramps = createRampFamily(layout.RAMPS);
  const sensors = createSensorFamily(layout.SENSORS);
  // Note: guides MUST follow sensors so guides.sense() sees fresh inlane sensor events and governs speed.
  const guides = createGuideFamily(layout.GUIDES);
  const drain = createDrainFamily();
  const plunger = createPlungerFamily();
  const pier = createTurntablePierFamily(layout.TURNTABLE);

  const families = [
    walls,
    flippers,
    rubber,
    bumpers,
    dropBankFamily,
    pier,
    scoopFamily,
    ramps,
    sensors,
    guides,
    drain,
    plunger,
  ];
  const solver = createSolver(families);

  const balls = [];
  let nextBallId = 1;
  let trailTick = 0;

  function spawnBall(x = layout.BALL_START.x, y = layout.BALL_START.y, vx = 0, vy = 0) {
    const reusable = balls.find((b) => !b.active);
    if (reusable) {
      placeBall(reusable, x, y, vx, vy);
      reusable.age = 0;
      reusable.lastContact = '';
      reusable.contactAge = 0;
      return reusable;
    }
    const ball = createBall(nextBallId, x, y);
    nextBallId += 1;
    placeBall(ball, x, y, vx, vy);
    balls.push(ball);
    return ball;
  }

  function clearBalls() {
    for (const b of balls) {
      b.active = false;
      b.frozen = false;
      b.ramp = null;
    }
    plunger.state.autoQueue.length = 0;
  }

  function activeBalls() {
    return balls.filter((b) => b.active);
  }

  function findBall(id) {
    return balls.find((b) => b.id === id) ?? null;
  }

  function tickTrails() {
    trailTick += 1;
    if (trailTick % 4 !== 0) return; // record at 60Hz from 240Hz steps
    for (const b of balls) if (b.active) recordTrail(b);
  }

  return {
    layout,
    solver,
    walls,
    flippers,
    rubber,
    bumpers,
    ramps,
    sensors,
    guides,
    drain,
    plunger,
    pier,
    balls,
    spawnBall,
    clearBalls,
    activeBalls,
    findBall,
    tickTrails,
  };
}
