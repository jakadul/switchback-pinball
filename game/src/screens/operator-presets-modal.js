// Operator Service Presets Modal ([O]): classic pinball coin-door service menu for switching
// between Standard Arcade, IFPA Tournament, and Alpine Express (5-Ball) rulesets, selecting
// playfield rubber hardness profiles, and inspecting live 50V solenoid & tilt damper diagnostics.
import { el, injectStyles, setText } from '../hud/giant-score-and-best.js';
import { OPERATOR_PRESETS, OPERATOR_PRESET_IDS } from '../mechanics/operator-rule-presets.js';
import { RUBBER_PROFILES, RUBBER_PROFILE_IDS } from '../mechanics/rubber-elasticity-tuning.js';

const MODAL_CSS = `
  .op-modal { width: min(600px, 90vw); text-align: left; }
  .op-header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid var(--edge); padding-bottom: 8px; margin-bottom: 10px; }
  .op-title { margin: 0; font: 900 24px Georgia, serif; color: var(--gold); letter-spacing: 0.08em; }
  .op-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
  .op-card { padding: 10px; border-radius: 10px; border: 1.5px solid rgba(255, 210, 122, 0.3); background: rgba(255, 255, 255, 0.05); color: var(--cream); cursor: pointer; text-align: left; font: inherit; }
  .op-card.active { border-color: var(--green); background: rgba(57, 255, 122, 0.12); }
  .op-badge { display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 11px; background: var(--gold); color: #3a1408; margin-bottom: 4px; }
  .op-name { font-size: 15px; font-weight: 900; color: var(--gold); }
  .op-specs { font-size: 12px; color: #f2dcc0; margin-top: 4px; line-height: 1.35; }
  .op-section { font-size: 12px; letter-spacing: 0.16em; color: var(--gold); margin: 10px 0 6px; }
  .op-row { display: flex; flex-wrap: wrap; gap: 6px; }
  .op-pill { padding: 6px 10px; border-radius: 8px; border: 1px solid var(--edge); background: rgba(255, 255, 255, 0.06); color: var(--cream); font: inherit; font-size: 13px; cursor: pointer; }
  .op-pill.active { border-color: var(--green); color: var(--green); }
  .op-diag { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: rgba(0, 0, 0, 0.25); font-size: 13px; font-variant-numeric: tabular-nums; }
  .op-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; font-size: 12.5px; color: #f2dcc0; }
`;

/** Create the [O] Operator Rule Presets & Service Diagnostics modal in `host`. */
export function createOperatorPresetsModal(host, { onSelectPreset, onSelectRubber, onClose } = {}) {
  injectStyles('op-presets-modal-css', MODAL_CSS);

  const presetGrid = el('div', 'op-grid');
  const rubberRow = el('div', 'op-row');
  const busReadout = el('div', '', '50.0 V');
  const coilsReadout = el('div', '', '0 FIRES');
  const damperReadout = el('div', '', 'SETTLED');
  const closeBtn = el('button', 'menu-button slim', [el('span', 'menu-key', 'ESC'), el('span', 'menu-label', 'CLOSE [O]')]);
  closeBtn.type = 'button';
  closeBtn.addEventListener('click', () => hide());

  const card = el('div', 'screen-card op-modal', [
    el('div', 'op-header', [
      el('h2', 'op-title', 'OPERATOR SERVICE MENU'),
      el('span', 'screen-kicker', 'KEYS 1 / 2 / 3 · [O]'),
    ]),
    el('div', 'op-section', 'TABLE RULE PRESETS (APPLIES ON MATCH START)'),
    presetGrid,
    el('div', 'op-section', 'PLAYFIELD RUBBER ELASTICITY PROFILE'),
    rubberRow,
    el('div', 'op-section', 'LIVE ELECTROMECHANICAL DIAGNOSTICS'),
    el('div', 'op-diag', [busReadout, coilsReadout, damperReadout]),
    el('div', 'op-footer', [
      el('span', '', 'Standard = factory 3-ball · Tournament = IFPA strict · Express = 5-ball'),
      closeBtn,
    ]),
  ]);

  const overlay = el('div', 'screen op-screen', [card]);
  overlay.hidden = true;
  host.append(overlay);

  let lastPresetId = '';
  let lastRubberId = '';

  function buildPresetCards(activeId) {
    presetGrid.replaceChildren(...OPERATOR_PRESET_IDS.map((id, idx) => {
      const p = OPERATOR_PRESETS[id];
      const btn = el('button', `op-card${id === activeId ? ' active' : ''}`, [
        el('div', 'op-badge', `[${idx + 1}] ${p.badge}`),
        el('div', 'op-name', p.shortLabel),
        el('div', 'op-specs', `${p.ballsPerMatch} Balls · ${p.launchBallSaveSec}s Save · ${p.tiltWarningsAllowed} Tilt Warn · ${p.steamBleedScale}× Steam`),
      ]);
      btn.type = 'button';
      btn.addEventListener('click', () => onSelectPreset?.(id));
      return btn;
    }));
  }

  function buildRubberPills(activeId) {
    rubberRow.replaceChildren(...RUBBER_PROFILE_IDS.map((id) => {
      const r = RUBBER_PROFILES[id];
      const btn = el('button', `op-pill${id === activeId ? ' active' : ''}`, `${r.label} (${r.durometerA}A · e=${r.postRestitution})`);
      btn.type = 'button';
      btn.addEventListener('click', () => onSelectRubber?.(id));
      return btn;
    }));
  }

  function show() {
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

  function update(snap) {
    if (overlay.hidden || !snap?.mechanics) return;
    const presetId = snap.mechanics.operatorPresets?.activeId ?? 'standard';
    const rubberId = snap.mechanics.rubber?.profileId ?? 'factory-silicone';
    if (presetId !== lastPresetId) {
      lastPresetId = presetId;
      buildPresetCards(presetId);
    }
    if (rubberId !== lastRubberId) {
      lastRubberId = rubberId;
      buildRubberPills(rubberId);
    }
    const sol = snap.mechanics.solenoids;
    const damp = snap.mechanics.tiltDamper;
    setText(busReadout, `COIL BUS: ${sol?.busVolts ?? 50}V`);
    setText(coilsReadout, `COIL FIRES: ${sol?.totalActivations ?? 0}`);
    setText(damperReadout, `TILT BOB: ${String(damp?.status ?? 'settled').toUpperCase()}`);
  }

  function handleKey(code) {
    if (code === 'KeyO') {
      toggle();
      return true;
    }
    if (overlay.hidden) return false;
    if (code === 'Escape') {
      hide();
      return true;
    }
    if (code === 'Digit1') {
      onSelectPreset?.(OPERATOR_PRESET_IDS[0]);
      return true;
    }
    if (code === 'Digit2') {
      onSelectPreset?.(OPERATOR_PRESET_IDS[1]);
      return true;
    }
    if (code === 'Digit3') {
      onSelectPreset?.(OPERATOR_PRESET_IDS[2]);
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
    update,
    handleKey,
  };
}
