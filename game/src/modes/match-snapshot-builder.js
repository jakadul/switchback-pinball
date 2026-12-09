// Match Snapshot Builder, live Metrics Collector, and dynamic `TABLE_SCOPE_COUNTS` metadata
// extracted from `match-state-machine.js`. Every count in `TABLE_SCOPE_COUNTS` is computed
// directly from live module arrays and constants (zero hardcoded fake numbers) so HUD V6,
// almanac overlays, and verification scripts read the exact implemented hardware and rule scope.
import { PHYSICS, TABLE } from '../core/math-and-constants.js';
import {
  FLIPPERS,
  POP_BUMPERS,
  RAMPS,
  NAMED_SHOTS,
  DROP_BANKS,
  STANDUP_TARGETS,
  SPINNERS,
  SAUCERS,
} from '../table/switchback-table-layout.js';
import { predictFeed } from '../physics/predictable-inlane-guides.js';
import { ALPINE_ROUTES } from './route-catalog-six-lines.js';
import { ALL_TWENTY_FOUR_DRILLS } from './twelve-practice-shot-drills.js';
import { ALL_ALPINE_COMBOS } from '../combos/alpine-combo-catalog-three-shot.js';
import { MULTIBALL_MODES } from '../multiballs/multiball-mode-manager.js';
import { WIZARD_MODES } from '../wizards/wizard-qualification-tracker.js';
import { ALPINE_TIMETABLE_LEGS } from '../timetables/alpine-timetable-engine.js';
import { STATION_AWARDS } from '../timetables/station-awards-catalog.js';
import { ALL_ALPINE_TROPHIES } from '../trophies/alpine-trophies-catalog.js';
import { CONDUCTOR_RANKS } from '../trophies/conductor-twenty-four-ranks.js';
import { BONUS_LADDER_TIERS } from '../trophies/bonus-10x-multiplier-ladder.js';
import { buildReplayHudSummary } from '../replay/replay-hud-summary.js';

/** Exact dynamically derived counts of every real playfield & rule system in SWITCHBACK. */
export const TABLE_SCOPE_COUNTS = Object.freeze({
  flippers: FLIPPERS.length,
  bumpers: POP_BUMPERS.length,
  ramps: RAMPS.length,
  namedShots: NAMED_SHOTS.length,
  physicsHz: PHYSICS.hz,
  routes: ALPINE_TIMETABLE_LEGS.length,
  routeLines: ALPINE_ROUTES.length,
  multiballs: MULTIBALL_MODES.length,
  wizards: WIZARD_MODES.length,
  combos: ALL_ALPINE_COMBOS.length,
  stationAwards: STATION_AWARDS.length,
  trophies: ALL_ALPINE_TROPHIES.length,
  drills: ALL_TWENTY_FOUR_DRILLS.length,
  conductorRanks: CONDUCTOR_RANKS.length,
  bonusMaxX: BONUS_LADDER_TIERS.length,
  dropTargets: DROP_BANKS.steam.length + DROP_BANKS.rail.length,
  standupTargets: STANDUP_TARGETS.length,
  spinners: SPINNERS.length,
  saucers: SAUCERS.length,
});

/** Gather live match telemetry metrics used by the 16 Table Challenges and 40 Alpine Trophies. */
export function collectMatchMetrics(ctx) {
  const {
    physics,
    match,
    steam,
    dropBanks,
    control,
    spinner,
    skillCombo,
    roundhouse,
    bridgeSave,
    kickback,
    jackpots,
    sequence,
    wizard,
    alpineCombos,
    multiballManager,
    wizardTracker,
    timetables,
    accolades,
  } = ctx;

  const st = steam.snapshot();
  const db = dropBanks.snapshot();
  const ctrl = control.snapshot();
  const sp = spinner.snapshot();
  const sk = skillCombo.snapshot();
  const rh = roundhouse.snapshot();
  const br = bridgeSave.snapshot();
  const kb = kickback.snapshot();
  const jp = jackpots.snapshot();
  const seq = sequence.snapshot();
  const wz = wizard.snapshot();
  const ac = alpineCombos.snapshot();
  const mbMgr = multiballManager.snapshot();
  const wzMgr = wizardTracker.snapshot();
  const tt = timetables.snapshot();
  const standups = physics.standups.snapshot();
  const coal = physics.coalBunker.snapshot();
  const ladder = accolades.snapshot({}, match.score).bonusLadder;

  const modeStarts = (id) => mbMgr.modes.find((m) => m.id === id)?.starts ?? 0;
  const wizRuns = (id) => {
    const entry = wzMgr.modes.find((m) => m.id === id);
    return entry ? entry.completedCount + (entry.active ? 1 : 0) : 0;
  };

  return {
    score: match.score,
    litShots: match.litShotsTotal,
    switchbackLaps: seq.laps,
    peakSteam: st.peakMultiplier,
    bridgeSaves: br.savesTotal,
    kickbackRelights: kb.relightsTotal,
    steamBanks: db.steam.completions,
    railBanks: db.rail.completions,
    alpineSweeps: standups.completions,
    skillShots: sk.skillShotsTotal,
    controlSkills: ctrl.totalSkills,
    bestCombo: Math.max(sk.bestCombo, ac.bestShotChain),
    spinnerSpins: sp.spinsTotal,
    gorgeSpinnerSpins: sp.spinners?.gorgeSpinner?.spinsTotal ?? 0,
    carsLocked: rh.totalLocksAllGame,
    multiballs: Math.max(rh.multiballsStarted, mbMgr.totalStarted),
    distinctMultiballs: mbMgr.distinctPlayedCount,
    coalStokerStarts: modeStarts('coal-bunker-stoker'),
    overpressureStarts: modeStarts('overpressure-steam-frenzy'),
    switchyardStarts: modeStarts('switchyard-crossing-4ball'),
    avalancheStarts: modeStarts('avalanche-rescue-4ball'),
    doubleJackpots: jp.doubleJackpotsCollected,
    wizardRuns: wz.completedCount + (wz.active ? 1 : 0) + wzMgr.totalCompleted + (wzMgr.active ? 1 : 0),
    glacierWizardRuns: wizRuns('glacier-midnight-express'),
    avalancheWizardRuns: wizRuns('avalanche-rescue-run'),
    grandFinaleRuns: wizRuns('grand-trans-alpine-finale'),
    summitSpirals: match.summitSpiralsTotal,
    coalBunkers: coal.hits,
    signalDomeHits: physics.bumpers.signalHits(),
    namedCombosDiscovered: ac.discoveredCount,
    threeShotCombos: ac.threeShotHits,
    timetableLegsCompleted: tt.completedLegs,
    peakBonusMultiplier: ladder.peakXThisMatch,
  };
}

/** Assemble the complete immutable-style frame snapshot for HUD, 3D scene, audio and diagnostics. */
export function buildMatchSnapshot(ctx) {
  const {
    physics,
    match,
    headlamp,
    sequence,
    steam,
    bridgeSave,
    kickback,
    roundhouse,
    ballSaveTilt,
    dropBanks,
    topLanes,
    skillCombo,
    control,
    spinner,
    bonusTally,
    routes,
    multiball,
    wizard,
    challenges,
    drills,
    leaderboard,
    recentCallouts,
    telemetryAudit,
    mechanics,
    alpineCombos,
    multiballManager,
    wizardTracker,
    timetables,
    accolades,
    replayTape,
    tapePlayback,
  } = ctx;

  const active = physics.activeBalls();
  const primaryBall = active[0] ?? null;
  const metrics = collectMatchMetrics(ctx);
  const accoladeSnap = accolades.snapshot(metrics, match.score);
  const routesSnap = routes.snapshot();
  const steamSnap = steam.snapshot();
  const controlSnap = control.snapshot();
  const rhSnap = roundhouse.snapshot();
  const wizardSnap = wizard.snapshot();
  const multiballSnap = multiball.snapshot();
  const mbMgrSnap = multiballManager.snapshot();
  const wzMgrSnap = wizardTracker.snapshot();

  return {
    phase: match.phase,
    paused: match.paused,
    score: match.score,
    ballNumber: match.ballNumber,
    ballsPerMatch: match.ballsPerMatch,
    activeBallCount: active.length,
    tick: match.tick,
    elapsed: match.elapsed,
    physicsHz: PHYSICS.hz,
    scopeCounts: TABLE_SCOPE_COUNTS,
    predictedFeed: primaryBall ? predictFeed(primaryBall, TABLE.centerX) : null,
    balls: active.map((b) => ({
      id: b.id,
      x: b.x,
      y: b.y,
      z: b.z,
      vx: b.vx,
      vy: b.vy,
      ramp: b.ramp ? { ...b.ramp } : null,
      rollAngle: b.rollAngle,
      rollAxisX: b.rollAxisX,
      rollAxisY: b.rollAxisY,
    })),
    headlamp: headlamp.snapshot(),
    switchback: sequence.snapshot(),
    steam: steamSnap,
    bridge: bridgeSave.snapshot(),
    kickback: kickback.snapshot(),
    roundhouse: rhSnap,
    coalBunker: physics.coalBunker.snapshot(),
    standups: physics.standups.snapshot(),
    tilt: ballSaveTilt.snapshot(),
    dropBanks: dropBanks.snapshot(),
    topLanes: topLanes.snapshot(),
    combo: skillCombo.snapshot(),
    combos: alpineCombos.snapshot(),
    control: controlSnap,
    spinner: spinner.snapshot(),
    bonus: bonusTally.snapshot(),
    bonusLadder: accoladeSnap.bonusLadder,
    routes: routesSnap,
    timetables: timetables.snapshot(),
    multiball: {
      ...multiballSnap,
      active: multiballSnap.active || mbMgrSnap.active,
      activeModeId: mbMgrSnap.activeModeId,
      activeModeName: mbMgrSnap.activeModeName,
      allSignalsGreen: multiballSnap.active || mbMgrSnap.active,
    },
    multiballs: mbMgrSnap,
    wizard: {
      ...wizardSnap,
      active: wizardSnap.active || wzMgrSnap.active,
      qualified: wizardSnap.qualified || wzMgrSnap.qualifiedCount > 0,
      activeWizardId: wzMgrSnap.activeWizardId,
    },
    wizards: wzMgrSnap,
    challenges: challenges.snapshot(metrics),
    trophies: accoladeSnap.trophies,
    conductorRank: accoladeSnap.conductorRank,
    drills: drills.snapshot(),
    leaderboard: leaderboard.snapshot(match.score),
    lastMatchResult: match.lastMatchResult,
    callouts: recentCallouts.slice(0, 4),
    replay: buildReplayHudSummary({
      recorder: replayTape,
      playback: tapePlayback,
      currentTick: match.tick,
    }),
    telemetry: telemetryAudit.buildAudit({
      score: match.score,
      elapsedSec: match.elapsed,
      routesCompleted: routesSnap.completedCount,
      peakSteam: steamSnap.peakMultiplier,
      controlSkills: controlSnap.totalSkills,
      multiballs: Math.max(rhSnap.multiballsStarted, mbMgrSnap.totalStarted),
      wizardRuns: wizardSnap.completedCount + wzMgrSnap.totalCompleted,
    }),
    mechanics: {
      ballSpin: mechanics.ballSpin.snapshot(primaryBall?.id ?? null),
      solenoids: mechanics.solenoids.snapshot(),
      rubber: mechanics.rubber.snapshot(),
      crossingGate: mechanics.crossingGate.snapshot(),
      upperExpress: mechanics.upperExpress.snapshot(),
      ballSearch: mechanics.ballSearch.snapshot(),
      operatorPresets: mechanics.operatorPresets.snapshot(),
      attractShow: mechanics.attractShow.snapshot(),
      calloutQueue: mechanics.calloutQueue.snapshot(),
      tiltDamper: mechanics.tiltDamper.snapshot(),
    },
  };
}
