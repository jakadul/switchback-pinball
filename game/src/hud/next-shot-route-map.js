// The shot panel (top right): FOLLOW THE HEADLAMP. It names the shot the locomotive is lighting
// and what it is worth right now (the lit-shot base value times the live steam multiplier), the
// next step of the switchback, the active Alpine Route card with its step and timer, and status
// pips for the S-T-E-A-M and R-A-I-L drop banks and the S-U-M-M-I-T rollover letters.
import { SHOTS } from '../table/switchback-table-layout.js';
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';
import { el, formatScore, injectStyles, setText } from './giant-score-and-best.js';

const SHOT_CSS = `
  .hud-shot { width: 204px; min-width: 0; padding: 9px 11px; }
  .hud-shot .shot-lit { font-size: 21px; white-space: nowrap; overflow: hidden; }
  .hud-shot .shot-value, .hud-shot .shot-next { font-size: 13px; }
`;

const LABELS = Object.fromEntries(SHOTS.map((s) => [s.id, s.label]));

function pipRow(title) {
  const pips = el('div', 'pip-row');
  return { row: el('div', 'pip-line', [el('span', 'pip-title', title), pips]), pips, built: '' };
}

/** Draw lettered pips once per letter set, then toggle their lit state. */
function syncPips(group, items) {
  const key = items.map((i) => i.letter).join('');
  if (group.built !== key) {
    group.built = key;
    group.pips.replaceChildren(...items.map((i) => el('span', 'pip', i.letter)));
  }
  [...group.pips.children].forEach((p, i) => p.classList.toggle('on', Boolean(items[i]?.on)));
}

/** The shot panel, appended to `host`. */
export function createShotPanel(host) {
  injectStyles('hud-shot-css', SHOT_CSS);
  const lit = el('div', 'shot-lit', '');
  const value = el('div', 'shot-value', '');
  const next = el('div', 'shot-next', '');
  const routeName = el('div', 'route-name', '');
  const routeStep = el('div', 'route-step', '');
  const steam = pipRow('STEAM');
  const rail = pipRow('RAIL');
  const summit = pipRow('SUMMIT');
  const panel = el('section', 'hud-panel hud-shot', [
    el('div', 'hud-kicker', 'FOLLOW THE HEADLAMP'),
    lit,
    value,
    next,
    el('div', 'route-card', [routeName, routeStep]),
    steam.row,
    rail.row,
    summit.row,
  ]);
  panel.setAttribute('aria-label', 'The lit shot and route progress');
  host.append(panel);

  return {
    panel,
    update(snap) {
      if (!snap?.headlamp) return;
      const mult = snap.steam?.multiplier ?? 1;
      const mb = snap.multiball?.active;
      setText(lit, mb ? 'EVERY SIGNAL GREEN' : snap.headlamp.litShotLabel ?? '');
      setText(value, `${formatScore(scaleBySteam(SCORE_VALUES.litShotBase, mult))} PTS · ×${mult} STEAM`);
      const nextId = snap.switchback?.nextTarget;
      setText(next, nextId ? `NEXT → ${LABELS[nextId] ?? nextId}` : '');
      const r = snap.routes?.activeRoute;
      if (r) {
        setText(routeName, `ROUTE · ${r.name}`);
        setText(routeStep, `STEP ${r.stepIndex + 1}/${r.totalSteps} · ${Math.ceil(r.timeLeft)}s · ${r.elevation ?? ''}`);
      } else {
        setText(routeName, `ALPINE ROUTES ${snap.routes?.completedCount ?? 0}/${snap.routes?.totalRoutes ?? 0}`);
        setText(routeStep, 'MAKE A LIT SHOT TO DEPART');
      }
      const bankItems = (bank) => (bank?.targets ?? []).map((t) => ({ letter: t.letter, on: t.down }));
      syncPips(steam, bankItems(snap.dropBanks?.steam));
      syncPips(rail, bankItems(snap.dropBanks?.rail));
      syncPips(summit, (snap.topLanes?.summitLetters ?? []).map((l) => ({ letter: l.letter, on: l.lit })));
    },
  };
}
