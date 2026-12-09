// Accessibility live-region announcer (#status) and structured gameplay event log.
// Translates key pinball rule events into clear, concise screen-reader announcements while
// throttling repetitive low-priority hits (bumpers/spinners) so critical calls like Bridge Save,
// Tilt Warning, Express Multiball and Game Over are never drowned out.

const HIGH_PRIORITY_EVENTS = new Set([
  'ball-start',
  'lit-shot',
  'bridge-raise',
  'bridge-save',
  'car-locked',
  'multiball-start',
  'jackpot',
  'double-jackpot',
  'super-jackpot',
  'route-complete',
  'wizard-start',
  'tilt-warning',
  'tilt',
  'ball-save',
  'bonus-total',
  'game-over',
  'drill-pass',
]);

function formatAnnouncement(ev) {
  switch (ev.type) {
    case 'ball-start':
      return `Ball ${ev.ballNumber} of ${ev.ballsPerMatch} ready in shooter lane.`;
    case 'lit-shot':
      return `Switchback hit on ${ev.shotId}. Headlamp turns to ${ev.nextLitShot}.`;
    case 'bridge-raise':
      return `Brass Drain Bridge raised for ${ev.duration} seconds. Steam now ${ev.afterMultiplier}x.`;
    case 'bridge-save':
      return 'Brass Drain Bridge saved the ball!';
    case 'kickback':
      return 'Left Canyon Kickback fired!';
    case 'kickback-relight':
      return 'Left Kickback relit.';
    case 'drop-bank-complete':
      return `${ev.bank.toUpperCase()} drop bank completed!`;
    case 'top-lane-complete':
      return `Top Summit lanes complete. End of ball bonus now ${ev.bonusMultiplier}x.`;
    case 'skill-shot':
      return ev.super ? `Super Skill Shot for ${ev.points.toLocaleString()} points!` : `Skill Shot for ${ev.points.toLocaleString()} points!`;
    case 'combo':
      return `Switchback combo ${ev.count}x for ${ev.points.toLocaleString()} points.`;
    case 'car-locked':
      return `${ev.carName} locked at Roundhouse (${ev.lockedCars} of 3).`;
    case 'multiball-start':
      return '3-Ball Express Multiball started! All signals green. Shoot ramps for Jackpot.';
    case 'jackpot':
      return `Express Jackpot! ${ev.points.toLocaleString()} points.`;
    case 'double-jackpot':
      return `Cross-Ramp Double Jackpot! ${ev.points.toLocaleString()} points.`;
    case 'super-jackpot':
      return `Roundhouse Super Jackpot! ${ev.points.toLocaleString()} points.`;
    case 'route-start':
      return `Alpine Route started: ${ev.route.name}. ${ev.route.brief}`;
    case 'route-complete':
      return `Alpine Route complete: ${ev.route.name}!`;
    case 'wizard-start':
      return 'Summit Express Wizard Mode active! All shots gold with 3x Steam floor.';
    case 'tilt-warning':
      return `Danger! Tilt warning ${ev.warnings} of 2.`;
    case 'tilt':
      return 'TILT! Flippers locked and bonus forfeited.';
    case 'ball-save':
      return 'Ball saved! Auto-launching replacement ball.';
    case 'bonus-total':
      return ev.tilted ? 'Ball tilted. Zero bonus.' : `End of ball bonus: ${ev.totalBonus.toLocaleString()} points.`;
    case 'game-over':
      return `Game over. Final score ${ev.score.toLocaleString()}. Grade ${ev.result?.grade ?? 'C'}.`;
    case 'drill-start':
      return `Practice drill: ${ev.drill.title}. ${ev.drill.hint}`;
    case 'drill-pass':
      return `Drill complete: ${ev.drill.title}!`;
    default:
      return null;
  }
}

export function createStatusAnnouncer({ element = null, minIntervalMs = 350, maxLog = 40 } = {}) {
  let targetEl = element;
  let lastAnnouncement = '';
  let lastTimeMs = 0;
  const log = [];

  function resolveElement() {
    if (targetEl) return targetEl;
    if (typeof document !== 'undefined') {
      targetEl = document.getElementById('status');
    }
    return targetEl;
  }

  /** Push a plain text message to the #status live region and internal event log. */
  function announce(message, { urgent = false, nowMs = Date.now() } = {}) {
    if (!message) return false;
    if (!urgent && nowMs - lastTimeMs < minIntervalMs) return false;

    lastAnnouncement = message;
    lastTimeMs = nowMs;
    log.unshift({ message, urgent, timeMs: nowMs });
    if (log.length > maxLog) log.pop();

    const el = resolveElement();
    if (el) {
      el.setAttribute('aria-live', urgent ? 'assertive' : 'polite');
      el.textContent = message;
    }
    return true;
  }

  /** Consume a game event emitted by `createGameRules().onEvent(...)`. */
  function handleEvent(ev) {
    const text = formatAnnouncement(ev);
    if (!text) return false;
    const urgent = ev.type === 'tilt' || ev.type === 'tilt-warning' || ev.type === 'multiball-start' || ev.type === 'game-over';
    return announce(text, { urgent: urgent || HIGH_PRIORITY_EVENTS.has(ev.type) });
  }

  /** Subscribe directly to a `createGameRules` instance. Returns unsubscribe function. */
  function attachToRules(rules) {
    return rules.onEvent(handleEvent);
  }

  return {
    announce,
    handleEvent,
    attachToRules,
    setElement: (el) => { targetEl = el; },
    getLast: () => lastAnnouncement,
    getLog: () => [...log],
  };
}
