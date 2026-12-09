// Turns game events into sound. Every physics contact and rule event that has a voice is mapped
// here to one of the procedural Web Audio instruments (flippers and rubbers, domes and bells,
// drop targets and locks, rails, steam whistles, drain and bonus jingles, the dusk ambience).
// Nothing plays until the player's first key or click unlocks audio, as browsers require.
import { createAudioBus } from '../audio/audio-context-bus.js';
import { createFlipperAndRubberSounds } from '../audio/flipper-and-rubber-sounds.js';
import { createBrassBellAndChimes } from '../audio/brass-bell-and-bumper-chimes.js';
import { createDropTargetAndLockSounds } from '../audio/drop-target-and-lock-clunk.js';
import { createMetalRailAndRampRoll } from '../audio/metal-rail-and-ramp-roll.js';
import { createSteamWhistleSynth } from '../audio/steam-whistle-synth.js';
import { createDrainTiltAndBonusSounds } from '../audio/drain-tilt-and-bonus-jingle.js';
import { createAlpineDuskAmbience } from '../audio/alpine-dusk-ambience.js';

/** The sound router; `play(event, snapshot)` voices one event, `frame(snapshot)` drives ambience. */
export function createSoundRouter() {
  const bus = createAudioBus();
  const rubber = createFlipperAndRubberSounds(bus);
  const bells = createBrassBellAndChimes(bus);
  const clunks = createDropTargetAndLockSounds(bus);
  const rails = createMetalRailAndRampRoll(bus);
  const whistle = createSteamWhistleSynth(bus);
  const drain = createDrainTiltAndBonusSounds(bus);
  const ambience = createAlpineDuskAmbience(bus);
  let unlocked = false;
  let bonusStep = 0;

  const voices = {
    'flipper-press': (e) => rubber.playFlipperUp(e.side ?? e.id),
    'flipper-release': () => rubber.playFlipperDown(),
    slingshot: (e) => rubber.playSlingshot(e.speed),
    'rubber-post': (e) => rubber.playRubberBounce(e.speed),
    'ball-click': (e) => rubber.playSteelClick(e.speed),
    bumper: (e, s) => bells.playBumperHit(e.id, s?.steam?.multiplier ?? 1),
    'turntable-turn': (e, s) => whistle.playSwitchbackWhistle(s?.steam?.multiplier ?? 1),
    combo: (e) => bells.playSignalChime(e.chain ?? e.length ?? 1),
    'top-lane': (e) => bells.playTopLanePing(e.index ?? 1, false),
    'top-lane-complete': () => bells.playTopLanePing(1, true),
    'spinner-click': (e) => bells.playSpinnerTick(Boolean(e.boosted), e.omega),
    'drop-target': (e) => clunks.playDropTargetHit(e.remaining ?? 3),
    'drop-bank-reset': () => clunks.playBankReset(),
    'car-locked': (e) => clunks.playRoundhouseLock(e.lockedCars ?? 1),
    'bridge-raise': () => clunks.playBridgeRaise(),
    'bridge-save': () => clunks.playBridgeBounce(),
    kickback: () => clunks.playKickbackFire(),
    launch: (e) => clunks.playPlungerLaunch(e.pull ?? 0.7),
    'ramp-enter': (e) => rails.playRampEnter(e.id, e.speed),
    'ramp-made': (e) => rails.playRampLand(e.speed),
    'multiball-start': () => whistle.playMultiballDeparture(),
    'super-jackpot': () => whistle.playJackpotBlast({ superJackpot: true }),
    'wizard-start': () => whistle.playWizardFanfare(),
    drain: () => drain.playDrain(),
    'tilt-warning': (e) => drain.playTiltWarning(e.warnings ?? 1),
    tilt: () => drain.playTiltLockout(),
    'bonus-line': () => drain.playBonusLineTick(bonusStep++),
    'bonus-total': (e) => drain.playBonusTotal(Boolean(e.tilted)),
    'game-over': () => drain.playGameOverJingle(),
    'ball-start': () => { bonusStep = 0; },
  };

  return {
    /** Call from the first user gesture: browsers only allow audio after one. */
    unlock() {
      if (unlocked) return;
      unlocked = true;
      bus.unlock();
      ambience.start();
    },
    play(event, snap) {
      if (!unlocked) return;
      const voice = voices[event.type];
      if (!voice) return;
      try {
        voice(event, snap);
      } catch (err) {
        console.warn('switchback: sound failed for', event.type, err);
      }
    },
    frame(snap) {
      if (!unlocked || !snap) return;
      ambience.update({ steamFillRatio: snap.steam?.fillRatio ?? 0, multiball: Boolean(snap.multiball?.active), active: snap.phase !== 'attract' });
    },
    toggleMute: () => bus.toggleMute(),
  };
}
