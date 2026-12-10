// The steel balls as they should look: liquid chrome reflecting a painted dusk sky (a procedural
// environment map, so there is a bright sky highlight on every ball), a soft contact shadow on
// the playfield that shrinks and fades as the ball climbs a ramp (so height reads in a still
// frame), and a tapered copper-amber speed trail. Up to four balls are drawn at once.
import * as THREE from 'three';
import { BALL } from '../core/math-and-constants.js';
import { SCALE, toWorld } from './cabinet-and-gorge-scene.js';

const MAX_BALLS = 4;
const VISUAL_SCALE = 1.28; // drawn larger than the physics ball so it reads at thumbnail size
const TRAIL = 22;
const HALO_SCALE = 15; // halo diameter in ball radii: the ball is the brightest point in any frame
const TRAIL_FLOOR = 0.5; // a moving ball always shows at least half its streak, even mid-climb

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

/**
 * A two-layer glow so a small steel ball still pops out of a full-table frame: a hot white-gold
 * core right around the ball, then a broad soft amber bloom that falls off to nothing.
 */
function haloSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,240,1)');
  grad.addColorStop(0.12, 'rgba(255,244,200,0.95)');
  grad.addColorStop(0.22, 'rgba(255,196,90,0.75)');
  grad.addColorStop(0.45, 'rgba(255,140,40,0.32)');
  grad.addColorStop(0.7, 'rgba(230,100,30,0.1)');
  grad.addColorStop(1, 'rgba(200,60,10,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  // Normal blending: a saturated copper glow that still reads on the light playfield art.
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
}

function trailMesh() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 2 * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL * 2 * 4), 4));
  const idx = [];
  for (let i = 0; i < TRAIL - 1; i += 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}

/** Ball meshes, shadows and trails added to `root`; update() follows snapshot.balls. */
export function createChromeBalls(root, renderer) {
  const env = duskEnvironment(renderer);
  const radius = BALL.radius * SCALE * VISUAL_SCALE;
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.05, envMap: env, envMapIntensity: 2.3 });
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false });
  const slots = [];
  for (let i = 0; i < MAX_BALLS; i += 1) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), ballMat);
    mesh.castShadow = true;
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(radius * 3, radius * 3), shadowMat.clone());
    shadow.rotation.x = -Math.PI / 2;
    const trail = trailMesh();
    const halo = haloSprite();
    halo.scale.setScalar(radius * HALO_SCALE);
    halo.renderOrder = 1;
    mesh.renderOrder = 2;
    root.add(mesh, shadow, trail, halo);
    slots.push({ mesh, shadow, trail, halo, history: [], id: null });
  }
  const p = new THREE.Vector3();
  const axis = new THREE.Vector3();

  /**
   * With little frame history (a freshly staged scene) the rest of the trail is laid back along
   * the ball's real velocity, one 60 fps frame per point, so a fast ball always shows its streak.
   */
  function extendAlongVelocity(slot, b) {
    const last = slot.history[slot.history.length - 1];
    for (let k = slot.history.length; k < TRAIL; k += 1) {
      const step = k - slot.history.length + 1;
      slot.history.push(new THREE.Vector3(last.x - b.vx * SCALE * step / 60, last.y, last.z + b.vy * SCALE * step / 60));
    }
  }

  function paintTrail(slot, speed) {
    const pos = slot.trail.geometry.attributes.position.array;
    const col = slot.trail.geometry.attributes.color.array;
    const moving = speed > 20 ? TRAIL_FLOOR : 0;
    const glow = Math.max(moving, Math.min(1, Math.max(0, (speed - 40) / 260)));
    for (let i = 0; i < TRAIL; i += 1) {
      const h = slot.history[Math.min(i, slot.history.length - 1)] ?? slot.mesh.position;
      const t = i / TRAIL;
      const w = radius * 1.5 * (1 - t);
      pos.set([h.x - w, h.y, h.z, h.x + w, h.y, h.z], i * 6);
      const a = glow * (1 - t) * (1 - t * 0.4);
      // White-hot at the ball, cooling to copper amber along the streak.
      col.set([1, 0.85 - t * 0.4, 0.55 - t * 0.45, a, 1, 0.85 - t * 0.4, 0.55 - t * 0.45, a], i * 8);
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
        slot.mesh.visible = slot.shadow.visible = slot.trail.visible = slot.halo.visible = on;
        if (!on) {
          slot.history.length = 0;
          return;
        }
        if (slot.id !== b.id) slot.history.length = 0;
        slot.id = b.id;
        toWorld(b.x, b.y, b.z + BALL.radius * VISUAL_SCALE, p);
        slot.mesh.position.copy(p);
        slot.halo.position.copy(p);
        axis.set(b.rollAxisX, 0, -b.rollAxisY).normalize();
        if (axis.lengthSq() > 0) slot.mesh.quaternion.setFromAxisAngle(axis, b.rollAngle);
        const lift = b.z * SCALE;
        slot.shadow.position.set(p.x + lift * 0.35, 0.012, p.z + lift * 0.2);
        slot.shadow.scale.setScalar(1 + lift * 0.8);
        slot.shadow.material.opacity = Math.max(0.25, 1 - lift * 0.9);
        slot.history.unshift(p.clone());
        if (slot.history.length > TRAIL) slot.history.pop();
        const real = slot.history.length;
        if (real < TRAIL) extendAlongVelocity(slot, b);
        paintTrail(slot, Math.hypot(b.vx, b.vy));
        slot.history.length = real;
      });
    },
  };
}
