// The miniature railway dioramas on the canyon slopes either side of the cabinet, lit warm so
// the frame's flanks read as hand-built model railway rather than empty dusk:
//   left: a curved timber-and-stone viaduct carrying a crimson Alpine Express (locomotive with a
//   headlamp cone and a steam plume, two coaches with warm-gold windows), snowy firs and brass
//   station lamps;
//   right: a stone-and-timber signal cabin with amber chalet windows, a brass water tower, a
//   green-and-gold semaphore, snowy firs and lamps.
// Each scene carries its own warm point light so it glows without lighting the playfield.
import * as THREE from 'three';
import { paintedTexture } from './cabinet-and-gorge-scene.js';

const timber = new THREE.MeshLambertMaterial({ color: 0x8a5230, emissive: 0x2a1408 });
const stone = new THREE.MeshLambertMaterial({ color: 0xb09a8c, emissive: 0x2a1e1a });
const crimson = new THREE.MeshStandardMaterial({ color: 0xc8202a, emissive: 0x5a0a08, roughness: 0.35 });
const brass = new THREE.MeshStandardMaterial({ color: 0xe0ac4c, metalness: 0.8, roughness: 0.3, emissive: 0x3a2408 });
const windowGlow = new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false });
const fir = new THREE.MeshLambertMaterial({ color: 0x2f7a52, emissive: 0x12301e });
const snow = new THREE.MeshLambertMaterial({ color: 0xfff2f4, emissive: 0x5a4458 });

function lampMaterial() {
  const tex = paintedTexture(32, 32, (g) => {
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,244,200,1)');
    grad.addColorStop(0.35, 'rgba(255,184,74,0.8)');
    grad.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
  });
  return new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
}

/** A snow-dusted fir: three stacked cones with a snow cap. */
function snowyFir(scale) {
  const g = new THREE.Group();
  for (let tier = 0; tier < 3; tier += 1) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry((0.32 - tier * 0.08) * scale, 0.42 * scale, 7), fir);
    cone.position.y = (0.22 + tier * 0.22) * scale;
    g.add(cone);
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.1 * scale, 0.18 * scale, 7), snow);
  cap.position.y = 0.82 * scale;
  g.add(cap);
  return g;
}

function brassLamp(lamp) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.7, 6), brass);
  post.position.y = 0.35;
  const glow = new THREE.Sprite(lamp);
  glow.position.y = 0.74;
  glow.scale.setScalar(0.42);
  g.add(post, glow);
  return g;
}

/** A coach or locomotive body along +z, windows on both sides. */
function railcar(length, isEngine, lamp) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.17, length), crimson);
  body.position.y = 0.1;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.025, length * 0.98), brass);
  stripe.position.y = 0.06;
  g.add(body, stripe);
  if (isEngine) {
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, length * 0.55, 12), crimson);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 0.22, length * 0.18);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.1, 8), brass);
    funnel.position.set(0, 0.32, length * 0.36);
    const head = new THREE.Sprite(lamp);
    head.position.set(0, 0.2, length * 0.52);
    head.scale.setScalar(0.32);
    g.add(boiler, funnel, head);
  } else {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i += 1) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), windowGlow);
        w.position.set(side * 0.102, 0.13, (i - 1) * length * 0.3);
        w.rotation.y = side * Math.PI / 2;
        g.add(w);
      }
    }
  }
  return g;
}

/** Left flank: the curved viaduct with the Alpine Express crossing it. */
function viaductScene(lamp) {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 10; i += 1) {
    const a = -1.0 + (i / 10) * 2.0;
    pts.push(new THREE.Vector3(Math.sin(a) * 1.7, 0.95, Math.cos(a) * 1.7 - 1.7));
  }
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, a.distanceTo(b) + 0.02), timber);
    deck.position.copy(a).add(b).multiplyScalar(0.5);
    deck.lookAt(b.x, deck.position.y, b.z);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), stone);
    pier.position.set(a.x, 0.47, a.z);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 5, 10, Math.PI), stone);
    arch.position.copy(deck.position).setY(0.72);
    arch.rotation.y = deck.rotation.y + Math.PI / 2;
    g.add(deck, pier, arch);
  }
  // The train: engine leading, two coaches behind, set along the curve.
  [[7, true, 0.42], [5.5, false, 0.38], [4, false, 0.38]].forEach(([at, engine, len]) => {
    const i = Math.floor(at);
    const car = railcar(len, engine, lamp);
    car.position.copy(pts[i]).setY(1.0);
    car.lookAt(pts[i + 1].x, 1.0, pts[i + 1].z);
    g.add(car);
  });
  const nose = pts[8];
  const beam = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  beam.position.copy(nose).setY(1.2);
  beam.lookAt(pts[10].x, 1.1, pts[10].z);
  beam.rotateX(Math.PI / 2);
  g.add(beam);
  for (let i = 0; i < 4; i += 1) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.07 + i * 0.03, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 - i * 0.1, depthWrite: false }));
    puff.position.copy(pts[7]).add(new THREE.Vector3(-0.05 * i, 1.38 + i * 0.16, -0.08 * i));
    g.add(puff);
  }
  [[-1.6, 0.4, 0.7], [1.5, 0.2, 0.85], [-0.6, 0.9, 0.6], [0.4, 0.95, 0.75]].forEach(([x, z, s]) => {
    const t = snowyFir(s);
    t.position.set(x, 0, z);
    g.add(t);
  });
  const l1 = brassLamp(lamp);
  l1.position.set(pts[1].x + 0.3, 0, pts[1].z + 0.25);
  const l2 = brassLamp(lamp);
  l2.position.set(pts[9].x - 0.25, 0, pts[9].z + 0.25);
  const warm = new THREE.PointLight(0xffb070, 9, 4.5, 1.6);
  warm.position.set(0, 1.8, 0.4);
  g.add(l1, l2, warm);
  return g;
}

/** Right flank: the signal cabin, the brass water tower and the semaphore. */
function signalCabinScene(lamp) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 0.6), stone);
  base.position.y = 0.22;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 0.66), timber);
  upper.position.y = 0.66;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.42, 4), new THREE.MeshLambertMaterial({ color: 0x4a2e3a, emissive: 0x140a10 }));
  roof.position.y = 1.08;
  roof.rotation.y = Math.PI / 4;
  const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.2, 4), snow);
  roofSnow.position.y = 1.24;
  roofSnow.rotation.y = Math.PI / 4;
  g.add(base, upper, roof, roofSnow);
  for (const x of [-0.22, 0.22]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.2), windowGlow);
    w.position.set(x, 0.68, 0.335);
    g.add(w);
  }
  // Brass water tower on timber legs.
  const tower = new THREE.Group();
  for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.05), timber);
    leg.position.set(x, 0.4, z);
    tower.add(leg);
  }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.42, 18), brass);
  tank.position.y = 1.02;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.18, 18), snow);
  cap.position.y = 1.32;
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), brass);
  spout.position.set(0.32, 0.86, 0);
  spout.rotation.z = Math.PI / 3;
  tower.add(tank, cap, spout);
  tower.position.set(-0.95, 0, -0.1);
  g.add(tower);
  // Semaphore: green lamp lit, gold arm raised, line clear.
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.5, 6), new THREE.MeshLambertMaterial({ color: 0x2a2030 }));
  post.position.set(0.78, 0.75, 0.15);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.03), brass);
  arm.position.set(0.94, 1.38, 0.15);
  arm.rotation.z = 0.5;
  const green = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: 0x39ff7a, toneMapped: false }));
  green.position.set(0.78, 1.3, 0.2);
  const greenGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: lamp.map, color: 0x39ff7a, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  greenGlow.position.copy(green.position);
  greenGlow.scale.setScalar(0.4);
  g.add(post, arm, green, greenGlow);
  [[1.3, 0.3, 0.75], [-1.5, 0.6, 0.65], [0.3, 0.9, 0.55]].forEach(([x, z, s]) => {
    const t = snowyFir(s);
    t.position.set(x, 0, z);
    g.add(t);
  });
  const lampPost = brassLamp(lamp);
  lampPost.position.set(0.1, 0, 0.6);
  const warm = new THREE.PointLight(0xffb070, 8, 4, 1.6);
  warm.position.set(0, 1.7, 0.8);
  g.add(lampPost, warm);
  return g;
}

/** Both dioramas, placed in the open pockets beside the cabinet. */
export function createRailwayDioramas() {
  const lamp = lampMaterial();
  const group = new THREE.Group();
  const left = viaductScene(lamp);
  left.position.set(-5.3, -0.55, 1.2);
  left.rotation.y = 0.45;
  const right = signalCabinScene(lamp);
  right.position.set(5.2, -0.5, 2.3);
  right.rotation.y = -0.55;
  right.scale.setScalar(1.15);
  group.add(left, right);
  return group;
}
