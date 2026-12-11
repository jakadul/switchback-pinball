// The two end cards. Between balls: the bonus tally, revealing each bonus line as the rules count
// it, then the multiplier and the total. After the last ball: the final report with the score,
// the Conductor grade, routes completed, peak steam and skill saves, and the Conductor top five
// with this run highlighted. Every line is read from the snapshot and the match result.
import { el, formatScore, injectStyles, setText } from '../hud/giant-score-and-best.js';
import { TABLE_SCOPE_COUNTS } from '../modes/match-snapshot-builder.js';
import { createArcadeInitialsEntry } from './arcade-initials-entry.js';

// The bonus card as an Alpine Railway ticket: a gold hero total, the itemised lines, and a
// stamp strip of the run's progress; the report gains rank, combos and trophies.
const TICKET_CSS = `
  .report-card.ticket { width: min(470px, 82vw); padding: 14px 20px 14px; background: linear-gradient(180deg, rgba(36, 26, 66, 0.96), rgba(22, 14, 44, 0.97)); border: 3px double #d8a548; }
  .ticket .ticket-total { margin: 2px 0 8px; padding: 6px 10px; border-radius: 10px; background: #8a1a1a; border: 2px solid #ffd27a; font-size: 34px; font-weight: 900; color: #ffe08a; text-shadow: 0 0 12px rgba(255, 200, 90, 0.7); font-variant-numeric: tabular-nums; }
  .ticket .screen-title { font-size: 18px; letter-spacing: 0.02em; white-space: nowrap; }
  .report-card .menu-button[hidden] { display: none; }
  .ticket .report-line { font-size: 14.5px; padding: 2px 0; }
  .stamp-strip { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px 10px; margin-top: 10px; padding-top: 8px; border-top: 2px dashed rgba(216, 165, 72, 0.6); font-size: 12px; text-align: left; }
  .stamp { padding: 3px 7px; border: 1.5px solid #d8a548; border-radius: 6px; background: rgba(255, 210, 122, 0.08); white-space: nowrap; overflow: hidden; }
  .stamp b { color: var(--gold); }
  .stamp-pips { display: inline-flex; gap: 3px; margin-left: 6px; vertical-align: 1px; }
  .stamp-pip { width: 9px; height: 9px; border-radius: 50%; background: rgba(255, 255, 255, 0.18); }
  .stamp-pip.on { background: var(--green); box-shadow: 0 0 5px var(--green); }
  .report-card.final { width: min(480px, 84vw); padding: 12px 20px 12px; border: 3px double #d8a548; }
  .final .screen-title { font-size: 26px; margin: 0 0 4px; }
  .final-score { padding: 4px 10px 6px; border-radius: 12px; background: linear-gradient(180deg, #a01c1c, #6a1010); border: 2.5px solid #ffd27a; font-size: 42px; font-weight: 900; line-height: 1.05; color: #ffe08a; font-variant-numeric: tabular-nums; text-shadow: 0 0 14px rgba(255, 200, 90, 0.75), 0 2px 0 #3a0a08; }
  .final-pill { display: inline-block; margin: 6px 0 8px; padding: 3px 14px; border-radius: 999px; background: #0f4a2a; border: 1.5px solid #39ff7a; color: #b9ffd2; font-size: 15px; font-weight: 900; letter-spacing: 0.02em; }
  .final-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 14px; text-align: left; }
  .final-grid .report-line { font-size: 13px; padding: 1px 0; }
  .trophy-strip { margin: 8px 0 2px; }
  .trophy-strip-title { font-size: 11.5px; letter-spacing: 0.12em; color: var(--gold); margin-bottom: 3px; }
  .trophy-dots { display: grid; grid-template-columns: repeat(20, 1fr); gap: 3px; padding: 5px 6px; border: 1.5px solid #d8a548; border-radius: 8px; background: rgba(255, 210, 122, 0.06); }
  .trophy-dot { aspect-ratio: 1; border-radius: 50%; background: rgba(216, 165, 72, 0.25); }
  .trophy-dot.on { background: #39ff7a; box-shadow: 0 0 5px #39ff7a; }
  .final .board-title { margin-top: 6px; }
  .final .board-row { font-size: 13.5px; padding: 1px 4px; border-radius: 5px; }
  .final .board-row.mine { background: rgba(57, 255, 122, 0.16); color: #7dffb0; font-weight: 900; box-shadow: inset 0 0 0 1.5px #39ff7a; }
`;

/** A stamp: bold label, value, optional pip row (completed of total). */
function stamp(label, value, pips = null) {
  const parts = [el('b', '', label), ` ${value}`];
  if (pips) parts.push(el('span', 'stamp-pips', Array.from({ length: pips.total }, (_, i) => el('span', `stamp-pip${i < pips.done ? ' on' : ''}`))));
  return el('div', 'stamp', parts);
}

/** The run's progress stamps: routes and legs, trophies, named combos and Conductor rank. */
function stampStrip(snap) {
  const routes = snap.routes ?? { completedCount: 0, totalRoutes: 0 };
  const tt = snap.timetables;
  const rank = snap.conductorRank;
  return el('div', 'stamp-strip', [
    stamp('ROUTES', `${routes.completedCount}/${routes.totalRoutes}${tt ? ` · LEGS ${tt.completedLegs}/${tt.totalLegs}` : ''}`, { done: routes.completedCount, total: routes.totalRoutes }),
    stamp('TROPHIES', `${snap.trophies?.unlockedCount ?? 0}/${snap.trophies?.totalCount ?? TABLE_SCOPE_COUNTS.trophies}`),
    stamp('NAMED COMBOS', `${snap.combos?.discoveredCount ?? 0}/${snap.combos?.totalCatalog ?? TABLE_SCOPE_COUNTS.combos}`),
    stamp('RANK', rank?.current ? `${rank.current.tier}/${rank.totalRanks} · ${rank.current.title}` : '—'),
  ]);
}

function line(label, value, extra = '') {
  return el('div', `report-line ${extra}`, [el('span', 'report-label', label), el('span', 'report-value', value)]);
}

/** The end-of-ball and game-over overlay in `host`; `onPlayAgain` runs on ENTER or click. */
export function createEndScreens(host, onPlayAgain, { enableInitials = false, onSaveInitials = null } = {}) {
  injectStyles('end-ticket-css', TICKET_CSS);
  const title = el('h2', 'screen-title small', '');
  const body = el('div', 'report-body');
  const initialsEntry = enableInitials
    ? createArcadeInitialsEntry({
        onSubmit: (tag, score) => {
          onSaveInitials?.(tag, score);
          lastKey = '';
        },
      })
    : null;
  const again = el('button', 'menu-button', [el('span', 'menu-key', 'ENTER'), el('span', 'menu-label', 'PLAY AGAIN')]);
  again.type = 'button';
  again.addEventListener('click', () => onPlayAgain());
  const cardChildren = initialsEntry ? [title, body, initialsEntry.element, again] : [title, body, again];
  const card = el('div', 'screen-card report-card', cardChildren);
  const overlay = el('div', 'screen report-screen', [card]);
  overlay.hidden = true;
  host.append(overlay);
  let lastKey = '';
  let promptedScore = null;

  function renderBonus(snap) {
    const b = snap.bonus;
    const done = b.lines.length >= (b.allLines?.length ?? 0);
    const total = el('div', 'ticket-total', done ? (b.tilted ? 'TILTED — NO BONUS' : `BONUS +${formatScore(b.totalBonus)}`) : 'TALLYING…');
    const rows = b.lines.map((l) => line(String(l.label ?? l.name ?? '').toUpperCase(), formatScore(l.points ?? l.value ?? 0)));
    rows.push(line(`BONUS MULTIPLIER (MAX ${TABLE_SCOPE_COUNTS.bonusMaxX}×)`, `×${b.multiplier}`, 'em'));
    return [total, ...rows, stampStrip(snap)];
  }

  /** One stamp per real trophy in the catalogue, lit for each one unlocked. */
  function trophyStrip(snap) {
    const total = snap.trophies?.totalCount ?? TABLE_SCOPE_COUNTS.trophies;
    const unlocked = snap.trophies?.unlockedCount ?? 0;
    return el('div', 'trophy-strip', [
      el('div', 'trophy-strip-title', `ALPINE TROPHY STAMPS · ${unlocked}/${total}`),
      el('div', 'trophy-dots', Array.from({ length: total }, (_, i) => el('span', `trophy-dot${i < unlocked ? ' on' : ''}`))),
    ]);
  }

  function renderReport(snap) {
    const r = snap.lastMatchResult ?? {};
    const entry = r.entry ?? r;
    const placement = r.placement ? `#${r.placement} TOP 5` : 'OUTSIDE TOP 5';
    const pill = `GRADE ${entry.grade ?? '—'} · ${placement} · ${snap.trophies?.unlockedCount ?? 0}/${snap.trophies?.totalCount ?? TABLE_SCOPE_COUNTS.trophies} TROPHIES`;
    const grid = el('div', 'final-grid', [
      line('ROUTES', `${snap.routes?.completedCount ?? 0}/${snap.routes?.totalRoutes ?? 0}`),
      line('PEAK STEAM', `×${snap.steam?.peakMultiplier ?? 1}`),
      line('BRIDGE SAVES', String(snap.bridge?.savesTotal ?? 0)),
      line('TRAINS DELIVERED', `${snap.freight?.deliveries ?? 0} · ${formatScore(snap.freight?.deliveredTotal ?? 0)}`),
      line('NAMED COMBOS', `${snap.combos?.discoveredCount ?? 0}/${snap.combos?.totalCatalog ?? TABLE_SCOPE_COUNTS.combos}`),
      line('CARS RUN AWAY', `${snap.freight?.carsLost ?? 0} · ${formatScore(snap.freight?.cargoLost ?? 0)}`),
    ]);
    const entries = (snap.leaderboard?.entries ?? []).slice(0, 5);
    const board = el('div', 'leaderboard', entries.map((e, i) => {
      const mine = Boolean(e.isPlayer) && e.score === snap.score;
      const displayName = mine ? `YOU · ${e.initials && e.initials !== 'YOU' ? `${e.initials} · ` : ''}${e.title ?? ''}` : (e.title ?? e.initials ?? '');
      return el('div', `board-row${mine ? ' mine' : ''}`, [
        el('span', 'board-rank', String(e.rank ?? i + 1)),
        el('span', 'board-name', displayName),
        el('span', 'board-score', formatScore(e.score)),
      ]);
    }));
    return [el('div', 'final-score', formatScore(snap.score)), el('div', 'final-pill', pill), grid, trophyStrip(snap), el('div', 'board-title', 'CONDUCTOR TOP 5'), board];
  }


  return {
    get visible() {
      return !overlay.hidden;
    },
    update(snap) {
      const over = snap?.phase === 'game-over';
      const bonus = !over && snap?.bonus?.active;
      overlay.hidden = !(over || bonus);
      again.hidden = !over;
      if (!over && initialsEntry) {
        initialsEntry.close();
        promptedScore = null;
      }
      if (overlay.hidden) return;
      if (over && initialsEntry && promptedScore !== snap.score) {
        const placement = snap.lastMatchResult?.placement ?? null;
        if (placement && placement <= 5 && snap.score > 0) {
          promptedScore = snap.score;
          initialsEntry.open({ rank: placement, score: snap.score });
        } else {
          initialsEntry.close();
        }
      }
      const playerTag = (snap.leaderboard?.entries ?? []).find((e) => e.isPlayer && e.score === snap.score)?.initials ?? '';
      const key = over
        ? `over:${snap.score}:${(snap.leaderboard?.entries ?? []).length}:${playerTag}`
        : `bonus:${snap.bonus.lines.length}:${snap.bonus.totalBonus}`;
      if (key === lastKey) return;
      lastKey = key;
      setText(title, over ? 'END OF THE LINE' : `BALL ${snap.ballNumber} COMPLETE — ROUTE BONUS TALLY`);
      card.classList.toggle('ticket', !over);
      card.classList.toggle('final', over);
      body.replaceChildren(...(over ? renderReport(snap) : renderBonus(snap)));
    },
    handleKey(code) {
      if (overlay.hidden || again.hidden) return false;
      if (initialsEntry?.active && initialsEntry.handleKey(code)) return true;
      if (code !== 'Enter') return false;
      onPlayAgain();
      return true;
    },
  };
}
