// The practice drawer. [D] opens the twelve shot drills: pick one to start it on the table, with
// its difficulty and whether it is already passed. [C] opens the sixteen challenges with live
// progress toward each goal. During a drill a small card tracks the drill's progress and clock.
import { el, setText } from '../hud/giant-score-and-best.js';

const TIER_ORDER = { bronze: 0, silver: 1, gold: 2 };

/** The drawer in `host`; `startDrill(id)` launches a drill, `close()` returns to the attract menu. */
export function createDrillDrawer(host, { startDrill, close }) {
  const heading = el('h2', 'drawer-title', '');
  const list = el('div', 'drawer-list');
  const closeButton = el('button', 'menu-button slim', [el('span', 'menu-key', 'ESC'), el('span', 'menu-label', 'BACK')]);
  closeButton.type = 'button';
  closeButton.addEventListener('click', () => close());
  const drawer = el('aside', 'drawer', [heading, list, closeButton]);
  drawer.hidden = true;
  const drillCard = el('div', 'drill-card');
  drillCard.hidden = true;
  host.append(drawer, drillCard);
  let mode = null;
  let builtKey = '';

  function renderDrills(snap) {
    const drills = snap.drills?.catalog ?? [];
    setText(heading, `SHOT DRILLS · ${snap.drills?.completedCount ?? 0}/${drills.length} PASSED`);
    list.replaceChildren(...drills.map((d, i) => {
      const b = el('button', `drawer-item${d.completed ? ' done' : ''}`, [
        el('span', 'item-num', String(i + 1).padStart(2, '0')),
        el('span', 'item-title', d.title),
        el('span', 'item-meta', `${String(d.difficulty).toUpperCase()}${d.completed ? ' · ✓' : ''}`),
      ]);
      b.type = 'button';
      b.addEventListener('click', () => startDrill(d.id));
      return b;
    }));
  }

  function renderChallenges(snap) {
    const items = [...(snap.challenges?.items ?? [])].sort((a, b) => (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9));
    setText(heading, `TABLE CHALLENGES · ${snap.challenges?.completedCount ?? 0}/${snap.challenges?.totalCount ?? 0}`);
    list.replaceChildren(...items.map((c) => el('div', `drawer-item${c.completed ? ' done' : ''}`, [
      el('span', 'item-num', String(c.tier ?? '').slice(0, 1).toUpperCase()),
      el('span', 'item-title', `${c.title} — ${c.desc}`),
      el('span', 'item-meta', `${c.current}/${c.goal}`),
    ])));
  }

  return {
    get open() {
      return mode !== null;
    },
    show(which) {
      mode = which;
      builtKey = '';
      drawer.hidden = false;
    },
    hide() {
      mode = null;
      drawer.hidden = true;
    },
    update(snap) {
      if (!snap) return;
      if (mode) {
        const key = `${mode}:${snap.drills?.completedCount}:${snap.challenges?.completedCount}`;
        if (key !== builtKey) {
          builtKey = key;
          if (mode === 'drills') renderDrills(snap);
          else renderChallenges(snap);
        }
      }
      const d = snap.drills;
      drillCard.hidden = !d?.active;
      if (d?.active) {
        const status = d.passed ? 'PASSED!' : d.failed ? 'FAILED — R TO RETRY' : `${Math.ceil(d.timeLeft ?? 0)}s`;
        setText(drillCard, `DRILL · ${d.drill?.title ?? ''} · ${d.progress}/${d.goalCount} · ${status}`);
      }
    },
    handleKey(code) {
      if (!mode) return false;
      if (code === 'Escape') close();
      else return false;
      return true;
    },
  };
}
