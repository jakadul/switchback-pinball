// Shot Telemetry Inspector ([T]): live pinball analytics & physics audit drawer reading straight
// from `snapshot.telemetry` and `snapshot.mechanics`. Displays per-shot headlamp accuracy bars,
// flipper-bat impact zone heat (Base/Mid/Sweet/Tip), ramp entry velocity histogram, cradle control
// score, drain forensics diagnosis, and 240Hz input/audit coaching tips.
import { el, formatScore, injectStyles, setText } from '../hud/giant-score-and-best.js';
import { INPUT_TYPES } from '../input/input-buffer-and-replay.js';

const INSPECTOR_CSS = `
  .tel-card { width: min(680px, 92vw); max-height: 84vh; overflow: auto; text-align: left; }
  .tel-head { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid var(--edge); padding-bottom: 6px; margin-bottom: 10px; }
  .tel-title { margin: 0; font: 900 22px Georgia, serif; color: var(--gold); letter-spacing: 0.08em; }
  .tel-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; }
  .tel-kpi { padding: 7px 9px; border-radius: 8px; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 210, 122, 0.25); }
  .tel-kpi-label { font-size: 11px; color: #f2dcc0; letter-spacing: 0.1em; }
  .tel-kpi-val { font-size: 20px; font-weight: 900; color: var(--gold); font-variant-numeric: tabular-nums; }
  .tel-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .tel-box { padding: 9px 10px; border-radius: 10px; background: rgba(0, 0, 0, 0.24); border: 1px solid rgba(255, 210, 122, 0.2); }
  .tel-box h3 { margin: 0 0 6px; font-size: 12.5px; letter-spacing: 0.14em; color: var(--gold); }
  .tel-row { display: grid; grid-template-columns: 110px 1fr 52px; gap: 6px; align-items: center; font-size: 12.5px; margin: 4px 0; font-variant-numeric: tabular-nums; }
  .tel-bar { height: 7px; border-radius: 4px; background: rgba(255, 255, 255, 0.12); overflow: hidden; }
  .tel-bar-fill { height: 100%; background: linear-gradient(90deg, var(--amber), var(--green)); }
  .tel-advice { margin: 8px 0 0; padding-left: 16px; font-size: 13px; color: var(--cream); line-height: 1.4; }
  .tel-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; font-size: 12px; color: #f2dcc0; }
`;

/** Create the [T] Shot & Physics Telemetry Inspector overlay in `host`. */
export function createShotTelemetryInspector(host, { onClose } = {}) {
  injectStyles('shot-telemetry-inspector-css', INSPECTOR_CSS);

  const kpiPpm = el('div', 'tel-kpi-val', '0');
  const kpiAcc = el('div', 'tel-kpi-val', '0%');
  const kpiCtrl = el('div', 'tel-kpi-val', '50');
  const kpiGrade = el('div', 'tel-kpi-val', 'C');

  const shotList = el('div', '');
  const heatmapList = el('div', '');
  const rampList = el('div', '');
  const drainBox = el('div', '');
  const adviceList = el('ul', 'tel-advice');

  const closeBtn = el('button', 'menu-button slim', [el('span', 'menu-key', 'ESC'), el('span', 'menu-label', 'CLOSE [T]')]);
  closeBtn.type = 'button';
  closeBtn.addEventListener('click', () => hide());

  const kpi = (label, valNode) => el('div', 'tel-kpi', [el('div', 'tel-kpi-label', label), valNode]);
  const channelCount = Object.keys(INPUT_TYPES).length;

  const card = el('div', 'screen-card tel-card', [
    el('div', 'tel-head', [
      el('h2', 'tel-title', 'SHOT TELEMETRY INSPECTOR'),
      el('span', 'screen-kicker', `240Hz AUDIT · ${channelCount} INPUT CHANNELS`),
    ]),
    el('div', 'tel-kpis', [
      kpi('PTS / MIN', kpiPpm),
      kpi('LIT ACCURACY', kpiAcc),
      kpi('CONTROL RATING', kpiCtrl),
      kpi('PROJECTED GRADE', kpiGrade),
    ]),
    el('div', 'tel-cols', [
      el('div', 'tel-box', [el('h3', '', 'PER-SHOT CONVERSION'), shotList]),
      el('div', 'tel-box', [el('h3', '', 'FLIPPER BAT HEATMAP'), heatmapList]),
      el('div', 'tel-box', [el('h3', '', 'RAMP VELOCITY HISTOGRAM'), rampList]),
      el('div', 'tel-box', [el('h3', '', 'DRAIN FORENSICS & SPIN'), drainBox]),
    ]),
    el('div', 'tel-box', [el('h3', '', 'OPERATOR DIAGNOSTIC ADVICE'), adviceList]),
    el('div', 'tel-foot', [
      el('span', '', 'All figures recorded live from 240Hz collision & rules events'),
      closeBtn,
    ]),
  ]);

  const overlay = el('div', 'screen tel-screen', [card]);
  overlay.hidden = true;
  host.append(overlay);

  let lastFrameSig = '';

  function meterRow(label, pct, rightText) {
    const fill = el('div', 'tel-bar-fill');
    fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    return el('div', 'tel-row', [
      el('span', '', label),
      el('div', 'tel-bar', [fill]),
      el('span', '', rightText),
    ]);
  }

  function show() {
    overlay.hidden = false;
    lastFrameSig = '';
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
    if (overlay.hidden || !snap?.telemetry) return;
    const t = snap.telemetry;
    const s = t.summary;
    const sig = `${snap.score}:${t.accuracy.totalMajorHits}:${t.flipperHeatmap.totalContacts}:${t.drainForensics.totalDrains}:${t.rampVelocity.totalEntries}`;
    if (sig === lastFrameSig) return;
    lastFrameSig = sig;

    setText(kpiPpm, formatScore(s.pointsPerMinute));
    setText(kpiAcc, `${s.litAccuracyPct}%`);
    setText(kpiCtrl, `${s.controlRating}/100`);
    setText(kpiGrade, s.projectedGrade);

    shotList.replaceChildren(
      ...t.accuracy.perShot.map((item) => meterRow(item.label, item.litSharePct, `${item.litHits}/${item.hits}`)),
    );

    const z = t.flipperHeatmap.zoneTotals;
    const totalContacts = Math.max(1, t.flipperHeatmap.totalContacts);
    heatmapList.replaceChildren(
      meterRow('BASE / CRADLE', (z.base / totalContacts) * 100, String(z.base)),
      meterRow('MID-BAT', (z.mid / totalContacts) * 100, String(z.mid)),
      meterRow('SWEET SPOT', (z.sweet / totalContacts) * 100, String(z.sweet)),
      meterRow('OUTER TIP', (z.tip / totalContacts) * 100, String(z.tip)),
    );

    const b = t.rampVelocity.combinedBuckets;
    const rTot = Math.max(1, t.rampVelocity.totalEntries);
    rampList.replaceChildren(
      meterRow('<180 cm/s', (b.slow / rTot) * 100, String(b.slow)),
      meterRow('180–240 cm/s', (b.climb / rTot) * 100, String(b.climb)),
      meterRow('240–300 cm/s', (b.fast / rTot) * 100, String(b.fast)),
      meterRow('300+ cm/s', (b.express / rTot) * 100, String(b.express)),
    );

    const df = t.drainForensics;
    const spin = snap.mechanics?.ballSpin;
    drainBox.replaceChildren(
      el('div', 'tel-row', [el('span', '', 'CENTER DRAINS'), el('span', '', `${df.avoidableCenterDrains} avoidable`), el('span', '', String(df.counts['center-canyon']))]),
      el('div', 'tel-row', [el('span', '', 'OUTLANE DRAINS'), el('span', '', `L:${df.counts['left-outlane']} · R:${df.counts['right-outlane']}`), el('span', '', String(df.counts['left-outlane'] + df.counts['right-outlane']))]),
      el('div', 'tel-row', [el('span', '', 'BRIDGE / KICK'), el('span', '', 'Saved by table'), el('span', '', `${df.bridgeSavesLogged}/${df.kickbackSavesLogged}`)]),
      el('div', 'tel-row', [el('span', '', 'PEAK SPIN / G'), el('span', '', `${spin?.peakRailG ?? 0}g rail`), el('span', '', `${spin?.peakRpm ?? 0}`)]),
    );

    adviceList.replaceChildren(...(s.diagnosticAdvice ?? []).map((tip) => el('li', '', tip)));
  }

  function handleKey(code) {
    if (code === 'KeyT') {
      toggle();
      return true;
    }
    if (overlay.hidden) return false;
    if (code === 'Escape') {
      hide();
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
