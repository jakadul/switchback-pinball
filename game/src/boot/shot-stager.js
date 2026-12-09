// The screenshot stager behind ?shot=cover|switchback|bridge-save|bonus|multiball|end (&seed=N).
// Each scene is reached by playing the real 480 Hz physics and the real rules forward, with a
// scripted player (staged-shot-moves.js) aiming the ball at shots. Scores, steam, locks, routes,
// combos, trophies, the bonus tally, every ball and every badge are what the game produced.
// The switchback and bridge-save scenes are shown as real replays: the scene is played once
// while its control inputs are recorded to tape, then played again on a fresh match with the
// tape supplying those inputs, so the REPLAY header's input counts are the tape's own.
import { createGameRules } from '../modes/match-state-machine.js';
import { placeBall } from '../physics/ball-with-real-weight.js';
import { TABLE } from '../core/math-and-constants.js';
import {
  SHOT_ENTRIES, clearRailBank, clearSteamBank, completeRoutes, cradleAndCatch, createActor, keepAlive,
  lightAlpine, lockCar, playShot, popDome, primary, sawEvent, startPlaying, stepFor, stepUntil,
} from './staged-shot-moves.js';
import { pointsDuring, popupsFor, watchScores } from './staged-shot-popups.js';

export const SHOT_NAMES = Object.freeze(['cover', 'switchback', 'bridge-save', 'bonus', 'multiball', 'end']);
const COVER = Object.freeze({ minSteam: 5, minScore: 400_000, locks: 2, routes: 2, climbZ: 4.5, maxShots: 18 });

function newScene(seed) {
  const rules = createGameRules(null, { seed, ballsPerMatch: 3 });
  return { rules, act: createActor(rules), scores: watchScores(rules) };
}

/**
 * The cover: a match in full swing. Real ball control, two routes ridden, the Summit Spiral,
 * the Coal Bunker, the A-L-P-I-N-E standups and the domes hit, two cars locked, steam built by
 * following the headlamp, then the ball fired up the Stone Viaduct and held mid-climb.
 */
function stageCover(seed) {
  const scene = newScene(seed);
  const { rules, act } = scene;
  startPlaying(act, seed);
  cradleAndCatch(act);
  // Bank, lock and saucer awards scale with steam, so they are collected first, at low pressure.
  lightAlpine(rules);
  for (let lock = 0; lock < COVER.locks; lock += 1) lockCar(rules);
  playShot(rules, 'coal-bunker', 1);
  completeRoutes(rules, COVER.routes);
  playShot(rules, 'summitSpiral');
  for (let shots = 0; shots < COVER.maxShots; shots += 1) {
    const s = rules.getSnapshot();
    if (s.steam.multiplier >= COVER.minSteam && s.score >= COVER.minScore) break;
    const lit = s.headlamp.litShotId;
    playShot(rules, SHOT_ENTRIES[lit] && lit !== 'roundhouse' ? lit : 'trestle');
  }
  popDome(rules, 'dome-east');
  const ball = primary(rules);
  if (ball) {
    const e = SHOT_ENTRIES.viaduct;
    placeBall(ball, e.x, e.y, e.vx, e.vy);
    stepUntil(rules, () => ball.ramp !== null && !ball.ramp.passedApex && ball.z > COVER.climbZ, 2);
  }
  return scene;
}

/** The switchback: make the Timber Trestle (the turntable swings), then climb the Stone Viaduct mid-swing. */
function playSwitchback(scene, seed) {
  const { rules, act } = scene;
  startPlaying(act, seed);
  const ball = primary(rules);
  if (!ball) return;
  const trestle = SHOT_ENTRIES.trestle;
  scene.scores.shotPoints = pointsDuring(scene.scores, () => {
    placeBall(ball, trestle.x, trestle.y, trestle.vx, trestle.vy);
    stepUntil(rules, trestle.until, 3);
  });
  // The player taps the right flipper as the trestle feeds the right inlane: a real recorded input.
  act(() => rules.setFlipper('right', true));
  stepFor(rules, 0.02);
  act(() => rules.setFlipper('right', false));
  const viaduct = SHOT_ENTRIES.viaduct;
  placeBall(ball, viaduct.x, viaduct.y, viaduct.vx, viaduct.vy);
  stepUntil(rules, () => ball.ramp !== null && ball.z > COVER.climbZ, 2);
}

/** The bridge save: build steam, send the ball down the middle, burn steam, catch the rebound mid-snap. */
function playBridgeSave(scene, seed) {
  const { rules, act } = scene;
  startPlaying(act, seed);
  playShot(rules, 'trestle');
  playShot(rules, 'viaduct');
  const ball = primary(rules);
  if (!ball) return;
  placeBall(ball, TABLE.centerX, 24, 0, -95);
  act(() => rules.burnSteamBridge());
  stepUntil(rules, sawEvent('bridge-save'), 1.5);
  stepFor(rules, 0.075);
  act(() => rules.setFlipper('left', true));
  stepFor(rules, 0.006);
}

/**
 * Play a scene twice: once recording its inputs, then on a fresh match with the recorded tape
 * driving those inputs. The second run is the one shown, with tape playback live.
 */
function asReplay(seed, play) {
  const recorded = newScene(seed);
  play(recorded, seed);
  const tape = recorded.rules.exportReplayTape();
  const shown = newScene(seed);
  const originalStart = shown.rules.startMatch;
  shown.rules.startMatch = (opts) => {
    originalStart(opts);
    shown.rules.startReplayPlayback(tape);
  };
  shown.act.replaying = true;
  play(shown, seed);
  return shown;
}

/** End of ball 1: a strong ball played, ball save allowed to run out, then a natural drain and the tally. */
function stageBonus(seed) {
  const scene = newScene(seed);
  const { rules, act } = scene;
  startPlaying(act, seed);
  completeRoutes(rules, 1);
  playShot(rules, 'summitSpiral');
  lightAlpine(rules);
  for (const id of ['dome-west', 'dome-summit', 'dome-signal-east']) popDome(rules, id);
  for (let shots = 0; shots < 10 && rules.getSnapshot().steam.multiplier < 5; shots += 1) playShot(rules, rules.getSnapshot().headlamp.litShotId === 'viaduct' ? 'viaduct' : 'trestle');
  for (let i = 0; i < 40 && rules.getSnapshot().tilt.ballSaveActive; i += 1) keepAlive(rules, 0.5);
  const ball = primary(rules);
  if (ball) placeBall(ball, TABLE.centerX, 22, 0, -160);
  stepUntil(rules, () => rules.getSnapshot().phase === 'end-of-ball', 4);
  stepUntil(rules, () => {
    const b = rules.getSnapshot().bonus;
    return b.active && b.lines.length >= (b.allLines?.length ?? 0) && b.totalBonus > 0;
  }, 8);
  return scene;
}

/**
 * Four-ball multiball for real: clear the S-T-E-A-M, R-A-I-L and A-L-P-I-N-E banks to launch
 * Switchyard Crossing 4-Ball, keep all four balls alive, then collect a ramp jackpot.
 */
function stageMultiball(seed) {
  const scene = newScene(seed);
  const { rules, act } = scene;
  startPlaying(act, seed);
  lightAlpine(rules);
  clearRailBank(rules);
  clearSteamBank(rules);
  keepAlive(rules, 1.6);
  for (const ramp of ['trestle', 'viaduct', 'summitSpiral']) {
    if (scene.scores.jackpot) break;
    playShot(rules, ramp, 0.05);
  }
  return scene;
}

const END_MIN_SCORE = 2_600_000;
const END_MAX_SHOTS = 24;

/**
 * End of the line: a heroic 1-ball match played honestly through real ball control, two Alpine
 * Routes, the Summit Spiral wireform, Coal Bunker Saucer, a real Burn-Steam Brass Bridge save,
 * and Top-5 Conductor scoring, then drained naturally through the Canyon Drain and tallied to Game Over.
 */
function stageEnd(seed) {
  const rules = createGameRules(null, { seed, ballsPerMatch: 1 });
  const scene = { rules, act: createActor(rules), scores: watchScores(rules) };
  const { act } = scene;
  startPlaying(act, seed, 1);
  cradleAndCatch(act);
  completeRoutes(rules, 2);
  playShot(rules, 'summitSpiral');
  playShot(rules, 'coal-bunker', 1);
  for (let shots = 0; shots < 10 && rules.getSnapshot().steam.multiplier < 4; shots += 1) {
    const lit = rules.getSnapshot().headlamp.litShotId;
    playShot(rules, SHOT_ENTRIES[lit] && lit !== 'roundhouse' ? lit : 'trestle');
  }
  const bridgeBall = primary(rules);
  if (bridgeBall) {
    placeBall(bridgeBall, TABLE.centerX, 24, 0, -95);
    act(() => rules.burnSteamBridge());
    stepUntil(rules, sawEvent('bridge-save'), 1.5);
    stepFor(rules, 0.1);
  }
  for (let shots = 0; shots < END_MAX_SHOTS; shots += 1) {
    const s = rules.getSnapshot();
    if (s.score >= END_MIN_SCORE) break;
    const lit = s.headlamp.litShotId;
    playShot(rules, SHOT_ENTRIES[lit] && lit !== 'roundhouse' ? lit : 'trestle');
    if (shots % 3 === 1) popDome(rules, 'dome-summit');
  }
  // Let opening ball-save and active Brass Bridge expire cleanly before draining naturally.
  for (let i = 0; i < 40; i += 1) {
    const s = rules.getSnapshot();
    if (!s.tilt.ballSaveActive && !s.bridge.active) break;
    keepAlive(rules, 0.5);
  }
  const ball = primary(rules);
  if (ball) placeBall(ball, TABLE.centerX, 20, 0, -160);
  stepUntil(rules, () => rules.getSnapshot().phase === 'game-over', 12);
  return scene;
}

/**
 * Build the named scene. Returns the live rules, the camera preset to frame it, the headline
 * focus for the HUD and the floating badges. Unknown names fall back to the cover.
 */
export function stageShot(name, seed = 1) {
  const shot = SHOT_NAMES.includes(name) ? name : 'cover';
  let scene;
  if (shot === 'cover') scene = stageCover(seed);
  else if (shot === 'switchback') scene = asReplay(seed, playSwitchback);
  else if (shot === 'bridge-save') scene = asReplay(seed, playBridgeSave);
  else if (shot === 'bonus') scene = stageBonus(seed);
  else if (shot === 'multiball') scene = stageMultiball(seed);
  else scene = stageEnd(seed);
  const { rules } = scene;
  rules.setPaused(true);
  const popups = popupsFor(shot, rules, scene.scores ?? {});
  return { name: shot, rules, camera: shot, focus: shot === 'end' || shot === 'bonus' ? null : shot, popups };
}
