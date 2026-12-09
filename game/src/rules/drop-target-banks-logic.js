// S-T-E-A-M (5-drop bank guarding the Roundhouse) and R-A-I-L (4-drop bank lining the left orbit).
// Each bank owns mutable target segments wired into the 240Hz solver: struck targets drop flush
// into the playfield (enabled = false), and clearing a full bank triggers a short mechanical reset
// solenoid plus major gameplay rewards (kickback relight, Roundhouse lock qualification, spinner boost).
import { DROP_BANKS } from '../table/switchback-table-layout.js';
import { createSegmentFamily } from '../physics/fixed-step-collision-solver.js';
import { SCORE_VALUES, STEAM_DELTAS, scaleBySteam } from './scoring-values.js';

export const DROP_BANK_TUNING = Object.freeze({
  resetDelaySec: 0.7, // pause while all targets stay down before the solenoid pops them up
  hitMinSpeed: 10, // impact speed threshold to trip a drop target
  segmentRadius: 0.34,
});

function createBankState(name, defs) {
  const targets = defs.map((d) => ({
    ...d,
    bank: name,
    material: 'target',
    radius: DROP_BANK_TUNING.segmentRadius,
    enabled: true, // physics collider flag read by createSegmentFamily
    down: false,
    flash: 0,
  }));
  return {
    name,
    targets,
    completions: 0,
    resetTimer: 0,
    flash: 0,
  };
}

/**
 * Creates the drop-target rule controller and its 240Hz solver family.
 */
export function createDropBanksLogic(dropBankDefs = DROP_BANKS) {
  const steam = createBankState('steam', dropBankDefs.steam);
  const rail = createBankState('rail', dropBankDefs.rail);
  const banks = { steam, rail };

  const allTargets = [...steam.targets, ...rail.targets];
  const targetById = new Map(allTargets.map((t) => [t.id, t]));
  const family = createSegmentFamily('drop-target', allTargets, { eventSpeed: DROP_BANK_TUNING.hitMinSpeed });

  function raiseBank(bank) {
    for (const t of bank.targets) {
      t.enabled = true;
      t.down = false;
      t.flash = 0.25;
    }
    bank.resetTimer = 0;
  }

  /**
   * Process a 'drop-target' hit event from the 240Hz solver.
   * Returns scoring, steam gain, bank completion info and triggered perks.
   */
  function onTargetHit(targetId, steamMultiplier = 1) {
    const target = targetById.get(targetId);
    if (!target || target.down) return null;

    target.down = true;
    target.enabled = false;
    target.flash = 0.45;

    const bank = banks[target.bank];
    const remaining = bank.targets.filter((t) => !t.down).length;
    const hitPoints = scaleBySteam(SCORE_VALUES.dropTargetHit, steamMultiplier);

    if (remaining === 0) {
      bank.completions += 1;
      bank.resetTimer = DROP_BANK_TUNING.resetDelaySec;
      bank.flash = 1.0;
      const bankBase = bank.name === 'steam' ? SCORE_VALUES.steamBankComplete : SCORE_VALUES.railBankComplete;
      const bonusPoints = scaleBySteam(bankBase, steamMultiplier);
      return {
        bank: bank.name,
        targetId: target.id,
        letter: target.letter,
        points: hitPoints + bonusPoints,
        bankCompleted: true,
        completions: bank.completions,
        steamGain: STEAM_DELTAS.dropBankComplete,
        relightKickback: bank.name === 'steam',
        qualifyLock: bank.name === 'steam',
        boostSpinner: bank.name === 'rail',
        remaining: 0,
      };
    }

    return {
      bank: bank.name,
      targetId: target.id,
      letter: target.letter,
      points: hitPoints,
      bankCompleted: false,
      completions: bank.completions,
      steamGain: STEAM_DELTAS.dropTarget,
      relightKickback: false,
      qualifyLock: false,
      boostSpinner: false,
      remaining,
    };
  }

  function update(dt) {
    const resets = [];
    for (const bank of [steam, rail]) {
      bank.flash = Math.max(0, bank.flash - dt);
      for (const t of bank.targets) t.flash = Math.max(0, t.flash - dt);
      if (bank.resetTimer > 0) {
        bank.resetTimer -= dt;
        if (bank.resetTimer <= 0) {
          raiseBank(bank);
          resets.push(bank.name);
        }
      }
    }
    return resets;
  }

  function resetForNewBall() {
    // Keep partial bank progress across balls unless a reset was mid-flight
    for (const bank of [steam, rail]) {
      if (bank.resetTimer > 0) raiseBank(bank);
    }
  }

  function resetAll() {
    for (const bank of [steam, rail]) {
      raiseBank(bank);
      bank.completions = 0;
      bank.flash = 0;
    }
  }

  function snapshot() {
    const viewBank = (b) => ({
      name: b.name,
      completions: b.completions,
      resetting: b.resetTimer > 0,
      flash: b.flash,
      targets: b.targets.map((t) => ({
        id: t.id,
        letter: t.letter,
        down: t.down,
        flash: t.flash,
        ax: t.ax,
        ay: t.ay,
        bx: t.bx,
        by: t.by,
      })),
    });
    return {
      steam: viewBank(steam),
      rail: viewBank(rail),
      totalCompletions: steam.completions + rail.completions,
    };
  }

  return {
    family,
    onTargetHit,
    update,
    resetForNewBall,
    resetAll,
    snapshot,
  };
}
