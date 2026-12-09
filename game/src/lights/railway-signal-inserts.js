// The railway signals that tell the player what is lit. Each of the five shots has a signal mast
// with a lamp head and a flush glass insert in the playfield: emerald green with a big halo when
// the headlamp has picked that shot, signal red when not, all green and blinking in Express
// Multiball. Also the SUMMIT rollover lamps, the KICKBACK and BALL SAVE inserts and the three
// LOCK lamps in front of the Roundhouse. Every lamp reads straight from the game snapshot.
import * as THREE from 'three';
import { TABLE } from '../core/math-and-constants.js';
import { DRAIN, ROUNDHOUSE, SHOTS, TOP_LANES } from '../table/switchback-table-layout.js';
import { toWorld } from '../render3d/cabinet-and-gorge-scene.js';
import { glowSprite } from '../render3d/dusk-lighting-rig.js';

const GREEN = new THREE.Color(0x39ff7a);
const RED = new THREE.Color(0xff3b30);
const DARK = new THREE.Color(0x3a2a30);
const AMBER = new THREE.Color(0xffd27a);

/** A flush round glass insert with a halo; set(on, color) drives it. */
function insert(x, y, radius, root) {
  const mat = new THREE.MeshBasicMaterial({ color: DARK.clone(), toneMapped: false });
  const glass = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), mat);
  glass.rotation.x = -Math.PI / 2;
  glass.position.copy(toWorld(x, y, 0.08));
  const rim = new THREE.Mesh(new THREE.RingGeometry(radius, radius * 1.22, 24), new THREE.MeshStandardMaterial({ color: 0xd8a548, metalness: 0.8, roughness: 0.3 }));
  rim.rotation.x = -Math.PI / 2;
  rim.position.copy(glass.position).setY(0.009);
  const halo = glowSprite(0xffffff, radius * 7);
  halo.position.copy(glass.position).setY(0.12);
  root.add(glass, rim, halo);
  return {
    set(on, color, strength = 1) {
      mat.color.copy(on ? color : DARK);
      halo.material.color.copy(color);
      halo.material.opacity = on ? strength : 0;
    },
  };
}

function signalMast(shot, root) {
  const base = toWorld(shot.signal.x, shot.signal.y, 0);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.85, 8), new THREE.MeshStandardMaterial({ color: 0x2b2b33, metalness: 0.6, roughness: 0.4 }));
  pole.position.set(base.x, 0.42, base.z);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.12), new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.5 }));
  head.position.set(base.x, 0.88, base.z);
  const lampMat = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: DARK.clone(), toneMapped: false }));
  const lamps = lampMat.map((m, i) => {
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.048, 16), m);
    l.position.set(base.x, 0.95 - i * 0.13, base.z + 0.062);
    return l;
  });
  const halo = glowSprite(0x39ff7a, 0.9);
  halo.position.set(base.x, 0.9, base.z + 0.1);
  pole.castShadow = head.castShadow = true;
  root.add(pole, head, ...lamps, halo);
  const glass = insert(shot.signal.x, shot.signal.y - 2.6, 0.13, root);
  return {
    id: shot.id,
    set(lit, blink) {
      const green = lit || blink;
      lampMat[0].color.copy(green ? GREEN : DARK);
      lampMat[1].color.copy(green ? DARK : RED);
      halo.material.color.copy(green ? GREEN : RED);
      halo.material.opacity = green ? 1 : 0.35;
      halo.scale.setScalar(green ? 1.3 : 0.6);
      glass.set(true, green ? GREEN : RED, green ? 1 : 0.4);
    },
  };
}

/** All signal lamps and inserts, added to `root`. */
export function createSignalInserts(root) {
  const masts = SHOTS.map((s) => signalMast(s, root));
  const summit = TOP_LANES.map((l) => insert(l.x, l.y + 3.4, 0.11, root));
  const summitLetters = [0, 1, 2, 3, 4, 5].map((i) => insert(TABLE.centerX - 8.75 + i * 3.5, 98.6, 0.08, root));
  const kickback = insert(1.8, 33, 0.1, root);
  const ballSave = insert(TABLE.centerX, DRAIN.bridge.y + 3.2, 0.14, root);
  const locks = [0, 1, 2].map((i) => insert(ROUNDHOUSE.scoop.x - 1.9 + i * 1.9, ROUNDHOUSE.scoop.y - 3.4, 0.09, root));

  return {
    update(snap, physics, time) {
      const blink = Math.sin(time * 10) > 0;
      const mb = Boolean(snap?.multiball?.allSignalsGreen);
      const signals = snap?.headlamp?.signals ?? {};
      for (const m of masts) m.set(Boolean(signals[m.id]?.lit), mb && blink);
      const lanes = snap?.topLanes?.lanes ?? [];
      summit.forEach((s, i) => s.set(Boolean(lanes[i]?.lit), AMBER, lanes[i]?.skillTarget && blink ? 1 : 0.8));
      const letters = snap?.topLanes?.summitLetters ?? [];
      summitLetters.forEach((s, i) => s.set(Boolean(letters[i]?.lit), AMBER, 0.9));
      kickback.set(Boolean(snap?.kickback?.armed), GREEN, 0.9);
      const save = snap?.tilt;
      ballSave.set(Boolean(save?.ballSaveActive) && (!save.ballSaveBlinking || blink), AMBER, 1);
      const locked = snap?.roundhouse?.lockedCars ?? 0;
      const qualified = snap?.roundhouse?.lockQualified;
      locks.forEach((l, i) => l.set(i < locked || (i === locked && qualified && blink), i < locked ? GREEN : AMBER, 0.9));
    },
  };
}
