// The attract screen: the title card shown before a match in live play (never in a screenshot
// scene). It offers a full match, the twelve shot drills and the sixteen challenges, and lists
// the controls. Its counts come from the drill and challenge catalogues themselves.
import { DEFAULT_KEYMAP } from '../input/flippers-nudge-and-action-key.js';
import { PRACTICE_DRILLS } from '../modes/twelve-practice-shot-drills.js';
import { TABLE_CHALLENGES } from '../modes/sixteen-table-challenges.js';
import { el } from '../hud/giant-score-and-best.js';

/** "KeyZ" → "Z", "ArrowLeft" → "←", "Slash" → "/". */
export function keyName(code) {
  const named = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Slash: '/', Period: '.', Space: 'SPACE', ShiftLeft: 'L-SHIFT', ShiftRight: 'R-SHIFT', Enter: 'ENTER' };
  return named[code] ?? code.replace(/^Key|^Digit/, '');
}

const keys = (codes) => codes.slice(0, 2).map(keyName).join(' / ');

/** The attract overlay in `host`; `actions` = { play(), drills(), challenges() }. */
export function createAttractMenu(host, actions) {
  const button = (label, key, fn) => {
    const b = el('button', 'menu-button', [el('span', 'menu-key', key), el('span', 'menu-label', label)]);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  };
  const legend = [
    ['LEFT FLIPPER', keys(DEFAULT_KEYMAP.leftFlipper)],
    ['RIGHT FLIPPER', keys(DEFAULT_KEYMAP.rightFlipper)],
    ['PLUNGER (HOLD)', keys(DEFAULT_KEYMAP.plunger)],
    ['STEAM BRIDGE', keyName(DEFAULT_KEYMAP.bridgeSave[0])],
    ['NUDGE', keys(DEFAULT_KEYMAP.nudgeLeft.concat(DEFAULT_KEYMAP.nudgeRight))],
  ].map(([what, key]) => el('div', 'legend-row', [el('span', 'legend-key', key), el('span', 'legend-what', what)]));

  const card = el('div', 'screen-card attract-card', [
    el('div', 'screen-kicker', 'ALPINE MOUNTAIN RAILWAY PINBALL'),
    el('h1', 'screen-title', 'SWITCHBACK'),
    el('p', 'screen-rule', 'Every ramp turns the turntable. Follow the headlamp to build steam, burn steam to save your ball.'),
    el('div', 'menu-buttons', [
      button('PLAY SWITCHBACK', 'ENTER', () => actions.play()),
      button(`${PRACTICE_DRILLS.length} SHOT DRILLS`, 'D', () => actions.drills()),
      button(`${TABLE_CHALLENGES.length} CHALLENGES`, 'C', () => actions.challenges()),
    ]),
    el('div', 'legend', legend),
  ]);
  const overlay = el('div', 'screen attract-screen', [card]);
  overlay.hidden = true;
  host.append(overlay);

  return {
    get visible() {
      return !overlay.hidden;
    },
    show() {
      overlay.hidden = false;
    },
    hide() {
      overlay.hidden = true;
    },
    /** Keyboard shortcuts while the menu is up; returns true when the key was used. */
    handleKey(code) {
      if (overlay.hidden) return false;
      if (code === 'Enter') actions.play();
      else if (code === 'KeyD') actions.drills();
      else if (code === 'KeyC') actions.challenges();
      else return false;
      return true;
    },
  };
}
