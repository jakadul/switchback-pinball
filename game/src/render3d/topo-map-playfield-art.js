// The painted playfield: a 1024x2048 canvas laid on the table surface. A sunlit topographic map
// of the gorge (meadow-to-rock bands and contour lines), a bright teal river with white-water
// rapids running down the middle into the Canyon Drain, dark timber rail beds tracing the
// switchback route between all five shots, bank plaques, the SUMMIT lane emblems and the
// KICKBACK / BRIDGE SAVE floor legends. Also exports the label painter other lamps reuse.
import * as THREE from 'three';
import { TABLE, mulberry32 } from '../core/math-and-constants.js';
import { DRAIN, DROP_BANKS, SHOTS, TOP_LANES, TURNTABLE } from '../table/switchback-table-layout.js';
import { paintedTexture, toWorld } from './cabinet-and-gorge-scene.js';

const PX_W = 1024;
const PX_H = 2048;
const px = (x) => (x / TABLE.width) * PX_W;
const py = (y) => ((TABLE.length - y) / TABLE.length) * PX_H;

/** A square label texture: bold text on a coloured plate (or transparent when bg is null). */
export function labelTexture(text, { fg = '#ffffff', bg = null, size = 128, font = 'Georgia, serif', weight = 900 } = {}) {
  return paintedTexture(size, size, (g, w, h) => {
    if (bg) {
      g.fillStyle = bg;
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.47, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${weight} ${Math.round(size * (text.length > 2 ? 0.36 : 0.62))}px ${font}`;
    g.fillText(text, w / 2, h / 2 + size * 0.03);
  });
}

/**
 * The canyon walls of the lower playfield: layered rock strata, each band a dark shadow line
 * under a sunlit ochre lip, wavering across the table, so the near end reads as the deep gorge
 * the Canyon Drain falls into and the flippers, slingshots and ball stand out against it.
 */
function paintCanyonStrata(g, rand) {
  for (let k = 0; k < 15; k += 1) {
    const y0 = PX_H * (0.73 + k * 0.018);
    const phase = rand() * 6;
    const amp = 6 + rand() * 10;
    const line = (width, color, dy) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      for (let x = 0; x <= PX_W; x += 24) {
        const y = y0 + dy + Math.sin(x * 0.012 + phase) * amp + Math.sin(x * 0.041 + phase * 2) * 3;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    };
    line(9, `rgba(28,8,4,${0.32 + k * 0.012})`, 5);
    line(3, `rgba(255,${190 - k * 4},${110 - k * 3},${0.34 - k * 0.012})`, 0);
  }
}

function paintTerrain(g, rand) {
  const grad = g.createLinearGradient(0, 0, 0, PX_H);
  grad.addColorStop(0, '#f4fbff'); // crisp sunlit snowfields at the summit
  grad.addColorStop(0.13, '#bcd98a');
  grad.addColorStop(0.4, '#4f9e3a'); // deep emerald alpine meadow
  grad.addColorStop(0.62, '#2f7e38');
  grad.addColorStop(0.72, '#c97a32'); // warm sunlit canyon rim
  grad.addColorStop(0.82, '#9c4422'); // the gorge walls darken toward the drain
  grad.addColorStop(0.91, '#64240f');
  grad.addColorStop(1, '#341008');
  g.fillStyle = grad;
  g.fillRect(0, 0, PX_W, PX_H);
  paintCanyonStrata(g, rand);
  // Scree/soil mottling so the bands read as painted terrain, not a flat wash.
  for (let i = 0; i < 2600; i += 1) {
    const y = rand() * PX_H;
    const dark = rand() < 0.5;
    g.fillStyle = dark ? `rgba(30,45,20,${0.05 + rand() * 0.1})` : `rgba(255,250,225,${0.05 + rand() * 0.12})`;
    g.beginPath();
    g.ellipse(rand() * PX_W, y, 3 + rand() * 9, 2 + rand() * 5, rand() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // Contour lines: rings of a few hills, wobbling, high-contrast so the relief reads as 3D.
  const hills = [[0.18, 0.3], [0.82, 0.32], [0.5, 0.12], [0.16, 0.62], [0.84, 0.6], [0.5, 0.74]];
  for (const [hx, hy] of hills) {
    for (let r = 30; r < 440; r += 30) {
      const major = r % 60 === 30;
      g.lineWidth = major ? 5 : 2.5;
      g.strokeStyle = major ? 'rgba(60,35,18,0.55)' : 'rgba(255,252,235,0.5)';
      g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.12) {
        const wob = r + Math.sin(a * 3 + hx * 9) * r * 0.08 + rand() * 3;
        const x = hx * PX_W + Math.cos(a) * wob;
        const y = hy * PX_H + Math.sin(a) * wob * 1.3;
        if (a === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  // An ornate brass filigree border framing the whole playfield (reads as a hand-built table deck).
  g.strokeStyle = '#e0b14e';
  g.lineWidth = 26;
  g.strokeRect(22, 22, PX_W - 44, PX_H - 44);
  g.strokeStyle = '#8a5a1e';
  g.lineWidth = 6;
  g.strokeRect(44, 44, PX_W - 88, PX_H - 88);
  g.fillStyle = '#ffe49a';
  for (let i = 0; i < 60; i += 1) {
    const t = i / 60;
    for (const [bx, by] of [[22, 22 + t * (PX_H - 44)], [PX_W - 22, 22 + t * (PX_H - 44)], [22 + t * (PX_W - 44), 22], [22 + t * (PX_W - 44), PX_H - 22]]) {
      if (i % 3 === 0) { g.beginPath(); g.arc(bx, by, 6, 0, Math.PI * 2); g.fill(); }
    }
  }
}

function paintRiver(g, rand) {
  const pts = [];
  for (let y = TURNTABLE.y - 4; y >= DRAIN.bridge.y - 8; y -= 2) {
    pts.push([px(TABLE.centerX + Math.sin(y * 0.11) * 3.2 * (y / 70)), py(y)]);
  }
  const stroke = (width, color) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  stroke(132, '#8a7a6a'); // painted stone embankments
  stroke(118, '#b8a48a');
  stroke(110, '#2f7f8a'); // riverbank shade
  stroke(84, '#3fb6c9');
  stroke(36, '#7fe3ee');
  for (let i = 0; i < 140; i += 1) {
    const [x, y] = pts[Math.floor(rand() * pts.length)];
    g.fillStyle = `rgba(255,255,255,${0.45 + rand() * 0.5})`;
    g.beginPath();
    g.ellipse(x + (rand() - 0.5) * 70, y + (rand() - 0.5) * 20, 6 + rand() * 10, 2 + rand() * 3, 0, 0, Math.PI * 2);
    g.fill();
  }
}

function paintRoutes(g) {
  const hub = [px(TURNTABLE.x), py(TURNTABLE.y)];
  for (const shot of SHOTS) {
    const sx = px(shot.signal.x);
    const sy = py(shot.signal.y);
    for (const [w, c] of [[30, '#3a2414'], [14, '#7a4a2a']]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(hub[0], hub[1]);
      g.quadraticCurveTo((hub[0] + sx) / 2, sy - 90, sx, sy);
      g.stroke();
    }
    g.setLineDash([6, 14]);
    g.strokeStyle = '#e6d3b0';
    g.lineWidth = 22;
    g.beginPath();
    g.moveTo(hub[0], hub[1]);
    g.quadraticCurveTo((hub[0] + sx) / 2, sy - 90, sx, sy);
    g.stroke();
    g.setLineDash([]);
  }
}

function plaque(g, text, x, y, w, h, bg = '#2a1408', fg = '#ffd27a') {
  g.fillStyle = bg;
  g.strokeStyle = '#d8a548';
  g.lineWidth = 6;
  g.beginPath();
  g.roundRect(x - w / 2, y - h / 2, w, h, 14);
  g.fill();
  g.stroke();
  g.fillStyle = fg;
  g.font = `900 ${Math.round(h * 0.62)}px Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, x, y + 2);
}

/** Where the lower-playfield compass medallion and the steam-multiplier arc sit (table cm). */
export const MEDALLION = Object.freeze({ x: TABLE.centerX, y: 38.6, ringRadius: 5.4, insertRadius: 1.35, hubRadius: 2.0 });
export const MULTIPLIER_ARC = Object.freeze({ y: 21.6, xs: [17.9, 21.1, 24.3, 27.5, 30.7], rise: 0.9, radius: 1.25 });

/**
 * The Alpine Route compass painted under its lit inserts: a dark brass-rimmed disc, six spokes
 * out to the six route medallions, a compass star around the WIZARD hub, and the brass bed of
 * the steam-multiplier arc above the flippers.
 */
function paintCompass(g) {
  const cx = px(MEDALLION.x);
  const cy = py(MEDALLION.y);
  const r = px(MEDALLION.ringRadius + MEDALLION.insertRadius + 0.9);
  g.fillStyle = 'rgba(30, 18, 48, 0.88)';
  g.strokeStyle = '#d8a548';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.arc(cx, cy, r - 16, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 6; i += 1) {
    const a = Math.PI / 2 + (i * Math.PI) / 3;
    g.strokeStyle = '#d8a548';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * px(MEDALLION.ringRadius), cy - Math.sin(a) * px(MEDALLION.ringRadius));
    g.stroke();
  }
  g.fillStyle = '#ffd27a';
  g.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const a = (i * Math.PI) / 8;
    const rr = i % 2 === 0 ? px(MEDALLION.hubRadius + 1.6) : px(MEDALLION.hubRadius + 0.3);
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
  const arcY = py(MULTIPLIER_ARC.y);
  g.fillStyle = 'rgba(30, 18, 48, 0.85)';
  g.strokeStyle = '#d8a548';
  g.lineWidth = 6;
  g.beginPath();
  g.roundRect(px(MULTIPLIER_ARC.xs[0] - 2), arcY - px(2.6), px(MULTIPLIER_ARC.xs[4] - MULTIPLIER_ARC.xs[0] + 4), px(4.2), 40);
  g.fill();
  g.stroke();
  g.fillStyle = '#ffd27a';
  g.font = '900 30px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('STEAM MULTIPLIER', px(TABLE.centerX), arcY + px(2.6) + 30);
}

/** A bold named plaque at every shot's entrance: the shot names read at thumbnail size. */
function paintShotPlaques(g) {
  for (const shot of SHOTS) {
    if (shot.scoop) continue; // the Roundhouse is named on the S-T-E-A-M plaque in front of it
    plaque(g, shot.label, px(shot.signal.x), py(shot.signal.y + 2.9), 172, 36, '#1f3a2a', '#7dffb0');
  }
}

function paintLegends(g) {
  plaque(g, 'S·T·E·A·M → ROUNDHOUSE LOCK', px(TABLE.centerX), py(DROP_BANKS.steam[0].ay - 3.2), 470, 50);
  plaque(g, 'R·A·I·L', px(9.2), py(70), 150, 46);
  plaque(g, 'BRIDGE SAVE', px(TABLE.centerX), py(DRAIN.bridge.y + 6.5), 300, 56, '#c8202a', '#fff4e0');
  plaque(g, 'KICKBACK', px(2.6), py(36), 110, 34, '#1f4d3a', '#39ff7a');
  const letters = 'SUMMIT';
  TOP_LANES.forEach((l) => plaque(g, '▼', px(l.x), py(l.y - 2.5), 70, 52, '#5a2f6e', '#fff'));
  g.font = '900 54px Georgia, serif';
  g.fillStyle = '#5a2f6e';
  g.textAlign = 'center';
  g.fillText(letters.split('').join(' '), px(TABLE.centerX), py(96));
  plaque(g, 'EVERY RAMP TURNS THE TURNTABLE', px(TABLE.centerX), py(27.4), 640, 46, '#2a1f4a', '#ffd27a');
}

/** The playfield mesh with its painted texture, added to `root`. */
export function createPlayfield(root) {
  const rand = mulberry32(64);
  const tex = paintedTexture(PX_W, PX_H, (g) => {
    paintTerrain(g, rand);
    paintRoutes(g);
    paintRiver(g, rand);
    paintCompass(g);
    paintShotPlaques(g);
    paintLegends(g);
  });
  const geo = new THREE.PlaneGeometry(TABLE.width * 0.1, TABLE.length * 0.1);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.0 }));
  mesh.position.copy(toWorld(TABLE.width / 2, TABLE.length / 2, 0));
  mesh.receiveShadow = true;
  root.add(mesh);
  // The Canyon Drain: a dark cut in the apron beneath the river's end.
  const canyon = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.5), new THREE.MeshStandardMaterial({ color: 0x24303a, roughness: 0.9 }));
  canyon.position.copy(toWorld(TABLE.centerX, 0.5, 0.2));
  root.add(canyon);
  return { mesh, texture: tex };
}
