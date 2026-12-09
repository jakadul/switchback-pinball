// Two strips. The headline banner at the top of the frame names what is happening right now in
// one big line (follow the headlamp, a switchback, a bridge save, multiball, a game over), built
// from the live snapshot so its numbers are always real. The rule strip along the bottom states
// the table's one rule and its scope, with every count taken from the table and mode definitions.
import { DROP_BANKS, POP_BUMPERS, RAMPS, SHOTS } from '../table/switchback-table-layout.js';
import { ALPINE_ROUTES } from '../modes/route-catalog-six-lines.js';
import { PRACTICE_DRILLS } from '../modes/twelve-practice-shot-drills.js';
import { TABLE_CHALLENGES } from '../modes/sixteen-table-challenges.js';
import * as THREE from 'three';
import { toWorld } from '../render3d/cabinet-and-gorge-scene.js';
import { el, formatScore, injectStyles, setText } from './giant-score-and-best.js';

export const THE_RULE = 'EVERY RAMP TURNS THE TURNTABLE — FOLLOW THE HEADLAMP TO BUILD STEAM, BURN STEAM TO SAVE YOUR BALL';
const RECENT_SECONDS = 3;

// The banner lives only in the centre safe zone between the two side panels; one line, always.
const STRIP_CSS = `
  .headline-banner { left: 178px; right: 178px; top: 6px; transform: none; max-width: 580px; margin: 0 auto; padding: 5px 16px 6px; box-sizing: border-box; overflow: hidden; }
  .headline { font-size: clamp(22px, 2.5vw, 30px); text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: clip; }
  .headline-sub { font-size: 12.5px; white-space: nowrap; overflow: hidden; }
  .rule-strip { height: 44px; box-sizing: border-box; padding: 5px 14px; display: flex; flex-direction: column; flex-wrap: nowrap; justify-content: center; gap: 2px; }
  .rule-strip .rule-text { font-size: 12.5px; line-height: 1.2; white-space: nowrap; overflow: hidden; }
  .rule-strip .rule-scope { font-size: 11px; line-height: 1.2; white-space: nowrap; overflow: hidden; color: #ffffff; }
`;

const POPUP_CSS = `
  .popup { position: absolute; transform: translate(-50%, -100%); padding: 3px 12px 4px; border-radius: 999px; border: 2px solid #ffd27a; font-size: 22px; font-weight: 900; white-space: nowrap; letter-spacing: 0.01em; box-shadow: 0 4px 14px rgba(10, 4, 20, 0.55); pointer-events: none; }
  .popup[data-size="sm"] { font-size: 16px; padding: 5px 12px; border-width: 1.5px; }
  .popup[data-tone="gold"] { background: #8a1a1a; color: #ffe9a8; }
  .popup[data-tone="green"] { background: #0f4a2a; color: #b9ffd2; border-color: #39ff7a; }
  .popup[data-tone="jackpot"] { background: #8a1a1a; color: #ffe9a8; font-size: 30px; padding: 4px 18px 6px; }
`;

/**
 * Arcade score badges floating over the playfield, each pinned to a table point (x, y, z in cm)
 * and projected through the live camera every frame. Callers pass only real outcomes.
 */
export function createPlayfieldPopups(host) {
  injectStyles('hud-popup-css', POPUP_CSS);
  const layer = el('div', 'popups');
  host.append(layer);
  const at = new THREE.Vector3();
  let items = [];
  return {
    /** Replace the badges: [{ text, tone: 'gold'|'green'|'jackpot', x, y, z }]. */
    show(list) {
      items = list.map((p) => ({ ...p, node: el('div', 'popup', p.text) }));
      items.forEach((p) => {
        p.node.dataset.tone = p.tone ?? 'gold';
        if (p.size) p.node.dataset.size = p.size;
      });
      layer.replaceChildren(...items.map((p) => p.node));
    },
    update(camera) {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      for (const p of items) {
        toWorld(p.x, p.y, p.z ?? 0, at).project(camera);
        p.node.style.left = `${((at.x + 1) / 2) * w}px`;
        p.node.style.top = `${((1 - at.y) / 2) * h}px`;
        p.node.hidden = at.z > 1;
      }
    },
  };
}

/** The scope line, counted from the definitions (multiball ball count passed in from the rules). */
export function scopeLine(multiballBalls) {
  const targets = DROP_BANKS.steam.length + DROP_BANKS.rail.length;
  return [
    `${RAMPS.length} CROSSING 3D RAMPS`,
    `${SHOTS.length} LIT SHOTS`,
    `${ALPINE_ROUTES.length} ALPINE ROUTES`,
    `${POP_BUMPERS.length} STEAM BUMPERS`,
    `${targets} DROP TARGETS`,
    `${multiballBalls}-BALL MULTIBALL`,
    `${PRACTICE_DRILLS.length} DRILLS`,
    `${TABLE_CHALLENGES.length} CHALLENGES`,
  ].join(' · ');
}

function recentCallout(snap, codes) {
  const now = snap.elapsed ?? 0;
  return (snap.callouts ?? []).find((c) => codes.includes(c.code) && now - (c.time ?? -99) <= RECENT_SECONDS) ?? null;
}

/**
 * The headline for this moment. `focus` (from the screenshot stager or a mode) picks which story
 * to tell when several are true; otherwise the most urgent live event wins.
 */
export function headlineFor(snap, focus = null) {
  if (!snap) return '';
  const mult = snap.steam?.multiplier ?? 1;
  const multiball = `MULTIBALL · JACKPOT ×${mult}`;
  const bridge = `BRIDGE SAVE −${snap.bridge?.steamCost ?? 2} STEAM`;
  const switchback = `SWITCHBACK! STEAM ×${mult}`;
  const follow = `FOLLOW THE HEADLAMP · ×${mult}`;
  if (focus === 'multiball') return multiball;
  if (focus === 'bridge-save') return bridge;
  if (focus === 'switchback') return switchback;
  if (focus === 'cover') return follow;
  if (snap.phase === 'game-over') return `FINAL SCORE ${formatScore(snap.score)}`;
  if (snap.phase === 'attract') return 'PRESS ENTER TO RIDE THE SWITCHBACK';
  if (snap.tilt?.tilted) return 'TILT — BALL LOST';
  if (snap.multiball?.active) return multiball;
  if (snap.bridge?.active || recentCallout(snap, ['bridge-save'])) return bridge;
  if (snap.headlamp?.turning || recentCallout(snap, ['lit-shot'])) return switchback;
  const big = recentCallout(snap, ['car-locked', 'route-complete', 'super-jackpot', 'skill-shot', 'wizard-start']);
  if (big) return big.title;
  return follow;
}

/** The headline banner and the bottom rule strip, appended to `host`. */
export function createCalloutStrips(host, { multiballBalls = 3 } = {}) {
  injectStyles('hud-strip-css', STRIP_CSS);
  const headline = el('div', 'headline', '');
  headline.setAttribute('role', 'status');
  const sub = el('div', 'headline-sub', '');
  const banner = el('div', 'headline-banner', [headline, sub]);
  const strip = el('footer', 'rule-strip', [el('strong', 'rule-text', THE_RULE), el('span', 'rule-scope', scopeLine(multiballBalls))]);
  host.append(banner, strip);

  return {
    update(snap, focus = null) {
      const text = headlineFor(snap, focus);
      setText(headline, text);
      banner.hidden = text === '';
      const c = snap?.callouts?.[0];
      const fresh = !focus && c && (snap.elapsed ?? 0) - (c.time ?? -99) <= RECENT_SECONDS && c.title !== text;
      setText(sub, fresh ? `${c.title}${c.points ? ` +${formatScore(c.points)}` : ''}` : '');
    },
  };
}
