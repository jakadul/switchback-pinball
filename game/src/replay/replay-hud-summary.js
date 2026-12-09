// Replay HUD & Telemetry Summary builder for SWITCHBACK's 480Hz deterministic input tape engine.
// Combines live recorder telemetry (`recorded-control-tape.js`) and playback state
// (`tape-playback-driver.js`) into a clean, compact snapshot object at `getSnapshot().replay`.
import { PHYSICS } from '../core/math-and-constants.js';

/** Format tick duration cleanly as `MM:SS.d` from 480Hz tick count. */
export function formatTapeDuration(ticks = 0, hz = PHYSICS.hz) {
  const sec = Math.max(0, ticks / Math.max(1, hz));
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

/**
 * Assemble the unified `snapshot.replay` summary from live recorder and playback driver states.
 */
export function buildReplayHudSummary({ recorder, playback, currentTick = 0 }) {
  const rec = recorder.stateSummary(currentTick);
  const play = playback.snapshot();

  const minutes = Math.max(1 / 60, rec.durationSec / 60);
  const actionsPerMinute = Math.round(rec.eventCount / minutes);
  const mode = play.active ? (play.paused ? 'PLAYBACK PAUSED' : 'PLAYBACK LIVE') : rec.recording ? 'REC 480Hz' : 'STANDBY';
  const timecode = formatTapeDuration(play.active ? play.currentTick : rec.totalTicks, rec.hz);

  return {
    mode,
    hz: rec.hz,
    timecode,
    recording: rec.recording,
    playbackActive: play.active,
    eventCount: rec.eventCount,
    actionsPerMinute,
    actionCounts: rec.actionCounts,
    checksum: play.active ? play.tapeChecksum : rec.checksum,
    lastEvent: rec.lastEvent,
    playback: play,
    banner: play.active
      ? `REPLAY ${timecode} · ${play.dispatchedCount}/${play.totalEvents} INPUTS · ${play.hz}Hz`
      : `TAPE ${mode} · ${timecode} · ${rec.eventCount} INPUTS (${actionsPerMinute}/MIN)`,
  };
}
