// Assembles the complete 480Hz SWITCHBACK physics table from the layout blueprint and rule-owned
// interactive families (drop-target banks and Roundhouse scoop), plus the solid Turntable stone
// pier, upper-right Coal Bunker kickout saucer, and six A-L-P-I-N-E standup targets.
import { BALL, PHYSICS } from '../core/math-and-constants.js';
import * as defaultLayout from '../table/switchback-table-layout.js';
import { createBall, placeBall, noteContact, recordTrail } from '../physics/ball-with-real-weight.js';
import {
  MATERIALS,
  collideCircle,
  collideSegment,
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

/** Upper-right Coal Bunker kickout saucer with real capture, hold pause, and directional eject. */
function createCoalBunkerSaucerFamily(def) {
  const { scoop, ejectTo, holdSec = 0.55, ejectSpeed = 162, reentryCooldownSec = 0.65 } = def;
  const ejLen = Math.hypot(ejectTo[0], ejectTo[1]) || 1;
  const ejX = ejectTo[0] / ejLen;
  const ejY = ejectTo[1] / ejLen;

  const state = {
    heldBall: null,
    holdTimer: 0,
    cooldown: 0,
    flash: 0,
    hits: 0,
    hitsThisBall: 0,
  };

  function ejectHeld(events) {
    const ball = state.heldBall;
    if (!ball) return;
    const jitter = ((state.hits % 3) - 1) * 0.05;
    const angle = Math.atan2(ejY, ejX) + jitter;
    ball.x = scoop.x + Math.cos(angle) * (scoop.r + BALL.radius * 0.65);
    ball.y = scoop.y + Math.sin(angle) * (scoop.r + BALL.radius * 0.65);
    ball.z = 0;
    ball.vx = Math.cos(angle) * ejectSpeed;
    ball.vy = Math.sin(angle) * ejectSpeed;
    ball.frozen = false;
    state.heldBall = null;
    state.holdTimer = 0;
    state.cooldown = reentryCooldownSec;
    events.push({ type: 'saucer-eject', id: def.id, ballId: ball.id });
  }

  return {
    kind: 'saucer',
    id: def.id,
    scoop,
    state,
    collide(ball, events) {
      if (state.heldBall || state.cooldown > 0 || ball.ramp || ball.frozen) return;
      const dx = ball.x - scoop.x;
      const dy = ball.y - scoop.y;
      const reach = scoop.r + 0.35;
      if (dx * dx + dy * dy > reach * reach) return;
      ball.x = scoop.x;
      ball.y = scoop.y;
      ball.vx = 0;
      ball.vy = 0;
      ball.frozen = true;
      state.heldBall = ball;
      state.holdTimer = holdSec;
      state.flash = 0.65;
      state.hits += 1;
      state.hitsThisBall += 1;
      noteContact(ball, `saucer:${def.id}`);
      events.push({ type: 'coal-bunker-saucer', id: def.id, ballId: ball.id, hits: state.hits });
    },
    update(dt, events = []) {
      state.cooldown = Math.max(0, state.cooldown - dt);
      state.flash = Math.max(0, state.flash - dt);
      if (state.heldBall) {
        state.holdTimer -= dt;
        if (state.holdTimer <= 0) ejectHeld(events);
      }
    },
    resetForNewBall() {
      state.heldBall = null;
      state.holdTimer = 0;
      state.cooldown = 0;
      state.flash = 0;
      state.hitsThisBall = 0;
    },
    resetAll() {
      state.heldBall = null;
      state.holdTimer = 0;
      state.cooldown = 0;
      state.flash = 0;
      state.hits = 0;
      state.hitsThisBall = 0;
    },
    snapshot() {
      return {
        id: def.id,
        label: def.label,
        scoop,
        holdingBall: state.heldBall !== null,
        holdTimer: state.holdTimer,
        flash: state.flash,
        hits: state.hits,
        hitsThisBall: state.hitsThisBall,
      };
    },
  };
}

/** Six A-L-P-I-N-E standup targets along the left (A-L-P) and right (I-N-E) playfield walls. */
function createStandupTargetFamily(defs) {
  const targets = defs.map((d) => ({
    ...d,
    lit: false,
    flash: 0,
    cooldown: 0,
    hits: 0,
  }));
  let completions = 0;
  let totalHits = 0;

  return {
    kind: 'standup-target',
    targets,
    collide(ball, events) {
      const mat = MATERIALS.target;
      for (const t of targets) {
        const hit = collideSegment(ball, t, mat.restitution, mat.friction);
        if (hit < 0) continue;
        noteContact(ball, t.id);
        if (hit < 10 || t.cooldown > 0) continue;
        t.cooldown = 0.14;
        t.flash = 0.55;
        t.hits += 1;
        totalHits += 1;
        const wasLit = t.lit;
        t.lit = true;
        const allLit = targets.every((item) => item.lit);
        let bankCompleted = false;
        if (allLit) {
          completions += 1;
          bankCompleted = true;
          for (const item of targets) {
            item.lit = false;
            item.flash = 0.9;
          }
        }
        events.push({
          type: 'standup-target',
          id: t.id,
          letter: t.letter,
          bank: t.bank,
          side: t.side,
          wasLit,
          bankCompleted,
          completions,
          ballId: ball.id,
          speed: hit,
        });
      }
    },
    update(dt) {
      for (const t of targets) {
        t.cooldown = Math.max(0, t.cooldown - dt);
        t.flash = Math.max(0, t.flash - dt);
      }
    },
    resetForNewBall() {
      for (const t of targets) {
        t.cooldown = 0;
        t.flash = 0;
      }
    },
    resetAll() {
      completions = 0;
      totalHits = 0;
      for (const t of targets) {
        t.lit = false;
        t.flash = 0;
        t.cooldown = 0;
        t.hits = 0;
      }
    },
    snapshot() {
      const litCount = targets.filter((t) => t.lit).length;
      return {
        word: 'ALPINE',
        litCount,
        totalTargets: targets.length,
        completions,
        totalHits,
        targets: targets.map((t) => ({
          id: t.id,
          letter: t.letter,
          bank: t.bank,
          side: t.side,
          lit: t.lit,
          flash: t.flash,
          hits: t.hits,
          ax: t.ax,
          ay: t.ay,
          bx: t.bx,
          by: t.by,
        })),
      };
    },
  };
}

/**
 * Build the complete 480Hz solver and all table families from layout + rule-owned families.
 */
export function assemblePhysicsTable(layoutInput, { dropBankFamily, scoopFamily }) {
  const layout = { ...defaultLayout, ...(layoutInput || {}) };

  const walls = createSegmentFamily('wall', layout.CABINET_WALLS, { eventSpeed: 45 });
  const flippers = createFlipperFamily(layout.FLIPPERS);
  const rubber = createRubberFamily(layout.SLINGSHOTS, layout.RUBBER_POSTS);
  const bumpers = createBumperFamily(layout.POP_BUMPERS);
  const ramps = createRampFamily(layout.RAMPS);
  const standups = createStandupTargetFamily(layout.STANDUP_TARGETS ?? defaultLayout.STANDUP_TARGETS);
  const coalBunker = createCoalBunkerSaucerFamily(layout.COAL_BUNKER ?? defaultLayout.COAL_BUNKER);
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
    standups,
    pier,
    scoopFamily,
    coalBunker,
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
  const trailMod = Math.max(1, PHYSICS.substepsPerFrame60 ?? 8);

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
    if (trailTick % trailMod !== 0) return; // record at 60Hz from 480Hz steps
    for (const b of balls) if (b.active) recordTrail(b);
  }

  return {
    layout,
    solver,
    walls,
    flippers,
    rubber,
    bumpers,
    standups,
    coalBunker,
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
