// 12 focused Practice Shot Drills built on the real 240Hz physics table. Each drill places the
// steel ball on a realistic feed (inlane roll, plunger rest, center drop, or upper flipper feed),
// sets the headlamp target and required Steam level, and grades real execution until the drill
// goal is met.
import { TABLE } from '../core/math-and-constants.js';
import { BALL_START } from '../table/switchback-table-layout.js';

const CX = TABLE.centerX;

export const PRACTICE_DRILLS = Object.freeze([
  Object.freeze({
    id: 'forehand-trestle',
    title: 'FOREHAND TIMBER TRESTLE',
    difficulty: 'Starter',
    hint: 'Trap on the right flipper, then snap early to climb the left Timber Trestle ramp.',
    litShot: 'trestle',
    startSteamBars: 1,
    spawn: { x: 43.1, y: 27.5, vx: 0, vy: -72 },
    goal: { type: 'ramp', target: 'trestle', count: 2 },
    timeLimitSec: 35,
  }),
  Object.freeze({
    id: 'backhand-viaduct',
    title: 'BACKHAND STONE VIADUCT',
    difficulty: 'Intermediate',
    hint: 'Let the ball roll deep on the right flipper or feed left-to-right to clear the Stone Viaduct.',
    litShot: 'viaduct',
    startSteamBars: 1,
    spawn: { x: 5.5, y: 27.5, vx: 0, vy: -72 },
    goal: { type: 'ramp', target: 'viaduct', count: 2 },
    timeLimitSec: 35,
  }),
  Object.freeze({
    id: 'cross-trestle-switchback',
    title: 'CROSS-TRESTLE SWITCHBACK',
    difficulty: 'Pro',
    hint: 'Shoot Timber Trestle, catch the right-inlane feed, then immediately climb Stone Viaduct.',
    litShot: 'trestle',
    startSteamBars: 2,
    spawn: { x: 43.1, y: 27.5, vx: 0, vy: -75 },
    goal: { type: 'cross-ramp', count: 1 },
    timeLimitSec: 40,
  }),
  Object.freeze({
    id: 'tunnel-orbit-whip',
    title: 'TUNNEL ORBIT LOOP',
    difficulty: 'Starter',
    hint: 'Rip the ball up the far-left Tunnel Orbit from the right flipper to whip the Signal Spinner.',
    litShot: 'tunnel',
    startSteamBars: 1,
    spawn: { x: 43.1, y: 28, vx: 0, vy: -78 },
    goal: { type: 'shot', target: 'tunnel', count: 2 },
    timeLimitSec: 35,
  }),
  Object.freeze({
    id: 'gorge-orbit-feed',
    title: 'GORGE ORBIT SHOT',
    difficulty: 'Starter',
    hint: 'Late-flip from the left flipper to send the ball clean up the right Gorge Orbit.',
    litShot: 'gorge',
    startSteamBars: 1,
    spawn: { x: 5.5, y: 28, vx: 0, vy: -78 },
    goal: { type: 'shot', target: 'gorge', count: 2 },
    timeLimitSec: 35,
  }),
  Object.freeze({
    id: 'roundhouse-scoop-lock',
    title: 'ROUNDHOUSE CENTER LOCK',
    difficulty: 'Intermediate',
    hint: 'Aim dead-center between the drop bank caps into the Roundhouse scoop to couple a coach.',
    litShot: 'roundhouse',
    startSteamBars: 2,
    spawn: { x: 5.5, y: 27, vx: 0, vy: -70 },
    goal: { type: 'shot', target: 'roundhouse', count: 2 },
    timeLimitSec: 40,
  }),
  Object.freeze({
    id: 'plunger-skill-shot',
    title: 'PLUNGER SKILL SHOT',
    difficulty: 'Starter',
    hint: 'Pull Space/Down to ~65% draw and release to drop gently into the flashing top Summit lane.',
    litShot: 'trestle',
    startSteamBars: 0,
    spawn: { x: BALL_START.x, y: BALL_START.y, vx: 0, vy: 0 },
    goal: { type: 'skill-shot', count: 1 },
    timeLimitSec: 30,
  }),
  Object.freeze({
    id: 'bridge-save-timing',
    title: 'BRASS BRIDGE TIMING',
    difficulty: 'Starter',
    hint: 'A ball drops straight down the middle! Hit B or E early (0.18s rise) to burn 2 Steam and bounce it back.',
    litShot: 'roundhouse',
    startSteamBars: 3,
    spawn: { x: CX, y: 42, vx: 0, vy: -85 },
    goal: { type: 'bridge-save', count: 1 },
    timeLimitSec: 25,
  }),
  Object.freeze({
    id: 'live-catch-trap',
    title: 'LIVE CATCH & CRADLE',
    difficulty: 'Pro',
    hint: 'Hold a flipper fully raised just before a fast ball arrives to absorb its energy into a Live Catch or Cradle.',
    litShot: 'trestle',
    startSteamBars: 1,
    spawn: { x: 18.5, y: 46, vx: 0, vy: -165 },
    goal: { type: 'control', count: 1 },
    timeLimitSec: 30,
  }),
  Object.freeze({
    id: 'steam-drop-sweep',
    title: 'S-T-E-A-M BANK SWEEP',
    difficulty: 'Intermediate',
    hint: 'Knock down 3 targets on the center S-T-E-A-M drop bank guarding the Roundhouse.',
    litShot: 'roundhouse',
    startSteamBars: 1,
    spawn: { x: 5.5, y: 27.5, vx: 0, vy: -74 },
    goal: { type: 'drop-bank-hits', target: 'steam', count: 3 },
    timeLimitSec: 40,
  }),
  Object.freeze({
    id: 'rail-drop-sweep',
    title: 'R-A-I-L BANK SWEEP',
    difficulty: 'Intermediate',
    hint: 'Backhand or cross-shoot 3 targets on the left R-A-I-L drop bank to supercharge the Spinner.',
    litShot: 'tunnel',
    startSteamBars: 1,
    spawn: { x: 43.1, y: 27.5, vx: 0, vy: -74 },
    goal: { type: 'drop-bank-hits', target: 'rail', count: 3 },
    timeLimitSec: 40,
  }),
  Object.freeze({
    id: 'express-upper-flipper',
    title: 'EXPRESS UPPER FLIPPER',
    difficulty: 'Pro',
    hint: 'Use the right button to snap the upper Express flipper (y=68) and drive the ball across to the Trestle or domes.',
    litShot: 'trestle',
    startSteamBars: 2,
    spawn: { x: 43.2, y: 78, vx: -12, vy: -65 },
    goal: { type: 'bumper-or-ramp', count: 2 },
    timeLimitSec: 35,
  }),
]);

export function createPracticeDrillRunner() {
  const state = {
    activeDrill: null,
    progress: 0,
    attempts: 0,
    timeLeft: 0,
    passed: false,
    failed: false,
    completedIds: new Set(),
  };

  function start(drillIdOrIndex) {
    const drill =
      typeof drillIdOrIndex === 'number'
        ? PRACTICE_DRILLS[drillIdOrIndex]
        : PRACTICE_DRILLS.find((d) => d.id === drillIdOrIndex);
    if (!drill) return null;
    state.activeDrill = drill;
    state.progress = 0;
    state.attempts = 1;
    state.timeLeft = drill.timeLimitSec;
    state.passed = false;
    state.failed = false;
    return drill;
  }

  function recordEvent(kind, payload = {}) {
    const d = state.activeDrill;
    if (!d || state.passed || state.failed) return { progressed: false, passed: false };

    const g = d.goal;
    let matched = false;
    if (g.type === 'ramp' && kind === 'ramp-made' && payload.id === g.target) matched = true;
    else if (g.type === 'cross-ramp' && kind === 'cross-ramp') matched = true;
    else if (g.type === 'shot' && kind === 'shot' && payload.id === g.target) matched = true;
    else if (g.type === 'skill-shot' && kind === 'skill-shot') matched = true;
    else if (g.type === 'bridge-save' && kind === 'bridge-save') matched = true;
    else if (g.type === 'control' && (kind === 'live-catch' || kind === 'cradle' || kind === 'drop-catch')) matched = true;
    else if (g.type === 'drop-bank-hits' && kind === 'drop-target' && payload.bank === g.target) matched = true;
    else if (g.type === 'bumper-or-ramp' && (kind === 'bumper' || kind === 'ramp-made')) matched = true;

    if (!matched) return { progressed: false, passed: false };

    state.progress += 1;
    if (state.progress >= g.count) {
      state.passed = true;
      state.completedIds.add(d.id);
      return { progressed: true, passed: true, drill: d };
    }
    return { progressed: true, passed: false, drill: d };
  }

  function onDrillDrain() {
    if (!state.activeDrill || state.passed) return false;
    state.attempts += 1;
    return true; // caller re-serves the ball to drill.spawn while timer remains
  }

  function update(dt) {
    if (!state.activeDrill || state.passed || state.failed) return { failed: false };
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft === 0) {
      state.failed = true;
      return { failed: true, drill: state.activeDrill };
    }
    return { failed: false };
  }

  function stop() {
    state.activeDrill = null;
    state.progress = 0;
    state.timeLeft = 0;
    state.passed = false;
    state.failed = false;
  }

  function snapshot() {
    const d = state.activeDrill;
    return {
      active: d !== null,
      drill: d,
      progress: state.progress,
      goalCount: d ? d.goal.count : 0,
      attempts: state.attempts,
      timeLeft: state.timeLeft,
      passed: state.passed,
      failed: state.failed,
      completedCount: state.completedIds.size,
      totalDrills: PRACTICE_DRILLS.length,
      catalog: PRACTICE_DRILLS.map((item) => ({
        id: item.id,
        title: item.title,
        difficulty: item.difficulty,
        completed: state.completedIds.has(item.id),
      })),
    };
  }

  return {
    start,
    recordEvent,
    onDrillDrain,
    update,
    stop,
    snapshot,
  };
}
