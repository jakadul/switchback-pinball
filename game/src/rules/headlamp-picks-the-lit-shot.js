// Turntable headlamp orientation & lit-shot selector. The brass locomotive on the central stone
// pier swivels smoothly to sweep its warm headlamp beam onto the active switchback shot. Every
// ramp turns the turntable to the next switchback leg; 3D renderers and signal masts read exact
// angles, target points and per-shot signal colors straight from this module.
import { SHOTS, TURNTABLE, RAMPS, ROUNDHOUSE } from '../table/switchback-table-layout.js';
import { clamp } from '../core/math-and-constants.js';

const SOUTH_RAD = -Math.PI / 2;

export const TURNTABLE_TUNING = Object.freeze({
  slewSpeed: 4.4, // rad/s max turntable angular speed
  settleEpsilon: 0.015, // rad considered locked on target
  flashDuration: 0.45, // seconds signal mast flashes after hit
});

/** Resolve the exact playfield target coordinates each shot aims toward from the turntable. */
function buildShotAimPoints(shots, ramps, roundhouse) {
  const rampById = new Map(ramps.map((r) => [r.id, r]));
  const aims = new Map();
  for (const s of shots) {
    let tx = s.signal.x;
    let ty = s.signal.y;
    if (s.ramp && rampById.has(s.ramp)) {
      const m = rampById.get(s.ramp).mouth;
      tx = (m.ax + m.bx) * 0.5;
      ty = (m.ay + m.by) * 0.5;
    } else if (s.scoop) {
      tx = roundhouse.scoop.x;
      ty = roundhouse.scoop.y;
    }
    const angle = Math.atan2(ty - TURNTABLE.y, tx - TURNTABLE.x);
    aims.set(s.id, {
      id: s.id,
      label: s.label,
      x: tx,
      y: ty,
      signal: s.signal,
      angle,
      yawFromSouth: angle - SOUTH_RAD,
    });
  }
  return aims;
}

/**
 * Creates the turntable headlamp controller linked to a switchback sequence.
 */
export function createHeadlampController(sequence, layout = { SHOTS, RAMPS, ROUNDHOUSE, TURNTABLE }) {
  const shots = layout.SHOTS ?? SHOTS;
  const ramps = layout.RAMPS ?? RAMPS;
  const roundhouse = layout.ROUNDHOUSE ?? ROUNDHOUSE;
  const turntable = layout.TURNTABLE ?? TURNTABLE;
  const aims = buildShotAimPoints(shots, ramps, roundhouse);

  const initialId = sequence.currentTarget();
  const initialAim = aims.get(initialId) ?? aims.values().next().value;

  const state = {
    litShotId: initialAim.id,
    angle: initialAim.angle,
    targetAngle: initialAim.angle,
    omega: 0,
    turning: false,
    turnsCount: 0,
    beamIntensity: 1,
    allGreen: false,
    goldMode: false,
    lockLit: false,
    routeTargets: new Set(),
    flashByShot: Object.fromEntries(shots.map((s) => [s.id, 0])),
  };

  function pointAt(shotId, { countTurn = true } = {}) {
    const aim = aims.get(shotId);
    if (!aim) return false;
    const changed = state.litShotId !== aim.id;
    state.litShotId = aim.id;
    state.targetAngle = aim.angle;
    if (changed && countTurn) state.turnsCount += 1;
    state.turning = Math.abs(state.targetAngle - state.angle) > TURNTABLE_TUNING.settleEpsilon;
    return changed;
  }

  /** Advance headlamp in response to a made shot; returns switchback step result + turn flag. */
  function handleShot(shotId, { isRamp = false } = {}) {
    const wasLit = isShotLit(shotId);
    if (shotId in state.flashByShot) state.flashByShot[shotId] = TURNTABLE_TUNING.flashDuration;
    const res = sequence.onShotMade(shotId, { isRamp });
    const changed = pointAt(res.nextTarget, { countTurn: res.turned });
    return {
      ...res,
      wasLit,
      turntableTurned: changed || res.turned,
      newLitShot: state.litShotId,
      targetAngle: state.targetAngle,
    };
  }

  /** Is this shot currently illuminated as a primary scoring target? */
  function isShotLit(shotId) {
    if (state.allGreen || state.goldMode) return true;
    return state.litShotId === shotId;
  }

  /** Signal aspect for each mast on the playfield ('headlamp' | 'jackpot' | 'lock' | 'route' | 'off'). */
  function signalAspect(shotId) {
    if (state.goldMode) return 'wizard';
    if (state.allGreen) return shotId === 'roundhouse' && state.lockLit ? 'super-jackpot' : 'jackpot';
    if (shotId === 'roundhouse' && state.lockLit && state.litShotId === 'roundhouse') return 'lock';
    if (state.litShotId === shotId) return 'headlamp';
    if (state.routeTargets.has(shotId)) return 'route';
    return 'off';
  }

  function setModeFlags({ allGreen, goldMode, lockLit, routeTargets } = {}) {
    if (allGreen !== undefined) state.allGreen = allGreen;
    if (goldMode !== undefined) state.goldMode = goldMode;
    if (lockLit !== undefined) state.lockLit = lockLit;
    if (routeTargets !== undefined) state.routeTargets = new Set(routeTargets);
  }

  function update(dt) {
    const diff = state.targetAngle - state.angle;
    const maxStep = TURNTABLE_TUNING.slewSpeed * dt;
    if (Math.abs(diff) <= TURNTABLE_TUNING.settleEpsilon) {
      state.angle = state.targetAngle;
      state.omega = 0;
      state.turning = false;
    } else {
      const step = clamp(diff, -maxStep, maxStep);
      state.angle += step;
      state.omega = step / Math.max(dt, 1e-4);
      state.turning = true;
    }
    state.beamIntensity = state.goldMode ? 1.35 : state.allGreen ? 1.2 : 1.0;
    for (const id of Object.keys(state.flashByShot)) {
      state.flashByShot[id] = Math.max(0, state.flashByShot[id] - dt);
    }
  }

  function reset() {
    sequence.reset();
    const target = sequence.currentTarget();
    const aim = aims.get(target);
    state.litShotId = aim.id;
    state.angle = aim.angle;
    state.targetAngle = aim.angle;
    state.omega = 0;
    state.turning = false;
    state.turnsCount = 0;
    state.allGreen = false;
    state.goldMode = false;
    state.lockLit = false;
    state.routeTargets.clear();
    for (const id of Object.keys(state.flashByShot)) state.flashByShot[id] = 0;
  }

  function snapshot() {
    const aim = aims.get(state.litShotId);
    const signals = {};
    for (const s of shots) {
      signals[s.id] = {
        id: s.id,
        label: s.label,
        aspect: signalAspect(s.id),
        lit: isShotLit(s.id),
        flash: state.flashByShot[s.id] / TURNTABLE_TUNING.flashDuration,
        position: s.signal,
      };
    }
    return {
      origin: { x: turntable.x, y: turntable.y, z: turntable.deckHeight },
      litShotId: state.litShotId,
      litShotLabel: aim.label,
      angle: state.angle,
      targetAngle: state.targetAngle,
      yawFromSouth: state.angle - SOUTH_RAD,
      turning: state.turning,
      turnsCount: state.turnsCount,
      beamIntensity: state.beamIntensity,
      targetPoint: { x: aim.x, y: aim.y },
      signals,
    };
  }

  return {
    pointAt,
    handleShot,
    isShotLit,
    signalAspect,
    setModeFlags,
    update,
    reset,
    snapshot,
  };
}
