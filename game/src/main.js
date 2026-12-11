// SWITCHBACK, an alpine mountain railway pinball table in 3D. The ball hauls a freight train: every
// ramp couples one more car behind it, the Roundhouse takes delivery at the live steam multiplier,
// and a drain with cars in tow is a runaway that loses the load. Every ramp also turns the
// turntable: follow the headlamp to build steam, burn steam to save your ball.
//
// This file boots the game. It imports the table in reading order (the freight rule and its cars,
// the layout, then the physics that plays on it, the rules that score it, the toys, the 3D scene,
// the HUD, sound, input and screens), steps the physics at a fixed 480 Hz under a 60 fps render loop, and routes input.
// ?shot=cover|switchback|bridge-save|bonus|multiball|end&seed=N stages a real scene for a screenshot.
import './rules/freight-consist-haul-or-deliver.js';
import './render3d/freight-cars-behind-the-ball.js';
import './table/switchback-table-layout.js';
import './physics/fixed-step-collision-solver.js';
import './physics/ball-with-real-weight.js';
import './physics/flippers-that-snap.js';
import './physics/steam-dome-pop-bumpers.js';
import './physics/trestle-and-viaduct-ramp-rails.js';
import './physics/predictable-inlane-guides.js';
import './physics/canyon-drain-and-outlanes.js';
import './physics/plunger-and-skill-lane.js';
import './physics/rubber-posts-and-slingshots.js';
import './rules/headlamp-picks-the-lit-shot.js';
import './rules/switchback-route-sequence.js';
import './rules/steam-pressure-multiplier.js';
import './rules/burn-steam-bridge-save.js';
import './rules/left-kickback-relight.js';
import './rules/roundhouse-car-locks.js';
import './rules/drop-target-banks-logic.js';
import './rules/top-rollover-lane-change.js';
import './rules/skill-shot-and-combo-chains.js';
import './rules/live-catch-and-cradle-tracker.js';
import './rules/ball-save-and-tilt.js';
import './rules/end-of-ball-bonus-tally.js';
import './combos/alpine-combo-catalog-three-shot.js';
import './multiballs/multiball-mode-manager.js';
import './wizards/wizard-qualification-tracker.js';
import './timetables/alpine-timetable-engine.js';
import './trophies/alpine-trophies-catalog.js';
import './replay/recorded-control-tape.js';
import './modes/express-multiball.js';
import './modes/jackpot-on-lit-ramps.js';
import './modes/summit-wizard-mode.js';
import './modes/sixteen-table-challenges.js';
import './modes/conductor-leaderboard-and-grades.js';
import { createTurntable } from './toys/rotating-turntable.js';
import { createLocomotive } from './toys/locomotive-with-headlamp-beam.js';
import { createDrainBridge } from './toys/raising-drain-bridge.js';
import { createStage } from './render3d/cabinet-and-gorge-scene.js';
import { createLightingRig } from './render3d/dusk-lighting-rig.js';
import { createPlayfield } from './render3d/topo-map-playfield-art.js';
import { createRampModels } from './render3d/ramp-models.js';
import { createTargetsAndFlippers } from './render3d/table-targets-and-flippers.js';
import { createChromeBalls } from './render3d/chrome-ball-and-trail.js';
import { createFreightCars } from './render3d/freight-cars-behind-the-ball.js';
import { createSignalInserts } from './lights/railway-signal-inserts.js';
import { createRouteArrows } from './lights/lit-route-arrows.js';
import './audio/flipper-and-rubber-sounds.js';
import './audio/steam-whistle-synth.js';
import './modes/alpine-routes-mission-engine.js';
import './modes/twelve-practice-shot-drills.js';
import { createCameraRig } from './render3d/camera-fills-the-frame.js';
import { createScorePanel } from './hud/giant-score-and-best.js';
import { createShotPanel } from './hud/next-shot-route-map.js';
import { createKeepAlivePanel } from './hud/keep-alive-gauge.js';
import { createCalloutStrips, createPlayfieldPopups } from './hud/rule-callout-strip.js';
import { createSoundRouter } from './boot/event-sound-router.js';
import { createPlayfieldControls } from './input/flippers-nudge-and-action-key.js';
import { createStatusAnnouncer } from './input/accessibility-status-announcer.js';
import { createAttractMenu } from './screens/attract-and-mode-menu.js';
import { createEndScreens } from './screens/end-of-ball-and-gameover.js';
import { createDrillDrawer } from './screens/drill-and-challenge-drawer.js';
import { createGameRules } from './modes/match-state-machine.js';
import { stageShot } from './boot/shot-stager.js';
import { createOperatorPresetsModal } from './screens/operator-presets-modal.js';
import { createShotTelemetryInspector } from './screens/shot-telemetry-inspector.js';
import { createRulesAlmanacOverlay } from './screens/rules-almanac-overlay.js';

const MAX_FRAME = 0.1;
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (Date.now() >>> 0) % 100000;

/** Every 3D part of the table, built once and updated from the snapshot each frame. */
function buildView(canvas) {
  const stage = createStage(canvas);
  const lights = createLightingRig(stage.scene);
  createPlayfield(stage.root);
  const turntable = createTurntable(stage.root);
  const parts = {
    stage,
    lights,
    turntable,
    locomotive: createLocomotive(stage.root, turntable),
    bridge: createDrainBridge(stage.root),
    hardware: createRampModels(stage.root),
    targets: createTargetsAndFlippers(stage.root),
    signals: createSignalInserts(stage.root),
    arrows: createRouteArrows(stage.root),
    balls: createChromeBalls(stage.root, stage.renderer),
    freight: createFreightCars(stage.root),
    cameraRig: createCameraRig(16 / 10),
  };
  return parts;
}

function drawView(view, snap, physics, time, dt) {
  const shake = view.lights.update(snap, physics, time);
  view.stage.update(snap, physics);
  view.turntable.update(snap, dt);
  view.locomotive.update(snap, time);
  view.bridge.update(snap, time);
  view.hardware.update(snap, physics, time);
  view.targets.update(snap, physics, time);
  view.signals.update(snap, physics, time);
  view.arrows.update(snap, physics, time);
  view.balls.update(snap);
  view.freight.update(snap);
  view.cameraRig.update(dt, shake);
  view.stage.render(view.cameraRig.camera);
}

function fitToWindow(view, canvas) {
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  view.stage.resize(w, h);
  view.cameraRig.setAspect(w / h);
}

function buildHud(host) {
  return {
    score: createScorePanel(host),
    shot: createShotPanel(host),
    alive: createKeepAlivePanel(host),
    strips: createCalloutStrips(host),
    popups: createPlayfieldPopups(host),
  };
}

function updateHud(hud, snap, focus) {
  hud.score.update(snap);
  hud.shot.update(snap);
  hud.alive.update(snap);
  hud.strips.update(snap, focus);
}

/** A staged screenshot scene: build it, paint two frames, then flag it ready for the capture. */
function runShot(name, view, hud, screensHost) {
  const staged = stageShot(name, seed);
  const snap = staged.rules.getSnapshot();
  const physics = staged.rules.physics;
  view.cameraRig.focus(staged.camera, true);
  hud.popups.show(staged.popups ?? []);
  const ends = createEndScreens(screensHost, () => {});
  let frames = 0;
  const paint = () => {
    drawView(view, snap, physics, 4 + frames / 60, 1 / 60);
    updateHud(hud, snap, staged.focus);
    hud.popups.update(view.cameraRig.camera);
    ends.update(snap);
    frames += 1;
    if (frames < 2) requestAnimationFrame(paint);
    else {
      window.__SWITCHBACK_READY__ = true;
      window.__shotReady = true;
    }
  };
  requestAnimationFrame(paint);
}

/** Live play: input, fixed-step physics under the render loop, HUD, sound and screens. */
function runGame(view, hud, screensHost, statusEl) {
  const rules = createGameRules(null, { seed, ballsPerMatch: 3 });
  const sound = createSoundRouter();
  const announcer = createStatusAnnouncer({ element: statusEl });
  announcer.attachToRules(rules);
  rules.onEvent((e) => sound.play(e, latest));
  let latest = rules.getSnapshot();
  const play = () => {
    menu.hide();
    drawer.hide();
    rules.startMatch({ ballsPerMatch: 3, seed });
  };
  const drawer = createDrillDrawer(screensHost, {
    startDrill: (id) => { menu.hide(); drawer.hide(); rules.startDrill(id); },
    close: () => { drawer.hide(); if (latest.phase === 'attract') menu.show(); },
  });
  const menu = createAttractMenu(screensHost, {
    play,
    drills: () => { menu.hide(); drawer.show('drills'); },
    challenges: () => { menu.hide(); drawer.show('challenges'); },
  });
  const ends = createEndScreens(screensHost, play, {
    enableInitials: true,
    onSaveInitials: (tag) => {
      rules.setPlayerInitials(tag);
      latest = rules.getSnapshot();
    },
  });
  const syncOverlayPause = () => {
    const anyModal = operatorModal.visible || telemetryInspector.visible || rulesAlmanac.visible;
    rules.setPaused(anyModal);
  };
  const operatorModal = createOperatorPresetsModal(screensHost, {
    onSelectPreset: (id) => {
      rules.setOperatorPreset(id);
      latest = rules.getSnapshot();
    },
    onSelectRubber: (id) => {
      rules.setRubberProfile(id);
      latest = rules.getSnapshot();
    },
    onClose: syncOverlayPause,
  });
  const telemetryInspector = createShotTelemetryInspector(screensHost, { onClose: syncOverlayPause });
  const rulesAlmanac = createRulesAlmanacOverlay(screensHost, { onClose: syncOverlayPause });
  menu.show();
  const controls = createPlayfieldControls({
    onFirstGesture: () => sound.unlock(),
    onFlipper: (side, pressed) => rules.setFlipper(side, pressed),
    onPlungerHeld: (held) => rules.setPlungerHeld(held),
    onBridgeSave: () => rules.burnSteamBridge(),
    onNudge: (dx, dy) => rules.nudge(dx, dy),
  });
  controls.attach(window, view.stage.renderer.domElement);
  window.addEventListener('keydown', (e) => {
    sound.unlock();
    if (operatorModal.handleKey(e.code)) {
      if (operatorModal.visible) { telemetryInspector.hide(); rulesAlmanac.hide(); }
      syncOverlayPause();
      e.preventDefault();
    } else if (telemetryInspector.handleKey(e.code)) {
      if (telemetryInspector.visible) { operatorModal.hide(); rulesAlmanac.hide(); }
      syncOverlayPause();
      e.preventDefault();
    } else if (rulesAlmanac.handleKey(e.code)) {
      if (rulesAlmanac.visible) { operatorModal.hide(); telemetryInspector.hide(); }
      syncOverlayPause();
      e.preventDefault();
    } else if (menu.handleKey(e.code) || drawer.handleKey(e.code) || ends.handleKey(e.code)) e.preventDefault();
    else if (e.code === 'KeyP') rules.togglePause();
    else if (e.code === 'KeyM') sound.toggleMute();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      controls.releaseAll();
      rules.setPaused(true);
    }
  });
  window.addEventListener('blur', () => controls.releaseAll());

  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    rules.step(dt);
    latest = rules.getSnapshot();
    view.cameraRig.focus(latest.multiball?.active ? 'multiball' : 'play');
    drawView(view, latest, rules.physics, now / 1000, dt);
    updateHud(hud, latest, null);
    ends.update(latest);
    drawer.update(latest);
    operatorModal.update(latest);
    telemetryInspector.update(latest);
    sound.frame(latest);
  };
  requestAnimationFrame(frame);
}

function boot() {
  const canvas = document.getElementById('game');
  const hudHost = document.getElementById('hud');
  const screensHost = document.getElementById('screens');
  const view = buildView(canvas);
  fitToWindow(view, canvas);
  window.addEventListener('resize', () => fitToWindow(view, canvas));
  const hud = buildHud(hudHost);
  if (shotName) runShot(shotName, view, hud, screensHost);
  else runGame(view, hud, screensHost, document.getElementById('status'));
}

try {
  boot();
} catch (err) {
  const status = document.getElementById('status');
  if (status) status.textContent = 'SWITCHBACK could not start: WebGL is unavailable in this browser.';
  document.body.dataset.failed = 'true';
  console.error('switchback: boot failed', err);
}
