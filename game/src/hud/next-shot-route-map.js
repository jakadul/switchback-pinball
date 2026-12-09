// The dispatch board (top right): what to shoot next and what it pays, from live state only.
//   1. the shot the headlamp is lighting, with its payout at the current steam multiplier;
//   2. the S-T-E-A-M bank: targets left to light the Roundhouse lock, or the lock itself;
//   3. the Roundhouse: cars locked toward 3-ball Express Multiball;
// then the six Alpine Routes as pips toward the Summit Wizard mode, the active route and its
// step, and the S-T-E-A-M, R-A-I-L and S-U-M-M-I-T letter pips.
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';
import { WIZARD_TUNING } from '../modes/summit-wizard-mode.js';
import { el, formatScore, injectStyles, setText } from './giant-score-and-best.js';

const SHOT_CSS = `
  .hud-shot { width: 204px; min-width: 0; padding: 8px 10px; }
  .hud-shot .dispatch { display: grid; grid-template-columns: 14px 1fr; gap: 1px 5px; margin-top: 4px; }
  .hud-shot .d-num { font-size: 12px; color: var(--gold); line-height: 1.3; }
  .hud-shot .d-lit { font-size: 16px; line-height: 1.15; font-weight: 900; color: var(--green); white-space: normal; overflow-wrap: anywhere; text-shadow: 0 0 8px rgba(57, 255, 122, 0.5); }
  .hud-shot .d-lit::before { content: ''; display: inline-block; width: 8px; height: 8px; margin-right: 5px; border-radius: 50%; background: var(--green); box-shadow: 0 0 6px var(--green); vertical-align: 1px; }
  .hud-shot .d-pay { font-size: 12.5px; font-variant-numeric: tabular-nums; }
  .hud-shot .d-cue { font-size: 12px; line-height: 1.25; color: var(--cream); }
  .hud-shot .d-cue b { color: var(--gold); }
  .hud-shot .routes { margin-top: 6px; padding: 5px 6px; border-radius: 8px; background: rgba(255, 210, 122, 0.12); }
  .hud-shot .routes-title { font-size: 12px; color: var(--gold); }
  .hud-shot .route-pips { display: flex; gap: 4px; margin: 3px 0 2px; }
  .hud-shot .route-pip { flex: 1; height: 8px; border-radius: 3px; background: rgba(255, 255, 255, 0.15); }
  .hud-shot .route-pip.done { background: var(--green); box-shadow: 0 0 6px var(--green); }
  .hud-shot .route-pip.active { background: var(--gold); }
  .hud-shot .route-now { font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hud-shot .pip-line { margin-top: 2px; }
  .hud-shot .pip { width: 17px; height: 17px; font-size: 10.5px; }
`;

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

/** A cue line: bold lead-in plus detail, set only when it changes. */
function setCue(node, lead, detail) {
  const key = `${lead}|${detail}`;
  if (node.dataset.key === key) return;
  node.dataset.key = key;
  node.replaceChildren(el('b', '', lead), ` · ${detail}`);
}

/** The cue for the S-T-E-A-M bank: how far to lighting the lock, or the lock's live value. */
function bankCue(snap, mult) {
  const rh = snap.roundhouse ?? {};
  if (rh.lockQualified) return ['LOCK IS LIT', `ROUNDHOUSE +${formatScore(scaleBySteam(SCORE_VALUES.roundhouseLock, mult))}`];
  const left = (snap.dropBanks?.steam?.targets ?? []).filter((t) => !t.down).length;
  return ['S-T-E-A-M BANK', `${left} LEFT → LIGHT LOCK`];
}

/** The dispatch board, appended to `host`. */
export function createShotPanel(host) {
  injectStyles('hud-shot-css', SHOT_CSS);
  const lit = el('div', 'd-lit', '');
  const pay = el('div', 'd-pay', '');
  const cue2 = el('div', 'd-cue');
  const cue3 = el('div', 'd-cue');
  const routesTitle = el('div', 'routes-title', '');
  const routePips = el('div', 'route-pips');
  const routeNow = el('div', 'route-now', '');
  const steam = pipRow('STEAM');
  const rail = pipRow('RAIL');
  const summit = pipRow('SUMMIT');
  const panel = el('section', 'hud-panel hud-shot', [
    el('div', 'hud-kicker', 'FOLLOW THE HEADLAMP'),
    el('div', 'dispatch', [
      el('span', 'd-num', '1'), el('div', '', [lit, pay]),
      el('span', 'd-num', '2'), cue2,
      el('span', 'd-num', '3'), cue3,
    ]),
    el('div', 'routes', [routesTitle, routePips, routeNow]),
    steam.row,
    rail.row,
    summit.row,
  ]);
  panel.setAttribute('aria-label', 'Next shots, routes and target banks');
  host.append(panel);
  let pipCount = -1;

  return {
    panel,
    update(snap) {
      if (!snap?.headlamp) return;
      const mult = snap.steam?.multiplier ?? 1;
      setText(lit, snap.multiball?.active ? 'EVERY SIGNAL GREEN' : snap.headlamp.litShotLabel ?? '');
      setText(pay, `${formatScore(scaleBySteam(SCORE_VALUES.litShotBase, mult))} · ×${mult} STEAM`);
      setCue(cue2, ...bankCue(snap, mult));
      const rh = snap.roundhouse ?? { lockedCars: 0, carsNeeded: 3 };
      setCue(cue3, 'ROUNDHOUSE', snap.multiball?.active ? 'EXPRESS MULTIBALL!' : `${rh.lockedCars}/${rh.carsNeeded} LOCKED → ${rh.carsNeeded}-BALL MULTIBALL`);
      const routes = snap.routes ?? { completedCount: 0, totalRoutes: 0, manifest: [] };
      setText(routesTitle, snap.wizard?.qualified ? `ROUTES ${routes.completedCount}/${routes.totalRoutes} · WIZARD IS LIT!` : `ROUTES ${routes.completedCount}/${routes.totalRoutes} · WIZARD AT ${WIZARD_TUNING.routesNeeded}`);
      const manifest = routes.manifest ?? [];
      if (pipCount !== manifest.length) {
        pipCount = manifest.length;
        routePips.replaceChildren(...manifest.map(() => el('span', 'route-pip')));
      }
      [...routePips.children].forEach((p, i) => {
        p.classList.toggle('done', Boolean(manifest[i]?.completed));
        p.classList.toggle('active', Boolean(manifest[i]?.active));
      });
      const r = routes.activeRoute;
      setText(routeNow, r ? `${r.name} · STEP ${r.stepIndex + 1}/${r.totalSteps} · ${Math.ceil(r.timeLeft)}s` : 'NEXT ROUTE: MAKE A LIT SHOT');
      const bankItems = (bank) => (bank?.targets ?? []).map((t) => ({ letter: t.letter, on: t.down }));
      syncPips(steam, bankItems(snap.dropBanks?.steam));
      syncPips(rail, bankItems(snap.dropBanks?.rail));
      syncPips(summit, (snap.topLanes?.summitLetters ?? []).map((l) => ({ letter: l.letter, on: l.lit })));
    },
  };
}
