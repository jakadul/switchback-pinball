// The signature rule drawn on the table: the freight cars the ball is hauling ride behind it, nose to
// tail along the path the ball just travelled (up ramps too), one car per ramp made. Each car is a
// boxcar in crimson, green, blue or amber with its number painted on the roof, so a still frame
// shows at a glance how long the train is and what a drain would cost.
import * as THREE from 'three';
import { BALL, buildPath, samplePath } from '../core/math-and-constants.js';
import { RAMPS } from '../table/switchback-table-layout.js';
import { FREIGHT } from '../rules/freight-consist-haul-or-deliver.js';
import { SCALE, toWorld } from './cabinet-and-gorge-scene.js';

const CAR_LEN = 5.0; // cm along the track
const CAR_W = 3.3;
const CAR_H = 2.4;
const GAP = 0.6; // coupler gap between cars
const LEAD = 2.6; // ball centre to the first car's front
const BODY_COLOURS = FREIGHT.livery;

/** The roof seen from above: the car's colour, a brass border and its number in the train. */
function roofTexture(i) {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 144;
  const g = c.getContext('2d');
  g.fillStyle = '#1a0d08';
  g.fillRect(0, 0, 96, 144);
  g.fillStyle = BODY_COLOURS[i % BODY_COLOURS.length];
  g.fillRect(7, 7, 82, 130);
  g.strokeStyle = '#ffd27a';
  g.lineWidth = 6;
  g.strokeRect(10, 10, 76, 124);
  g.fillStyle = '#fff6e0';
  g.font = 'bold 78px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(i + 1), 48, 76);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  // The car faces +z (its coupling end toward the ball), so the number is turned to read upright
  // for a player looking up the table.
  tex.center.set(0.5, 0.5);
  tex.rotation = Math.PI;
  return tex;
}

function buildCar(i) {
  const car = new THREE.Group();
  const colour = new THREE.Color(BODY_COLOURS[i % BODY_COLOURS.length]);
  const side = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.45, metalness: 0.15, emissive: colour, emissiveIntensity: 0.3 });
  const roof = new THREE.MeshBasicMaterial({ map: roofTexture(i), toneMapped: false });
  // Box faces: +x, -x, +y (roof), -y, +z, -z.
  const body = new THREE.Mesh(new THREE.BoxGeometry(CAR_W * SCALE, CAR_H * SCALE, CAR_LEN * SCALE), [side, side, roof, side, side, side]);
  body.position.y = (CAR_H / 2 + 0.35) * SCALE;
  // A dark under-frame a little wider than the body, so every car stands off the bright playfield.
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry((CAR_W + 0.7) * SCALE, 0.4 * SCALE, (CAR_LEN + 0.5) * SCALE),
    new THREE.MeshStandardMaterial({ color: 0x140a06, roughness: 0.7 }),
  );
  frame.position.y = 0.3 * SCALE;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.5 * SCALE, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0, toneMapped: false }));
  lamp.position.set(0, (CAR_H + 0.55) * SCALE, CAR_LEN * 0.42 * SCALE);
  const wheelGeo = new THREE.CylinderGeometry(0.6 * SCALE, 0.6 * SCALE, 0.4 * SCALE, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222226, metalness: 0.7, roughness: 0.4 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(sx * (CAR_W / 2 + 0.2) * SCALE, 0.6 * SCALE, sz * CAR_LEN * 0.3 * SCALE);
      car.add(w);
    }
  }
  car.add(frame, body, lamp);
  car.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  car.visible = false;
  return car;
}

/**
 * Walk back along `path` (table points, newest first, starting at the ball) to the point `dist` cm
 * behind the ball. Past the end of the recorded path the track continues straight back along the
 * last direction travelled (or against the ball's velocity), so a freshly placed ball still trails
 * its whole train.
 */
function pointBehind(path, dist, back, out) {
  let left = dist;
  for (let i = 0; i + 1 < path.length; i += 1) {
    const a = path[i];
    const b = path[i + 1];
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (seg < 1e-4) continue;
    if (left <= seg) {
      const t = left / seg;
      out.x = a[0] + (b[0] - a[0]) * t;
      out.y = a[1] + (b[1] - a[1]) * t;
      out.z = a[2] + (b[2] - a[2]) * t;
      return out;
    }
    left -= seg;
  }
  const end = path[path.length - 1];
  out.x = end[0] + back.x * left;
  out.y = end[1] + back.y * left;
  out.z = Math.max(0, end[2] - left * 0.25);
  return out;
}

/** Freight cars added to `root`; update() places them behind the hauling ball from the snapshot. */
export function createFreightCars(root) {
  const cars = Array.from({ length: FREIGHT.maxCars }, (_, i) => buildCar(i));
  // The ramp rails, so a train behind a climbing ball rides the same rails back down to the mouth.
  const rampPaths = new Map(RAMPS.map((r) => [r.id, buildPath(r.points, 10)]));
  const at = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };

  /** The rail behind a ball on a ramp: points from its position back down to the mouth, 1 cm apart. */
  function railBehind(ramp) {
    const path = rampPaths.get(ramp.id);
    if (!path) return [];
    const pts = [];
    for (let d = Math.min(ramp.s, path.length); d > 0; d -= 1) {
      samplePath(path, d, at);
      pts.push([at.x, at.y, at.z]);
    }
    samplePath(path, 0, at);
    pts.push([at.x, at.y, at.z]);
    return pts;
  }
  root.add(...cars);
  const front = { x: 0, y: 0, z: 0 };
  const rear = { x: 0, y: 0, z: 0 };
  const pf = new THREE.Vector3();
  const pr = new THREE.Vector3();
  const back = { x: 0, y: -1 };

  return {
    update(snap) {
      const count = snap?.freight?.cars ?? 0;
      const ball = snap?.balls?.[0];
      cars.forEach((car, i) => {
        car.visible = Boolean(ball) && i < count;
      });
      if (!ball || count === 0) return;
      const path = ball.ramp
        ? [[ball.x, ball.y, ball.z], ...railBehind(ball.ramp)]
        : [[ball.x, ball.y, ball.z], ...(ball.path ?? []).filter((p) => Math.hypot(p[0] - ball.x, p[1] - ball.y) > 0.05)];
      // The direction the track continues behind the recorded path.
      const n = path.length;
      if (n >= 2) {
        const dx = path[n - 1][0] - path[n - 2][0];
        const dy = path[n - 1][1] - path[n - 2][1];
        const len = Math.hypot(dx, dy) || 1;
        back.x = dx / len;
        back.y = dy / len;
      } else {
        const sp = Math.hypot(ball.vx, ball.vy) || 1;
        back.x = -ball.vx / sp;
        back.y = -ball.vy / sp;
      }
      for (let i = 0; i < count; i += 1) {
        const d0 = LEAD + BALL.radius + i * (CAR_LEN + GAP);
        pointBehind(path, d0, back, front);
        pointBehind(path, d0 + CAR_LEN, back, rear);
        toWorld(front.x, front.y, front.z, pf);
        toWorld(rear.x, rear.y, rear.z, pr);
        const car = cars[i];
        car.position.set((pf.x + pr.x) / 2, (pf.y + pr.y) / 2 + 0.02, (pf.z + pr.z) / 2);
        car.lookAt(pf.x, car.position.y + (pf.y - pr.y) / 2, pf.z);
      }
    },
  };
}
