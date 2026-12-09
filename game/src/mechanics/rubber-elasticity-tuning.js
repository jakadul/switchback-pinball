// Rubber Elasticity Tuning: selectable playfield rubber hardness profiles (Factory Silicone,
// Tournament Firm, Classic Natural), speed-dependent coefficient of restitution curves, and
// live rebound & wear diagnostics for slingshots and rubber posts.
import { clamp } from '../core/math-and-constants.js';

export const RUBBER_PROFILES = Object.freeze({
  'factory-silicone': Object.freeze({
    id: 'factory-silicone',
    label: 'FACTORY SILICONE',
    durometerA: 50,
    postRestitution: 0.78,
    slingRestitution: 0.86,
    flipperRubberGrip: 0.62,
    description: 'Balanced rebound and crisp live-catch absorption tuned for SWITCHBACK default play.',
  }),
  'tournament-firm': Object.freeze({
    id: 'tournament-firm',
    label: 'TOURNAMENT FIRM',
    durometerA: 62,
    postRestitution: 0.84,
    slingRestitution: 0.92,
    flipperRubberGrip: 0.54,
    description: 'Livelier slingshots and posts with faster lateral rebounds for competition pace.',
  }),
  'classic-natural': Object.freeze({
    id: 'classic-natural',
    label: 'CLASSIC NATURAL',
    durometerA: 42,
    postRestitution: 0.72,
    slingRestitution: 0.80,
    flipperRubberGrip: 0.72,
    description: 'High-grip vintage gum rubber that deadens fast rebounds and favors cradles.',
  }),
});

export const RUBBER_PROFILE_IDS = Object.freeze(Object.keys(RUBBER_PROFILES));

/** Evaluate effective restitution at impact velocity (gentle hits absorb more energy). */
export function effectiveRestitution(profile, impactSpeedCmS, surface = 'post') {
  const base = surface === 'sling' ? profile.slingRestitution : profile.postRestitution;
  const speedNorm = clamp(impactSpeedCmS / 260, 0, 1);
  // Real elastomeric hysteresis dips slightly at high velocity compression
  return Number(clamp(base - speedNorm * 0.06, 0.55, 0.95).toFixed(3));
}

/**
 * Create the playfield rubber elasticity and rebound telemetry controller.
 */
export function createRubberElasticityController(initialProfileId = 'factory-silicone') {
  let profileId = RUBBER_PROFILES[initialProfileId] ? initialProfileId : 'factory-silicone';
  const state = {
    postHits: 0,
    slingHitsLeft: 0,
    slingHitsRight: 0,
    impactSpeedSum: 0,
    peakImpactSpeed: 0,
    lastRestitution: RUBBER_PROFILES[profileId].postRestitution,
  };

  function setProfile(id) {
    if (!RUBBER_PROFILES[id]) return null;
    profileId = id;
    return RUBBER_PROFILES[profileId];
  }

  function currentProfile() {
    return RUBBER_PROFILES[profileId];
  }

  function recordRubberImpact(kind, { id = '', speed = 0 } = {}) {
    const spd = Math.max(0, Number(speed) || 0);
    if (kind === 'slingshot') {
      if (id === 'left') state.slingHitsLeft += 1;
      else state.slingHitsRight += 1;
    } else {
      state.postHits += 1;
    }
    state.impactSpeedSum += spd;
    if (spd > state.peakImpactSpeed) state.peakImpactSpeed = spd;
    state.lastRestitution = effectiveRestitution(
      currentProfile(),
      spd,
      kind === 'slingshot' ? 'sling' : 'post',
    );
    return state.lastRestitution;
  }

  function resetStats() {
    state.postHits = 0;
    state.slingHitsLeft = 0;
    state.slingHitsRight = 0;
    state.impactSpeedSum = 0;
    state.peakImpactSpeed = 0;
    state.lastRestitution = currentProfile().postRestitution;
  }

  function snapshot() {
    const profile = currentProfile();
    const totalHits = state.postHits + state.slingHitsLeft + state.slingHitsRight;
    return {
      profileId,
      profile,
      availableProfiles: RUBBER_PROFILE_IDS.map((k) => RUBBER_PROFILES[k]),
      totalHits,
      postHits: state.postHits,
      slingHitsLeft: state.slingHitsLeft,
      slingHitsRight: state.slingHitsRight,
      avgImpactSpeed: totalHits > 0 ? Math.round(state.impactSpeedSum / totalHits) : 0,
      peakImpactSpeed: Math.round(state.peakImpactSpeed),
      lastRestitution: state.lastRestitution,
    };
  }

  return {
    setProfile,
    currentProfile,
    recordRubberImpact,
    resetStats,
    snapshot,
  };
}
