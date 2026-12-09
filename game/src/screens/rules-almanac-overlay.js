// Rules Almanac Overlay ([H]): interactive SWITCHBACK Pinball Rules, 6 Alpine Routes Reference,
// and Controls & Camera Guide. Dynamically generated straight from SCORE_VALUES, ALPINE_ROUTES,
// SWITCHBACK_PATTERNS, DEFAULT_KEYMAP, and CAMERA_PRESETS so every rule figure matches live code.
import { el, formatScore, injectStyles } from '../hud/giant-score-and-best.js';
import { SCORE_VALUES, STEAM_DELTAS, MULTIPLIER_LIMITS } from '../rules/scoring-values.js';
import { SWITCHBACK_PATTERNS } from '../rules/switchback-route-sequence.js';
import { ALPINE_ROUTES } from '../modes/route-catalog-six-lines.js';
import { TABLE_SCOPE_COUNTS } from '../modes/match-snapshot-builder.js';
import { DEFAULT_KEYMAP } from '../input/flippers-nudge-and-action-key.js';
import { CAMERA_PRESETS } from '../input/camera-and-menu-controls.js';
import { keyName } from './attract-and-mode-menu.js';

const ALMANAC_CSS = `
  .alm-card { width: min(660px, 92vw); max-height: 84vh; overflow: auto; text-align: left; }
  .alm-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--edge); padding-bottom: 8px; margin-bottom: 10px; }
  .alm-title { margin: 0; font: 900 22px Georgia, serif; color: var(--gold); letter-spacing: 0.08em; }
  .alm-tabs { display: flex; gap: 6px; margin-bottom: 10px; }
  .alm-tab { padding: 6px 11px; border-radius: 8px; border: 1px solid var(--edge); background: rgba(255, 255, 255, 0.06); color: var(--cream); font: inherit; font-size: 13px; font-weight: 800; cursor: pointer; }
  .alm-tab.active { background: var(--gold); color: #3a1408; }
  .alm-body { display: grid; gap: 8px; font-size: 13.5px; line-height: 1.4; }
  .alm-item { padding: 8px 10px; border-radius: 8px; background: rgba(0, 0, 0, 0.24); border: 1px solid rgba(255, 210, 122, 0.2); }
  .alm-item strong { color: var(--gold); }
  .alm-route-meta { font-size: 12px; color: var(--green); margin-top: 2px; }
  .alm-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; font-size: 12px; color: #f2dcc0; }
`;

const TABS = Object.freeze([
  { id: 'rules', label: '[1] CORE RULES & SCORING' },
  { id: 'routes', label: '[2] 6 ALPINE ROUTES' },
  { id: 'controls', label: '[3] CONTROLS & CAMERAS' },
]);

/** Create the [H] SWITCHBACK Rules Almanac overlay in `host`. */
export function createRulesAlmanacOverlay(host, { onClose } = {}) {
  injectStyles('rules-almanac-overlay-css', ALMANAC_CSS);

  const tabBar = el('div', 'alm-tabs');
  const body = el('div', 'alm-body');
  const closeBtn = el('button', 'menu-button slim', [el('span', 'menu-key', 'ESC'), el('span', 'menu-label', 'CLOSE [H]')]);
  closeBtn.type = 'button';
  closeBtn.addEventListener('click', () => hide());

  const card = el('div', 'screen-card alm-card', [
    el('div', 'alm-head', [
      el('h2', 'alm-title', 'SWITCHBACK RULES ALMANAC'),
      el('span', 'screen-kicker', 'KEYS 1 / 2 / 3 · [H]'),
    ]),
    tabBar,
    body,
    el('div', 'alm-foot', [
      el('span', '', 'Tip: Press [O] for Operator Presets · [T] for Shot Telemetry · [D] for Drills'),
      closeBtn,
    ]),
  ]);

  const overlay = el('div', 'screen alm-screen', [card]);
  overlay.hidden = true;
  host.append(overlay);

  let activeTab = 'rules';

  function renderRules() {
    const stdPat = SWITCHBACK_PATTERNS.standard.map((s) => s.toUpperCase()).join(' → ');
    body.replaceChildren(
      el('div', 'alm-item', [
        el('strong', '', 'THE SIGNATURE RULE — TURNTABLE & STEAM: '),
        el('span', '', `Every made ramp turns the central locomotive turntable. Shoot the emerald headlamp target for ${formatScore(SCORE_VALUES.litShotBase)} × Steam and +${STEAM_DELTAS.litShot} Boiler Steam (up to ${MULTIPLIER_LIMITS.steamMax}×).`),
      ]),
      el('div', 'alm-item', [
        el('strong', '', 'BURN STEAM BRIDGE SAVE [B]: '),
        el('span', '', `Spend ${STEAM_DELTAS.bridgeBurnCost} Steam bars to pneumatically raise the Brass Drain Bridge (0.18 s rise, 8 s hold). Every save pays ${formatScore(SCORE_VALUES.bridgeSave)} and keeps your ball alive!`),
      ]),
      el('div', 'alm-item', [
        el('strong', '', `${TABLE_SCOPE_COUNTS.multiballs} MULTIBALLS & ${TABLE_SCOPE_COUNTS.wizards} WIZARD MODES: `),
        el('span', '', `Lock 3 Roundhouse carriages, stoke Coal Bunker (2-Ball), churn 5 Steam Domes at 6× Steam (3-Ball Frenzy), or sweep S-T-E-A-M + R-A-I-L + A-L-P-I-N-E (4-Ball Switchyard). Conquer routes & legs to unlock Glacier Midnight Express, Avalanche Rescue Run, and Grand Trans-Alpine Finale.`),
      ]),
      el('div', 'alm-item', [
        el('strong', '', `${TABLE_SCOPE_COUNTS.combos} NAMED COMBOS · ${TABLE_SCOPE_COUNTS.routes} ROUTE LEGS · ${TABLE_SCOPE_COUNTS.bonusMaxX}× BONUS: `),
        el('span', '', `${stdPat}. Chain any of ${TABLE_SCOPE_COUNTS.namedShots} named shots across ${TABLE_SCOPE_COUNTS.ramps} elevated ramps, ${TABLE_SCOPE_COUNTS.saucers} saucers, ${TABLE_SCOPE_COUNTS.bumpers} domes & ${TABLE_SCOPE_COUNTS.spinners} spinners at ${TABLE_SCOPE_COUNTS.physicsHz} Hz.`),
      ]),
    );
  }

  function renderRoutes() {
    body.replaceChildren(
      ...ALPINE_ROUTES.map((r) => el('div', 'alm-item', [
        el('strong', '', `${r.index + 1}. ${r.name} (${r.elevation} · ${r.durationSec}s)`),
        el('div', '', r.brief),
        el('div', 'alm-route-meta', `BONUS: ${formatScore(r.completionBonus)} × Steam · +${r.steamReward} Steam · Min ${r.minSteam}× Steam · Par ${r.parTimeSec ?? 20}s`),
      ])),
    );
  }

  function renderControls() {
    const fmt = (arr) => arr.map(keyName).join(' / ');
    body.replaceChildren(
      el('div', 'alm-item', [
        el('strong', '', 'FLIPPERS & UPPER EXPRESS: '),
        el('span', '', `Left = ${fmt(DEFAULT_KEYMAP.leftFlipper)} or Left Click · Right (+Upper Express y=68) = ${fmt(DEFAULT_KEYMAP.rightFlipper)} or Right Click.`),
      ]),
      el('div', 'alm-item', [
        el('strong', '', 'PLUNGER & SKILL SHOT: '),
        el('span', '', `Hold ${fmt(DEFAULT_KEYMAP.plunger)} (or drag right edge) to ~65% draw and release into the flashing S-U-M-M-I-T lane.`),
      ]),
      el('div', 'alm-item', [
        el('strong', '', 'SAVES & NUDGE: '),
        el('span', '', `Brass Bridge Save = ${fmt(DEFAULT_KEYMAP.bridgeSave)} · Nudge Left/Right/Up = ${fmt(DEFAULT_KEYMAP.nudgeLeft)} / ${fmt(DEFAULT_KEYMAP.nudgeRight)} / ${fmt(DEFAULT_KEYMAP.nudgeUp)} (2 plumb-bob warnings, 3rd = TILT).`),
      ]),
      el('div', 'alm-item', [
        el('strong', '', 'SERVICE & INSPECTION KEYS: '),
        el('span', '', `[P] Pause · [M] Mute · [D] ${TABLE_SCOPE_COUNTS.drills} Shot Drills · [C] ${TABLE_SCOPE_COUNTS.trophies} Trophies & Challenges · [O] Operator Presets · [T] Shot Telemetry · [H] Rules Almanac.`),
      ]),
      el('div', 'alm-item', [
        el('strong', '', 'CAMERA VIEWS: '),
        el('span', '', CAMERA_PRESETS.map((c) => `${c.label} (${c.pitchDeg}°)`).join(' · ')),
      ]),
    );
  }

  function render() {
    tabBar.replaceChildren(...TABS.map((t) => {
      const b = el('button', `alm-tab${t.id === activeTab ? ' active' : ''}`, t.label);
      b.type = 'button';
      b.addEventListener('click', () => {
        activeTab = t.id;
        render();
      });
      return b;
    }));
    if (activeTab === 'rules') renderRules();
    else if (activeTab === 'routes') renderRoutes();
    else renderControls();
  }

  function show(tab = activeTab) {
    activeTab = tab;
    render();
    overlay.hidden = false;
  }

  function hide() {
    if (overlay.hidden) return;
    overlay.hidden = true;
    onClose?.();
  }

  function toggle() {
    if (overlay.hidden) show();
    else hide();
    return !overlay.hidden;
  }

  function handleKey(code) {
    if (code === 'KeyH') {
      toggle();
      return true;
    }
    if (overlay.hidden) return false;
    if (code === 'Escape') {
      hide();
      return true;
    }
    if (code === 'Digit1') {
      show('rules');
      return true;
    }
    if (code === 'Digit2') {
      show('routes');
      return true;
    }
    if (code === 'Digit3') {
      show('controls');
      return true;
    }
    return false;
  }

  return {
    get visible() {
      return !overlay.hidden;
    },
    show,
    hide,
    toggle,
    handleKey,
  };
}
