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

function backglassTexture() {
  return paintedTexture(1024, 384, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#3a1f5c');
    grad.addColorStop(1, '#f07a62');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4ece6';
    g.beginPath();
    g.moveTo(0, h * 0.9);
    [[0.18, 0.35], [0.3, 0.62], [0.46, 0.22], [0.62, 0.58], [0.78, 0.3], [1, 0.8]].forEach(([x, y]) => g.lineTo(x * w, y * h));
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    g.font = '900 150px Georgia, serif';
    g.textAlign = 'center';
    g.lineWidth = 14;
    g.strokeStyle = '#2a1408';
    g.strokeText('SWITCHBACK', w / 2, h * 0.62);
    g.fillStyle = '#ffd27a';
    g.fillText('SWITCHBACK', w / 2, h * 0.62);
    g.font = '700 34px Georgia, serif';
    g.fillStyle = '#fff4e0';
    g.fillText('ALPINE MOUNTAIN RAILWAY', w / 2, h * 0.86);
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
  const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 12), brass);
  plunger.rotation.x = Math.PI / 2;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.35 }));
  root.add(plunger, knob);
  return { plunger, knob };
}

function buildBackbox(root) {
  const group = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.2, 0.6), new THREE.MeshStandardMaterial({ color: 0x5a2e16, roughness: 0.6 }));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 2.3), new THREE.MeshBasicMaterial({ map: backglassTexture(), toneMapped: false }));
  glass.position.set(0, 0.35, 0.31);
  group.add(frame, glass);
  const cars = [];
  for (let i = 0; i < 3; i += 1) {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 0.3), new THREE.MeshStandardMaterial({ color: 0x1d1230, emissive: 0xffa040, emissiveIntensity: 0.15 }));
    bay.position.set((i - 1) * 1.8, -1.15, 0.3);
    const car = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.25), new THREE.MeshStandardMaterial({ color: 0xc8202a, emissive: 0xff3b30, emissiveIntensity: 0.6 }));
    car.position.set((i - 1) * 1.8, -1.12, 0.42);
    group.add(bay, car);
    cars.push({ bay, car });
  }
  group.position.copy(toWorld(TABLE.width / 2, TABLE.length + 6, 16));
  group.rotation.x = -0.12;
  root.add(group);
  return cars;
}

/** The renderer, scene, backdrop, cabinet and backbox, with per-frame update and resize. */
export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xb86a8a, 40, 95);
  scene.add(skyDome());
  const rand = mulberry32(2026);
  scene.add(ridge(rand, { width: 150, base: -6, height: 26, peaks: 7, z: -60, color: 0x8a6aa8, snow: 0xffe6ee, snowLine: 0.6 }));
  scene.add(ridge(rand, { width: 120, base: -6, height: 18, peaks: 6, z: -40, color: 0x5f4a86, snow: 0xfff2f0, snowLine: 0.55 }));
  scene.add(ridge(rand, { width: 90, base: -6, height: 10, peaks: 5, z: -24, color: 0x2f5a58, snow: 0xf4ece6, snowLine: 0.7 }));
  scene.add(pines(rand, 70, 18, -8, 0x1f4d3a));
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
