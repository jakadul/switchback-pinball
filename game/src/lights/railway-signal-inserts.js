// The railway signals that tell the player what is lit. Each of the five shots has a signal mast
// with a lamp head and a flush glass insert in the playfield: emerald green with a big halo when
// the headlamp has picked that shot, signal red when not, all green and blinking in Express
// Multiball. Also the SUMMIT rollover lamps, the KICKBACK and BALL SAVE inserts and the three
// LOCK lamps in front of the Roundhouse. Every lamp reads straight from the game snapshot.
import * as THREE from 'three';
import { TABLE } from '../core/math-and-constants.js';
import { DRAIN, ROUNDHOUSE, SHOTS, TOP_LANES } from '../table/switchback-table-layout.js';
import { paintedTexture, toWorld } from '../render3d/cabinet-and-gorge-scene.js';
import { glowSprite, glowTexture } from '../render3d/dusk-lighting-rig.js';
import { MEDALLION, MULTIPLIER_ARC } from '../render3d/topo-map-playfield-art.js';
import { PLAYFIELD_INSERTS } from './playfield-insert-catalog.js';

const GREEN = new THREE.Color(0x39ff7a);
const RED = new THREE.Color(0xff3b30);
const DARK = new THREE.Color(0x3a2a30);
const AMBER = new THREE.Color(0xffd27a);
const DIM_GLASS = new THREE.Color(0x6a5a70);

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

/**
 * A big lettered glass insert: the label is painted into the glass, which sits dark until lit,
 * then glows in its colour with a halo. `setLabel` paints the label once it is known.
 */
function labelInsert(x, y, radius, root) {
  const mat = new THREE.MeshBasicMaterial({ color: DARK.clone(), toneMapped: false });
  const glass = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), mat);
  glass.rotation.x = -Math.PI / 2;
  glass.position.copy(toWorld(x, y, 0.1));
  const rim = new THREE.Mesh(new THREE.RingGeometry(radius, radius * 1.16, 32), new THREE.MeshStandardMaterial({ color: 0xd8a548, metalness: 0.8, roughness: 0.3 }));
  rim.rotation.x = -Math.PI / 2;
  rim.position.copy(glass.position).setY(0.011);
  const halo = glowSprite(0xffffff, radius * 5);
  halo.position.copy(glass.position).setY(0.14);
  root.add(glass, rim, halo);
  let label = null;
  return {
    setLabel(text) {
      if (text === label) return;
      label = text;
      mat.map = fittedLabel(text);
      mat.needsUpdate = true;
    },
    set(on, color, strength = 1) {
      mat.color.copy(on ? color : DIM_GLASS);
      halo.material.color.copy(color);
      halo.material.opacity = on ? strength : 0;
    },
  };
}

/** White glass with the label in dark ink, its font shrunk until the word fits inside the circle. */
function fittedLabel(text) {
  return paintedTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.48, 0, Math.PI * 2);
    g.fill();
    let size = 120;
    g.font = `900 ${size}px "Arial Narrow", "Avenir Next Condensed", sans-serif`;
    while (size > 24 && g.measureText(text).width > w * 0.82) {
      size -= 4;
      g.font = `900 ${size}px "Arial Narrow", "Avenir Next Condensed", sans-serif`;
    }
    g.fillStyle = '#1a1020';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + size * 0.04);
  });
}

/** The longest word of a route's name: its medallion label (TIMBERLINE RUN → TIMBERLINE). */
const medallionWord = (name) => String(name).split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), '');

/** The Alpine Route compass (six route medallions around the WIZARD hub) and the 2×–6× arc. */
function compassInserts(root) {
  const unit = MEDALLION.insertRadius * 0.1;
  const routes = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 3;
    return labelInsert(MEDALLION.x + Math.cos(a) * MEDALLION.ringRadius, MEDALLION.y + Math.sin(a) * MEDALLION.ringRadius, unit, root);
  });
  const hub = labelInsert(MEDALLION.x, MEDALLION.y, MEDALLION.hubRadius * 0.1, root);
  hub.setLabel('WIZARD');
  const mid = (MULTIPLIER_ARC.xs.length - 1) / 2;
  const multipliers = MULTIPLIER_ARC.xs.map((x, i) => {
    const lift = MULTIPLIER_ARC.rise * (1 - ((i - mid) / mid) ** 2);
    const ins = labelInsert(x, MULTIPLIER_ARC.y + lift, MULTIPLIER_ARC.radius * 0.1, root);
    ins.setLabel(`${i + 2}×`);
    return ins;
  });
  return {
    update(snap, blink) {
      const manifest = snap?.routes?.manifest ?? [];
      routes.forEach((ins, i) => {
        const r = manifest[i];
        if (r) ins.setLabel(medallionWord(r.name));
        if (r?.completed) ins.set(true, GREEN, 1);
        else if (r?.active) ins.set(blink, AMBER, 0.9);
        else ins.set(false, AMBER);
      });
      const wiz = snap?.wizard;
      hub.set(Boolean(wiz?.active) || (Boolean(wiz?.qualified) && blink) || !wiz?.qualified, AMBER, wiz?.qualified || wiz?.active ? 1 : 0.35);
      const mult = snap?.steam?.multiplier ?? 1;
      multipliers.forEach((ins, i) => ins.set(mult >= i + 2, mult === i + 2 ? GREEN : AMBER, mult === i + 2 ? 1 : 0.7));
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

/**
 * One LED bead per entry in the playfield insert registry: a small lamp disc plus an additive
 * halo, each drawn as a single InstancedMesh (two draw calls for every lamp). Each frame the
 * bead takes its registry colour when the insert's own isLit(snap) says so, dark glass otherwise.
 */
function ledBeads(root) {
  const count = PLAYFIELD_INSERTS.length;
  const beadGeo = new THREE.CircleGeometry(0.05, 12);
  beadGeo.rotateX(-Math.PI / 2);
  const haloGeo = new THREE.CircleGeometry(0.22, 16);
  haloGeo.rotateX(-Math.PI / 2);
  const beads = new THREE.InstancedMesh(beadGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), count);
  const halos = new THREE.InstancedMesh(haloGeo, new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), count);
  const m = new THREE.Matrix4();
  const colors = PLAYFIELD_INSERTS.map((ins) => new THREE.Color(ins.color));
  // Idle backlight: an unlit insert still glows faintly in its own hue (glass over a dim LED),
  // so the whole board reads as a lit colour field, not a dark one. Lit inserts blaze at full.
  const colorsDim = colors.map((c) => c.clone().multiplyScalar(0.24));
  const haloDim = colors.map((c) => c.clone().multiplyScalar(0.14));
  PLAYFIELD_INSERTS.forEach((ins, i) => {
    const p = toWorld(ins.x, ins.y, 0.16);
    m.makeTranslation(p.x, p.y, p.z);
    beads.setMatrixAt(i, m);
    m.makeTranslation(p.x, p.y + 0.01, p.z);
    halos.setMatrixAt(i, m);
    beads.setColorAt(i, colorsDim[i]);
    halos.setColorAt(i, haloDim[i]);
  });
  root.add(beads, halos);
  return {
    update(snap) {
      if (!snap) return;
      PLAYFIELD_INSERTS.forEach((ins, i) => {
        let lit = false;
        try {
          lit = Boolean(ins.isLit(snap));
        } catch {
          lit = false; // an insert whose state is not in this snapshot stays dark
        }
        beads.setColorAt(i, lit ? colors[i] : colorsDim[i]);
        halos.setColorAt(i, lit ? colors[i] : haloDim[i]);
      });
      beads.instanceColor.needsUpdate = true;
      halos.instanceColor.needsUpdate = true;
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
  const compass = compassInserts(root);
  const leds = ledBeads(root);

  return {
    update(snap, physics, time) {
      const blink = Math.sin(time * 10) > 0;
      compass.update(snap, blink);
      leds.update(snap);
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
