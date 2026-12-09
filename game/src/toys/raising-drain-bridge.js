// The Canyon Drain Bridge: a brass post set flush in the deck between the lower flippers. When the
// player burns steam it rises (snapshot.bridge.height, 0..1) to full blocking height, its collar
// glowing emerald, a bright halo ring spreading on the deck and steam wisps curling off it. In
// its last seconds the collar turns amber and blinks so the player knows it is about to drop.
import * as THREE from 'three';
import { DRAIN } from '../table/switchback-table-layout.js';
import { SCALE, toWorld } from '../render3d/cabinet-and-gorge-scene.js';
import { glowSprite } from '../render3d/dusk-lighting-rig.js';

const FULL_HEIGHT = 0.42;
const WISPS = 5;
const EMERALD = new THREE.Color(0x39ff7a);
const AMBER = new THREE.Color(0xffb84a);

/** The bridge toy, added to `root`. */
export function createDrainBridge(root) {
  const base = toWorld(DRAIN.bridge.x, DRAIN.bridge.y, 0);
  const r = DRAIN.bridge.r * SCALE;
  const group = new THREE.Group();
  group.position.copy(base);
  const brass = new THREE.MeshStandardMaterial({ color: 0xe8b450, metalness: 0.95, roughness: 0.2 });
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.6, r * 1.7, 0.03, 24), new THREE.MeshStandardMaterial({ color: 0x3a2a20, metalness: 0.4, roughness: 0.6 }));
  socket.position.y = 0.015;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, FULL_HEIGHT, 24), brass);
  post.castShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), brass);
  const collarMat = new THREE.MeshBasicMaterial({ color: EMERALD.clone(), toneMapped: false });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 1.12, r * 0.18, 8, 24), collarMat);
  collar.rotation.x = Math.PI / 2;
  const haloMat = new THREE.MeshBasicMaterial({ color: EMERALD.clone(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const halo = new THREE.Mesh(new THREE.RingGeometry(r * 2, r * 3.4, 40), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.02;
  const glow = glowSprite(0x39ff7a, 0.9);
  group.add(socket, post, cap, collar, halo, glow);
  const wisps = [];
  for (let i = 0; i < WISPS; i += 1) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    group.add(w);
    wisps.push({ mesh: w, phase: i / WISPS });
  }
  root.add(group);

  return {
    update(snap, time) {
      const b = snap?.bridge;
      const h = Math.max(0, Math.min(1, b?.height ?? 0));
      const top = h * FULL_HEIGHT;
      post.scale.y = Math.max(0.02, h);
      post.position.y = top / 2;
      post.visible = h > 0.01;
      cap.position.y = top;
      collar.position.y = Math.max(0.03, top * 0.8);
      const warning = Boolean(b?.warning);
      const blinkOff = warning && Math.sin(time * 16) < 0;
      collarMat.color.copy(warning ? AMBER : EMERALD);
      collar.visible = h > 0.05 && !blinkOff;
      haloMat.color.copy(warning ? AMBER : EMERALD);
      haloMat.opacity = h * (0.4 + 0.15 * Math.sin(time * 6));
      halo.scale.setScalar(1 + 0.15 * Math.sin(time * 3));
      glow.position.y = top + 0.1;
      glow.material.opacity = h * 0.6;
      glow.material.color.copy(warning ? AMBER : EMERALD);
      for (const w of wisps) {
        const t = (time * 0.7 + w.phase) % 1;
        w.mesh.position.set(Math.sin(t * 6 + w.phase * 7) * 0.08, top + t * 0.7, Math.cos(t * 5) * 0.05);
        w.mesh.scale.setScalar(0.6 + t * 2);
        w.mesh.material.opacity = h * 0.6 * (1 - t);
      }
    },
  };
}
