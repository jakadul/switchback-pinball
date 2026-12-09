// Big chevron arrow inserts on the playfield, one pointing into each shot, so the shots read as
// targets even at thumbnail size. The arrow of the shot the headlamp has lit chases with a wave
// of light running up into the shot; the others sit dim. In Express Multiball every arrow strobes
// green together: the jackpot is on every lit ramp.
import * as THREE from 'three';
import { SHOTS, TURNTABLE } from '../table/switchback-table-layout.js';
import { SCALE, toWorld } from '../render3d/cabinet-and-gorge-scene.js';

const LIT = new THREE.Color(0xffd27a);
const GREEN = new THREE.Color(0x39ff7a);
const DIM = new THREE.Color(0x5a3a4a);
const CHEVRONS = 3;

/** A flat chevron shape pointing along +x, `size` world units long. */
function chevronGeometry(size) {
  const s = new THREE.Shape();
  s.moveTo(size * 0.5, 0);
  s.lineTo(-size * 0.2, size * 0.42);
  s.lineTo(-size * 0.5, size * 0.42);
  s.lineTo(size * 0.12, 0);
  s.lineTo(-size * 0.5, -size * 0.42);
  s.lineTo(-size * 0.2, -size * 0.42);
  s.closePath();
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** The direction a shot is aimed in: from the flippers' centre line up toward its signal. */
function aimFor(shot) {
  const fromX = TURNTABLE.x + (shot.signal.x - TURNTABLE.x) * 0.35;
  const dx = shot.signal.x - fromX;
  const dy = shot.signal.y - 22;
  const len = Math.hypot(dx, dy);
  return { dx: dx / len, dy: dy / len };
}

function arrowRow(shot, root) {
  const { dx, dy } = aimFor(shot);
  const geo = chevronGeometry(0.42);
  const parts = [];
  for (let i = 0; i < CHEVRONS; i += 1) {
    const back = 4.2 + (CHEVRONS - 1 - i) * 2.6;
    const mat = new THREE.MeshBasicMaterial({ color: DIM.clone(), transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(toWorld(shot.signal.x - dx * back, shot.signal.y - dy * back, 0.1));
    m.rotation.y = Math.atan2(dy, dx);
    const outline = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x2a1408, transparent: true, opacity: 0.85, depthWrite: false }));
    outline.scale.setScalar(1.18);
    outline.position.copy(m.position).setY(0.006);
    outline.rotation.y = m.rotation.y;
    root.add(outline, m);
    parts.push(mat);
  }
  return { id: shot.id, parts };
}

/** All arrow rows, added to `root`; update() lights the headlamp's shot or strobes multiball. */
export function createRouteArrows(root) {
  const rows = SHOTS.map((s) => arrowRow(s, root));
  return {
    rows,
    update(snap, physics, time) {
      const litId = snap?.headlamp?.litShotId ?? null;
      const mb = Boolean(snap?.multiball?.active);
      const wave = (time * 3) % 1;
      for (const row of rows) {
        row.parts.forEach((mat, i) => {
          if (mb) {
            mat.color.copy(Math.sin(time * 14) > 0 ? GREEN : LIT);
            return;
          }
          if (row.id !== litId) {
            mat.color.copy(DIM);
            return;
          }
          const phase = (i / CHEVRONS + 1 - wave) % 1;
          mat.color.copy(LIT).lerp(DIM, Math.min(0.75, phase * 0.9));
        });
      }
    },
  };
}

export const ARROW_SCALE = SCALE;
