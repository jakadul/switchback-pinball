// The oversized alpine steam locomotive that rides the turntable: crimson boiler with brass bands,
// a gleaming steam dome, a tall funnel puffing white steam, a cab with warm amber windows, a
// cowcatcher and spoked drive wheels. Its headlamp is a real SpotLight plus a soft additive
// amber light cone that lands on snapshot.headlamp.targetPoint: the shot the player should aim
// for is always the one the engine is lighting.
import * as THREE from 'three';
import { TURNTABLE } from '../table/switchback-table-layout.js';
import { toWorld } from '../render3d/cabinet-and-gorge-scene.js';
import { glowSprite } from '../render3d/dusk-lighting-rig.js';

const PUFFS = 8;
const crimson = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.32, metalness: 0.25 });
const brass = new THREE.MeshStandardMaterial({ color: 0xe8b450, roughness: 0.22, metalness: 0.95 });
const iron = new THREE.MeshStandardMaterial({ color: 0x2a2530, roughness: 0.45, metalness: 0.6 });

function wheel(r) {
  const g = new THREE.Group();
  const tyre = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.16, 8, 20), crimson);
  g.add(tyre);
  for (let i = 0; i < 6; i += 1) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, r * 0.12, r * 0.1), brass);
    spoke.rotation.z = (i / 6) * Math.PI;
    g.add(spoke);
  }
  return g;
}

/** The engine body, built along +x (its nose), about 1.25 world units long. */
function buildEngine() {
  const e = new THREE.Group();
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.78, 24), crimson);
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(0.12, 0.36, 0);
  e.add(boiler);
  for (const x of [-0.18, 0.08, 0.34]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.016, 8, 24), brass);
    band.rotation.y = Math.PI / 2;
    band.position.set(x, 0.36, 0);
    e.add(band);
  }
  const smokebox = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 24), iron);
  smokebox.rotation.z = Math.PI / 2;
  smokebox.position.set(0.56, 0.36, 0);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.32, 16), iron);
  funnel.position.set(0.48, 0.66, 0);
  const funnelLip = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 16), brass);
  funnelLip.rotation.x = Math.PI / 2;
  funnelLip.position.set(0.48, 0.82, 0);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), brass);
  dome.position.set(0.15, 0.52, 0);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.4), crimson);
  cab.position.set(-0.38, 0.45, 0);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.46), crimson);
  const roofRim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.48), brass);
  roofRim.position.set(-0.38, 0.65, 0);
  e.add(roofRim);
  roof.position.set(-0.38, 0.67, 0);
  const windowMat = new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false });
  for (const side of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), windowMat);
    win.position.set(-0.38, 0.52, side * 0.201);
    if (side < 0) win.rotation.y = Math.PI;
    e.add(win);
  }
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.07, 0.34), iron);
  chassis.position.set(0, 0.17, 0);
  const cow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.2, 4), brass);
  cow.rotation.z = -Math.PI / 2;
  cow.rotation.x = Math.PI / 4;
  cow.position.set(0.68, 0.12, 0);
  e.add(smokebox, funnel, funnelLip, dome, cab, roof, chassis, cow);
  for (const x of [-0.32, 0.02, 0.32]) {
    for (const side of [-1, 1]) {
      const w = wheel(x === -0.32 ? 0.1 : 0.12);
      w.position.set(x, 0.13, side * 0.19);
      e.add(w);
    }
  }
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.07, 16), brass);
  lamp.rotation.z = Math.PI / 2;
  lamp.position.set(0.66, 0.6, 0);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), new THREE.MeshBasicMaterial({ color: 0xfff2c0, toneMapped: false }));
  lens.rotation.y = Math.PI / 2;
  lens.position.set(0.7, 0.6, 0);
  e.add(lamp, lens);
  e.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return e;
}

/** The locomotive on `turntable.deck`, its spotlight and light cone in `root`. */
export function createLocomotive(root, turntable) {
  const engine = buildEngine();
  engine.scale.setScalar(1.15);
  engine.position.y = turntable.topY;
  turntable.deck.add(engine);
  const lampLocal = new THREE.Vector3(0.72, 0.6, 0);
  const flare = glowSprite(0xffe2a0, 0.8);
  flare.position.copy(lampLocal);
  engine.add(flare);

  const spot = new THREE.SpotLight(0xffd27a, 60, 14, 0.2, 0.5, 1.2);
  spot.castShadow = false;
  root.add(spot, spot.target);
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const coneGeo = new THREE.CylinderGeometry(0.03, 0.42, 1, 24, 1, true);
  coneGeo.translate(0, -0.5, 0);
  coneGeo.rotateX(-Math.PI / 2); // apex at origin, opening toward +z
  const cone = new THREE.Mesh(coneGeo, coneMat);
  const pool = glowSprite(0xffd27a, 1.3);
  root.add(cone, pool);

  const puffs = [];
  const puffMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, roughness: 1, emissive: 0xffd9c0, emissiveIntensity: 0.25 });
  for (let i = 0; i < PUFFS; i += 1) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), puffMat.clone());
    root.add(p);
    puffs.push({ mesh: p, phase: i / PUFFS });
  }
  const lampWorld = new THREE.Vector3();
  const stackWorld = new THREE.Vector3();
  const aim = new THREE.Vector3();

  return {
    update(snap, time) {
      engine.updateWorldMatrix(true, false);
      lampWorld.copy(lampLocal).applyMatrix4(engine.matrixWorld);
      stackWorld.set(0.48, 0.86, 0).applyMatrix4(engine.matrixWorld);
      const tp = snap?.headlamp?.targetPoint ?? { x: TURNTABLE.x, y: TURNTABLE.y - 20 };
      toWorld(tp.x, tp.y, 0, aim);
      const intensity = snap?.headlamp?.beamIntensity ?? 1;
      spot.position.copy(lampWorld);
      spot.target.position.copy(aim);
      spot.intensity = 40 + intensity * 40;
      cone.position.copy(lampWorld);
      cone.lookAt(aim);
      cone.scale.set(1, 1, lampWorld.distanceTo(aim));
      coneMat.opacity = 0.14 + 0.12 * intensity;
      pool.position.copy(aim).setY(0.08);
      pool.material.opacity = 0.7 + 0.3 * Math.sin(time * 4);
      for (const p of puffs) {
        const t = (time * 0.45 + p.phase) % 1;
        p.mesh.position.set(stackWorld.x + Math.sin(t * 5 + p.phase * 9) * 0.08 - t * 0.25, stackWorld.y + t * 1.3, stackWorld.z + t * 0.2);
        p.mesh.scale.setScalar(0.6 + t * 2.4);
        p.mesh.material.opacity = 0.85 * (1 - t);
      }
    },
  };
}
