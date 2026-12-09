// Alpine Dispatch Telegraph: deterministic station-to-station dispatch feed and Morse-cadence
// cue generator for the 6 Alpine Routes and Summit Wizard Mode. Logs route departures, stage
// checkpoints, boiler-pressure advisories, low-timer warnings, and manifest stamps for HUD & audit.

const MORSE_PATTERNS = Object.freeze({
  DEPART: '.-.. -.. .',
  CHECKPOINT: '-.-. .... -.-',
  PRESSURE: '.--. ... ..',
  URGENT: '... --- ...',
  COMPLETE: '-.-. .-.. .-.',
  EXPIRED: '-..- .--. -..',
  WIZARD: '.-- .. --..',
});

export const TELEGRAPH_CHANNELS = Object.freeze({
  dispatch: 'ALPINE-DISPATCH',
  boiler: 'BOILER-CONTROL',
  summit: 'SUMMIT-TOWER',
});

/** Build a deterministic telegraph dispatch packet. */
function makePacket({ seq, channel, code, routeId, headline, detail, severity = 'info' }) {
  return Object.freeze({
    seq,
    channel,
    code,
    morse: MORSE_PATTERNS[code] ?? '.- .-',
    routeId: routeId ?? null,
    headline,
    detail,
    severity,
  });
}

/**
 * Create the railway telegraph message ledger attached to `createAlpineRoutesEngine`.
 */
export function createAlpineDispatchTelegraph({ maxEntries = 14 } = {}) {
  const log = [];
  let seq = 0;
  let lastWarningRouteId = null;

  function push(channel, code, routeId, headline, detail, severity = 'info') {
    seq += 1;
    const packet = makePacket({ seq, channel, code, routeId, headline, detail, severity });
    log.unshift(packet);
    if (log.length > maxEntries) log.pop();
    return packet;
  }

  function onRouteDeparted(route) {
    if (!route) return null;
    lastWarningRouteId = null;
    const code = route.telegraphCode ?? route.id.toUpperCase();
    return push(
      TELEGRAPH_CHANNELS.dispatch,
      'DEPART',
      route.id,
      `[${code}] DEPART ${route.name} (${route.elevation})`,
      route.brief,
      'active',
    );
  }

  function onStageCheckpoint(route, stepIndex, nextStep) {
    if (!route) return null;
    const total = route.steps?.length ?? 0;
    return push(
      TELEGRAPH_CHANNELS.dispatch,
      'CHECKPOINT',
      route.id,
      `STAMP ${stepIndex}/${total} · ${route.name}`,
      nextStep ? `NEXT SIGNAL: ${nextStep.label}` : 'FINAL APPROACH CLEAR',
      'progress',
    );
  }

  function onSteamBlocked(route, currentSteam) {
    if (!route) return null;
    return push(
      TELEGRAPH_CHANNELS.boiler,
      'PRESSURE',
      route.id,
      `BOILER LOW FOR ${route.name}`,
      `Need ${route.minSteam}× Steam (currently ${currentSteam}×) — hit lit shots to build pressure.`,
      'warn',
    );
  }

  function onLowTimeAdvisory(route, timeLeftSec) {
    if (!route || lastWarningRouteId === route.id) return null;
    lastWarningRouteId = route.id;
    return push(
      TELEGRAPH_CHANNELS.dispatch,
      'URGENT',
      route.id,
      `10s WARNING · ${route.name}`,
      `${Math.ceil(timeLeftSec)}s remaining on timetable — shoot active signal immediately!`,
      'warn',
    );
  }

  function onRouteCompleted(route, totalPoints, completedCount, totalRoutes) {
    if (!route) return null;
    lastWarningRouteId = null;
    const allDone = completedCount >= totalRoutes;
    return push(
      allDone ? TELEGRAPH_CHANNELS.summit : TELEGRAPH_CHANNELS.dispatch,
      allDone ? 'WIZARD' : 'COMPLETE',
      route.id,
      allDone ? `ALL ${totalRoutes} ROUTES STAMPED — WIZARD READY!` : `ARRIVED ${route.name} · +${totalPoints.toLocaleString()}`,
      allDone ? 'Shoot the Roundhouse scoop to launch Summit Express Wizard Mode!' : `Manifest ${completedCount}/${totalRoutes} lines cleared.`,
      allDone ? 'gold' : 'success',
    );
  }

  function onRouteExpired(route) {
    if (!route) return null;
    lastWarningRouteId = null;
    return push(
      TELEGRAPH_CHANNELS.dispatch,
      'EXPIRED',
      route.id,
      `TIMETABLE MISSED · ${route.name}`,
      'Line held at siding — make any lit ramp to re-dispatch.',
      'warn',
    );
  }

  function reset() {
    log.length = 0;
    seq = 0;
    lastWarningRouteId = null;
  }

  function snapshot() {
    return {
      latest: log[0] ?? null,
      count: seq,
      entries: log.slice(0, 6),
    };
  }

  return {
    onRouteDeparted,
    onStageCheckpoint,
    onSteamBlocked,
    onLowTimeAdvisory,
    onRouteCompleted,
    onRouteExpired,
    reset,
    snapshot,
  };
}
