// Complete catalog of the 6 original Alpine Railway Routes on SWITCHBACK. Each route defines
// clear, readable shot objectives, a countdown clock, completion bonus, steam reward and the
// headlamp/signal hints shown on the table. Completing all 6 routes (or 3 Express Multiballs)
// unlocks the Summit Night Express Wizard Mode.

export const ALPINE_ROUTES = Object.freeze([
  Object.freeze({
    id: 'timberline-run',
    index: 0,
    name: 'TIMBERLINE RUN',
    elevation: '1,420 m',
    brief: 'Climb the Timber Trestle twice, then whip through Tunnel Orbit.',
    durationSec: 42,
    minSteam: 1,
    completionBonus: 90_000,
    steamReward: 1.0,
    steps: Object.freeze([
      { kind: 'shot', target: 'trestle', label: 'TIMBER TRESTLE' },
      { kind: 'shot', target: 'trestle', label: 'TIMBER TRESTLE' },
      { kind: 'shot', target: 'tunnel', label: 'TUNNEL ORBIT' },
    ]),
  }),
  Object.freeze({
    id: 'gorge-viaduct',
    index: 1,
    name: 'GORGE VIADUCT',
    elevation: '1,680 m',
    brief: 'Cross the Stone Viaduct twice, then clear the Gorge Orbit.',
    durationSec: 42,
    minSteam: 1,
    completionBonus: 100_000,
    steamReward: 1.0,
    steps: Object.freeze([
      { kind: 'shot', target: 'viaduct', label: 'STONE VIADUCT' },
      { kind: 'shot', target: 'viaduct', label: 'STONE VIADUCT' },
      { kind: 'shot', target: 'gorge', label: 'GORGE ORBIT' },
    ]),
  }),
  Object.freeze({
    id: 'snowshed-sprint',
    index: 2,
    name: 'SNOWSHED SPRINT',
    elevation: '1,960 m',
    brief: 'Chain alternating Trestle → Viaduct → Trestle ramps before the drifts close.',
    durationSec: 45,
    minSteam: 1,
    completionBonus: 120_000,
    steamReward: 1.25,
    steps: Object.freeze([
      { kind: 'shot', target: 'trestle', label: 'TIMBER TRESTLE' },
      { kind: 'shot', target: 'viaduct', label: 'STONE VIADUCT' },
      { kind: 'shot', target: 'trestle', label: 'TIMBER TRESTLE' },
    ]),
  }),
  Object.freeze({
    id: 'signal-switchyard',
    index: 3,
    name: 'SIGNAL SWITCHYARD',
    elevation: '2,180 m',
    brief: 'Clear either drop-target bank, then punch two headlamp-lit shots.',
    durationSec: 48,
    minSteam: 1,
    completionBonus: 135_000,
    steamReward: 1.25,
    steps: Object.freeze([
      { kind: 'bank', target: 'any', label: 'S-T-E-A-M OR R-A-I-L BANK' },
      { kind: 'lit-shot', target: 'any-lit', label: 'HEADLAMP LIT SHOT' },
      { kind: 'lit-shot', target: 'any-lit', label: 'HEADLAMP LIT SHOT' },
    ]),
  }),
  Object.freeze({
    id: 'iron-trestle-haul',
    index: 4,
    name: 'IRON TRESTLE HAUL',
    elevation: '2,490 m',
    brief: 'Keep Boiler Steam at 3× or higher while landing 3 ramp/orbit hauls.',
    durationSec: 50,
    minSteam: 3,
    completionBonus: 160_000,
    steamReward: 1.5,
    steps: Object.freeze([
      { kind: 'shot', target: 'trestle', label: 'TRESTLE AT 3×+ STEAM' },
      { kind: 'shot', target: 'viaduct', label: 'VIADUCT AT 3×+ STEAM' },
      { kind: 'shot', target: 'roundhouse', label: 'ROUNDHOUSE AT 3×+ STEAM' },
    ]),
  }),
  Object.freeze({
    id: 'summit-night-mail',
    index: 5,
    name: 'SUMMIT NIGHT MAIL',
    elevation: '2,840 m',
    brief: 'Dispatch the Night Mail: Roundhouse, Trestle, Viaduct, and Top Summit Lanes.',
    durationSec: 55,
    minSteam: 1,
    completionBonus: 200_000,
    steamReward: 2.0,
    steps: Object.freeze([
      { kind: 'shot', target: 'roundhouse', label: 'ROUNDHOUSE DISPATCH' },
      { kind: 'shot', target: 'trestle', label: 'TIMBER TRESTLE' },
      { kind: 'shot', target: 'viaduct', label: 'STONE VIADUCT' },
      { kind: 'top-lane-set', target: 'summit', label: 'TOP SUMMIT LANES' },
    ]),
  }),
]);

export function getRouteById(id) {
  return ALPINE_ROUTES.find((r) => r.id === id) ?? null;
}

/** Return the list of physical shot IDs the active route step wants illuminated on the playfield. */
export function routeStepTargets(step) {
  if (!step) return [];
  if (step.kind === 'shot') return [step.target];
  return [];
}
