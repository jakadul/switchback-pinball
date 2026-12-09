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

function paintTerrain(g, rand) {
  const grad = g.createLinearGradient(0, 0, 0, PX_H);
  grad.addColorStop(0, '#e6d6e6'); // snowfields at the top, tinted by the dusk
  grad.addColorStop(0.16, '#a9c27a');
  grad.addColorStop(0.45, '#6fa64e');
  grad.addColorStop(0.8, '#c2923e');
  grad.addColorStop(1, '#a85a30');
  g.fillStyle = grad;
  g.fillRect(0, 0, PX_W, PX_H);
  // Contour lines: rings of a few hills, wobbling, in alternating warm tones.
  const hills = [[0.18, 0.3], [0.82, 0.32], [0.5, 0.12], [0.16, 0.62], [0.84, 0.6]];
  g.lineWidth = 3;
  for (const [hx, hy] of hills) {
    for (let r = 30; r < 420; r += 34) {
      g.strokeStyle = r % 68 === 30 ? 'rgba(120,70,40,0.35)' : 'rgba(255,250,230,0.35)';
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

function paintLegends(g) {
  plaque(g, 'S · T · E · A · M', px(TABLE.centerX), py(DROP_BANKS.steam[0].ay - 3.2), 360, 54);
  plaque(g, 'R·A·I·L', px(9.2), py(70), 150, 46);
  plaque(g, 'BRIDGE SAVE', px(TABLE.centerX), py(DRAIN.bridge.y + 6.5), 300, 56, '#c8202a', '#fff4e0');
  plaque(g, 'KICKBACK', px(2.6), py(36), 110, 34, '#1f4d3a', '#39ff7a');
  const letters = 'SUMMIT';
  TOP_LANES.forEach((l) => plaque(g, '▼', px(l.x), py(l.y - 2.5), 70, 52, '#5a2f6e', '#fff'));
  g.font = '900 54px Georgia, serif';
  g.fillStyle = '#5a2f6e';
  g.textAlign = 'center';
  g.fillText(letters.split('').join(' '), px(TABLE.centerX), py(96));
  plaque(g, 'EVERY RAMP TURNS THE TURNTABLE', px(TABLE.centerX), py(31), 640, 46, '#2a1f4a', '#ffd27a');
}

/** The playfield mesh with its painted texture, added to `root`. */
export function createPlayfield(root) {
  const rand = mulberry32(64);
  const tex = paintedTexture(PX_W, PX_H, (g) => {
    paintTerrain(g, rand);
    paintRoutes(g);
    paintRiver(g, rand);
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
