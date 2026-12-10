// The camera. The play view stands low at the player's end and looks up the table at about 30
// degrees, so the near end (flippers, slingshots, the Canyon Drain) spans most of a 16:10 frame
// and the upper playfield recedes toward the backbox: the table's art fills the frame like a real
// cabinet seen from the coin door, with the HUD kept to the upper corners. Named presets frame the screenshot moments:
// the turntable close-up, the drain bridge save, the multiball view and the end-of-run view.
// The camera eases between presets so a mode change never jump-cuts during play.
import * as THREE from 'three';
import { DRAIN, TURNTABLE } from '../table/switchback-table-layout.js';
import { toWorld } from './cabinet-and-gorge-scene.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);

/** Camera presets: eye position, look-at point and vertical field of view. */
export const CAMERA_PRESETS = Object.freeze({
  // The full cabinet from the coin door: backglass under the headline, the wide near end with the
  // flippers and the Canyon Drain just above the rule strip, the playfield filling the frame.
  cover: { eye: v(0, 5.6, 9.8), look: v(0, 0, -0.3), fov: 44 },
  play: { eye: v(0, 5.6, 9.8), look: v(0, 0, -0.3), fov: 44 },
  // The whole lit table behind the bonus ticket.
  bonus: { eye: v(0, 11.5, 8.6), look: v(0, -0.6, -0.4), fov: 46 },
  // A low three-quarter view from the right of the coin door, distinct from the straight cover:
  // the whole table still fills the frame, every ball of the multiball in sight.
  multiball: { eye: v(2.6, 6.2, 9.0), look: v(-0.4, 0, -0.6), fov: 44 },
  // The wizard mode from the left of the coin door, mirroring the multiball view.
  wizard: { eye: v(-2.4, 6.0, 9.2), look: v(0.4, 0, -0.6), fov: 44 },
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
