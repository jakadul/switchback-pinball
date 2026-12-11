// The camera. The play view looks almost straight down the table (about 72 degrees) so the
// playfield reads like a map: flippers, domes and the Canyon Drain large between the side panels,
// the backbox tucked under the headline. Named presets frame the screenshot moments:
// the turntable close-up, the drain bridge save, the multiball view and the end-of-run view.
// The camera eases between presets so a mode change never jump-cuts during play, and while the
// ball is up on the upper playfield it pushes in low over the turntable, then pulls back as the
// ball comes down to the flippers.
import * as THREE from 'three';
import { DRAIN, TURNTABLE } from '../table/switchback-table-layout.js';
import { toWorld } from './cabinet-and-gorge-scene.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);

/** Camera presets: eye position, look-at point and vertical field of view. */
export const CAMERA_PRESETS = Object.freeze({
  // Near top-down over the lower two thirds: the Steam Domes just under the headline, flippers and
  // Canyon Drain above the rule strip, the playfield as wide as the gap between the side panels.
  play: { eye: v(0, 14.2, 5.94), look: v(0, -1.0, 1.0), fov: 38.5 },
  // Pushed in low over the upper playfield: the turntable, the Steam Domes and the crossing ramps
  // fill the frame as a model railway. Play eases toward it while the ball climbs (followBall).
  upfield: { eye: v(0, 5.6, 5.6), look: v(0, -0.2, -0.9), fov: 50 },
  // The cover is the upfield view: the ball is up on the Stone Viaduct when it is taken.
  cover: { eye: v(0, 5.6, 5.6), look: v(0, -0.2, -0.9), fov: 50 },
  // The whole lit table behind the bonus ticket.
  bonus: { eye: v(0, 11.5, 8.6), look: v(0, -0.6, -0.4), fov: 46 },
  // A pitched three-quarter action view over the crossing ramps, distinct from the straight cover.
  multiball: { eye: v(3.8, 7.6, 9.4), look: v(-0.2, -0.6, 0.9), fov: 48 },
  // Locomotive, headlamp cone, the domes and a ramp-riding ball together.
  switchback: { eye: toWorld(TURNTABLE.x + 12, TURNTABLE.y - 30, 78), look: toWorld(TURNTABLE.x - 1, TURNTABLE.y - 2, 4), fov: 40 },
  'bridge-save': { eye: toWorld(DRAIN.bridge.x + 4, DRAIN.bridge.y - 26, 38), look: toWorld(DRAIN.bridge.x, DRAIN.bridge.y + 5.5, 0), fov: 44 },
  end: { eye: v(0, 12.5, 10.6), look: v(0, 0.4, -1.2), fov: 42 },
});

// Ball height on the table (cm from the flipper end) where the upfield push-in starts and is full.
const UPFIELD_FROM = 50;
const UPFIELD_TO = 72;

/** The perspective camera plus preset easing and screen shake. */
export function createCameraRig(aspect = 1.6) {
  const camera = new THREE.PerspectiveCamera(40, aspect, 0.1, 300);
  const eye = CAMERA_PRESETS.play.eye.clone();
  const look = CAMERA_PRESETS.play.look.clone();
  let fov = CAMERA_PRESETS.play.fov;
  let target = CAMERA_PRESETS.play;
  const blended = { eye: new THREE.Vector3(), look: new THREE.Vector3(), fov };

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
    /**
     * Normal play: blend from the play view toward the upfield view as the ball climbs the table,
     * so the turntable and ramps come close while the ball is up there and the flippers are back in
     * view before it returns to them.
     */
    followBall(ballY) {
      const t = Math.min(1, Math.max(0, (ballY - UPFIELD_FROM) / (UPFIELD_TO - UPFIELD_FROM)));
      const s = t * t * (3 - 2 * t);
      const a = CAMERA_PRESETS.play;
      const b = CAMERA_PRESETS.upfield;
      blended.eye.lerpVectors(a.eye, b.eye, s);
      blended.look.lerpVectors(a.look, b.look, s);
      blended.fov = a.fov + (b.fov - a.fov) * s;
      target = blended;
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
