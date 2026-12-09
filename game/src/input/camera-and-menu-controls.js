// Camera preset cycling, audio mute toggle, pause overlay, practice drill / mode navigation,
// and Enter start/restart shortcuts. Kept cleanly separated from playfield flipper/nudge controls
// so menu navigation never interferes with live ball control.

export const CAMERA_PRESETS = Object.freeze([
  Object.freeze({ id: 'playfield', label: 'CLASSIC TABLE', fov: 40, pitchDeg: 52 }),
  Object.freeze({ id: 'dynamic-follow', label: 'EXPRESS FOLLOW', fov: 42, pitchDeg: 47 }),
  Object.freeze({ id: 'low-rail', label: 'LOCOMOTIVE LOW', fov: 46, pitchDeg: 38 }),
  Object.freeze({ id: 'overhead', label: 'DISPATCH OVERHEAD', fov: 35, pitchDeg: 68 }),
]);

export const MENU_TABS = Object.freeze([
  'play',
  'routes',
  'drills',
  'challenges',
  'leaderboard',
]);

/**
 * Create camera, pause, mute, drill-select and start/restart controller.
 * Callbacks: `{ onCameraChange(preset), onMuteToggle(), onPauseToggle(), onTabChange(tab),
 *              onSelectDrill(index), onStartOrRestart(), onExitDrill() }`.
 */
export function createCameraAndMenuControls(callbacks = {}) {
  const state = {
    cameraIndex: 0,
    tabIndex: 0,
    selectedDrillIndex: 0,
    drawerOpen: false,
  };

  function cycleCamera(delta = 1) {
    state.cameraIndex = (state.cameraIndex + delta + CAMERA_PRESETS.length) % CAMERA_PRESETS.length;
    const preset = CAMERA_PRESETS[state.cameraIndex];
    callbacks.onCameraChange?.(preset);
    return preset;
  }

  function setCameraById(id) {
    const idx = CAMERA_PRESETS.findIndex((c) => c.id === id);
    if (idx < 0) return null;
    state.cameraIndex = idx;
    const preset = CAMERA_PRESETS[idx];
    callbacks.onCameraChange?.(preset);
    return preset;
  }

  function cycleTab(delta = 1) {
    state.tabIndex = (state.tabIndex + delta + MENU_TABS.length) % MENU_TABS.length;
    const tab = MENU_TABS[state.tabIndex];
    state.drawerOpen = tab !== 'play';
    callbacks.onTabChange?.(tab, state.drawerOpen);
    return tab;
  }

  function selectDrill(index) {
    const clamped = ((index % 12) + 12) % 12;
    state.selectedDrillIndex = clamped;
    callbacks.onSelectDrill?.(clamped);
    return clamped;
  }

  function handleKeyDown(e) {
    if (e.repeat) return;
    switch (e.code) {
      case 'KeyC':
      case 'KeyV':
        cycleCamera(1);
        break;
      case 'KeyM':
        callbacks.onMuteToggle?.();
        break;
      case 'KeyP':
        callbacks.onPauseToggle?.();
        break;
      case 'Escape':
        if (state.drawerOpen) {
          state.drawerOpen = false;
          state.tabIndex = 0;
          callbacks.onTabChange?.('play', false);
        } else {
          callbacks.onPauseToggle?.();
        }
        break;
      case 'Tab':
        e.preventDefault();
        cycleTab(e.shiftKey ? -1 : 1);
        break;
      case 'BracketLeft':
        selectDrill(state.selectedDrillIndex - 1);
        break;
      case 'BracketRight':
        selectDrill(state.selectedDrillIndex + 1);
        break;
      case 'Enter':
        if (MENU_TABS[state.tabIndex] === 'drills' && state.drawerOpen) {
          state.drawerOpen = false;
          callbacks.onStartDrill?.(state.selectedDrillIndex);
        } else {
          callbacks.onStartOrRestart?.();
        }
        break;
      default:
        // Quick-select practice drill 1..9 when drills tab is open
        if (state.drawerOpen && MENU_TABS[state.tabIndex] === 'drills' && e.code.startsWith('Digit')) {
          const num = Number(e.code.slice(5));
          if (num >= 1 && num <= 9) selectDrill(num - 1);
        }
        break;
    }
  }

  function attach(win) {
    if (!win || typeof win.addEventListener !== 'function') return () => {};
    win.addEventListener('keydown', handleKeyDown);
    return () => win.removeEventListener('keydown', handleKeyDown);
  }

  return {
    attach,
    cycleCamera,
    setCameraById,
    cycleTab,
    selectDrill,
    snapshot: () => ({
      camera: CAMERA_PRESETS[state.cameraIndex],
      tab: MENU_TABS[state.tabIndex],
      drawerOpen: state.drawerOpen,
      selectedDrillIndex: state.selectedDrillIndex,
    }),
  };
}
