// Operator Audit Summary: aggregates all 7 live telemetry trackers (shot accuracy, flipper zone
// heatmap, ramp velocity histogram, cradle control, drain forensics, switchback streaks, and ball
// timeline) into a single pinball operator audit report exposed via `getSnapshot().telemetry`.
import { computeConductorGrade } from '../modes/conductor-leaderboard-and-grades.js';

/** Build concise, data-backed coaching advice from live match telemetry snapshots. */
export function buildDiagnosticAdvice({ accuracy, heatmap, ramps, control, drains, streaks }) {
  const tips = [];

  if (drains.avoidableCenterDrains > 0) {
    tips.push(`Trigger Brass Bridge Save [B] earlier — ${drains.avoidableCenterDrains} center drain(s) occurred with 2+ Steam available.`);
  }
  if (accuracy.totalMajorHits >= 4 && accuracy.litAccuracyPct < 55) {
    tips.push(`Follow the emerald headlamp beam (${accuracy.litAccuracyPct}% lit conversion) to double Steam climb rate.`);
  }
  if (heatmap.totalContacts >= 6 && heatmap.sweetSpotPct < 35) {
    tips.push(`Trap inlane feeds to hit the mid/sweet-spot flipper zone (${heatmap.sweetSpotPct}% sweet-spot contacts).`);
  }
  if (ramps.totalEntries >= 3 && ramps.viaduct.clearancePct < 60 && ramps.viaduct.entries > 0) {
    tips.push('Stone Viaduct climbs 3.6 cm higher than Trestle — strike slightly farther toward the left flipper tip.');
  }
  if (control.controlRating >= 78) {
    tips.push(`Strong ball control (${control.controlRating}/100 · ${control.controlBand}) — capitalize with Cross-Trestle combos.`);
  }
  if (streaks.bestStreak >= 3) {
    tips.push(`Sharp Switchback rhythm (best ${streaks.bestStreak}-shot streak · ${streaks.highSteamSharePct}% time at 4×+ Steam).`);
  }
  if (!tips.length) {
    tips.push('Follow the rotating locomotive headlamp across ramps to stack Boiler Steam up to 6×.');
  }

  return tips.slice(0, 3);
}

/**
 * Assemble the complete `telemetry` branch of the live game snapshot from all 7 telemetry modules.
 */
export function createOperatorAuditAssembler(trackers) {
  const { accuracy, heatmap, ramps, control, drains, streaks, timeline } = trackers;

  function buildAudit({ score = 0, elapsedSec = 0, routesCompleted = 0, peakSteam = 1, controlSkills = 0, multiballs = 0, wizardRuns = 0 } = {}) {
    const accSnap = accuracy.snapshot();
    const heatSnap = heatmap.snapshot();
    const rampSnap = ramps.snapshot();
    const ctrlSnap = control.snapshot();
    const drainSnap = drains.snapshot();
    const streakSnap = streaks.snapshot();
    const timeSnap = timeline.snapshot(elapsedSec, score);

    const minutes = Math.max(1 / 60, elapsedSec / 60);
    const pointsPerMinute = elapsedSec > 1 ? Math.round(score / minutes) : 0;
    const bridgeSaveEfficiencyPct =
      drainSnap.bridgeSavesLogged + drainSnap.avoidableCenterDrains > 0
        ? Math.round(
            (drainSnap.bridgeSavesLogged / (drainSnap.bridgeSavesLogged + drainSnap.avoidableCenterDrains)) * 100,
          )
        : 100;

    const gradeProjection = computeConductorGrade({
      score,
      routesCompleted,
      peakSteam,
      controlSkills,
      multiballs,
      wizardRuns,
    });

    const advice = buildDiagnosticAdvice({
      accuracy: accSnap,
      heatmap: heatSnap,
      ramps: rampSnap,
      control: ctrlSnap,
      drains: drainSnap,
      streaks: streakSnap,
    });

    return {
      summary: {
        pointsPerMinute,
        avgBallTimeSec: timeSnap.avgBallTimeSec,
        litAccuracyPct: accSnap.litAccuracyPct,
        sweetSpotPct: heatSnap.sweetSpotPct,
        controlRating: ctrlSnap.controlRating,
        controlBand: ctrlSnap.controlBand,
        bridgeSaveEfficiencyPct,
        bestSwitchbackStreak: streakSnap.bestStreak,
        highSteamSharePct: streakSnap.highSteamSharePct,
        projectedGrade: gradeProjection.grade,
        projectedTitle: gradeProjection.title,
        diagnosticAdvice: advice,
      },
      accuracy: accSnap,
      flipperHeatmap: heatSnap,
      rampVelocity: rampSnap,
      cradleControl: ctrlSnap,
      drainForensics: drainSnap,
      switchbackStreaks: streakSnap,
      ballTimeline: timeSnap,
    };
  }

  function resetAll() {
    accuracy.reset();
    heatmap.reset();
    ramps.reset();
    control.reset();
    drains.reset();
    streaks.reset();
    timeline.reset();
  }

  return {
    buildAudit,
    resetAll,
  };
}
