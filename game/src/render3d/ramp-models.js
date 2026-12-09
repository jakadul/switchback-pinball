// The table's built hardware: the two crossing elevated ramps (the Timber Trestle on wooden
// cross-braced bents with chrome wireform rails, the Stone Viaduct on masonry arches with brass
// rails, each with a glowing portal at its mouth), every wall and guide rail, the slingshots with
// crimson rubber bands, the rubber posts and the three brass Steam Dome pop bumpers whose caps
// flash and whose shockwave rings expand each time they fire.
import * as THREE from 'three';
import { buildPath, samplePath } from '../core/math-and-constants.js';
import { CABINET_WALLS, GUIDES, POP_BUMPERS, RAMPS, RUBBER_POSTS, SLINGSHOTS } from '../table/switchback-table-layout.js';
import { SCALE, toWorld } from './cabinet-and-gorge-scene.js';
import { glowSprite } from './dusk-lighting-rig.js';
import { labelTexture } from './topo-map-playfield-art.js';
import { SCORE_VALUES } from '../rules/scoring-values.js';

const chrome = new THREE.MeshStandardMaterial({ color: 0xf2f4ff, metalness: 1, roughness: 0.12 });
const brass = new THREE.MeshStandardMaterial({ color: 0xe0ac4c, metalness: 0.9, roughness: 0.25 });
const timber = new THREE.MeshStandardMaterial({ color: 0x9a5a2c, roughness: 0.7 });
const stone = new THREE.MeshStandardMaterial({ color: 0xd9c3a8, roughness: 0.85 });
const rubber = new THREE.MeshStandardMaterial({ color: 0xd8262e, roughness: 0.45 });
const ivory = new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.4 });
const DOME_VISUAL_SCALE = 1.35; // drawn larger than the physics dome so all three read at thumbnail size

/** The cap shows what a pop really pays at base steam (scoring-values.js), e.g. "1.2K". */
function domeCapLabel() {
  const v = SCORE_VALUES.bumperHit;
  return v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}K` : String(v);
}

/** A tube along points (world space) of radius r. */
function tube(points, r, mat) {
  const curve = new THREE.CatmullRomCurve3(points);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 3, r, 8, false), mat);
  m.castShadow = true;
  return m;
}

/** Offset a path sideways (perpendicular to its tangent in plan) by `side` cm, raised by `lift` cm. */
function railPoints(path, side, lift) {
  const at = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
  const out = [];
  for (let s = 0; s <= path.length; s += 2) {
    samplePath(path, s, at);
    const n = Math.hypot(at.tx, at.ty) || 1;
    out.push(toWorld(at.x - (at.ty / n) * side, at.y + (at.tx / n) * side, at.z + lift));
  }
  return out;
}

function supportsFor(group, path, style) {
  const at = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
  for (let s = 6; s < path.length - 4; s += style === 'trestle' ? 5 : 7) {
    samplePath(path, s, at);
    if (at.z < 1.2) continue;
    const h = at.z * SCALE;
    const base = toWorld(at.x, at.y, 0);
    const yaw = Math.atan2(at.ty, at.tx);
    if (style === 'trestle') {
      const bent = new THREE.Group();
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.06), timber);
        leg.position.set(side * 0.16, h / 2, 0);
        leg.rotation.z = side * 0.08;
        bent.add(leg);
      }
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.04, Math.hypot(h, 0.34), 0.03), timber);
      brace.position.set(0, h / 2, 0);
      brace.rotation.z = Math.atan2(0.34, h);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.08), timber);
      tie.position.y = h - 0.02;
      bent.add(brace, tie);
      bent.position.copy(base);
      bent.rotation.y = yaw + Math.PI / 2;
      bent.traverse((o) => { o.castShadow = true; });
      group.add(bent);
    } else {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.36), stone);
      pier.position.set(base.x, h / 2, base.z);
      pier.rotation.y = -yaw;
      pier.castShadow = true;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 6, 12, Math.PI), stone);
      arch.position.set(base.x, Math.max(0.1, h - 0.3), base.z);
      arch.rotation.y = -yaw;
      group.add(pier, arch);
    }
  }
}

function buildRamp(def) {
  const group = new THREE.Group();
  const path = buildPath(def.points, 10);
  const trestle = def.id === 'trestle';
  const railMat = trestle ? chrome : brass;
  group.add(tube(railPoints(path, -1.15, 0.6), 0.035, railMat));
  group.add(tube(railPoints(path, 1.15, 0.6), 0.035, railMat));
  group.add(tube(railPoints(path, -1.0, 1.8), 0.03, railMat));
  group.add(tube(railPoints(path, 1.0, 1.8), 0.03, railMat));
  // Plank ties / stone deck slabs along the rails.
  const at = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
  const tieGeo = new THREE.BoxGeometry(trestle ? 0.3 : 0.32, 0.03, trestle ? 0.06 : 0.14);
  for (let s = 1; s < path.length; s += trestle ? 1.6 : 2.4) {
    samplePath(path, s, at);
    const tie = new THREE.Mesh(tieGeo, trestle ? timber : stone);
    tie.position.copy(toWorld(at.x, at.y, at.z - 0.2));
    tie.rotation.y = -Math.atan2(at.ty, at.tx) + Math.PI / 2;
    tie.castShadow = true;
    group.add(tie);
  }
  supportsFor(group, path, trestle ? 'trestle' : 'viaduct');
  // Portal arch over the mouth, with a glow that brightens when the ramp is made.
  const m = def.mouth;
  const mid = toWorld((m.ax + m.bx) / 2, (m.ay + m.by) / 2, 0);
  const portal = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 20, Math.PI), trestle ? timber : stone);
  portal.position.set(mid.x, 0.02, mid.z);
  portal.rotation.y = -Math.atan2(m.by - m.ay, m.bx - m.ax);
  const glow = glowSprite(trestle ? 0x39ff7a : 0xffb84a, 0.9);
  glow.position.set(mid.x, 0.25, mid.z);
  group.add(portal, glow);
  return { group, glow, id: def.id };
}

function wallMesh(seg, height) {
  const a = toWorld(seg.ax, seg.ay, 0);
  const b = toWorld(seg.bx, seg.by, 0);
  const len = a.distanceTo(b);
  const r = Math.max(0.025, (seg.radius ?? 0.3) * SCALE);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(len + r, height, r * 2), seg.material === 'wood' ? timber : chrome);
  mesh.position.set((a.x + b.x) / 2, height / 2, (a.z + b.z) / 2);
  mesh.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function buildDome(def, i) {
  const group = new THREE.Group();
  const r = def.r * SCALE * DOME_VISUAL_SCALE;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.2, 0.08, 24), ivory);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 1.05, 0.18, 24), rubber);
  skirt.position.y = 0.13;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.92, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), brass);
  dome.position.y = 0.22;
  dome.scale.y = 1.25; // a taller brass steam dome
  const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 32), new THREE.MeshBasicMaterial({ map: labelTexture(domeCapLabel(), { bg: '#ffd27a', fg: '#7a1a14', size: 256 }), toneMapped: false }));
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = 0.22 + r * 0.92 * 1.25 + 0.002;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.2, 0.025, 6, 32), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, toneMapped: false }));
  // A steady warm-gold halo ring around every dome so all three read as lit targets.
  const halo = new THREE.Mesh(new THREE.RingGeometry(r * 1.25, r * 1.75, 48), new THREE.MeshBasicMaterial({ color: 0xffc25a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.02;
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  const glow = glowSprite(0xffb84a, r * 5.5);
  glow.position.y = 0.55;
  group.add(base, skirt, dome, cap, ring, halo, glow);
  group.position.copy(toWorld(def.x, def.y, 0));
  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group, skirt, ring, glow };
}

function buildSling(def) {
  const pts = [def.a, def.b, def.c].map(([x, y]) => toWorld(x, y, 0));
  const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, -p.z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.28, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const body = new THREE.Mesh(geo, ivory);
  body.castShadow = true;
  const band = tube([...pts, pts[0]].map((p) => p.clone().setY(0.14)), 0.05, rubber.clone());
  return { body, band };
}

/** All built hardware, added to `root`; update() animates domes, slings and ramp portals. */
export function createRampModels(root) {
  const ramps = RAMPS.map(buildRamp);
  ramps.forEach((r) => root.add(r.group));
  for (const seg of [...CABINET_WALLS, ...GUIDES]) root.add(wallMesh(seg, seg.material === 'wood' ? 0.5 : 0.3));
  for (const p of RUBBER_POSTS) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(p.r * SCALE, p.r * SCALE, 0.3, 14), rubber);
    post.position.copy(toWorld(p.x, p.y, 1.5));
    post.castShadow = true;
    root.add(post);
  }
  const slings = SLINGSHOTS.map(buildSling);
  slings.forEach((s) => root.add(s.body, s.band));
  const domes = POP_BUMPERS.map(buildDome);
  domes.forEach((d) => root.add(d.group));
  return {
    update(snap, physics, time) {
      const domeState = physics?.bumpers?.domes ?? [];
      domes.forEach((d, i) => {
        const st = domeState[i];
        const flash = st ? st.flash / 0.32 : 0;
        const ringT = st ? 1 - st.ring / 0.09 : 1;
        d.skirt.position.y = 0.13 - (st && st.ring > 0 ? 0.05 : 0);
        d.ring.scale.setScalar(1 + (flash > 0 ? (1 - flash) * 1.6 : 0));
        d.ring.material.opacity = flash * 0.9;
        d.glow.material.opacity = 0.6 + flash * 0.4 + Math.sin(time * 3 + i) * 0.05;
        d.glow.scale.setScalar(0.9 + flash * 0.8 + ringT * 0);
      });
      const slingState = physics?.rubber?.slings ?? [];
      slings.forEach((s, i) => {
        const f = slingState[i] ? slingState[i].flash / 0.14 : 0;
        s.band.material.emissive?.setRGB(f, f * 0.2, 0);
      });
      const rampState = physics?.ramps?.ramps ?? [];
      ramps.forEach((r, i) => {
        const glow = rampState[i]?.glow ?? 0;
        const lit = snap?.headlamp?.litShotId === r.id;
        r.glow.material.opacity = 0.35 + glow * 0.65 + (lit ? 0.3 * (0.5 + 0.5 * Math.sin(time * 6)) : 0);
      });
    },
  };
}
