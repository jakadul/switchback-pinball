// The stage the table sits on: the WebGL renderer, the scene, a painted alpine-dusk sky dome,
// layered snow-capped ridges and pine silhouettes that fill every edge of the frame, the
// timber-and-brass cabinet (side rails, lockbar, apron, plunger housing) and the lit Roundhouse
// backbox at the rear with its SWITCHBACK backglass and three bays for locked cars.
// Table centimetres map to world units by toWorld(): flippers toward +z (the player), arch to -z.
import * as THREE from 'three';
import { TABLE, mulberry32 } from '../core/math-and-constants.js';
import { PLUNGER } from '../table/switchback-table-layout.js';

export const SCALE = 0.1;
const HALF_W = TABLE.width / 2;
const HALF_L = TABLE.length / 2;

/** Table (x, y, z) in cm to world space: x right, y up (height), z toward the player. */
export function toWorld(x, y, z = 0, out = new THREE.Vector3()) {
  return out.set((x - HALF_W) * SCALE, z * SCALE, (HALF_L - y) * SCALE);
}

/** A canvas texture painted by `paint(ctx, w, h)`, colour-managed as sRGB. */
export function paintedTexture(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function skyDome() {
  const tex = paintedTexture(64, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#2a1f4a');
    grad.addColorStop(0.32, '#5a2f6e');
    grad.addColorStop(0.55, '#e8627a');
    grad.addColorStop(0.72, '#ffb36b');
    grad.addColorStop(1.0, '#ffd9a0');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false });
  return new THREE.Mesh(new THREE.SphereGeometry(90, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), mat);
}

/** One ridge of peaks as a vertical shape: rock body, with snow caps above `snowLine`. */
function ridge(rand, { width, base, height, peaks, z, color, snow, snowLine }) {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  const caps = [];
  shape.moveTo(-width / 2, base);
  for (let i = 0; i <= peaks * 2; i += 1) {
    const x = -width / 2 + (i / (peaks * 2)) * width;
    const y = i % 2 === 1 ? base + height * (0.62 + rand() * 0.38) : base + height * (0.18 + rand() * 0.25);
    shape.lineTo(x, y);
    if (i % 2 === 1 && y > base + height * snowLine) caps.push([x, y]);
  }
  shape.lineTo(width / 2, base - 8);
  shape.lineTo(-width / 2, base - 8);
  const body = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, fog: true }));
  group.add(body);
  for (const [x, y] of caps) {
    const cap = new THREE.Shape();
    const s = height * 0.22;
    cap.moveTo(x, y);
    cap.lineTo(x + s * 0.9, y - s);
    cap.lineTo(x + s * 0.35, y - s * 0.78);
    cap.lineTo(x, y - s * 1.05);
    cap.lineTo(x - s * 0.4, y - s * 0.8);
    cap.lineTo(x - s * 0.95, y - s);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(cap), new THREE.MeshBasicMaterial({ color: snow, fog: true }));
    m.position.z = 0.01;
    group.add(m);
  }
  group.position.z = z;
  return group;
}

function pines(rand, count, spread, z, color) {
  const geo = new THREE.ConeGeometry(0.55, 2.4, 6);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color }), count);
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (4.2 + rand() * spread);
    const s = 0.7 + rand() * 1.1;
    m.compose(new THREE.Vector3(x, s * 1.1 - 1.6, z - rand() * 9), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    mesh.setMatrixAt(i, m);
  }
  return mesh;
}

/**
 * The gorge floor the cabinet stands in: a misty plum-to-indigo valley floor under everything,
 * terraced canyon slopes rising on both sides with pines on their ledges, and warm village and
 * station lanterns along the valley walls. Nothing in the frame is ever left black.
 */
function gorgeValley(rand) {
  const group = new THREE.Group();
  const floorTex = paintedTexture(256, 256, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h * 0.35, 10, w / 2, h / 2, w * 0.75);
    grad.addColorStop(0, '#b0607e');
    grad.addColorStop(0.5, '#6a3f7a');
    grad.addColorStop(1, '#3c2c66');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i += 1) {
      g.fillStyle = `rgba(255,220,200,${rand() * 0.08})`;
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 6, 1 + rand() * 3);
    }
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshLambertMaterial({ map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.6;
  floor.receiveShadow = true;
  group.add(floor);
  const slopeColors = [0x7a4a7e, 0x5f4486, 0x4a3c7a];
  for (const side of [-1, 1]) {
    slopeColors.forEach((color, tier) => {
      const terrace = new THREE.Mesh(new THREE.BoxGeometry(9, 1.4 + tier * 1.6, 70), new THREE.MeshLambertMaterial({ color }));
      terrace.position.set(side * (6.5 + tier * 4.2), -1.6 + (1.4 + tier * 1.6) / 2, -18);
      terrace.rotation.z = side * -0.08;
      group.add(terrace);
    });
  }
  const pineMat = new THREE.MeshLambertMaterial({ color: 0x2f6a4a, emissive: 0x10261c });
  const snowMat = new THREE.MeshLambertMaterial({ color: 0xffe8ee, emissive: 0x3a2a40 });
  for (let i = 0; i < 90; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const tier = Math.floor(rand() * 3);
    const s = 0.5 + rand() * 0.7;
    const pine = new THREE.Mesh(new THREE.ConeGeometry(0.45 * s, 1.7 * s, 6), pineMat);
    const x = side * (4.6 + tier * 4.2 + rand() * 3);
    const y = -1.6 + 1.4 + tier * 1.6 + 0.8 * s;
    const z = 8 - rand() * 46;
    pine.position.set(x, y, z);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2 * s, 0.5 * s, 6), snowMat);
    cap.position.set(x, y + 0.62 * s, z);
    group.add(pine, cap);
  }
  const lanternTex = paintedTexture(32, 32, (g) => {
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,240,190,1)');
    grad.addColorStop(0.35, 'rgba(255,190,90,0.7)');
    grad.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
  });
  const lanternMat = new THREE.SpriteMaterial({ map: lanternTex, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (let i = 0; i < 46; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const tier = Math.floor(rand() * 3);
    const lamp = new THREE.Sprite(lanternMat);
    lamp.position.set(side * (5 + tier * 4.2 + rand() * 3), -1.6 + 1.5 + tier * 1.6, 6 - rand() * 44);
    lamp.scale.setScalar(0.35 + rand() * 0.35);
    group.add(lamp);
  }
  return group;
}

/** A snow-dusted pine grove: a cluster of layered cones around (x, z) standing on height y. */
function pineGrove(group, rand, x, y, z, count, materials) {
  for (let i = 0; i < count; i += 1) {
    const s = 0.55 + rand() * 0.75;
    const px = x + (rand() - 0.5) * 2.6;
    const pz = z + (rand() - 0.5) * 2.6;
    for (let tier = 0; tier < 3; tier += 1) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry((0.55 - tier * 0.14) * s, 0.8 * s, 7), materials.pine);
      cone.position.set(px, y + (0.4 + tier * 0.42) * s, pz);
      group.add(cone);
    }
    const snow = new THREE.Mesh(new THREE.ConeGeometry(0.17 * s, 0.32 * s, 7), materials.snow);
    snow.position.set(px, y + 1.48 * s, pz);
    group.add(snow);
  }
}

/** A distant railway crossing the valley wall: a timber trestle or a stone arch viaduct, in silhouette. */
function distantBridge(group, x, y, z, length, arched, material) {
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, length), material);
  deck.position.set(x, y, z);
  group.add(deck);
  const spans = Math.floor(length / 1.4);
  for (let i = 0; i <= spans; i += 1) {
    const pz = z - length / 2 + (i * length) / spans;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, y + 1.6, arched ? 0.32 : 0.08), material);
    leg.position.set(x, (y - 1.6) / 2, pz);
    group.add(leg);
    if (arched && i < spans) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(length / spans / 2, 0.08, 5, 10, Math.PI), material);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(x, y - 0.75, pz + length / spans / 2);
      group.add(arch);
    } else if (!arched && i < spans) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.05, Math.hypot(1.4, y + 1.6), 0.05), material);
      brace.position.set(x, (y - 1.6) / 2, pz + 0.7);
      brace.rotation.x = Math.atan2(1.4, y + 1.6);
      group.add(brace);
    }
  }
}

/**
 * The landmarks along both valley flanks, kept darker and softer than the lit playfield so the
 * table stays the bright focus: pine groves, distant timber and stone railway bridges, amber
 * railway signal lanterns on posts, and a band of rose mist along the valley floor.
 */
function valleyLandmarks(rand) {
  const group = new THREE.Group();
  const materials = {
    pine: new THREE.MeshLambertMaterial({ color: 0x2c6a4c, emissive: 0x0e2418 }),
    snow: new THREE.MeshLambertMaterial({ color: 0xfff0f4, emissive: 0x4a3a50 }),
  };
  for (const side of [-1, 1]) {
    pineGrove(group, rand, side * 4.6, -0.2, 4.5, 6, materials);
    pineGrove(group, rand, side * 5.4, 0.1, -1.5, 7, materials);
    pineGrove(group, rand, side * 9.5, 1.4, -6, 8, materials);
    pineGrove(group, rand, side * 13.5, 2.9, -14, 9, materials);
  }
  const timber = new THREE.MeshLambertMaterial({ color: 0x4a2a1e, emissive: 0x1a0c08 });
  const stone = new THREE.MeshLambertMaterial({ color: 0x8a6a8a, emissive: 0x241828 });
  distantBridge(group, -11.5, 2.6, -16, 9, false, timber);
  distantBridge(group, 11.5, 2.8, -18, 10, true, stone);
  const lampTex = paintedTexture(32, 32, (g) => {
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,244,200,1)');
    grad.addColorStop(0.3, 'rgba(255,184,74,0.85)');
    grad.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
  });
  const lampMat = new THREE.SpriteMaterial({ map: lampTex, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const postMat = new THREE.MeshLambertMaterial({ color: 0x2a2030 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i += 1) {
      const x = side * (4.2 + i * 0.25);
      const z = 5.5 - i * 3.4;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.1, 6), postMat);
      post.position.set(x, -0.95 + 0.55, z);
      const lamp = new THREE.Sprite(lampMat);
      lamp.position.set(x, 0.2, z);
      lamp.scale.setScalar(0.55);
      group.add(post, lamp);
    }
    // Lanterns strung along the distant bridges.
    for (let i = 0; i < 6; i += 1) {
      const lamp = new THREE.Sprite(lampMat);
      lamp.position.set(side * 11.5, side < 0 ? 2.8 : 3.0, (side < 0 ? -16 : -18) - 4 + i * 1.6);
      lamp.scale.setScalar(0.4);
      group.add(lamp);
    }
  }
  const mist = new THREE.Mesh(new THREE.PlaneGeometry(80, 3.2), new THREE.MeshBasicMaterial({ color: 0xffb0c0, transparent: true, opacity: 0.16, depthWrite: false, fog: false }));
  mist.position.set(0, -0.2, -24);
  group.add(mist);
  return group;
}

function drainPlaqueTexture() {
  return paintedTexture(512, 96, (g, w, h) => {
    g.fillStyle = '#d8a548';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7a4a1a';
    g.lineWidth = 6;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#7a4a1a';
    for (const [x, y] of [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18]]) {
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
    }
    g.font = '900 58px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#2a1408';
    g.fillText('CANYON DRAIN', w / 2, h / 2 + 3);
  });
}

function woodTexture() {
  return paintedTexture(256, 1024, (g, w, h) => {
    g.fillStyle = '#8a4e28';
    g.fillRect(0, 0, w, h);
    const rand = mulberry32(7);
    for (let i = 0; i < 90; i += 1) {
      g.strokeStyle = `rgba(${60 + rand() * 40},${28 + rand() * 20},12,${0.25 + rand() * 0.3})`;
      g.lineWidth = 1 + rand() * 3;
      const x = rand() * w;
      g.beginPath();
      g.moveTo(x, 0);
      for (let y = 0; y <= h; y += 64) g.lineTo(x + Math.sin(y * 0.01 + i) * 6, y);
      g.stroke();
    }
  });
}

function buildCabinet(root) {
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55, metalness: 0.05 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd8a548, metalness: 0.85, roughness: 0.28 });
  const len = TABLE.length * SCALE;
  const railH = 0.55;
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.38, railH, len + 0.9), wood);
    rail.position.set(side * (HALF_W * SCALE + 0.19), railH / 2 - 0.12, 0);
    rail.castShadow = rail.receiveShadow = true;
    root.add(rail);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, len + 0.9), brass);
    trim.position.set(side * (HALF_W * SCALE + 0.36), railH - 0.1, 0);
    root.add(trim);
  }
  const lockbar = new THREE.Mesh(new THREE.BoxGeometry(TABLE.width * SCALE + 0.9, 0.18, 0.4), brass);
  lockbar.position.set(0, 0.32, HALF_L * SCALE + 0.65);
  const apronBase = new THREE.Mesh(new THREE.BoxGeometry(TABLE.width * SCALE + 0.2, 0.42, 0.75), wood);
  apronBase.position.set(0, 0.08, HALF_L * SCALE + 0.2);
  const under = new THREE.Mesh(new THREE.BoxGeometry(TABLE.width * SCALE + 1.4, 0.3, len + 1.6), wood);
  under.position.set(0, -0.32, 0);
  under.receiveShadow = true;
  root.add(lockbar, apronBase, under);
  // The Canyon Drain chute in the apron, with its brass plaque facing the player.
  const chute = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.36), new THREE.MeshStandardMaterial({ color: 0x1a2a34, roughness: 0.9 }));
  chute.position.set(0, 0.3, HALF_L * SCALE - 0.16);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.36), new THREE.MeshStandardMaterial({ map: drainPlaqueTexture(), metalness: 0.5, roughness: 0.35, emissive: 0x3a2408 }));
  plaque.rotation.x = -Math.PI / 2 + 0.5;
  plaque.position.set(0, 0.36, HALF_L * SCALE + 0.2);
  root.add(chute, plaque);
  const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 12), brass);
  plunger.rotation.x = Math.PI / 2;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.35 }));
  root.add(plunger, knob);
  return { plunger, knob };
}

function crestTexture() {
  return paintedTexture(1024, 192, (g, w, h) => {
    g.fillStyle = '#2a2440';
    g.beginPath();
    g.roundRect(4, 4, w - 8, h - 8, 90);
    g.fill();
    g.strokeStyle = '#e0ac4c';
    g.lineWidth = 10;
    g.stroke();
    g.font = '900 128px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffd27a';
    g.fillText('SWITCHBACK', w / 2, h / 2 + 8);
  });
}

/** A miniature locomotive for a lock bay: crimson boiler, cab and funnel. */
function miniEngine(material, trim) {
  const e = new THREE.Group();
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 14), material);
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(0.08, 0.2, 0);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.26), material);
  cab.position.set(-0.3, 0.24, 0);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.2, 10), trim);
  funnel.position.set(0.25, 0.4, 0);
  e.add(boiler, cab, funnel);
  return e;
}

/**
 * The Roundhouse at the head of the table: a low dressed-stone engine shed hugging the top arch,
 * three brass-arched lock bays (a miniature locomotive glows in each bay as a car is locked) and
 * a slate-and-gold SWITCHBACK nameplate crowning it. Low, so the table can fill the frame.
 */
function buildBackbox(root) {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xb89a80, roughness: 0.85 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xe0ac4c, metalness: 0.85, roughness: 0.25 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 0.5), stone);
  wall.position.y = 0.57;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.1, 0.6), brass);
  cornice.position.y = 1.18;
  group.add(wall, cornice);
  // The nameplate is mounted on the shed's face above the bays, keeping the whole building low.
  const crest = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.48), new THREE.MeshBasicMaterial({ map: crestTexture(), transparent: true, toneMapped: false }));
  crest.position.set(0, 0.88, 0.27);
  group.add(crest);
  const engineMat = new THREE.MeshStandardMaterial({ color: 0xc8202a, emissive: 0xff3b30, emissiveIntensity: 0.55, roughness: 0.35 });
  const cars = [];
  for (let i = 0; i < 3; i += 1) {
    const x = (i - 1) * 1.75;
    const bay = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.58), new THREE.MeshStandardMaterial({ color: 0x1d1230, emissive: 0xffa040, emissiveIntensity: 0.15 }));
    bay.position.set(x, 0.32, 0.255);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 24, Math.PI), brass);
    arch.position.set(x, 0.0, 0.27);
    arch.scale.y = 0.95;
    const car = miniEngine(engineMat, brass);
    car.position.set(x, 0.06, 0.33);
    group.add(bay, arch, car);
    cars.push({ bay, car });
  }
  group.position.copy(toWorld(TABLE.width / 2, TABLE.length + 2.6, 0));
  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  root.add(group);
  return cars;
}

/** Left slope: a curved timber viaduct with a little crimson express railcar and a station lantern. */
function viaductDiorama(lampMaterial) {
  const g = new THREE.Group();
  const timber = new THREE.MeshLambertMaterial({ color: 0x7a4a2a, emissive: 0x1a0c06 });
  const pts = [];
  for (let i = 0; i <= 8; i += 1) {
    const a = -0.9 + (i / 8) * 1.8;
    pts.push(new THREE.Vector3(Math.sin(a) * 1.6, 0.9, Math.cos(a) * 1.6 - 1.6));
  }
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, a.distanceTo(b) + 0.02), timber);
    deck.position.copy(a).add(b).multiplyScalar(0.5);
    deck.lookAt(b.x, deck.position.y, b.z);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), timber);
    leg.position.set(a.x, 0.45, a.z);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.95, 0.03), timber);
    brace.position.set(a.x, 0.45, a.z);
    brace.rotation.z = 0.35;
    g.add(deck, leg, brace);
  }
  const car = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.42), new THREE.MeshStandardMaterial({ color: 0xc8202a, emissive: 0x5a0a08, roughness: 0.4 }));
  car.position.copy(pts[4]).setY(1.02);
  car.lookAt(pts[5].x, 1.02, pts[5].z);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.43), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  stripe.position.copy(car.position).setY(1.04);
  stripe.rotation.copy(car.rotation);
  const lamp = new THREE.Sprite(lampMaterial);
  lamp.position.set(pts[8].x + 0.2, 1.25, pts[8].z);
  lamp.scale.setScalar(0.5);
  g.add(car, stripe, lamp);
  return g;
}

/** Right slope: a stone-and-timber signal cabin with warm windows and a green semaphore signal. */
function signalCabinDiorama(lampMaterial) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 0.6), new THREE.MeshLambertMaterial({ color: 0x9a8a80, emissive: 0x1a1410 }));
  base.position.y = 0.22;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.4, 0.65), new THREE.MeshLambertMaterial({ color: 0x8a5230, emissive: 0x1a0c06 }));
  upper.position.y = 0.65;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.4, 4), new THREE.MeshLambertMaterial({ color: 0x3a2a3a }));
  roof.position.y = 1.05;
  roof.rotation.y = Math.PI / 4;
  const snow = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.18, 4), new THREE.MeshLambertMaterial({ color: 0xfff0f4, emissive: 0x3a2a40 }));
  snow.position.y = 1.2;
  snow.rotation.y = Math.PI / 4;
  const windowMat = new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false });
  for (const x of [-0.2, 0.2]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.18), windowMat);
    w.position.set(x, 0.66, 0.33);
    g.add(w);
  }
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.4, 6), new THREE.MeshLambertMaterial({ color: 0x2a2030 }));
  post.position.set(0.75, 0.7, 0.1);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.03), new THREE.MeshLambertMaterial({ color: 0xc8202a }));
  arm.position.set(0.9, 1.3, 0.1);
  arm.rotation.z = 0.5; // raised: line clear
  const green = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0x39ff7a, toneMapped: false }));
  green.position.set(0.75, 1.22, 0.14);
  const glow = new THREE.Sprite(lampMaterial);
  glow.position.set(0, 0.66, 0.4);
  glow.scale.setScalar(0.7);
  g.add(base, upper, roof, snow, post, arm, green, glow);
  return g;
}

/** Both railway dioramas on the canyon slopes, softer than the lit playfield. */
function railwayDioramas() {
  const lampTex = paintedTexture(32, 32, (g) => {
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,240,190,1)');
    grad.addColorStop(0.35, 'rgba(255,184,74,0.75)');
    grad.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
  });
  const lampMaterial = new THREE.SpriteMaterial({ map: lampTex, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const group = new THREE.Group();
  const left = viaductDiorama(lampMaterial);
  left.position.set(-5.0, -0.5, -0.4);
  left.rotation.y = 0.5;
  const right = signalCabinDiorama(lampMaterial);
  right.position.set(4.6, -0.45, -0.9);
  right.rotation.y = -0.6;
  right.scale.setScalar(1.25);
  group.add(left, right);
  return group;
}

/** The renderer, scene, backdrop, cabinet and backbox, with per-frame update and resize. */
export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x4a3468); // dusk plum: nothing in the frame is ever black
  scene.fog = new THREE.Fog(0xb86a8a, 40, 95);
  scene.add(skyDome());
  const rand = mulberry32(2026);
  scene.add(ridge(rand, { width: 150, base: -6, height: 26, peaks: 7, z: -60, color: 0x8a6aa8, snow: 0xffe6ee, snowLine: 0.6 }));
  scene.add(ridge(rand, { width: 120, base: -6, height: 18, peaks: 6, z: -40, color: 0x5f4a86, snow: 0xfff2f0, snowLine: 0.55 }));
  scene.add(ridge(rand, { width: 90, base: -6, height: 10, peaks: 5, z: -24, color: 0x2f5a58, snow: 0xf4ece6, snowLine: 0.7 }));
  scene.add(pines(rand, 70, 18, -8, 0x1f4d3a));
  scene.add(gorgeValley(rand));
  scene.add(valleyLandmarks(rand));
  scene.add(railwayDioramas());
  const root = new THREE.Group();
  scene.add(root);
  const cabinet = buildCabinet(root);
  const bays = buildBackbox(root);
  const plungerAt = new THREE.Vector3();

  return {
    renderer,
    scene,
    root,
    resize(w, h) {
      renderer.setSize(w, h, false);
    },
    update(snap, physics) {
      const pull = physics?.plunger?.state?.pull ?? 0;
      toWorld(PLUNGER.x, PLUNGER.restY - 4.5 - pull * PLUNGER.travel, 1.4, plungerAt);
      cabinet.plunger.position.copy(plungerAt);
      cabinet.knob.position.set(plungerAt.x, plungerAt.y, plungerAt.z + 0.5);
      const locked = snap?.roundhouse?.lockedCars ?? 0;
      bays.forEach(({ bay, car }, i) => {
        car.visible = i < locked;
        bay.material.emissiveIntensity = i < locked ? 0.9 : 0.15;
      });
    },
    render(camera) {
      renderer.render(scene, camera);
    },
  };
}
