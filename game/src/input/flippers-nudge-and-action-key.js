// Playfield input controller: keyboard flippers, plunger, Steam Bridge Save, directional cabinet
// nudges, plus mouse left/right click flippers and drag-to-pull shooter-lane plunger.
// Safe to import in Node (no direct window/document access until `attach()` is called).
import { clamp } from '../core/math-and-constants.js';

export const DEFAULT_KEYMAP = Object.freeze({
  leftFlipper: Object.freeze(['KeyZ', 'ShiftLeft', 'ArrowLeft']),
  rightFlipper: Object.freeze(['Slash', 'ShiftRight', 'ArrowRight']),
  plunger: Object.freeze(['Space', 'ArrowDown']),
  bridgeSave: Object.freeze(['KeyB', 'KeyE', 'KeyW']),
  nudgeLeft: Object.freeze(['KeyX']),
  nudgeRight: Object.freeze(['Period']),
  nudgeUp: Object.freeze(['ArrowUp']),
});

const PREVENT_SCROLL = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/**
 * Create playfield input bindings dispatching directly to `handlers`:
 * `{ onFlipper(side, pressed), onPlungerHeld(held), onPlungerPull(pull), onPlungerRelease(pull),
 *    onBridgeSave(), onNudge(dx, dy), onFirstGesture() }`.
 */
export function createPlayfieldControls(handlers = {}, keymap = DEFAULT_KEYMAP) {
  const heldKeys = new Set();
  const heldMouse = { left: false, right: false };
  const drag = { active: false, pointerId: null, startY: 0, pull: 0 };
  let gestured = false;

  const leftSet = new Set(keymap.leftFlipper);
  const rightSet = new Set(keymap.rightFlipper);
  const plungerSet = new Set(keymap.plunger);
  const bridgeSet = new Set(keymap.bridgeSave);
  const nudgeLeftSet = new Set(keymap.nudgeLeft);
  const nudgeRightSet = new Set(keymap.nudgeRight);
  const nudgeUpSet = new Set(keymap.nudgeUp);

  function notifyFirstGesture() {
    if (gestured) return;
    gestured = true;
    handlers.onFirstGesture?.();
  }

  function isAnyHeld(set) {
    for (const k of set) if (heldKeys.has(k)) return true;
    return false;
  }

  function syncFlippers() {
    handlers.onFlipper?.('left', isAnyHeld(leftSet) || heldMouse.left);
    handlers.onFlipper?.('right', isAnyHeld(rightSet) || heldMouse.right);
  }

  function handleKeyDown(e) {
    const code = e.code;
    if (PREVENT_SCROLL.has(code)) e.preventDefault();
    if (e.repeat) return;
    notifyFirstGesture();

    heldKeys.add(code);

    if (leftSet.has(code) || rightSet.has(code)) {
      syncFlippers();
      return;
    }
    if (plungerSet.has(code)) {
      handlers.onPlungerHeld?.(true);
      return;
    }
    if (bridgeSet.has(code)) {
      handlers.onBridgeSave?.();
      return;
    }
    if (nudgeLeftSet.has(code)) {
      handlers.onNudge?.(-1, 0.35);
      return;
    }
    if (nudgeRightSet.has(code)) {
      handlers.onNudge?.(1, 0.35);
      return;
    }
    if (nudgeUpSet.has(code)) {
      handlers.onNudge?.(0, 1);
    }
  }

  function handleKeyUp(e) {
    const code = e.code;
    if (!heldKeys.has(code)) return;
    heldKeys.delete(code);

    if (leftSet.has(code) || rightSet.has(code)) {
      syncFlippers();
      return;
    }
    if (plungerSet.has(code) && !isAnyHeld(plungerSet)) {
      handlers.onPlungerHeld?.(false);
    }
  }

  function isInShooterStrip(target, clientX) {
    if (!target || typeof target.getBoundingClientRect !== 'function') return false;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0) return false;
    return (clientX - rect.left) / rect.width >= 0.84;
  }

  function handlePointerDown(e, canvas) {
    notifyFirstGesture();
    if (e.button === 2) {
      e.preventDefault();
      heldMouse.right = true;
      syncFlippers();
      return;
    }
    if (e.button === 0) {
      if (isInShooterStrip(canvas, e.clientX)) {
        drag.active = true;
        drag.pointerId = e.pointerId ?? null;
        drag.startY = e.clientY;
        drag.pull = 0.08;
        handlers.onPlungerHeld?.(true);
        handlers.onPlungerPull?.(drag.pull);
        return;
      }
      heldMouse.left = true;
      syncFlippers();
    }
  }

  function handlePointerMove(e) {
    if (!drag.active) return;
    const dy = Math.max(0, e.clientY - drag.startY);
    drag.pull = clamp(dy / 130, 0.06, 1.0);
    handlers.onPlungerPull?.(drag.pull);
  }

  function handlePointerUp(e) {
    if (drag.active && (drag.pointerId === null || e.pointerId === drag.pointerId)) {
      const releasePull = drag.pull;
      drag.active = false;
      drag.pointerId = null;
      drag.pull = 0;
      if (handlers.onPlungerRelease) handlers.onPlungerRelease(releasePull);
      else handlers.onPlungerHeld?.(false);
      return;
    }
    if (e.button === 2) {
      heldMouse.right = false;
      syncFlippers();
    } else if (e.button === 0) {
      heldMouse.left = false;
      syncFlippers();
    }
  }

  function releaseAll() {
    heldKeys.clear();
    heldMouse.left = false;
    heldMouse.right = false;
    if (drag.active) {
      drag.active = false;
      handlers.onPlungerHeld?.(false);
    }
    syncFlippers();
  }

  /** Attach listeners to `win` (window) and `canvas` (playfield element). Returns `detach()`. */
  function attach(win, canvas = null) {
    if (!win || typeof win.addEventListener !== 'function') return () => {};
    const onDown = (e) => handlePointerDown(e, canvas);
    const onCtx = (e) => e.preventDefault();

    win.addEventListener('keydown', handleKeyDown, { passive: false });
    win.addEventListener('keyup', handleKeyUp);
    win.addEventListener('blur', releaseAll);
    win.addEventListener('pointermove', handlePointerMove);
    win.addEventListener('pointerup', handlePointerUp);

    if (canvas && typeof canvas.addEventListener === 'function') {
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('contextmenu', onCtx);
    }

    return function detach() {
      releaseAll();
      win.removeEventListener('keydown', handleKeyDown);
      win.removeEventListener('keyup', handleKeyUp);
      win.removeEventListener('blur', releaseAll);
      win.removeEventListener('pointermove', handlePointerMove);
      win.removeEventListener('pointerup', handlePointerUp);
      if (canvas && typeof canvas.removeEventListener === 'function') {
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('contextmenu', onCtx);
      }
    };
  }

  return {
    attach,
    releaseAll,
    getState: () => ({
      left: isAnyHeld(leftSet) || heldMouse.left,
      right: isAnyHeld(rightSet) || heldMouse.right,
      plungerHeld: isAnyHeld(plungerSet) || drag.active,
      dragPull: drag.pull,
    }),
  };
}
