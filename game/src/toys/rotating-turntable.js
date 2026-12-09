// The centrepiece: a railway turntable raised on a dressed-stone pier in the middle of the upper
// playfield. The riveted timber deck, its brass rail pair and the ring of brass degree ticks all
// turn to snapshot.headlamp.angle, the direction the headlamp is aiming, so the locomotive on the
// deck always faces the shot that is lit. While it is turning, the pit ring glows.
import * as THREE from 'three';
import { mulberry32 } from '../core/math-and-constants.js';
import { TURNTABLE } from '../table/switchback-table-layout.js';
import { SCALE, paintedTexture, toWorld } from '../render3d/cabinet-and-gorge-scene.js';

const TURN_EASE = 9; // 1/s: the deck follows the rule's angle smoothly, never snapping

function stoneTexture() {
  const rand = mulberry32(11);
  return paintedTexture(512, 128, (g, w, h) => {
    g.fillStyle = '#cbb08e';
    g.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row += 1) {
      for (let x = (row % 2) * -24; x < w; x += 48 + rand() * 20) {
        const shade = 170 + rand() * 50;
        g.fillStyle = `rgb(${shade},${shade * 0.85},${shade * 0.68})`;
        g.fillRect(x + 2, row * 32 + 2, 44, 28);
      }
    }
  });
}

function deckTexture() {
  return paintedTexture(512, 512, (g, w) => {
    g.fillStyle = '#7a4a2a';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 16; i += 1) {
      g.fillStyle = i % 2 ? '#8e5a32' : '#6c3f22';
      g.fillRect(0, i * 32, w, 30);
      g.fillStyle = '#e0ac4c';
      for (let x = 20; x < w; x += 80) g.fillRect(x, i * 32 + 13, 5, 5); // rivet heads
    }
  });
}

/** The turntable toy; `deck` is the rotating group the locomotive rides on. */
export function createTurntable(root) {
  const group = new THREE.Group();
  group.position.copy(toWorld(TURNTABLE.x, TURNTABLE.y, 0));
  const pierH = TURNTABLE.deckHeight * SCALE;
  const pierR = TURNTABLE.pierRadius * SCALE;
  const deckR = TURNTABLE.deckRadius * SCALE;
  const stoneTex = stoneTexture();
  stoneTex.wrapS = THREE.RepeatWrapping;
  stoneTex.repeat.set(3, 1);
  const pier = new THREE.Mesh(new THREE.CylinderGeometry(pierR * 1.05, pierR * 1.2, pierH, 32), new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 }));
  pier.position.y = pierH / 2;
  pier.castShadow = pier.receiveShadow = true;
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd8a548, metalness: 0.85, roughness: 0.3, emissive: 0xffb84a, emissiveIntensity: 0.1 });
  const pit = new THREE.Mesh(new THREE.TorusGeometry(deckR * 1.02, 0.05, 10, 48), rimMat);
  pit.rotation.x = Math.PI / 2;
  pit.position.y = pierH + 0.02;
  group.add(pier, pit);

  const deck = new THREE.Group();
  deck.position.y = pierH + 0.03;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(deckR, deckR, 0.06, 48), new THREE.MeshStandardMaterial({ map: deckTexture(), roughness: 0.6 }));
  disc.castShadow = disc.receiveShadow = true;
  deck.add(disc);
  const railMat = new THREE.MeshStandardMaterial({ color: 0xf0e6d0, metalness: 0.95, roughness: 0.18 });
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(deckR * 2, 0.04, 0.03), railMat);
    rail.position.set(0, 0.05, side * 0.13);
    deck.add(rail);
  }
  const tickMat = new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: 0.7, roughness: 0.3, emissive: 0xffa040, emissiveIntensity: 0.6 });
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(i % 6 === 0 ? 0.14 : 0.07, 0.025, 0.025), tickMat);
    tick.position.set(Math.cos(a) * deckR * 0.92, 0.04, Math.sin(a) * deckR * 0.92);
    tick.rotation.y = -a;
    deck.add(tick);
  }
  group.add(deck);
  root.add(group);
  let angle = null;

  return {
    group,
    deck,
    topY: pierH + 0.06,
    update(snap, dt) {
      const target = snap?.headlamp?.angle ?? -Math.PI / 2;
      if (angle === null) angle = target;
      let diff = target - angle;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      angle += diff * Math.min(1, dt * TURN_EASE);
      deck.rotation.y = angle;
      const turning = Boolean(snap?.headlamp?.turning) || Math.abs(diff) > 0.02;
      rimMat.emissiveIntensity = turning ? 1.4 : 0.1 + (snap?.multiball?.active ? 0.6 : 0);
      tickMat.emissiveIntensity = turning ? 1.5 : 0.6;
    },
    /** The deck's current yaw (radians, table convention). */
    angle: () => angle ?? -Math.PI / 2,
  };
}
