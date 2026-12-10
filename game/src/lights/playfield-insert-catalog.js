// Real Individually Addressed Playfield LED Insert Registry for SWITCHBACK (94 live lamps).
// Every insert carries exact table (x, y) centimetres, LED color hex, hardware category, and a
// live `isLit(snap)` predicate driven directly from live rules & physics snapshots (no fake lamps).
import { TABLE } from '../core/math-and-constants.js';
import {
  COAL_BUNKER,
  DRAIN,
  DROP_BANKS,
  POP_BUMPERS,
  ROUNDHOUSE,
  SHOTS,
  SPINNERS,
  STANDUP_TARGETS,
  TOP_LANES,
} from '../table/switchback-table-layout.js';

const CX = TABLE.centerX;

function led(id, label, category, x, y, color, isLit) {
  return Object.freeze({
    id,
    label,
    category,
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    color,
    isLit,
  });
}

// 1. 15 Shot Chevron Arrows (5 headlamp shots × 3 chasing chevrons)
const ARROW_INSERTS = SHOTS.flatMap((shot) =>
  [0, 1, 2].map((step) =>
    led(
      `arrow:${shot.id}:${step}`,
      `${shot.label} ARROW ${step + 1}`,
      'shot-arrows',
      shot.signal.x + (CX - shot.signal.x) * (0.08 + step * 0.06),
      shot.signal.y - 4.4 - step * 3.1,
      '#39ff7a',
      (snap) => Boolean(snap?.multiball?.active || snap?.headlamp?.litShotId === shot.id),
    ),
  ),
);

// 2. 10 Railway Signal Lamps (5 signal mast heads + 5 flush playfield glass discs)
const SIGNAL_INSERTS = SHOTS.flatMap((shot) => [
  led(
    `mast:${shot.id}`,
    `${shot.label} MAST LAMP`,
    'signal-masts',
    shot.signal.x,
    shot.signal.y,
    '#39ff7a',
    (snap) => Boolean(snap?.headlamp?.signals?.[shot.id]?.lit || snap?.multiball?.allSignalsGreen),
  ),
  led(
    `glass:${shot.id}`,
    `${shot.label} GLASS INSERT`,
    'signal-glass',
    shot.signal.x,
    shot.signal.y - 2.6,
    '#ffd27a',
    (snap) => Boolean(snap?.headlamp?.signals?.[shot.id]?.lit || snap?.routes?.activeRoute?.targets?.includes(shot.id)),
  ),
]);

// 3. 12 Alpine Mountain Railway Line Compass Inserts (12 lines arranged around the center compass)
const LINE_IDS = [
  'timberline-run',
  'gorge-viaduct',
  'snowshed-sprint',
  'signal-switchyard',
  'iron-trestle-haul',
  'summit-night-mail',
  'glacier-cogwheel',
  'chamois-switchyard',
  'edelweiss-viaduct',
  'avalanche-snowplow',
  'midnight-mail-coach',
  'trans-alpine-express',
];
const COMPASS_LINE_INSERTS = LINE_IDS.map((lineId, i) => {
  const angle = Math.PI / 2 + (i * Math.PI * 2) / LINE_IDS.length;
  const r = i < 6 ? 7.4 : 9.2;
  return led(
    `route-line:${lineId}`,
    `LINE ${i + 1} COMPASS LAMP`,
    'route-compass',
    CX + Math.cos(angle) * r,
    36.8 + Math.sin(angle) * r,
    i < 6 ? '#39ff7a' : '#7ae8ff',
    (snap) => {
      const ttLine = (snap?.timetables?.lines ?? []).find((l) => l.lineId === lineId);
      if (ttLine) return Boolean(ttLine.completed || ttLine.completedLegs > 0);
      const manifest = (snap?.routes?.manifest ?? []).find((m) => m.id === lineId);
      return Boolean(manifest?.completed || manifest?.active);
    },
  );
});

// 4. 5 Boiler Steam Multiplier Arc Inserts (2x..6x)
const STEAM_ARC_INSERTS = [2, 3, 4, 5, 6].map((mult, i) =>
  led(
    `steam-mult:${mult}x`,
    `BOILER STEAM ${mult}×`,
    'steam-arc',
    14.5 + i * 4.9,
    24.2 + (1 - ((i - 2) / 2) ** 2) * 2.1,
    '#ffb84a',
    (snap) => (snap?.steam?.multiplier ?? 1) >= mult,
  ),
);

// 5. 10 End-of-Ball Bonus Multiplier Ladder Pips (1x..10x)
const BONUS_LADDER_INSERTS = Array.from({ length: 10 }, (_, i) => {
  const mult = i + 1;
  return led(
    `bonus-ladder:${mult}x`,
    `BONUS LADDER ${mult}×`,
    'bonus-ladder',
    13.0 + i * 2.5,
    18.6,
    mult >= 8 ? '#ff8a3a' : '#ffd27a',
    (snap) => (snap?.bonusLadder?.currentX ?? snap?.topLanes?.bonusMultiplier ?? 1) >= mult,
  );
});

// 6. 6 Lock & Saucer Bay Lamps (3 Roundhouse locks + 3 Coal Bunker Stoker pips)
const LOCK_AND_SAUCER_INSERTS = [
  ...[0, 1, 2].map((i) =>
    led(
      `roundhouse-lock:${i + 1}`,
      `ROUNDHOUSE LOCK BAY ${i + 1}`,
      'saucers-locks',
      ROUNDHOUSE.scoop.x - 1.9 + i * 1.9,
      ROUNDHOUSE.scoop.y - 3.4,
      '#ff3b30',
      (snap) => (snap?.roundhouse?.lockedCars ?? 0) > i || Boolean(snap?.roundhouse?.lockQualified && (snap?.roundhouse?.lockedCars ?? 0) === i),
    ),
  ),
  ...[0, 1, 2].map((i) =>
    led(
      `coal-stoker:${i + 1}`,
      `COAL BUNKER STOKER PIP ${i + 1}`,
      'saucers-locks',
      COAL_BUNKER.scoop.x - 1.8 + i * 1.8,
      COAL_BUNKER.scoop.y - 3.0,
      '#ff9436',
      (snap) => {
        const mode = (snap?.multiballs?.modes ?? []).find((m) => m.id === 'coal-bunker-stoker');
        return Boolean(mode?.active || (mode?.qualifyProgress ?? 0) > i);
      },
    ),
  ),
];

// 7. 15 Target Bank Lamps (5 S-T-E-A-M drops + 4 R-A-I-L drops + 6 A-L-P-I-N-E standups)
const TARGET_BANK_INSERTS = [
  ...DROP_BANKS.steam.map((t, i) =>
    led(
      `bank:steam:${i}`,
      `S-T-E-A-M TARGET ${t.letter}`,
      'drop-banks',
      (t.ax + t.bx) * 0.5,
      t.ay - 1.4,
      '#ff5c4a',
      (snap) => Boolean(snap?.dropBanks?.steam?.targets?.[i]?.down),
    ),
  ),
  ...DROP_BANKS.rail.map((t, i) =>
    led(
      `bank:rail:${i}`,
      `R-A-I-L TARGET ${t.letter}`,
      'drop-banks',
      t.ax + 1.4,
      (t.ay + t.by) * 0.5,
      '#ffb84a',
      (snap) => Boolean(snap?.dropBanks?.rail?.targets?.[i]?.down),
    ),
  ),
  ...STANDUP_TARGETS.map((t, i) =>
    led(
      `standup:alpine:${i}`,
      `A-L-P-I-N-E STANDUP ${t.letter}`,
      'standup-banks',
      t.side === 'left' ? t.ax + 1.3 : t.ax - 1.3,
      (t.ay + t.by) * 0.5,
      '#52e5ff',
      (snap) => Boolean(snap?.standups?.targets?.[i]?.lit),
    ),
  ),
];

// 8. 9 Upper Rollover & S-U-M-M-I-T Letter Lamps (3 lane lamps + 6 letter inserts)
const SUMMIT_LETTERS = ['S', 'U', 'M', 'M', 'I', 'T'];
const TOP_ROLLOVER_INSERTS = [
  ...TOP_LANES.map((lane, i) =>
    led(
      `top-lane:${lane.id}`,
      `TOP ROLLOVER ${lane.id.toUpperCase()}`,
      'top-rollovers',
      lane.x,
      lane.y + 3.4,
      '#ffd27a',
      (snap) => Boolean(snap?.topLanes?.lanes?.[i]?.lit),
    ),
  ),
  ...SUMMIT_LETTERS.map((letter, i) =>
    led(
      `summit-letter:${i}`,
      `SUMMIT LETTER ${letter}`,
      'top-rollovers',
      CX - 8.75 + i * 3.5,
      98.6,
      '#ffd27a',
      (snap) => Boolean(snap?.topLanes?.summitLetters?.[i]?.lit),
    ),
  ),
];

// 9. 12 Hardware, Defense, Multiball & Wizard Status Lamps
const STATUS_AND_HARDWARE_INSERTS = [
  led('defense:kickback', 'LEFT CANYON KICKBACK', 'defenses', 1.8, 33.0, '#39ff7a', (snap) => Boolean(snap?.kickback?.armed)),
  led('defense:brass-bridge', 'BRASS DRAIN BRIDGE POST', 'defenses', CX, DRAIN.bridge.y, '#ffd27a', (snap) => Boolean(snap?.bridge?.active || snap?.bridge?.readyToBurn)),
  led('defense:ball-save', 'BALL SAVE SHOOT AGAIN', 'defenses', CX, DRAIN.bridge.y + 3.2, '#ffb84a', (snap) => Boolean(snap?.tilt?.ballSaveActive)),
  led('ramp:summit-spiral', 'SUMMIT SPIRAL HELIX PORTAL', 'ramps-spinners', 8.2, 67.2, '#7ae8ff', (snap) => Boolean(snap?.multiball?.active || (snap?.steam?.multiplier ?? 1) >= 3)),
  ...SPINNERS.map((sp) =>
    led(`spinner:${sp.id}`, `${sp.label} BOOST`, 'ramps-spinners', sp.x, sp.y - 2.2, '#ffb84a', (snap) => Boolean(snap?.spinner?.boosted || snap?.spinner?.spinners?.[sp.id]?.spinning)),
  ),
  ...POP_BUMPERS.slice(3).map((d) =>
    led(`dome:${d.id}`, `${d.label} RING`, 'bumpers', d.x, d.y, '#ff9436', (snap) => (snap?.steam?.multiplier ?? 1) >= 2),
  ),
  led('wizard:glacier', 'GLACIER MIDNIGHT WIZARD', 'wizards', CX - 3.6, 40.5, '#7ae8ff', (snap) => Boolean(snap?.wizards?.modes?.[0]?.qualified || snap?.wizards?.modes?.[0]?.active)),
  led('wizard:avalanche', 'AVALANCHE RESCUE WIZARD', 'wizards', CX + 3.6, 40.5, '#ffd27a', (snap) => Boolean(snap?.wizards?.modes?.[1]?.qualified || snap?.wizards?.modes?.[1]?.active)),
  led('wizard:iron-pass', 'IRON PASS SNOWSTORM WIZARD', 'wizards', CX - 3.6, 33.2, '#b8a0ff', (snap) => Boolean(snap?.wizards?.modes?.[2]?.qualified || snap?.wizards?.modes?.[2]?.active)),
  led('wizard:grand-finale', 'GRAND TRANS-ALPINE FINALE', 'wizards', CX, 36.8, '#ffe08a', (snap) => Boolean(snap?.wizard?.qualified || snap?.wizard?.active || snap?.wizards?.active)),
];

/** Complete catalog of all 94 individually addressed real playfield LED inserts. */
export const PLAYFIELD_INSERTS = Object.freeze([
  ...ARROW_INSERTS,
  ...SIGNAL_INSERTS,
  ...COMPASS_LINE_INSERTS,
  ...STEAM_ARC_INSERTS,
  ...BONUS_LADDER_INSERTS,
  ...LOCK_AND_SAUCER_INSERTS,
  ...TARGET_BANK_INSERTS,
  ...TOP_ROLLOVER_INSERTS,
  ...STATUS_AND_HARDWARE_INSERTS,
]);

/** Evaluate every real LED insert against a live game snapshot and return lit counts by category. */
export function evaluatePlayfieldInserts(snap) {
  let litCount = 0;
  const byCategory = {};
  for (const ins of PLAYFIELD_INSERTS) {
    const lit = Boolean(ins.isLit(snap));
    if (lit) litCount += 1;
    if (!byCategory[ins.category]) byCategory[ins.category] = { total: 0, lit: 0 };
    byCategory[ins.category].total += 1;
    if (lit) byCategory[ins.category].lit += 1;
  }
  return {
    total: PLAYFIELD_INSERTS.length,
    litCount,
    litRatio: Number((litCount / Math.max(1, PLAYFIELD_INSERTS.length)).toFixed(3)),
    byCategory,
  };
}
