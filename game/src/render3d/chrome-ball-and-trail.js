// The steel balls as they should look: liquid chrome reflecting a painted dusk sky (a procedural
// environment map, so there is a bright sky highlight on every ball), a soft contact shadow on
// the playfield that shrinks and fades as the ball climbs a ramp (so height reads in a still
// frame), and a tapered copper-amber speed trail. Up to four balls are drawn at once.
import * as THREE from 'three';
import { BALL } from '../core/math-and-constants.js';
import { SCALE, toWorld } from './cabinet-and-gorge-scene.js';

const MAX_BALLS = 4;
const TRAIL = 18;

/** A small equirectangular dusk sky for reflections: gradient, sun glare and a dark ground. */
function duskEnvironment(renderer) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#3a2a6a');
  grad.addColorStop(0.35, '#e8627a');
  grad.addColorStop(0.5, '#ffd9a0');
  grad.addColorStop(0.52, '#6a4a3a');
  grad.addColorStop(1, '#2a1a14');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 128);
  const sun = g.createRadialGradient(70, 52, 0, 70, 52, 30);
  sun.addColorStop(0, 'rgba(255,255,255,1)');
  sun.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.fillRect(150, 30, 46, 8); // a window-like specular streak
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  return env;
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(20,10,20,0.75)');
  grad.addColorStop(1, 'rgba(20,10,20,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function trailMesh() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 2 * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL * 2 * 4), 4));
  const idx = [];
  for (let i = 0; i < TRAIL - 1; i += 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}

/** Ball meshes, shadows and trails added to `root`; update() follows snapshot.balls. */
export function createChromeBalls(root, renderer) {
  const env = duskEnvironment(renderer);
  const radius = BALL.radius * SCALE;
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06, envMap: env, envMapIntensity: 1.6 });
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false });
  const slots = [];
  for (let i = 0; i < MAX_BALLS; i += 1) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), ballMat);
    mesh.castShadow = true;
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(radius * 3, radius * 3), shadowMat.clone());
    shadow.rotation.x = -Math.PI / 2;
    const trail = trailMesh();
    root.add(mesh, shadow, trail);
    slots.push({ mesh, shadow, trail, history: [], id: null });
  }
  const p = new THREE.Vector3();
  const axis = new THREE.Vector3();

  function paintTrail(slot, speed) {
    const pos = slot.trail.geometry.attributes.position.array;
    const col = slot.trail.geometry.attributes.color.array;
    const glow = Math.min(1, Math.max(0, (speed - 60) / 340));
    for (let i = 0; i < TRAIL; i += 1) {
      const h = slot.history[Math.min(i, slot.history.length - 1)] ?? slot.mesh.position;
      const w = radius * 0.9 * (1 - i / TRAIL);
      pos.set([h.x - w, h.y, h.z, h.x + w, h.y, h.z], i * 6);
      const a = glow * (1 - i / TRAIL) * 0.85;
      col.set([1, 0.62, 0.25, a, 1, 0.62, 0.25, a], i * 8);
    }
    slot.trail.geometry.attributes.position.needsUpdate = true;
    slot.trail.geometry.attributes.color.needsUpdate = true;
  }

  return {
    update(snap) {
      const balls = snap?.balls ?? [];
      slots.forEach((slot, i) => {
        const b = balls[i];
        const on = Boolean(b);
        slot.mesh.visible = slot.shadow.visible = slot.trail.visible = on;
        if (!on) {
          slot.history.length = 0;
          return;
        }
        if (slot.id !== b.id) slot.history.length = 0;
        slot.id = b.id;
        toWorld(b.x, b.y, b.z + BALL.radius, p);
        slot.mesh.position.copy(p);
        axis.set(b.rollAxisX, 0, -b.rollAxisY).normalize();
        if (axis.lengthSq() > 0) slot.mesh.quaternion.setFromAxisAngle(axis, b.rollAngle);
        const lift = b.z * SCALE;
        slot.shadow.position.set(p.x + lift * 0.35, 0.012, p.z + lift * 0.2);
        slot.shadow.scale.setScalar(1 + lift * 0.8);
        slot.shadow.material.opacity = Math.max(0.25, 1 - lift * 0.9);
        slot.history.unshift(p.clone());
        if (slot.history.length > TRAIL) slot.history.pop();
        paintTrail(slot, Math.hypot(b.vx, b.vy));
      });
    },
  };
}
