// Deterministic left-right zigzag switchback route patterns that a player can learn and master
// with controlled flipper play. Every made ramp or lit shot steps cleanly to the next switchback
// leg across the table, culminating at the Roundhouse scoop to lock a carriage.

export const SWITCHBACK_PATTERNS = Object.freeze({
  // Classic alpine switchback: cross-table ramps alternating with outer orbits into Roundhouse.
  standard: Object.freeze(['trestle', 'viaduct', 'tunnel', 'gorge', 'roundhouse']),
  // High-speed ramp weave used once the player hits 4x+ Steam or during Sprint routes.
  expressWeave: Object.freeze(['trestle', 'viaduct', 'trestle', 'viaduct', 'roundhouse']),
  // Perimeter canyon climb: outer orbits first, then crossing bridges, then Roundhouse.
  canyonClimb: Object.freeze(['tunnel', 'viaduct', 'gorge', 'trestle', 'roundhouse']),
});

const OPPOSITE_SIDE = Object.freeze({
  tunnel: 'viaduct',
  trestle: 'viaduct',
  viaduct: 'trestle',
  gorge: 'trestle',
  roundhouse: 'trestle',
});

export const SHOT_SIDE = Object.freeze({
  tunnel: 'left',
  trestle: 'left',
  roundhouse: 'center',
  viaduct: 'right',
  gorge: 'right',
});

/**
 * Tracks deterministic switchback progression. Completing a full pattern increments `laps` and
 * rotates to the next alpine pattern so experienced players master predictable escalating routes.
 */
export function createSwitchbackSequence(initialPattern = 'standard') {
  const patternNames = Object.keys(SWITCHBACK_PATTERNS);
  let patternIndex = Math.max(0, patternNames.indexOf(initialPattern));
  let stepIndex = 0;
  let laps = 0;
  let consecutiveLit = 0;
  let bestConsecutiveLit = 0;
  let overrideShot = null;

  const currentPatternName = () => patternNames[patternIndex];
  const currentPattern = () => SWITCHBACK_PATTERNS[currentPatternName()];

  function currentTarget() {
    if (overrideShot) return overrideShot;
    return currentPattern()[stepIndex];
  }

  function nextTargetPreview() {
    const seq = currentPattern();
    if (overrideShot) return seq[stepIndex];
    return seq[(stepIndex + 1) % seq.length];
  }

  /**
   * Advance when a shot is made.
   * - Hitting the currently lit switchback shot advances cleanly to the next zigzag leg.
   * - Hitting a ramp that is NOT the lit shot still turns the turntable to the opposite side
   *   ("Every ramp turns the turntable") while resetting the streak counter.
   */
  function onShotMade(shotId, { isRamp = false } = {}) {
    const expected = currentTarget();
    if (shotId === expected) {
      if (overrideShot) {
        overrideShot = null;
      } else {
        stepIndex += 1;
        if (stepIndex >= currentPattern().length) {
          stepIndex = 0;
          laps += 1;
          patternIndex = (patternIndex + 1) % patternNames.length;
        }
      }
      consecutiveLit += 1;
      if (consecutiveLit > bestConsecutiveLit) bestConsecutiveLit = consecutiveLit;
      return {
        matched: true,
        turned: true,
        completedLap: stepIndex === 0 && !overrideShot,
        streak: consecutiveLit,
        nextTarget: currentTarget(),
        pattern: currentPatternName(),
      };
    }

    // Unlit ramp still mechanically turns the turntable toward the opposite switchback shot.
    if (isRamp) {
      const opposite = OPPOSITE_SIDE[shotId] ?? 'roundhouse';
      const seq = currentPattern();
      const idx = seq.indexOf(opposite);
      if (idx >= 0) stepIndex = idx;
      else overrideShot = opposite;
      consecutiveLit = 0;
      return {
        matched: false,
        turned: true,
        completedLap: false,
        streak: 0,
        nextTarget: currentTarget(),
        pattern: currentPatternName(),
      };
    }

    return {
      matched: false,
      turned: false,
      completedLap: false,
      streak: consecutiveLit,
      nextTarget: currentTarget(),
      pattern: currentPatternName(),
    };
  }

  /** Force headlamp to point to a specific shot (e.g., Roundhouse Lock qualified or Drill target). */
  function prioritizeShot(shotId) {
    overrideShot = shotId;
  }

  function clearPriority() {
    overrideShot = null;
  }

  function reset(pattern = 'standard') {
    patternIndex = Math.max(0, patternNames.indexOf(pattern));
    stepIndex = 0;
    laps = 0;
    consecutiveLit = 0;
    overrideShot = null;
  }

  function snapshot() {
    return {
      pattern: currentPatternName(),
      steps: currentPattern(),
      stepIndex,
      target: currentTarget(),
      nextTarget: nextTargetPreview(),
      side: SHOT_SIDE[currentTarget()] ?? 'center',
      laps,
      streak: consecutiveLit,
      bestStreak: bestConsecutiveLit,
      overrideShot,
    };
  }

  return {
    currentTarget,
    nextTargetPreview,
    onShotMade,
    prioritizeShot,
    clearPriority,
    reset,
    snapshot,
  };
}
