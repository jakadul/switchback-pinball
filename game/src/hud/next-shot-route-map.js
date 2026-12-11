// The dispatch board (right column): what to shoot next and what it pays, from live state only.
//   HAUL OR DELIVER: the train in tow as numbered car pips, then the decision in numbers: deliver it
//   at the Roundhouse now, couple one more car on the next ramp, or lose the load to a runaway;
//   FOLLOW THE HEADLAMP: 1. the lit shot and its payout, 2. the S-T-E-A-M bank or the lit lock,
//   3. the Roundhouse locks toward multiball;
//   ALPINE ROUTES: the six route lines as pips, legs ridden and the wizard modes they lead to;
//   then the S-T-E-A-M, R-A-I-L, A-L-P-I-N-E and S-U-M-M-I-T letter pips.
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';
import { FREIGHT } from '../rules/freight-consist-haul-or-deliver.js';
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
  .hud-shot .train { margin: 0 0 4px; padding: 5px 6px 6px; border-radius: 8px; background: rgba(255, 210, 122, 0.14); border: 1px solid rgba(255, 210, 122, 0.45); }
  .hud-shot .train-title { white-space: nowrap; font-size: 12px; font-weight: 900; color: var(--gold); letter-spacing: 0.05em; }
  .hud-shot .cars { display: flex; gap: 3px; margin: 4px 0 4px; }
  .hud-shot .car { flex: 1; height: 17px; border-radius: 3px; font-size: 11px; font-weight: 900; line-height: 17px; text-align: center; color: rgba(255, 255, 255, 0.35); border: 1px dashed rgba(255, 255, 255, 0.3); }
  .hud-shot .car.on { color: #fff6e0; border: 1px solid #ffd27a; }
  .hud-shot .choice { display: grid; grid-template-columns: 1fr auto; gap: 0 6px; font-size: 10.5px; line-height: 1.38; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .hud-shot .choice .v { text-align: right; font-weight: 900; }
  .hud-shot .choice .go { color: var(--green); }
  .hud-shot .choice .up { color: var(--gold); }
  .hud-shot .choice .lose { color: #ff7a6a; }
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

/** The haul-or-deliver card: car pips plus the three outcomes, each in live numbers. */
function createTrainCard() {
  const title = el('div', 'train-title', '');
  const cars = Array.from({ length: FREIGHT.maxCars }, (_, i) => el('span', 'car', String(i + 1)));
  const rows = ['go', 'up', 'lose'].map((tone) => ({ label: el('span', tone, ''), value: el('span', `v ${tone}`, '') }));
  const node = el('div', 'train', [title, el('div', 'cars', cars), el('div', 'choice', rows.flatMap((r) => [r.label, r.value]))]);
  let key = '';
  return {
    node,
    update(fr, mult) {
      const next = fr.cars < fr.maxCars ? fr.cars + 1 : 0;
      const k = `${fr.cars}|${mult}`;
      if (k === key) return;
      key = k;
      setText(title, `HAUL OR DELIVER · ${fr.cars}/${fr.maxCars}`);
      cars.forEach((c, i) => {
        const on = i < fr.cars;
        c.classList.toggle('on', on);
        c.style.background = on ? FREIGHT.livery[i % FREIGHT.livery.length] : 'transparent';
      });
      const lines = [
        ['DELIVER NOW', fr.cars ? `+${formatScore(fr.cargo * mult)}` : '—'],
        [next ? `COUPLE CAR ${next}` : 'TRAIN FULL', next ? `+${formatScore(fr.nextCarCargo * mult)}` : '—'],
        ['RUNAWAY LOSES', fr.cars ? formatScore(fr.cargo * mult) : '—'],
      ];
      rows.forEach((r, i) => {
        setText(r.label, lines[i][0]);
        setText(r.value, lines[i][1]);
      });
    },
  };
}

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
  const train = createTrainCard();
  const steam = pipRow('STEAM');
  const rail = pipRow('RAIL');
  const alpine = pipRow('ALPINE');
  const summit = pipRow('SUMMIT');
  const panel = el('section', 'hud-panel hud-shot', [
    train.node,
    el('div', 'hud-kicker', 'FOLLOW THE HEADLAMP'),
    el('div', 'dispatch', [
      el('span', 'd-num', '1'), el('div', '', [lit, pay]),
      el('span', 'd-num', '2'), cue2,
      el('span', 'd-num', '3'), cue3,
    ]),
    el('div', 'section', [routesTitle, routePips, routeNow]),
    steam.row,
    rail.row,
    alpine.row,
    summit.row,
  ]);
  panel.setAttribute('aria-label', 'The train in tow, next shots, routes and target banks');
  host.append(panel);
  let pipCount = -1;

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
      if (snap.freight) train.update(snap.freight, mult);
      const bankItems = (bank) => (bank?.targets ?? []).map((t) => ({ letter: t.letter, on: t.down }));
      syncPips(steam, bankItems(snap.dropBanks?.steam));
      syncPips(rail, bankItems(snap.dropBanks?.rail));
      syncPips(alpine, (snap.standups?.targets ?? []).map((t) => ({ letter: t.letter, on: t.lit })));
      syncPips(summit, (snap.topLanes?.summitLetters ?? []).map((l) => ({ letter: l.letter, on: l.lit })));
    },
  };
}
