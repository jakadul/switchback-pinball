// Score badges and hero callouts for the screenshot scenes. Every figure comes from what the
// rules actually produced: score events recorded while the scene was played, the game's own
// callouts, or a live payout computed from scoring-values.js at the live steam multiplier.
// Nothing here invents a number; a scene with no qualifying event simply shows no badge.
import { TABLE } from '../core/math-and-constants.js';
import { POP_BUMPERS, SHOTS } from '../table/switchback-table-layout.js';
import { SCORE_VALUES, scaleBySteam } from '../rules/scoring-values.js';

const NUMBER = new Intl.NumberFormat('en-US');
export const fmt = (n) => NUMBER.format(Math.round(n));

/**
 * Listen to a rules instance from the start of a scene: the last dome that scored and its
 * payout, a running score total (for "what did that shot pay"), and jackpot payouts.
 */
export function watchScores(rules) {
  const seen = { lastDome: null, lastDomePoints: 0, pendingDome: null, sum: 0, jackpot: 0, jackpotSource: '' };
  rules.onEvent((e) => {
    if (e.type === 'bumper') seen.pendingDome = e.id;
    if (e.type !== 'score') return;
    seen.sum += e.points;
    if (e.source === 'bumper' && seen.pendingDome) {
      seen.lastDome = seen.pendingDome;
      seen.lastDomePoints = e.points;
    }
    if (/jackpot/i.test(String(e.source ?? ''))) {
      seen.jackpot = e.points;
      seen.jackpotSource = String(e.source);
    }
  });
  return seen;
}

/** Points scored while `fn` runs, measured from the recorded score events. */
export function pointsDuring(scores, fn) {
  const before = scores.sum;
  fn();
  return scores.sum - before;
}

const shotLabel = (id) => SHOTS.find((s) => s.id === id)?.label ?? String(id).toUpperCase();

/**
 * The badges for a staged scene. Hero callouts are pinned to a screen position (fractions of the
 * frame) chosen to sit clear of the flippers, drain and locomotive; small badges pin to the table.
 */
export function popupsFor(shot, rules, scores) {
  const s = rules.getSnapshot();
  const mult = s.steam.multiplier;
  const ball = s.balls[0];
  const out = [];
  if (shot === 'cover') {
    // The cover's hero line rides in the top banner; on the table only compact pills, set beside
    // their hardware: the last Steam Dome that paid, and the ramp the ball is climbing right now.
    const dome = POP_BUMPERS.find((d) => d.id === scores.lastDome);
    if (dome && scores.lastDomePoints) out.push({ text: `+${fmt(scores.lastDomePoints)}`, tone: 'gold', size: 'sm', x: dome.x, y: dome.y + 3, z: 12 });
    const rampId = ball?.ramp?.id;
    if (rampId) {
      const base = s.headlamp.litShotId === rampId ? SCORE_VALUES.litShotBase : rampId === 'summitSpiral' ? SCORE_VALUES.summitSpiralRamp : SCORE_VALUES.unlitRamp;
      const outward = ball.x > TABLE.centerX ? 1 : -1;
      out.push({ text: `${shotLabel(rampId).split(' ').pop()} +${fmt(scaleBySteam(base, mult))}`, tone: 'green', size: 'sm', x: ball.x + outward * 4.5, y: ball.y - 7, z: 4 });
    }
  } else if (shot === 'switchback' && scores.shotPoints) {
    out.push({ tone: 'hero', text: `SWITCHBACK! +${fmt(scores.shotPoints)}`, sub: `TURNTABLE → ${shotLabel(s.headlamp.litShotId)} LIT · ×${mult}`, screen: { x: 0.5, y: 0.66 } });
  } else if (shot === 'bridge-save') {
    const saved = (s.callouts ?? []).find((c) => c.code === 'bridge-save');
    out.push({ tone: 'hero', text: 'BALL SAVED!', sub: saved?.points ? `BRASS BRIDGE · +${fmt(saved.points)}` : 'BRASS BRIDGE', screen: { x: 0.5, y: 0.2 } });
  } else if (shot === 'multiball' && scores.jackpot) {
    out.push({ tone: 'jackpot', text: `${s.activeBallCount}-BALL MULTIBALL`, sub: `JACKPOT +${fmt(scores.jackpot)}`, screen: { x: 0.5, y: 0.165 } });
  } else if (shot === 'wizard' && s.wizards?.active) {
    // The live wizard mode: its name, its place among the four, its lamps and what it has paid.
    const w = s.wizards;
    const m = w.activeMode;
    const n = (w.modes ?? []).findIndex((x) => x.id === m.id) + 1;
    out.push({
      tone: 'jackpot',
      text: m.name,
      sub: `WIZARD MODE ${n} OF ${w.totalCatalog} · ${s.activeBallCount} BALLS · LAMPS ${m.lampsCleared}/${m.lampsNeeded} · +${fmt(m.roundScore)}`,
      screen: { x: 0.5, y: 0.165 },
    });
  }
  return out;
}
