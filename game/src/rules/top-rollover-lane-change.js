// Top rollover lane-change logic & S-U-M-M-I-T end-of-ball bonus multiplier ladder (1x..10x).
// Rolling through the 3 upper lanes (`lane-west`, `lane-summit`, `lane-east`) lights their lamps;
// pressing the left or right flipper shifts the lit lamps left or right so skilled players line up
// an unlit lane beneath a falling ball. Completing top lanes, A-L-P-I-N-E banks, or Station Awards
// climbs the end-of-ball bonus multiplier all the way up to 10x.
import { TOP_LANES } from '../table/switchback-table-layout.js';
import { MULTIPLIER_LIMITS, SCORE_VALUES, scaleBySteam } from './scoring-values.js';

export const SUMMIT_LETTERS = Object.freeze(['S', 'U', 'M', 'M', 'I', 'T']);

/**
 * Manages the top rollover lane switches, classic flipper lane-change cycling, and S-U-M-M-I-T
 * end-of-ball bonus multiplier progression.
 */
export function createTopRolloverLanes(laneDefs = TOP_LANES) {
  const lanes = laneDefs.map((l) => ({
    id: l.id,
    x: l.x,
    y: l.y,
    lit: false,
    flash: 0,
  }));
  const indexById = new Map(lanes.map((l, i) => [l.id, i]));

  const state = {
    bonusMultiplier: MULTIPLIER_LIMITS.bonusMin, // 1x..6x
    summitLettersLit: 1, // starts with 'S' lit (1x), reaches all 6 'S-U-M-M-I-T' at 6x
    completionsThisBall: 0,
    completionsTotal: 0,
    laneChanges: 0,
    skillLaneIndex: 1, // flashing skill-shot lane (default center 'lane-summit')
    completeFlash: 0,
  };

  /** Shift lit rollover lamps left ('left') or right ('right') on flipper button press. */
  function rotate(direction) {
    if (lanes.length < 2) return false;
    const prev = lanes.map((l) => l.lit);
    if (direction === 'left') {
      const first = prev.shift();
      prev.push(first);
      state.skillLaneIndex = (state.skillLaneIndex - 1 + lanes.length) % lanes.length;
    } else if (direction === 'right') {
      const last = prev.pop();
      prev.unshift(last);
      state.skillLaneIndex = (state.skillLaneIndex + 1) % lanes.length;
    } else {
      return false;
    }
    let changed = false;
    for (let i = 0; i < lanes.length; i += 1) {
      if (lanes[i].lit !== prev[i]) changed = true;
      lanes[i].lit = prev[i];
    }
    state.laneChanges += 1;
    return changed;
  }

  /** Called when a ball rolls downward through one of the TOP_LANES sensors. */
  function onLaneRollover(laneId, steamMultiplier = 1) {
    const idx = indexById.get(laneId);
    if (idx === undefined) return null;

    const lane = lanes[idx];
    const wasLit = lane.lit;
    const isSkillLane = idx === state.skillLaneIndex;
    lane.lit = true;
    lane.flash = 0.4;

    const baseRollover = scaleBySteam(SCORE_VALUES.topLaneRollover, steamMultiplier);
    const allLit = lanes.every((l) => l.lit);

    if (!allLit) {
      return {
        laneId,
        wasLit,
        isSkillLane,
        completedSet: false,
        points: baseRollover,
        bonusMultiplier: state.bonusMultiplier,
      };
    }

    // Completed all top rollover lanes! Reset lanes and advance S-U-M-M-I-T bonus multiplier.
    for (const l of lanes) {
      l.lit = false;
      l.flash = 0.7;
    }
    state.completionsThisBall += 1;
    state.completionsTotal += 1;
    state.completeFlash = 1.0;

    const prevMult = state.bonusMultiplier;
    state.bonusMultiplier = Math.min(MULTIPLIER_LIMITS.bonusMax, state.bonusMultiplier + 1);
    state.summitLettersLit = Math.min(SUMMIT_LETTERS.length, state.bonusMultiplier);
    const completePoints = scaleBySteam(SCORE_VALUES.topLaneComplete, steamMultiplier);

    return {
      laneId,
      wasLit,
      isSkillLane,
      completedSet: true,
      multiplierIncreased: state.bonusMultiplier > prevMult,
      bonusMultiplier: state.bonusMultiplier,
      summitLetter: SUMMIT_LETTERS[Math.min(SUMMIT_LETTERS.length - 1, state.summitLettersLit - 1)],
      points: baseRollover + completePoints,
    };
  }

  /** Advance bonus multiplier directly (e.g. from A-L-P-I-N-E standups or Station Awards, up to 10x). */
  function incrementBonusMultiplier(steps = 1) {
    const prev = state.bonusMultiplier;
    state.bonusMultiplier = Math.min(MULTIPLIER_LIMITS.bonusMax, state.bonusMultiplier + Math.max(1, Math.floor(steps)));
    state.summitLettersLit = Math.min(SUMMIT_LETTERS.length, state.bonusMultiplier);
    return {
      increased: state.bonusMultiplier > prev,
      bonusMultiplier: state.bonusMultiplier,
      maxMultiplier: MULTIPLIER_LIMITS.bonusMax,
    };
  }

  function update(dt) {
    state.completeFlash = Math.max(0, state.completeFlash - dt);
    for (const l of lanes) l.flash = Math.max(0, l.flash - dt);
  }

  function resetForNewBall() {
    for (const l of lanes) {
      l.lit = false;
      l.flash = 0;
    }
    state.bonusMultiplier = MULTIPLIER_LIMITS.bonusMin;
    state.summitLettersLit = 1;
    state.completionsThisBall = 0;
    state.skillLaneIndex = 1;
    state.completeFlash = 0;
  }

  function resetAll() {
    resetForNewBall();
    state.completionsTotal = 0;
    state.laneChanges = 0;
  }

  function snapshot() {
    return {
      lanes: lanes.map((l, i) => ({
        id: l.id,
        x: l.x,
        y: l.y,
        lit: l.lit,
        flash: l.flash,
        skillTarget: i === state.skillLaneIndex,
      })),
      summitLetters: SUMMIT_LETTERS.map((letter, i) => ({
        letter,
        lit: i < state.summitLettersLit,
      })),
      bonusMultiplier: state.bonusMultiplier,
      maxMultiplier: MULTIPLIER_LIMITS.bonusMax,
      skillLaneId: lanes[state.skillLaneIndex]?.id ?? null,
      completionsThisBall: state.completionsThisBall,
      completionsTotal: state.completionsTotal,
      completeFlash: state.completeFlash,
    };
  }

  return {
    rotate,
    onLaneRollover,
    incrementBonusMultiplier,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
