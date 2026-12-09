// The two end cards. Between balls: the bonus tally, revealing each bonus line as the rules count
// it, then the multiplier and the total. After the last ball: the final report with the score,
// the Conductor grade, routes completed, peak steam and skill saves, and the Conductor top five
// with this run highlighted. Every line is read from the snapshot and the match result.
import { el, formatScore, setText } from '../hud/giant-score-and-best.js';
import { createArcadeInitialsEntry } from './arcade-initials-entry.js';

function line(label, value, extra = '') {
  return el('div', `report-line ${extra}`, [el('span', 'report-label', label), el('span', 'report-value', value)]);
}

/** The end-of-ball and game-over overlay in `host`; `onPlayAgain` runs on ENTER or click. */
export function createEndScreens(host, onPlayAgain, { enableInitials = false, onSaveInitials = null } = {}) {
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
    const rows = b.lines.map((l) => line(String(l.label ?? l.name ?? '').toUpperCase(), formatScore(l.points ?? l.value ?? 0)));
    rows.push(line('BONUS MULTIPLIER', `×${b.multiplier}`, 'em'));
    if (b.lines.length >= (b.allLines?.length ?? 0)) rows.push(line(b.tilted ? 'TILTED — NO BONUS' : 'TOTAL BONUS', formatScore(b.tilted ? 0 : b.totalBonus), 'total'));
    return rows;
  }

  function renderReport(snap) {
    const r = snap.lastMatchResult ?? {};
    const entry = r.entry ?? r;
    const rows = [
      line('FINAL SCORE', formatScore(snap.score), 'total'),
      line('CONDUCTOR GRADE', entry.grade ?? '—', 'em'),
      line('ALPINE ROUTES', `${snap.routes?.completedCount ?? 0}/${snap.routes?.totalRoutes ?? 0}`),
      line('PEAK STEAM', `×${snap.steam?.peakMultiplier ?? 1}`),
      line('BRIDGE SAVES', String(snap.bridge?.savesTotal ?? 0)),
      line('SKILL SAVES', String(snap.control?.totalSkills ?? 0)),
    ];
    const entries = (snap.leaderboard?.entries ?? []).slice(0, 5);
    const board = el('div', 'leaderboard', entries.map((e, i) => {
      const mine = Boolean(e.isPlayer) && e.score === snap.score;
      const displayName = mine && e.initials ? `${e.initials} · ${e.title ?? ''}` : (e.title ?? e.initials ?? '');
      return el('div', `board-row${mine ? ' mine' : ''}`, [
        el('span', 'board-rank', String(e.rank ?? i + 1)),
        el('span', 'board-name', displayName),
        el('span', 'board-score', formatScore(e.score)),
      ]);
    }));
    return [...rows, el('div', 'board-title', 'CONDUCTOR TOP 5'), board];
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
      setText(title, over ? 'END OF THE LINE' : `END OF BALL ${snap.ballNumber}`);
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
