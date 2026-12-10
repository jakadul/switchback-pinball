// The moving hardware the player reads at a glance: three ivory-and-crimson flipper bats with
// brass pivot caps and a translucent snap fan that flares while a bat is swinging, the nine
// lettered drop targets (S-T-E-A-M and R-A-I-L) that sink into their slots when hit, the six
// A-L-P-I-N-E standups on the canyon walls, the two orbit spinner blades, the top rollover
// wires, the kickback rod, the Roundhouse scoop and the Coal Bunker saucer's firebox.
import * as THREE from 'three';
import { TABLE } from '../core/math-and-constants.js';
import { COAL_BUNKER, DRAIN, DROP_BANKS, FLIPPERS, ROUNDHOUSE, SPINNERS, STANDUP_TARGETS, TOP_LANES } from '../table/switchback-table-layout.js';
import { SCALE, toWorld } from './cabinet-and-gorge-scene.js';
import { glowSprite } from './dusk-lighting-rig.js';
import { labelTexture } from './topo-map-playfield-art.js';

const brass = new THREE.MeshStandardMaterial({ color: 0xe0ac4c, metalness: 0.9, roughness: 0.25 });

/** A tapered bat outline (base circle to tip circle) extruded into a solid along +x. */
function batGeometry(def) {
  const r0 = def.baseRadius * SCALE;
  const r1 = def.tipRadius * SCALE;
  const L = def.length * SCALE;
  const s = new THREE.Shape();
  s.absarc(0, 0, r0, Math.PI / 2, (Math.PI * 3) / 2, false);
  s.lineTo(L, -r1);
  s.absarc(L, 0, r1, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(0, r0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function buildFlipper(def) {
  const pivot = new THREE.Group();
  pivot.position.copy(toWorld(def.x, def.y, 0.2));
  const bat = new THREE.Mesh(batGeometry(def), new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.35 }));
  const band = new THREE.Mesh(new THREE.BoxGeometry(def.length * SCALE * 0.92, 0.07, (def.baseRadius + def.tipRadius) * SCALE * 1.05), new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.4 }));
  band.position.set(def.length * SCALE * 0.5, 0.1, 0);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(def.baseRadius * SCALE * 0.6, def.baseRadius * SCALE * 0.6, 0.26, 16), brass);
  cap.position.y = 0.12;
  pivot.add(bat, band, cap);
  // Drawn a little longer and much thicker than the physics bat so the flippers read at thumbnail size.
  pivot.scale.set(1.15, 1.3, 1.3);
  pivot.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const fan = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xe8a040, transparent: true, opacity: 0, blending: THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  fan.position.copy(pivot.position).setY(0.32);
  return { def, pivot, fan, lastFan: '' };
}

/** World yaw for a bat whose table angle is `a` on side `side` (see flippers-that-snap.js). */
const batYaw = (side, a) => Math.atan2(Math.sin(a), side * Math.cos(a));

function updateFan(f, live) {
  const speed = Math.abs(live.omega);
  f.fan.material.opacity = Math.min(0.32, speed / 110); // a translucent amber arc, never a white glare
  if (speed < 3) return;
  const from = batYaw(f.def.side, live.sweep[live.sweep.length - 1]);
  const to = batYaw(f.def.side, live.angle);
  const key = `${from.toFixed(2)}:${to.toFixed(2)}`;
  if (key === f.lastFan) return;
  f.lastFan = key;
  const start = Math.min(from, to);
  f.fan.geometry.dispose();
  f.fan.geometry = new THREE.RingGeometry(0.12, f.def.length * SCALE, 16, 1, start, Math.abs(to - from) || 0.01);
  f.fan.geometry.rotateX(-Math.PI / 2);
}

function buildTarget(t, centerHint) {
  const a = toWorld(t.ax, t.ay, 0);
  const b = toWorld(t.bx, t.by, 0);
  const width = a.distanceTo(b);
  let nx = -(t.by - t.ay);
  let ny = t.bx - t.ax;
  if ((centerHint.x - t.ax) * nx + (centerHint.y - t.ay) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const group = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(width, 0.36, 0.06), new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.35, emissive: 0xffd27a, emissiveIntensity: 0 }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.9, 0.34), new THREE.MeshBasicMaterial({ map: labelTexture(t.letter, { bg: '#c8202a', fg: '#fff4e0' }), toneMapped: false }));
  face.position.z = 0.032;
  block.add(face);
  block.castShadow = true;
  group.add(block);
  group.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
  group.rotation.y = Math.atan2(nx, -ny);
  return { group, block, drop: 0 };
}

const TEAL = new THREE.Color(0x5ff0d8);
const GOLD = new THREE.Color(0xffd27a);

/** An orbit spinner: a brass blade on a wire bracket across the orbit lane. */
function buildSpinner(def) {
  const group = new THREE.Group();
  group.position.copy(toWorld(def.x, def.y, 3));
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.02), brass);
  const bracket = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 6, 16, Math.PI), brass);
  bracket.position.y = -0.02;
  group.add(blade, bracket);
  return { id: def.id, group, blade };
}

/** A brass-framed standup target on a canyon wall, its letter on a glowing teal or gold plaque. */
function buildStandup(t) {
  const a = toWorld(t.ax, t.ay, 0);
  const b = toWorld(t.bx, t.by, 0);
  const width = a.distanceTo(b);
  const group = new THREE.Group();
  group.position.set((a.x + b.x) / 2, 0.2, (a.z + b.z) / 2);
  group.rotation.y = t.side === 'left' ? Math.PI / 2 : -Math.PI / 2;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.36, 0.05), brass);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.92, 0.3), new THREE.MeshBasicMaterial({ map: labelTexture(t.letter, { bg: '#ffffff', fg: '#1a1020' }), color: TEAL.clone(), toneMapped: false }));
  plate.position.z = 0.03;
  const glow = glowSprite(0x5ff0d8, 0.55);
  glow.position.z = 0.1;
  group.add(frame, plate, glow);
  frame.castShadow = true;
  return { group, plate, glow };
}

/** The Coal Bunker saucer: a dark iron pocket inside an ember-orange firebox ring. */
function buildCoalBunker() {
  const { x, y, r } = COAL_BUNKER.scoop;
  const group = new THREE.Group();
  group.position.copy(toWorld(x, y, 0.2));
  const pocket = new THREE.Mesh(new THREE.CylinderGeometry(r * SCALE * 1.1, r * SCALE * 0.9, 0.05, 24), new THREE.MeshStandardMaterial({ color: 0x1a1214, roughness: 0.9 }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * SCALE * 1.25, 0.035, 8, 28), new THREE.MeshStandardMaterial({ color: 0x5a1a08, emissive: 0xff6a1a, emissiveIntensity: 0.8 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.03;
  const glow = glowSprite(0xff7a2a, 1.2);
  glow.position.y = 0.3;
  group.add(pocket, ring, glow);
  return { group, ring, glow };
}

/** Flippers, targets and small hardware added to `root`; update() animates them from physics + snapshot. */
export function createTargetsAndFlippers(root) {
  const flippers = FLIPPERS.map(buildFlipper);
  flippers.forEach((f) => root.add(f.pivot, f.fan));
  const hint = { x: TABLE.centerX, y: 30 };
  const banks = { steam: DROP_BANKS.steam.map((t) => buildTarget(t, hint)), rail: DROP_BANKS.rail.map((t) => buildTarget(t, hint)) };
  [...banks.steam, ...banks.rail].forEach((t) => root.add(t.group));
  const spinners = SPINNERS.map(buildSpinner);
  spinners.forEach((sp) => root.add(sp.group));
  const standups = STANDUP_TARGETS.map((t) => buildStandup(t));
  standups.forEach((st) => root.add(st.group));
  const bunker = buildCoalBunker();
  root.add(bunker.group);
  const lanes = TOP_LANES.map((l) => {
    const wire = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 16, Math.PI), brass);
    wire.position.copy(toWorld(l.x, l.y, 0));
    root.add(wire);
    return wire;
  });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 12), brass);
  rod.rotation.x = Math.PI / 2;
  const rodHome = toWorld((DRAIN.kickback.minX + DRAIN.kickback.maxX) / 2, DRAIN.kickback.minY - 1, 0.8);
  root.add(rod);
  const scoop = new THREE.Mesh(new THREE.CylinderGeometry(ROUNDHOUSE.scoop.r * SCALE * 1.2, ROUNDHOUSE.scoop.r * SCALE, 0.04, 24), new THREE.MeshStandardMaterial({ color: 0x1d1230, emissive: 0xffa040, emissiveIntensity: 0.3 }));
  scoop.position.copy(toWorld(ROUNDHOUSE.scoop.x, ROUNDHOUSE.scoop.y, 0.2));
  const scoopGlow = glowSprite(0xffb84a, 1.1);
  scoopGlow.position.copy(scoop.position).setY(0.3);
  root.add(scoop, scoopGlow);

  return {
    update(snap, physics, time) {
      const live = physics?.flippers?.flippers ?? [];
      flippers.forEach((f, i) => {
        const st = live[i];
        if (!st) return;
        f.pivot.rotation.y = batYaw(f.def.side, st.angle);
        updateFan(f, st);
      });
      for (const name of ['steam', 'rail']) {
        const view = snap?.dropBanks?.[name]?.targets ?? [];
        banks[name].forEach((t, i) => {
          const down = view[i]?.down ? 1 : 0;
          t.drop += (down - t.drop) * 0.35;
          t.block.position.y = 0.18 - t.drop * 0.34;
          t.block.material.emissiveIntensity = (view[i]?.flash ?? 0) > 0 ? 0.8 : 0;
        });
      }
      const spin = snap?.spinner?.spinners ?? {};
      spinners.forEach((sp) => { sp.blade.rotation.x = spin[sp.id]?.angle ?? 0; });
      const standupView = snap?.standups?.targets ?? [];
      standups.forEach((st, i) => {
        const v = standupView[i];
        const flash = (v?.flash ?? 0) > 0;
        st.plate.material.color.copy(v?.lit ? GOLD : TEAL);
        st.glow.material.opacity = flash ? 1 : v?.lit ? 0.75 : 0.25;
      });
      const cb = snap?.coalBunker;
      const ember = cb?.holdingBall || (cb?.flash ?? 0) > 0 ? 1 : 0.45 + 0.15 * Math.sin(time * 3);
      bunker.ring.material.emissiveIntensity = 0.6 + ember;
      bunker.glow.material.opacity = ember;
      const laneView = snap?.topLanes?.lanes ?? [];
      lanes.forEach((w, i) => { w.rotation.y = laneView[i]?.flash > 0 ? Math.sin(time * 30) * 0.2 : 0; });
      const fire = snap?.kickback?.fireFlash ?? 0;
      rod.position.set(rodHome.x, rodHome.y, rodHome.z - fire * 0.5);
      const qualified = snap?.roundhouse?.lockQualified;
      scoop.material.emissiveIntensity = qualified ? 0.9 + Math.sin(time * 5) * 0.3 : 0.3;
      scoopGlow.material.opacity = qualified ? 0.9 : 0.3;
    },
  };
}
