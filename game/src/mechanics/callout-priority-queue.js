// Callout Priority Queue: authentic pinball DMD / banner callout scheduler with 4 severity
// tiers (critical > high > medium > low), hold durations, preemption rules, and a clean recent
// history ring buffer so major events (Wizard, Multiball, Tilt, Jackpots) are never buried.

export const CALLOUT_PRIORITIES = Object.freeze({
  tilt: { tier: 'critical', weight: 100, holdSec: 3.4 },
  'wizard-start': { tier: 'critical', weight: 98, holdSec: 3.6 },
  'multiball-start': { tier: 'critical', weight: 95, holdSec: 3.2 },
  'super-jackpot': { tier: 'high', weight: 88, holdSec: 2.8 },
  'grand-summit-payout': { tier: 'high', weight: 90, holdSec: 3.0 },
  'double-jackpot': { tier: 'high', weight: 84, holdSec: 2.6 },
  jackpot: { tier: 'high', weight: 80, holdSec: 2.4 },
  'route-complete': { tier: 'high', weight: 82, holdSec: 2.8 },
  'bridge-save': { tier: 'high', weight: 80, holdSec: 2.4 },
  'bridge-raise': { tier: 'high', weight: 76, holdSec: 2.2 },
  'tilt-warning': { tier: 'high', weight: 85, holdSec: 2.2 },
  'wizard-ready': { tier: 'high', weight: 78, holdSec: 2.6 },
  'car-locked': { tier: 'medium', weight: 68, holdSec: 2.2 },
  'super-skill-shot': { tier: 'medium', weight: 72, holdSec: 2.4 },
  'skill-shot': { tier: 'medium', weight: 65, holdSec: 2.0 },
  'bank-complete': { tier: 'medium', weight: 64, holdSec: 2.0 },
  'lit-shot': { tier: 'medium', weight: 58, holdSec: 1.8 },
  combo: { tier: 'medium', weight: 62, holdSec: 1.8 },
  challenge: { tier: 'medium', weight: 60, holdSec: 2.2 },
  'ball-save': { tier: 'medium', weight: 70, holdSec: 2.0 },
  'route-start': { tier: 'medium', weight: 56, holdSec: 2.0 },
  'route-expired': { tier: 'low', weight: 40, holdSec: 1.6 },
  kickback: { tier: 'medium', weight: 55, holdSec: 1.8 },
  'kickback-relight': { tier: 'low', weight: 46, holdSec: 1.6 },
  'live-catch': { tier: 'low', weight: 45, holdSec: 1.5 },
  'drop-catch': { tier: 'low', weight: 45, holdSec: 1.5 },
  'post-pass': { tier: 'low', weight: 45, holdSec: 1.5 },
  'top-lane-complete': { tier: 'low', weight: 44, holdSec: 1.6 },
  'orbit-loop': { tier: 'low', weight: 48, holdSec: 1.6 },
});

const DEFAULT_META = Object.freeze({ tier: 'low', weight: 35, holdSec: 1.5 });

/**
 * Create a deterministic pinball callout priority scheduler.
 */
export function createCalloutPriorityQueue({ maxPending = 8, maxHistory = 12 } = {}) {
  let active = null;
  let activeLeftSec = 0;
  const pending = [];
  const history = [];
  let totalEnqueued = 0;
  let totalPreempted = 0;

  function enqueue({ code, title, subtitle = '', points = 0, time = 0 }) {
    const meta = CALLOUT_PRIORITIES[code] ?? DEFAULT_META;
    const item = {
      code,
      title,
      subtitle,
      points,
      time,
      tier: meta.tier,
      weight: meta.weight,
      holdSec: meta.holdSec,
    };
    totalEnqueued += 1;
    history.unshift(item);
    if (history.length > maxHistory) history.pop();

    if (!active || item.weight >= active.weight) {
      if (active && item.weight > active.weight) totalPreempted += 1;
      active = item;
      activeLeftSec = item.holdSec;
      return { shownNow: true, item };
    }

    pending.push(item);
    pending.sort((a, b) => b.weight - a.weight || a.time - b.time);
    if (pending.length > maxPending) pending.pop();
    return { shownNow: false, item };
  }

  function update(dt) {
    if (!active) return;
    activeLeftSec = Math.max(0, activeLeftSec - dt);
    if (activeLeftSec === 0) {
      if (pending.length > 0) {
        active = pending.shift();
        activeLeftSec = active.holdSec;
      } else {
        active = null;
      }
    }
  }

  function reset() {
    active = null;
    activeLeftSec = 0;
    pending.length = 0;
    history.length = 0;
  }

  function snapshot() {
    return {
      active,
      activeLeftSec: Number(activeLeftSec.toFixed(2)),
      pendingCount: pending.length,
      totalEnqueued,
      totalPreempted,
      recent: history.slice(0, 6),
    };
  }

  return {
    enqueue,
    update,
    reset,
    snapshot,
  };
}
