// Classic 3-Letter Arcade Initials Entry: activates on Game Over during live play whenever a
// player breaks into the Top 5 of the Grand Conductor Leaderboard. Supports classic pinball
// flipper/arrow cycling (Z/Left = prev char, Slash/Right = next char, Enter/Space = lock slot)
// plus direct A–Z / 0–9 typing, persisting the 3-letter tag via `conductor-leaderboard-and-grades.js`.
import { el, formatScore, injectStyles, setText } from '../hud/giant-score-and-best.js';

export const INITIALS_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

const INITIALS_CSS = `
  .ini-box { margin: 10px 0 6px; padding: 10px 12px; border-radius: 10px; background: rgba(57, 255, 122, 0.1); border: 1.5px solid var(--green); }
  .ini-kicker { font-size: 12px; letter-spacing: 0.16em; color: var(--green); margin-bottom: 6px; }
  .ini-slots { display: flex; justify-content: center; gap: 10px; margin: 8px 0; }
  .ini-slot { width: 46px; height: 52px; display: grid; place-items: center; border-radius: 8px; border: 2px solid rgba(255, 210, 122, 0.35); background: rgba(16, 10, 34, 0.85); font: 900 30px Georgia, serif; color: var(--gold); cursor: pointer; }
  .ini-slot.active { border-color: var(--green); box-shadow: 0 0 12px rgba(57, 255, 122, 0.5); color: var(--cream); }
  .ini-controls { display: flex; justify-content: center; gap: 6px; margin-top: 6px; }
  .ini-btn { padding: 4px 10px; border-radius: 6px; border: 1px solid var(--edge); background: rgba(255, 210, 122, 0.14); color: var(--cream); font: inherit; font-size: 12.5px; font-weight: 800; cursor: pointer; }
  .ini-hint { font-size: 11.5px; color: #f2dcc0; margin-top: 5px; }
`;

/** Create an embeddable 3-letter Arcade Initials Entry controller. */
export function createArcadeInitialsEntry({ onSubmit } = {}) {
  injectStyles('arcade-initials-entry-css', INITIALS_CSS);

  const chars = [0, 0, 0]; // indices into INITIALS_ALPHABET ('AAA')
  let cursor = 0;
  let active = false;
  let confirmed = false;
  let lastScore = 0;
  let lastRank = 0;

  const kicker = el('div', 'ini-kicker', 'TOP 5 CONDUCTOR — ENTER INITIALS');
  const slotEls = [0, 1, 2].map((idx) => {
    const slot = el('button', 'ini-slot', 'A');
    slot.type = 'button';
    slot.addEventListener('click', () => {
      cursor = idx;
      syncUI();
    });
    return slot;
  });

  const prevBtn = el('button', 'ini-btn', '◀ PREV [Z]');
  const nextBtn = el('button', 'ini-btn', 'NEXT [/] ▶');
  const saveBtn = el('button', 'ini-btn', 'CONFIRM [ENTER]');
  prevBtn.type = 'button';
  nextBtn.type = 'button';
  saveBtn.type = 'button';

  prevBtn.addEventListener('click', () => stepChar(-1));
  nextBtn.addEventListener('click', () => stepChar(1));
  saveBtn.addEventListener('click', () => advanceOrSubmit());

  const hint = el('div', 'ini-hint', 'Type A–Z or cycle with Flippers / Arrows · Enter to lock slot');
  const root = el('div', 'ini-box', [
    kicker,
    el('div', 'ini-slots', slotEls),
    el('div', 'ini-controls', [prevBtn, nextBtn, saveBtn]),
    hint,
  ]);
  root.hidden = true;

  function currentTag() {
    return chars.map((i) => INITIALS_ALPHABET[i]).join('');
  }

  function syncUI() {
    for (let i = 0; i < 3; i += 1) {
      setText(slotEls[i], INITIALS_ALPHABET[chars[i]]);
      slotEls[i].classList.toggle('active', active && !confirmed && i === cursor);
    }
    setText(
      kicker,
      confirmed
        ? `SAVED #${lastRank} · ${currentTag()} (${formatScore(lastScore)})`
        : `NEW TOP 5 (#${lastRank}) · ENTER 3-LETTER INITIALS`,
    );
    setText(saveBtn, cursor < 2 ? 'LOCK LETTER [ENTER]' : 'SAVE INITIALS [ENTER]');
  }

  function stepChar(delta) {
    if (!active || confirmed) return;
    const len = INITIALS_ALPHABET.length;
    chars[cursor] = (chars[cursor] + delta + len) % len;
    syncUI();
  }

  function setLetter(ch) {
    if (!active || confirmed) return false;
    const idx = INITIALS_ALPHABET.indexOf(ch.toUpperCase());
    if (idx < 0) return false;
    chars[cursor] = idx;
    if (cursor < 2) cursor += 1;
    syncUI();
    return true;
  }

  function advanceOrSubmit() {
    if (!active || confirmed) return false;
    if (cursor < 2) {
      cursor += 1;
      syncUI();
      return true;
    }
    confirmed = true;
    active = false;
    const tag = currentTag();
    syncUI();
    onSubmit?.(tag, lastScore);
    return true;
  }

  function open({ rank = 1, score = 0, defaultTag = 'ACE' } = {}) {
    lastRank = rank;
    lastScore = score;
    const clean = String(defaultTag || 'ACE').toUpperCase();
    for (let i = 0; i < 3; i += 1) {
      const idx = INITIALS_ALPHABET.indexOf(clean[i] ?? 'A');
      chars[i] = idx >= 0 ? idx : 0;
    }
    cursor = 0;
    active = true;
    confirmed = false;
    root.hidden = false;
    syncUI();
  }

  function close() {
    active = false;
    confirmed = false;
    root.hidden = true;
  }

  function handleKey(code) {
    if (!active || confirmed) return false;
    if (code === 'ArrowLeft' || code === 'KeyZ' || code === 'ShiftLeft') {
      stepChar(-1);
      return true;
    }
    if (code === 'ArrowRight' || code === 'Slash' || code === 'ShiftRight') {
      stepChar(1);
      return true;
    }
    if (code === 'ArrowUp') {
      stepChar(1);
      return true;
    }
    if (code === 'ArrowDown') {
      stepChar(-1);
      return true;
    }
    if (code === 'Backspace') {
      cursor = Math.max(0, cursor - 1);
      syncUI();
      return true;
    }
    if (code === 'Enter' || code === 'Space') {
      advanceOrSubmit();
      return true;
    }
    if (code.startsWith('Key') && code.length === 4) {
      return setLetter(code.slice(3));
    }
    if (code.startsWith('Digit') && code.length === 6) {
      return setLetter(code.slice(5));
    }
    return false;
  }

  return {
    element: root,
    get active() {
      return active;
    },
    get confirmed() {
      return confirmed;
    },
    open,
    close,
    handleKey,
    getInitials: currentTag,
  };
}
