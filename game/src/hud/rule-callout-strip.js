// The frame's strips and callouts. The headline banner names what is happening right now; the
// replay header appears while a recorded control tape is playing back; floating badges and hero
// callouts mark real scoring moments; and the brass-topped timetable bar along the bottom states
// the one rule and the table's scope, every count read from TABLE_SCOPE_COUNTS (derived from the
// live table, mode and catalogue arrays).
import { TABLE_SCOPE_COUNTS } from '../modes/match-snapshot-builder.js';
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';
import * as THREE from 'three';
import { toWorld } from '../render3d/cabinet-and-gorge-scene.js';
import { el, formatScore, injectStyles, setText } from './giant-score-and-best.js';

export const THE_RULE = 'EVERY RAMP COUPLES A FREIGHT CAR — HAUL THE TRAIN INTO THE ROUNDHOUSE BEFORE THE BALL DRAINS';
const RECENT_SECONDS = 3;

// The banner lives only in the centre safe zone between the two side panels; one line, always.
const STRIP_CSS = `
  .headline-banner { left: 232px; right: 232px; top: 6px; transform: none; max-width: 580px; margin: 0 auto; padding: 5px 16px 6px; box-sizing: border-box; overflow: hidden; }
  .headline { font-size: clamp(18px, 2.3vw, 29px); text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: clip; }
  .headline-sub { font-size: 12.5px; white-space: nowrap; overflow: hidden; }
  .headline-banner.hero { padding: 2px 14px 3px; border-width: 2.5px; box-shadow: 0 0 18px rgba(255, 200, 90, 0.45), 0 4px 18px rgba(10, 4, 20, 0.5); }
  .headline-banner.hero .headline { font-size: clamp(15px, 2.7vw, 28px); line-height: 1.05; text-shadow: 0 0 12px rgba(255, 200, 90, 0.75), 0 2px 0 #5a2e16; }
  .headline-banner.hero .headline-sub { color: #fff4e0; font-weight: 800; font-size: clamp(9px, 1.15vw, 11.5px); margin-top: 1px; }
  .rule-strip { height: 54px; box-sizing: border-box; padding: 3px 8px 4px; display: flex; flex-direction: column; flex-wrap: nowrap; justify-content: center; align-items: center; gap: 0; border-top: 3px solid #d8a548; background: linear-gradient(180deg, rgba(34, 24, 62, 0.96), rgba(18, 12, 36, 0.98)); }
  .rule-strip > * { display: block; max-width: 100%; white-space: nowrap; overflow: hidden; line-height: 1.25; text-align: center; }
  .rule-strip .rule-text { font-size: clamp(9px, 1.2vw, 12.5px); color: var(--gold); }
  .rule-strip .rule-scope { font-size: clamp(8px, 1.1vw, 11px); color: #ffffff; }
  .rule-strip .rule-depth { font-size: clamp(7.2px, 0.96vw, 9.8px); color: #f6dcb8; }
  .replay-pill { position: absolute; top: 52px; left: 50%; transform: translateX(-50%); padding: 3px 12px 5px; border-radius: 8px; background: rgba(20, 10, 18, 0.9); border: 1.5px solid #d8a548; font-size: 11.5px; font-weight: 800; color: var(--cream); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .replay-pill .dot { color: #ff3b30; }
  .replay-pill .rp-bar { height: 3px; margin-top: 3px; background: rgba(255, 255, 255, 0.15); border-radius: 2px; overflow: hidden; }
  .replay-pill .rp-fill { height: 100%; background: #ffd27a; }
  .replay-pill[hidden] { display: none; }
`;

const POPUP_CSS = `
  .popup { position: absolute; transform: translate(-50%, -100%); padding: 3px 12px 4px; border-radius: 999px; border: 2px solid #ffd27a; font-size: 22px; font-weight: 900; white-space: nowrap; letter-spacing: 0.01em; box-shadow: 0 4px 14px rgba(10, 4, 20, 0.55); pointer-events: none; }
  .popup[data-size="sm"] { font-size: 16px; padding: 5px 12px; border-width: 1.5px; }
  .popup[data-tone="gold"] { background: #8a1a1a; color: #ffe9a8; }
  .popup[data-tone="green"] { background: #0f4a2a; color: #b9ffd2; border-color: #39ff7a; }
  .popup[data-tone="jackpot"], .popup[data-tone="hero"] { transform: translate(-50%, -50%); text-align: center; border-radius: 14px; padding: 4px 20px 6px; border-width: 2.5px; }
  .popup[data-tone="hero"] { background: rgba(20, 14, 48, 0.9); color: #ffe08a; font-size: 26px; text-shadow: 0 0 12px rgba(255, 200, 90, 0.7); }
  .popup[data-tone="jackpot"] { background: #8a1a1a; color: #ffe9a8; font-size: 32px; text-shadow: 0 0 14px rgba(255, 210, 122, 0.8); }
  .popup .popup-sub { display: block; margin-top: 3px; padding: 2px 10px; border-radius: 6px; font-size: 13px; letter-spacing: 0.04em; background: rgba(120, 20, 24, 0.9); border: 1px solid #d8a548; color: #fff4e0; text-shadow: none; }
  .popup[data-tone="jackpot"] .popup-sub { background: rgba(26, 18, 58, 0.92); }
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
    /**
     * Replace the badges: [{ text, sub?, tone: 'gold'|'green'|'hero'|'jackpot', size?, and either
     * x, y, z (a table point in cm) or screen: { x, y } (fractions of the frame) }].
     */
    show(list) {
      items = list.map((p) => ({ ...p, node: el('div', 'popup', p.sub ? [p.text, el('span', 'popup-sub', p.sub)] : p.text) }));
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
        if (p.screen) {
          p.node.style.left = `${p.screen.x * w}px`;
          p.node.style.top = `${p.screen.y * h}px`;
          continue;
        }
        toWorld(p.x, p.y, p.z ?? 0, at).project(camera);
        p.node.style.left = `${((at.x + 1) / 2) * w}px`;
        // A table popup never rises into the headline band at the top of the frame.
        p.node.style.top = `${Math.max(((1 - at.y) / 2) * h, 0.15 * h)}px`;
        p.node.hidden = at.z > 1;
      }
    },
  };
}

/** The timetable bar's two scope lines, every figure from TABLE_SCOPE_COUNTS. */
export function scopeLines(c = TABLE_SCOPE_COUNTS) {
  return [
    `${c.freightCars}-CAR FREIGHT TRAIN · ${c.flippers} FLIPPERS · ${c.bumpers} STEAM DOMES · ${c.ramps} 3D RAMPS · ${c.namedShots} SHOTS · ${c.litInserts} LIT INSERTS · ${c.saucers} SAUCERS · ${c.spinners} SPINNERS · ${c.dropTargets} DROP & ${c.standupTargets} STANDUPS · ${c.physicsHz} Hz`,
    `${c.routes} ROUTES (${c.routeLines} LINES) · ${c.multiballs} MULTIBALLS · ${c.wizards} WIZARDS · ${c.combos} COMBOS · ${c.stationAwards} AWARDS · ${c.bonusMaxX}× BONUS · ${c.conductorRanks} RANKS · ${c.trophies} TROPHIES · ${c.drills} DRILLS · ${c.physicsHz} Hz REPLAY TAPE`,
  ];
}

/** The replay header text from snapshot.replay, e.g. "● REPLAY 00:03.2 · 480 Hz DETERMINISTIC TAPE · 3/3 INPUTS · #811C9DC4". */
export function replayHeader(replay) {
  const pb = replay?.playback ?? {};
  return `REPLAY ${replay?.timecode ?? ''} · ${replay?.hz ?? pb.hz} Hz DETERMINISTIC TAPE · ${pb.dispatchedCount ?? 0}/${pb.totalEvents ?? 0} INPUTS · #${replay?.checksum ?? ''}`;
}

function recentCallout(snap, codes) {
  const now = snap.elapsed ?? 0;
  return (snap.callouts ?? []).find((c) => codes.includes(c.code) && now - (c.time ?? -99) <= RECENT_SECONDS) ?? null;
}

/**
 * The headline for this moment. `focus` (from the screenshot stager or a mode) picks which story
 * to tell when several are true; otherwise the most urgent live event wins.
 */
/**
 * The cover's hero callout, carried by the top banner so the playfield stays clear: the lit shot
 * and its live payout, then the steam multiplier and the Roundhouse locks.
 */
export function coverHero(snap) {
  const mult = snap.steam?.multiplier ?? 1;
  const rh = snap.roundhouse ?? { lockedCars: 0, carsNeeded: 3 };
  const fr = snap.freight;
  if (fr?.cars > 0) {
    // The signature rule as the hero: the train in tow, what delivering it pays, what a drain costs.
    return {
      headline: `${fr.cars} CARS IN TOW · ${formatScore(fr.cargo * mult)}`,
      sub: `DELIVER AT THE ROUNDHOUSE: ${formatScore(fr.cargo)} CARGO × ${mult} STEAM · DRAIN = RUNAWAY`,
    };
  }
  return {
    headline: `${snap.headlamp?.litShotLabel ?? ''} +${formatScore(scaleBySteam(SCORE_VALUES.litShotBase, mult))}`,
    sub: `FOLLOW THE HEADLAMP · ×${mult} STEAM · ROUNDHOUSE LOCK ${rh.lockedCars}/${rh.carsNeeded}`,
  };
}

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
  if (focus === 'cover') return coverHero(snap).headline;
  if (snap.phase === 'game-over') return `FINAL SCORE ${formatScore(snap.score)}`;
  if (snap.phase === 'end-of-ball') return `BALL ${snap.ballNumber} BONUS TALLY`;
  if (snap.phase === 'attract') return 'PRESS ENTER TO RIDE THE SWITCHBACK';
  if (snap.tilt?.tilted) return 'TILT — BALL LOST';
  if (snap.multiball?.active) return multiball;
  if (snap.bridge?.active || recentCallout(snap, ['bridge-save'])) return bridge;
  if (snap.headlamp?.turning || recentCallout(snap, ['lit-shot'])) return switchback;
  const freight = recentCallout(snap, ['freight-delivery', 'freight-runaway']);
  if (freight) return freight.title;
  const big = recentCallout(snap, ['car-locked', 'route-complete', 'super-jackpot', 'skill-shot', 'wizard-start']);
  if (big) return big.title;
  return follow;
}

/** The headline banner and the bottom rule strip, appended to `host`. */
export function createCalloutStrips(host) {
  injectStyles('hud-strip-css', STRIP_CSS);
  const headline = el('div', 'headline', '');
  headline.setAttribute('role', 'status');
  const sub = el('div', 'headline-sub', '');
  const banner = el('div', 'headline-banner', [headline, sub]);
  const [scope, depth] = scopeLines();
  const strip = el('footer', 'rule-strip', [el('strong', 'rule-text', THE_RULE), el('span', 'rule-scope', scope), el('span', 'rule-depth', depth)]);
  const replayText = el('span', 'rp-text', '');
  const replayFill = el('div', 'rp-fill');
  const replay = el('div', 'replay-pill', [el('span', 'dot', '● '), replayText, el('div', 'rp-bar', [replayFill])]);
  replay.hidden = true;
  host.append(banner, replay, strip);

  return {
    update(snap, focus = null) {
      const text = headlineFor(snap, focus);
      setText(headline, text);
      banner.hidden = text === '';
      const c = snap?.callouts?.[0];
      const fresh = !focus && c && (snap.elapsed ?? 0) - (c.time ?? -99) <= RECENT_SECONDS && c.title !== text;
      const subText = focus === 'cover' && snap ? coverHero(snap).sub : fresh ? `${c.title}${c.points ? ` +${formatScore(c.points)}` : ''}` : '';
      setText(sub, subText);
      banner.classList.toggle('hero', focus === 'cover');
      const playing = Boolean(snap?.replay?.playbackActive);
      replay.hidden = !playing;
      if (playing) {
        setText(replayText, replayHeader(snap.replay));
        replayFill.style.width = `${Math.round((snap.replay.playback?.progressRatio ?? 0) * 100)}%`;
      }
    },
  };
}
