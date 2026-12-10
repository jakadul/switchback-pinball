// The KEEP IT ALIVE panel (left column, under the score): the player's defences against the Canyon Drain. The
// brass Bridge Save (press B to burn steam: ready, active with its countdown, or short of steam),
// the left Kickback (armed, or how many orbits until it relights), the ball-save timer, a live
// plumb-bob tilt pendulum drawn from the tilt bob with its warning count, and the ball-control
// tally of cradles, live catches and post passes. All of it from the snapshot.
import { el, injectStyles, setText } from './giant-score-and-best.js';

const BOB_SIZE = 64;

// Left column, straight under the score panel, so the lower frame stays free for the wide near
// end of the table, the flippers and the drain; compact rows, every line visible.
const ALIVE_CSS = `
  .hud-alive { left: 6px; right: auto; top: 281px; bottom: auto; width: 218px; max-width: none; min-width: 0; box-sizing: border-box; padding: 6px 10px; }
  .hud-alive .hud-kicker { font-size: 11px; letter-spacing: 0.1em; }
  .hud-alive .alive-row { margin-top: 1px; font-size: 11.5px; }
  .hud-alive .tilt-box { margin-top: 2px; }
  .hud-alive .tilt-bob { width: 28px; height: 28px; }
  .hud-alive .tilt-label { font-size: 11px; }
  .hud-alive .control-line { margin-top: 3px; font-size: 11px; line-height: 1.25; }
`;

function statusRow(title) {
  const state = el('span', 'alive-state', '');
  const row = el('div', 'alive-row', [el('span', 'alive-title', title), state]);
  return { row, state };
}

function setStatus(item, text, tone) {
  setText(item.state, text);
  item.row.dataset.tone = tone;
}

/** Draw the tilt pendulum: a ring, the bob at its offset, redder as it nears the ring. */
function drawBob(ctx, bob) {
  const c = BOB_SIZE / 2;
  ctx.clearRect(0, 0, BOB_SIZE, BOB_SIZE);
  ctx.strokeStyle = 'rgba(255,236,214,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, c - 4, 0, Math.PI * 2);
  ctx.stroke();
  const danger = Math.min(1, bob?.danger ?? 0);
  const reach = c - 10;
  const len = Math.hypot(bob?.x ?? 0, bob?.y ?? 0) || 1;
  const bx = c + ((bob?.x ?? 0) / len) * danger * reach;
  const by = c + ((bob?.y ?? 0) / len) * danger * reach;
  ctx.strokeStyle = '#d8a548';
  ctx.beginPath();
  ctx.moveTo(c, c);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.fillStyle = danger > 0.7 ? '#ff3b30' : danger > 0.4 ? '#ffb84a' : '#39ff7a';
  ctx.beginPath();
  ctx.arc(bx, by, 6, 0, Math.PI * 2);
  ctx.fill();
}

/** The keep-alive panel, appended to `host`. */
export function createKeepAlivePanel(host) {
  injectStyles('hud-alive-css', ALIVE_CSS);
  const bridge = statusRow('BRIDGE [B]');
  const kickback = statusRow('KICKBACK');
  const ballSave = statusRow('BALL SAVE');
  const canvas = el('canvas', 'tilt-bob');
  canvas.width = canvas.height = BOB_SIZE;
  const tiltLabel = el('div', 'tilt-label', '');
  const control = el('div', 'control-line', '');
  const panel = el('section', 'hud-panel hud-alive', [
    el('div', 'hud-kicker', 'KEEP IT ALIVE'),
    bridge.row,
    kickback.row,
    ballSave.row,
    el('div', 'tilt-box', [canvas, tiltLabel]),
    control,
  ]);
  panel.setAttribute('aria-label', 'Drain defences and ball control');
  host.append(panel);
  const ctx = canvas.getContext('2d');

  return {
    panel,
    update(snap) {
      if (!snap) return;
      const b = snap.bridge ?? {};
      if (b.active) setStatus(bridge, `UP · ${b.timeLeft.toFixed(1)}s`, b.warning ? 'warn' : 'on');
      else if (b.readyToBurn) setStatus(bridge, `READY −${b.steamCost}`, 'ready');
      else setStatus(bridge, `NEED ${b.steamCost ?? 2} STEAM`, 'off');
      const k = snap.kickback ?? {};
      if (k.armed) setStatus(kickback, 'ARMED', 'on');
      else setStatus(kickback, `ORBITS ${k.orbitsProgress ?? 0}/${k.orbitsNeeded ?? 0}`, 'off');
      const t = snap.tilt ?? {};
      if (t.ballSaveActive) setStatus(ballSave, `${t.ballSaveTimer.toFixed(1)}s`, t.ballSaveBlinking ? 'warn' : 'on');
      else setStatus(ballSave, 'OFF', 'off');
      drawBob(ctx, t.bob);
      const totalWarnings = (t.warnings ?? 0) + (t.warningsRemaining ?? 0);
      setText(tiltLabel, t.tilted ? 'TILT!' : `TILT ${t.warnings ?? 0}/${totalWarnings}`);
      tiltLabel.dataset.tone = t.tilted ? 'warn' : 'off';
      const c = snap.control ?? {};
      setText(control, `CRADLE ${c.cradles ?? 0} · CATCH ${c.liveCatches ?? 0} · PASS ${c.postPasses ?? 0}`);
    },
  };
}
