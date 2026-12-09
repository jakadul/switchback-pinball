// The score panel (top left): the SWITCHBACK crest, the score in huge tabular numerals, the best
// score and a progress bar toward the next Conductor on the leaderboard, the ball count, the Steam
// Pressure gauge (one segment per bar, with the live multiplier) and the three Roundhouse lock
// pips. Every figure is read from the live game snapshot; the panel never invents a number.

const NUMBER = new Intl.NumberFormat('en-US');

/** 1234567 → "1,234,567". */
export const formatScore = (n) => NUMBER.format(Math.max(0, Math.round(n || 0)));

/** A tiny DOM builder: el('div', 'class', [children]) or el('span', 'class', 'text'). */
export function el(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (Array.isArray(content)) node.append(...content);
  else if (content !== undefined) node.textContent = content;
  return node;
}

/** Add a module's own stylesheet to the page once (each HUD part owns its layout rules). */
export function injectStyles(id, css) {
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  document.head.append(style);
}

const SCORE_CSS = `
  .hud-score { left: 6px; top: 6px; width: 218px; max-width: none; min-width: 0; box-sizing: border-box; padding: 7px 10px; font-size: 12px; }
  .hud-score .hud-crest { font-size: 12px; letter-spacing: 0.22em; }
  .hud-score .score-value { font-size: 34px; overflow: hidden; }
  .hud-score .score-value.long { font-size: 26px; letter-spacing: -0.3px; }
  .hud-score .status-rows { margin-top: 5px; padding-top: 4px; border-top: 1px solid rgba(255, 210, 122, 0.3); display: grid; gap: 1px; }
  .hud-score .status-row { font-size: 11px; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: clip; }
  .hud-score .status-row b { color: var(--gold); }
  .hud-score .score-row { font-size: 11.5px; margin: 1px 0 3px; }
  .hud-score .score-next-label { white-space: pre-line; }
  .hud-score .score-next-label, .hud-score .gauge-label { font-size: 11px; margin-top: 4px; line-height: 1.2; }
  .hud-score .steam-seg { height: 11px; }
  .hud-score .lock-pip { width: 24px; height: 11px; }
`;

/** Set text only when it changed (keeps the DOM quiet at 60 fps). */
export function setText(node, text) {
  const s = String(text);
  if (node.textContent !== s) node.textContent = s;
}

/** A status row: a bold gold lead-in then detail, rebuilt only when it changes. */
function setRow(node, lead, detail) {
  const key = `${lead}|${detail}`;
  if (node.dataset.key === key) return;
  node.dataset.key = key;
  node.replaceChildren(el('b', '', lead), ` ${detail}`);
}

/** The score panel, appended to `host`. */
export function createScorePanel(host) {
  injectStyles('hud-score-css', SCORE_CSS);
  const score = el('div', 'score-value', '0');
  const best = el('span', 'score-best', '');
  const nextLabel = el('div', 'score-next-label', '');
  const nextFill = el('div', 'bar-fill');
  const ball = el('div', 'score-ball', '');
  const steamLabel = el('div', 'gauge-label', '');
  const steamSegments = el('div', 'steam-segments');
  const lockPips = el('div', 'lock-pips');
  const lockLabel = el('div', 'gauge-label', '');
  const rankRow = el('div', 'status-row');
  const comboRow = el('div', 'status-row');
  const trophyRow = el('div', 'status-row');
  const panel = el('section', 'hud-panel hud-score', [
    el('div', 'hud-crest', 'SWITCHBACK'),
    score,
    el('div', 'score-row', [best, ball]),
    nextLabel,
    el('div', 'bar', [nextFill]),
    steamLabel,
    steamSegments,
    lockLabel,
    lockPips,
    el('div', 'status-rows', [rankRow, comboRow, trophyRow]),
  ]);
  panel.setAttribute('aria-label', 'Score, steam pressure and locks');
  host.append(panel);
  let segmentCount = -1;
  let pipCount = -1;

  function rebuild(container, count, className) {
    container.replaceChildren(...Array.from({ length: count }, () => el('span', className)));
  }

  return {
    panel,
    update(snap) {
      if (!snap) return;
      setText(score, formatScore(snap.score));
      score.classList.toggle('long', Math.round(snap.score || 0) >= 1_000_000);
      const lb = snap.leaderboard ?? {};
      setText(best, `BEST ${formatScore(Math.max(lb.bestScore ?? 0, snap.score))}`);
      const next = lb.nextTarget;
      if (next) {
        setText(nextLabel, `NEXT ${next.title ?? next.initials}\n${formatScore(next.score)}`);
        nextFill.style.width = `${Math.min(100, (snap.score / next.score) * 100).toFixed(1)}%`;
      } else {
        setText(nextLabel, 'TOP CONDUCTOR\nNO ONE AHEAD');
        nextFill.style.width = '100%';
      }
      const balls = snap.ballsPerMatch ?? 3;
      const bonusX = snap.bonusLadder?.currentX ?? 1;
      setText(ball, snap.phase === 'attract' ? 'INSERT COIN' : `BALL ${Math.min(snap.ballNumber || 1, balls)}/${balls} · BONUS ×${bonusX}`);
      const rank = snap.conductorRank;
      if (rank?.current) setRow(rankRow, 'RANK', `${rank.current.tier}/${rank.totalRanks} · ${rank.current.title}`);
      const combos = snap.combos;
      if (combos) setRow(comboRow, 'COMBO', `×${combos.bestNamedChain ?? 0} · ${combos.discoveredCount}/${combos.totalCatalog} NAMED`);
      const trophies = snap.trophies;
      if (trophies) setRow(trophyRow, 'TROPHIES', `${trophies.unlockedCount}/${trophies.totalCount} · ${snap.physicsHz} Hz`);
      const steam = snap.steam ?? { bars: 0, maxBars: 6, multiplier: 1 };
      if (segmentCount !== steam.maxBars) {
        segmentCount = steam.maxBars;
        rebuild(steamSegments, segmentCount, 'steam-seg');
      }
      [...steamSegments.children].forEach((seg, i) => seg.classList.toggle('on', i < steam.bars));
      setText(steamLabel, `STEAM ×${steam.multiplier}${steam.bleeding ? ' · VENTING' : ''}`);
      const rh = snap.roundhouse ?? { lockedCars: 0, carsNeeded: 3 };
      if (pipCount !== rh.carsNeeded) {
        pipCount = rh.carsNeeded;
        rebuild(lockPips, pipCount, 'lock-pip');
      }
      [...lockPips.children].forEach((pip, i) => {
        pip.classList.toggle('on', i < rh.lockedCars);
        pip.classList.toggle('ready', i === rh.lockedCars && Boolean(rh.lockQualified));
      });
      setText(lockLabel, rh.lockQualified ? `LOCK IS LIT · ${rh.lockedCars}/${rh.carsNeeded}` : `ROUNDHOUSE ${rh.lockedCars}/${rh.carsNeeded}`);
    },
  };
}
