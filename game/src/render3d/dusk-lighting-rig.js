// The dusk lighting rig: a low warm key light from the upper left that rakes long shadows and
// rim highlights across the hardware, a bright lavender-over-peach hemisphere fill so the painted
// playfield stays saturated (never muddy), warm under-rail accents, three dome lights that flash
// with the Steam Domes, and a multiball strobe. Also owns the soft additive glow sprite every
// lamp in the game uses, and the screen-shake offset read from the tilt bob.
import * as THREE from 'three';
import { TABLE } from '../core/math-and-constants.js';
import { POP_BUMPERS } from '../table/switchback-table-layout.js';
import { toWorld } from './cabinet-and-gorge-scene.js';

let glowTex = null;

/** A shared soft round glow texture (white core fading to nothing), built once. */
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.22, 'rgba(255,255,255,0.82)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.32)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

/** An additive glow sprite of `color` and world `size`. */
export function glowSprite(color, size) {
  const mat = new THREE.SpriteMaterial({ map: glowTexture(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false });
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  return s;
}

/** The rig, added to `scene`; update() returns the camera shake offset for this frame. */
export function createLightingRig(scene) {
  const hemi = new THREE.HemisphereLight(0xffd6f0, 0xc87a60, 0.95);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffc68a, 2.5);
  key.position.set(-9, 14, -6);
  key.target.position.set(0, 0, 0.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 7, bottom: -7, near: 1, far: 40 });
  key.shadow.bias = -0.0006;
  key.shadow.radius = 4;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xc8b8ff, 0.75);
  fill.position.set(8, 6, 10);
  scene.add(fill);
  // Cool back rim light: edge-lights the hardware so the table pops forward off the gorge.
  const rim = new THREE.DirectionalLight(0x9a7ad6, 1.4);
  rim.position.set(2, 8, -13);
  scene.add(rim);
  const front = new THREE.PointLight(0xffe2b0, 11, 16, 1.6);
  front.position.set(0, 4.5, 6.5);
  scene.add(front);

  const rails = [-1, 1].map((side) => {
    const l = new THREE.PointLight(0xff9a4a, 6, 7, 1.8);
    l.position.set(side * 2.4, 0.9, 1.2);
    scene.add(l);
    return l;
  });

  const domes = POP_BUMPERS.map((d) => {
    const l = new THREE.PointLight(0xffb84a, 0, 3.2, 2);
    l.position.copy(toWorld(d.x, d.y, 6));
    scene.add(l);
    return l;
  });

  const strobe = new THREE.PointLight(0x39ff7a, 0, 14, 1.5);
  strobe.position.copy(toWorld(TABLE.centerX, 50, 30));
  scene.add(strobe);
  const shake = { x: 0, y: 0 };

  return {
    key,
    hemi,
    update(snap, physics, time) {
      const domeState = physics?.bumpers?.domes ?? [];
      domes.forEach((l, i) => {
        const flash = domeState[i] ? domeState[i].flash : 0;
        l.intensity = 3.6 + flash * 44;
      });
      const mb = snap?.multiball?.active;
      strobe.intensity = mb ? 10 + 8 * Math.max(0, Math.sin(time * 12)) : 0;
      rails.forEach((l, i) => {
        l.intensity = 7.6 + Math.sin(time * 1.3 + i * 2) * 1.2;
      });
      const s = snap?.tilt?.shake;
      shake.x = s ? s.x * 0.02 : 0;
      shake.y = s ? s.y * 0.02 : 0;
      return shake;
    },
  };
}
