// The dispatch board (right column): what to shoot next and what it pays, from live state only.
//   FOLLOW THE HEADLAMP: 1. the lit shot and its payout, 2. the S-T-E-A-M bank or the lit lock,
//   3. the Roundhouse locks toward multiball;
//   ALPINE ROUTES: the six route lines as pips, legs ridden and the wizard modes they lead to;
//   HOW SWITCHBACK PAYS: a fare table computed from scoring-values.js at the live steam multiplier
//   (the same bases the physics-event router pays), then the S-T-E-A-M, R-A-I-L, A-L-P-I-N-E and
//   S-U-M-M-I-T letter pips.
import { POP_BUMPERS } from '../table/switchback-table-layout.js';
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';
import { el, formatScore, injectStyles, setText } from './giant-score-and-best.js';

const SHOT_CSS = `
  .hud-shot { right: 6px; top: 6px; width: 218px; max-width: none; min-width: 0; box-sizing: border-box; padding: 7px 10px; }
  .hud-shot .hud-kicker { font-size: 11px; letter-spacing: 0.08em; }
  .hud-shot .dispatch { display: grid; grid-template-columns: 12px 1fr; gap: 1px 5px; margin-top: 3px; }
  .hud-shot .d-num { font-size: 11px; color: var(--gold); line-height: 1.3; }
  .hud-shot .d-lit { font-size: 15px; line-height: 1.12; font-weight: 900; color: var(--green); text-shadow: 0 0 8px rgba(57, 255, 122, 0.5); }
  .hud-shot .d-lit::before { content: ''; display: inline-block; width: 8px; height: 8px; margin-right: 5px; border-radius: 50%; background: var(--green); box-shadow: 0 0 6px var(--green); vertical-align: 1px; }
  .hud-shot .d-pay { font-size: 11.5px; font-variant-numeric: tabular-nums; }
  .hud-shot .d-cue { font-size: 11px; line-height: 1.25; }
  .hud-shot .d-cue b { color: var(--gold); }
  .hud-shot .section { margin-top: 5px; padding: 4px 6px; border-radius: 7px; background: rgba(255, 210, 122, 0.1); }
  .hud-shot .section-title { font-size: 10.5px; color: var(--gold); letter-spacing: 0.04em; }
  .hud-shot .route-pips { display: flex; gap: 4px; margin: 3px 0 2px; }
  .hud-shot .route-pip { flex: 1; height: 7px; border-radius: 3px; background: rgba(255, 255, 255, 0.15); }
  .hud-shot .route-pip.done { background: var(--green); box-shadow: 0 0 6px var(--green); }
  .hud-shot .route-pip.active { background: var(--gold); }
  .hud-shot .route-now { font-size: 10.5px; line-height: 1.2; white-space: nowrap; overflow: hidden; }
  .hud-shot .fare { display: grid; grid-template-columns: 1fr auto; gap: 0 6px; font-size: 10.5px; line-height: 1.3; font-variant-numeric: tabular-nums; }
  .hud-shot .fare .v { color: var(--gold); text-align: right; }
  .hud-shot .pip-line { margin-top: 2px; }
  .hud-shot .pip-title { width: 46px; font-size: 10px; }
  .hud-shot .pip { width: 15px; height: 15px; font-size: 9.5px; }
  .hud-shot .pip-row { gap: 3px; }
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
  if (rh.lockQualified) return ['LOCK LIT', `ROUNDHOUSE +${formatScore(scaleBySteam(SCORE_VALUES.roundhouseLock, mult))}`];
  const left = (snap.dropBanks?.steam?.targets ?? []).filter((t) => !t.down).length;
  return ['STEAM BANK', `${left} LEFT → LIGHT LOCK`];
}

/** The fare table rows: [label, base value], paid at the live steam multiplier. */
const FARES = [
  ['LIT SHOT (HEADLAMP)', SCORE_VALUES.litShotBase],
  ['TRESTLE / VIADUCT', SCORE_VALUES.unlitRamp],
  ['SUMMIT SPIRAL', SCORE_VALUES.summitSpiralRamp],
  ['ROUNDHOUSE LOCK', SCORE_VALUES.roundhouseLock],
  ['COAL BUNKER', SCORE_VALUES.coalBunkerSaucer],
  [`${POP_BUMPERS.length} STEAM DOMES (EACH)`, SCORE_VALUES.bumperHit],
];

/** The dispatch board, appended to `host`. */
export function createShotPanel(host) {
  injectStyles('hud-shot-css', SHOT_CSS);
  const lit = el('div', 'd-lit', '');
  const pay = el('div', 'd-pay', '');
  const cue2 = el('div', 'd-cue');
  const cue3 = el('div', 'd-cue');
  const routesTitle = el('div', 'section-title', '');
  const routePips = el('div', 'route-pips');
  const routeNow = el('div', 'route-now', '');
  const fareTitle = el('div', 'section-title', '');
  const fareValues = FARES.map(() => el('span', 'v', ''));
  const fare = el('div', 'fare', FARES.flatMap(([label], i) => [el('span', '', label), fareValues[i]]));
  const steam = pipRow('STEAM');
  const rail = pipRow('RAIL');
  const alpine = pipRow('ALPINE');
  const summit = pipRow('SUMMIT');
  const panel = el('section', 'hud-panel hud-shot', [
    el('div', 'hud-kicker', 'FOLLOW THE HEADLAMP'),
    el('div', 'dispatch', [
      el('span', 'd-num', '1'), el('div', '', [lit, pay]),
      el('span', 'd-num', '2'), cue2,
      el('span', 'd-num', '3'), cue3,
    ]),
    el('div', 'section', [routesTitle, routePips, routeNow]),
    el('div', 'section', [fareTitle, fare]),
    steam.row,
    rail.row,
    alpine.row,
    summit.row,
  ]);
  panel.setAttribute('aria-label', 'Next shots, routes, fares and target banks');
  host.append(panel);
  let pipCount = -1;
  let fareMult = -1;

  function updateRoutes(snap) {
    const routes = snap.routes ?? { completedCount: 0, totalRoutes: 0, manifest: [] };
    const tt = snap.timetables;
    const wizards = snap.wizards?.totalCatalog ?? 0;
    const legs = tt ? ` · ${tt.completedLegs}/${tt.totalLegs} LEGS` : '';
    setText(routesTitle, `ALPINE ROUTES ${routes.completedCount}/${routes.totalRoutes}${legs} → ${wizards} WIZARDS`);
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
    const nextRoute = manifest.find((m) => !m.completed);
    setText(routeNow, r ? `${r.name} · LEG ${r.stepIndex + 1}/${r.totalSteps}` : nextRoute ? `NEXT: ${nextRoute.name}` : 'ALL ROUTES RUN');
  }

  function updateFares(mult) {
    if (mult === fareMult) return;
    fareMult = mult;
    setText(fareTitle, `HOW SWITCHBACK PAYS · ×${mult} STEAM`);
    FARES.forEach(([, base], i) => setText(fareValues[i], formatScore(scaleBySteam(base, mult))));
  }

  return {
    panel,
    update(snap) {
      if (!snap?.headlamp) return;
      const mult = snap.steam?.multiplier ?? 1;
      setText(lit, snap.multiball?.active ? 'ALL GREEN!' : snap.headlamp.litShotLabel ?? '');
      setText(pay, `${formatScore(scaleBySteam(SCORE_VALUES.litShotBase, mult))} · ×${mult} STEAM`);
      setCue(cue2, ...bankCue(snap, mult));
      const rh = snap.roundhouse ?? { lockedCars: 0, carsNeeded: 3 };
      setCue(cue3, `LOCKS ${rh.lockedCars}/${rh.carsNeeded}`, snap.multiball?.active ? (snap.multiball.activeModeName ?? 'MULTIBALL!') : `→ ${rh.carsNeeded}-BALL EXPRESS`);
      updateRoutes(snap);
      updateFares(mult);
      const bankItems = (bank) => (bank?.targets ?? []).map((t) => ({ letter: t.letter, on: t.down }));
      syncPips(steam, bankItems(snap.dropBanks?.steam));
      syncPips(rail, bankItems(snap.dropBanks?.rail));
      syncPips(alpine, (snap.standups?.targets ?? []).map((t) => ({ letter: t.letter, on: t.lit })));
      syncPips(summit, (snap.topLanes?.summitLetters ?? []).map((l) => ({ letter: l.letter, on: l.lit })));
    },
  };
}
