// Wizard Qualification Tracker coordinating all 4 distinct playable Wizard Modes on SWITCHBACK:
//   1. Glacier Midnight Express (45s 3-ball Mini-Wizard)
//   2. Avalanche Rescue Run (50s 4-ball Mini-Wizard)
//   3. Iron Pass Snowstorm (55s 4-ball Storm Wizard)
//   4. Grand Trans-Alpine Finale (75s 4-ball Grand Wizard)
// Evaluates live qualification rules, launches the highest-priority qualified wizard at the
// Roundhouse or Coal Bunker saucer, and exposes unified status on `getSnapshot().wizards`.
import { GLACIER_MIDNIGHT_CONFIG, createGlacierMidnightExpressWizard } from './glacier-midnight-express-wizard.js';
import { AVALANCHE_RESCUE_WIZARD_CONFIG, createAvalancheRescueRunWizard } from './avalanche-rescue-run-wizard.js';
import { IRON_PASS_SNOWSTORM_CONFIG, createIronPassSnowstormWizard } from './iron-pass-snowstorm-wizard.js';
import { GRAND_TRANS_ALPINE_FINALE_CONFIG, createGrandTransAlpineFinaleWizard } from './grand-trans-alpine-finale-wizard.js';

/** Catalog of all 4 distinct playable Wizard Modes on SWITCHBACK. */
export const WIZARD_MODES = Object.freeze([
  GLACIER_MIDNIGHT_CONFIG,
  AVALANCHE_RESCUE_WIZARD_CONFIG,
  IRON_PASS_SNOWSTORM_CONFIG,
  GRAND_TRANS_ALPINE_FINALE_CONFIG,
]);

export function createWizardQualificationTracker() {
  const glacier = createGlacierMidnightExpressWizard();
  const avalanche = createAvalancheRescueRunWizard();
  const ironPass = createIronPassSnowstormWizard();
  const grandFinale = createGrandTransAlpineFinaleWizard();

  const byId = {
    [GLACIER_MIDNIGHT_CONFIG.id]: glacier,
    [AVALANCHE_RESCUE_WIZARD_CONFIG.id]: avalanche,
    [IRON_PASS_SNOWSTORM_CONFIG.id]: ironPass,
    [GRAND_TRANS_ALPINE_FINALE_CONFIG.id]: grandFinale,
  };

  let activeWizardId = null;

  /** Re-evaluate qualification gates for all 4 wizard modes from live match telemetry. */
  function checkAllQualifications({
    routesCompleted = 0,
    multiballsStarted = 0,
    timetableLegsCompleted = 0,
    bankSweeps = 0,
  } = {}) {
    const newlyQualified = [];
    if (glacier.checkQualification({ routesCompleted, multiballsStarted })) {
      newlyQualified.push(GLACIER_MIDNIGHT_CONFIG);
    }
    if (avalanche.checkQualification({ timetableLegsCompleted, bankSweeps })) {
      newlyQualified.push(AVALANCHE_RESCUE_WIZARD_CONFIG);
    }
    if (ironPass.checkQualification({ multiballsStarted, timetableLegsCompleted })) {
      newlyQualified.push(IRON_PASS_SNOWSTORM_CONFIG);
    }
    const miniDone =
      (glacier.snapshot().completedCount > 0 ? 1 : 0) +
      (avalanche.snapshot().completedCount > 0 ? 1 : 0) +
      (ironPass.snapshot().completedCount > 0 ? 1 : 0);
    if (grandFinale.checkQualification({ routesCompleted, multiballsStarted, miniWizardsCompleted: miniDone })) {
      newlyQualified.push(GRAND_TRANS_ALPINE_FINALE_CONFIG);
    }
    return newlyQualified;
  }

  /** Return the highest-priority currently qualified wizard mode ready to launch. */
  function nextQualifiedWizard() {
    if (activeWizardId) return null;
    if (grandFinale.snapshot().qualified) return GRAND_TRANS_ALPINE_FINALE_CONFIG;
    if (ironPass.snapshot().qualified) return IRON_PASS_SNOWSTORM_CONFIG;
    if (avalanche.snapshot().qualified) return AVALANCHE_RESCUE_WIZARD_CONFIG;
    if (glacier.snapshot().qualified) return GLACIER_MIDNIGHT_CONFIG;
    return null;
  }

  /** Launch a specific wizard mode (or the next qualified one). */
  function start(wizardId = null, currentActiveBalls = 1) {
    if (activeWizardId) return { started: false, ballsToSpawn: 0 };
    const chosenId = wizardId ?? nextQualifiedWizard()?.id ?? null;
    if (!chosenId || !byId[chosenId]) return { started: false, ballsToSpawn: 0 };
    const res = byId[chosenId].start(currentActiveBalls);
    if (res.started) activeWizardId = chosenId;
    return res;
  }

  function onShot(shotId, steamMultiplier = 3) {
    if (!activeWizardId) return null;
    return byId[activeWizardId]?.onShot(shotId, steamMultiplier) ?? null;
  }

  function update(dt, activeBallCount = 1) {
    if (!activeWizardId) return { ended: false };
    const res = byId[activeWizardId].update(dt, activeBallCount);
    if (res.ended) activeWizardId = null;
    return res;
  }

  function forceEnd() {
    if (activeWizardId) byId[activeWizardId]?.forceEnd();
    activeWizardId = null;
  }

  function resetAll() {
    glacier.resetAll();
    avalanche.resetAll();
    ironPass.resetAll();
    grandFinale.resetAll();
    activeWizardId = null;
  }

  function snapshot() {
    const modes = [glacier.snapshot(), avalanche.snapshot(), ironPass.snapshot(), grandFinale.snapshot()];
    const activeMode = activeWizardId ? byId[activeWizardId].snapshot() : null;
    const totalCompleted = modes.reduce((sum, m) => sum + m.completedCount, 0);
    const qualifiedCount = modes.filter((m) => m.qualified).length;
    return {
      totalCatalog: WIZARD_MODES.length,
      active: activeMode !== null,
      activeWizardId,
      activeMode,
      qualifiedCount,
      nextQualifiedId: nextQualifiedWizard()?.id ?? null,
      totalCompleted,
      modes,
    };
  }

  return {
    checkAllQualifications,
    nextQualifiedWizard,
    start,
    onShot,
    update,
    forceEnd,
    resetAll,
    isActive: () => activeWizardId !== null,
    snapshot,
  };
}
