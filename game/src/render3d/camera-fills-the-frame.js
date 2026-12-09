// The camera. The play view looks down the table from the player's end at about 55 degrees so
// the whole cabinet fills the middle of a 16:10 frame at full height, with the mountains and dusk
// sky filling the margins behind the side panels. Named presets frame the screenshot moments:
// the turntable close-up, the drain bridge save, the multiball view and the end-of-run view.
// The camera eases between presets so a mode change never jump-cuts during play.
import * as THREE from 'three';
import { DRAIN, TURNTABLE } from '../table/switchback-table-layout.js';
import { toWorld } from './cabinet-and-gorge-scene.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);

/** Camera presets: eye position, look-at point and vertical field of view. */
export const CAMERA_PRESETS = Object.freeze({
  // The full cabinet: backglass under the headline, flippers and Canyon Drain above the rule strip.
  // A high arcade broadcast angle: the cabinet stays a broad rectangle, flippers and drain in front.
  cover: { eye: v(0, 10.5, 9.2), look: v(0, -1.0, 0.36), fov: 44.5 },
  play: { eye: v(0, 10.5, 9.2), look: v(0, -1.0, 0.36), fov: 44.5 },
  // The whole lit table behind the bonus ticket.
  bonus: { eye: v(0, 11.5, 8.6), look: v(0, -0.6, -0.4), fov: 46 },
  // A pitched three-quarter action view over the crossing ramps, distinct from the straight cover.
  multiball: { eye: v(3.8, 7.6, 9.4), look: v(-0.2, -0.6, 0.9), fov: 48 },
  // Locomotive, headlamp cone, the domes and a ramp-riding ball together.
  switchback: { eye: toWorld(TURNTABLE.x + 12, TURNTABLE.y - 30, 78), look: toWorld(TURNTABLE.x - 1, TURNTABLE.y - 2, 4), fov: 40 },
  'bridge-save': { eye: toWorld(DRAIN.bridge.x + 4, DRAIN.bridge.y - 26, 38), look: toWorld(DRAIN.bridge.x, DRAIN.bridge.y + 5.5, 0), fov: 44 },
  end: { eye: v(0, 12.5, 10.6), look: v(0, 0.4, -1.2), fov: 42 },
});

/** The perspective camera plus preset easing and screen shake. */
export function createCameraRig(aspect = 1.6) {
  const camera = new THREE.PerspectiveCamera(40, aspect, 0.1, 300);
  const eye = CAMERA_PRESETS.play.eye.clone();
  const look = CAMERA_PRESETS.play.look.clone();
  let fov = CAMERA_PRESETS.play.fov;
  let target = CAMERA_PRESETS.play;

  function apply(shake) {
    camera.position.copy(eye);
    if (shake) camera.position.add(new THREE.Vector3(shake.x, shake.y, 0));
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(look);
  }

  return {
    camera,
    /** Ease toward a named preset; `instant` snaps (for screenshots). */
    focus(name, instant = false) {
      target = CAMERA_PRESETS[name] ?? CAMERA_PRESETS.play;
      if (instant) {
        eye.copy(target.eye);
        look.copy(target.look);
        fov = target.fov;
        apply(null);
      }
    },
    setAspect(a) {
      camera.aspect = a;
      // A narrower window widens the field of view so the whole table stays in frame.
      apply(null);
    },
    update(dt, shake) {
      const k = 1 - Math.exp(-dt * 4);
      eye.lerp(target.eye, k);
      look.lerp(target.look, k);
      const wanted = camera.aspect < 1.4 ? target.fov * (1.4 / camera.aspect) : target.fov;
      fov += (wanted - fov) * k;
      apply(shake);
    },
  };
}
