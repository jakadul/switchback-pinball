# SWITCHBACK — Alpine Express 3D Pinball

[![Bounty](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![Rank](https://make.fun/badge/best-pinball-game-20261208-1600/jakadul/switchback-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![Reward](https://make.fun/badge/best-pinball-game-20261208-1600/jakadul/switchback-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

Built for the [make.fun Best Pinball Game Bounty](https://make.fun/bounty/best-pinball-game-20261208-1600).

**Every ramp couples a freight car: haul the train into the Roundhouse before the ball drains.**

SWITCHBACK is a 3D alpine mountain railway pinball table running offline in the browser on a deterministic **480 Hz** fixed-step collision solver (8 substeps per 60 Hz frame), Three.js 3D dusk-gorge cabinet visuals, and **14 procedural Web Audio instruments** — zero network requests and zero external asset dependencies.

---

## Signature Pinball Mechanic

1. **The Ball Hauls a Freight Train (haul or deliver)**: Every ramp made couples one more numbered freight car behind the ball, up to **8 cars**, and they ride behind it on the playfield and up the ramp rails. Car *k* carries `k × 40,000` of cargo, so a 6-car train carries `840,000`. Shoot the **Roundhouse** to take delivery: the whole load pays out at the live Steam multiplier (`840,000 × 6 = 5,040,000`). Drain the last ball with cars in tow and the train is a **runaway**: the load is lost and the end screen counts it (`CARS RUN AWAY`). Every ramp is a choice: couple one more car, or turn for the Roundhouse and bank it.
2. **Rotating Locomotive Turntable & Headlamp**: Every completed ramp mechanically pivots the central locomotive turntable (`x = 24.3, y = 70.5 cm`) and sweeps its emerald headlamp onto the next Switchback zigzag shot (`Tunnel Orbit`, `Timber Trestle`, `Roundhouse`, `Stone Viaduct`, `Gorge Orbit`).
3. **Boiler Steam Pressure (`1×`–`6×`)**: Following the lit headlamp builds Boiler Steam up to **6×** global scoring multiplier (`25,000 × Steam` per lit shot). Steam vents gradually when idle, rewarding controlled, deliberate shot chains.
4. **Burn Steam Brass Bridge Save (`[B]` / `[E]` / `[W]`)**: Trade **2 Steam bars** at any moment to pneumatically raise the Brass Drain Bridge post between the flippers (`0.18 s` rise time, `8.0 s` active hold). Every rebound pays `10,000` and keeps your ball alive at the direct cost of multiplier pressure.

---

## Features & Table Spec

| Category | Specification |
| --- | --- |
| **Physics Engine** | Deterministic **480 Hz** fixed-step solver (`dt = 1/480 s`, 8 substeps per 60 Hz frame, up to 8 micro-steps), `6.5°` playfield slope, `27 mm` (`1.35 cm` radius) solid steel ball (`5/7` rolling inertia factor), live catch, drop catch, cradle & post-pass detection, plus deterministic **480 Hz Input Tape Recorder & Playback** |
| **Playfield Hardware** | `52 × 104 cm` cabinet (`48.6 cm` main playfield + shooter lane), **3 flippers** (Left, Right, Upper Express at `y = 68 cm`), **3 elevated 3D ramps** (`Timber Trestle` to `7.6 cm`, `Stone Viaduct` to `11.2 cm`, and `Summit Spiral` wireform to `12.4 cm`), **5 Steam Dome pop bumpers** (3 main boiler domes + 2 Upper Signal Bumpers), **2 kickout saucers** (`Roundhouse Scoop` + `Coal Bunker Saucer`), **2 orbit spinners** (`Tunnel Signal Spinner` + `Gorge Canyon Spinner`), **9 drop targets** (`S-T-E-A-M` 5 + `R-A-I-L` 4), **6 standup targets** (`A-L-P-I-N-E`), **3 top S-U-M-M-I-T rollover lanes**, **2 slingshots**, Canyon Kickback, Brass Drain Bridge, and **94 individually addressed playfield LED inserts** driven live from match state |
| **24 Named Shots & 96 Named Combos** | **24 Named Shots** mapped 1-to-1 to real playfield triggers and **96 Named Alpine Railway Combos** (24 core 2-shot + 24 core 3-shot + 24 expanded hardware 2-/3-shot + **24 legendary 4-shot Grand Switchback chains** including *Grand Trans-Alpine Quartet*, *Four-Peak Switchback Crown*, *Triple Helix Sovereign*, *Iron Zigzag*, *Summit Spiral Switch*) with dynamic ramp-extended timing window & chain escalation up to `4.0×` |
| **72 Alpine Route Legs (12 Lines) & 72 Station Awards** | **12 Alpine Mountain Railway Lines** (*Timberline Run*, *Gorge Viaduct*, *Snowshed Sprint*, *Signal Switchyard*, *Iron Trestle Haul*, *Summit Night Mail*, *Glacier Cogwheel*, *Chamois Switchyard*, *Edelweiss Viaduct*, *Avalanche Snowplow*, *Midnight Mail Coach*, *Trans-Alpine Express*) spanning **72 playable station legs** (`1,120 m` → `4,480 m`) with **72 real Station Awards** granting instant payouts, Steam surges, `+1×` Bonus steps, Kickback relights, Lock qualifications, Ball Save grace, Bridge Charge, and Spinner overdrive |
| **12 Playable Multiball Modes** | *Roundhouse 3-Ball Express*, *Coal Bunker 2-Ball Stoker*, *Overpressure 3-Ball Steam Frenzy*, *Switchyard Crossing 4-Ball*, *Avalanche Rescue 4-Ball*, *Grand Trans-Alpine 4-Ball Wizard*, *Timber Trestle Twin-Boiler 2-Ball*, *Stone Viaduct Archway 3-Ball*, *Summit Spiral Overdrive 3-Ball*, *Alpine Standup Stampede 3-Ball*, *Gorge Spinner Whirlwind 4-Ball*, and *Night Mail Express 4-Ball* — with Ramp Jackpots, `2×` Cross-Ramp Double Jackpots, and Saucer Super Jackpots |
| **4 Distinct Wizard Modes** | *Glacier Midnight Express* (45 s 3-ball mini-wizard), *Avalanche Rescue Run* (50 s 4-ball mini-wizard), *Iron Pass Snowstorm* (55 s 4-ball storm wizard with `3×` Steam floor and double cross-ramp storm jackpots), and *Grand Trans-Alpine Finale* (75 s 4-ball 4-stage grand finale with `4×` Steam floor and `500,000 × Steam` Grand Finale Payouts) |
| **36 Practice Shot Drills** | Dedicated real-physics 480 Hz training drills across Core, Advanced, and Master packs covering Forehand Trestle, Backhand Viaduct, Summit Spiral Wireform, Backhand Summit Spiral, Coal Bunker Saucer, Dual Saucer Transfer, `A-L-P-I-N-E` Standups, Gorge Spinner Whip, 4-Ball Multiball Control, Multiball Traffic Separation, 4-Ball Wizard Survival, Grand 4-Shot Combo, Upper Flipper Trap & Transfer, Drop-Catch Recovery, Slingshot Nudge Control, Upper Signal Dome Churn, and the 6-Ramp Trans-Alpine Marathon with par time & 3-star grading |
| **80 Alpine Trophies, 36 Conductor Ranks & 10× Bonus** | **80 Playable Alpine Trophies & Achievements** (16 core table challenges + 24 core mastery trophies + 40 grand mastery trophies across Bronze/Silver/Gold/Platinum), **36 Conductor Ranks** from *Apprentice Oiler* up to **25,000,000** *Supreme Trans-Alpine Sovereign*, and a **10× End-of-Ball Bonus Multiplier Ladder** with `8×+` Bonus Hold carry-over |
| **Live Telemetry & Service Menu** | Real-time Shot Accuracy, Flipper Bat Zone Heatmap (Base/Mid/Sweet/Tip), 3-Ramp Velocity Histogram, Cradle Control Rating, Drain Forensics, Switchback Streak & Steam Dwell analytics, 50V Solenoid Coil Profiler, Rubber Elasticity Profiles, and **3 Operator Presets** (Standard Arcade, IFPA Tournament, Alpine Express 5-Ball) |
| **Procedural Web Audio** | **14 Web Audio instruments**: flipper/rubber snaps, brass dome bells, steam whistle chords, turntable gear-motor hum, drop-target clunks, scoop solenoid kicker, metal wireform roll, wooden cabinet replay knocker, 60 Hz tilt relay buzz, Summit brass fanfare, high-score victory melody, and dynamic alpine dusk wind & boiler ambience |
| **Codebase Architecture** | **202 JS source modules** (`203` game source files with `index.html`) organized cleanly by domain (`physics/`, `table/`, `rules/`, `modes/`, `combos/`, `multiballs/`, `wizards/`, `timetables/`, `trophies/`, `routes/`, `drills/`, `replay/`, `telemetry/`, `mechanics/`, `toys/`, `render3d/`, `lights/`, `hud/`, `audio/`, `input/`, `screens/`, `boot/`) |

---

## Controls

| Action | Keyboard | Mouse |
| --- | --- | --- |
| **Left Flipper** (+ lane-change left) | `Z`, `Left Shift`, or `←` | Left Click |
| **Right Flipper & Upper Express Flipper** (+ lane-change right) | `/`, `Right Shift`, or `→` | Right Click |
| **Plunger (Hold & Release)** | `Space` or `↓` | Click & drag down on the right shooter strip |
| **Burn Steam — Brass Bridge Save** | `B`, `E`, or `W` | — |
| **Cabinet Nudge** (Left / Right / Up) | `X` / `.` / `↑` *(2 warnings, 3rd = TILT)* | — |
| **Start / Play Again** | `Enter` | Click button |
| **36 Practice Shot Drills / 80 Trophies & Challenges** | `D` / `C` *(from Attract Menu)* | Click button |
| **Operator Rule Presets & Diagnostics** | `O` *(keys `1` / `2` / `3` select preset)* | Click card |
| **Shot & Physics Telemetry Inspector** | `T` | — |
| **Rules & Alpine Almanac** | `H` *(keys `1` / `2` / `3` switch tabs)* | Click tab |
| **Pause / Mute Audio** | `P` / `M` | — |

---

## Running Locally

Requires **Node.js 22+** (standard library only, no `npm install` needed):

```bash
# Serve the playable 3D game at http://localhost:8080
node serve.ts
```

Deterministic screenshot scenes can be inspected directly via URL parameters:
- `http://localhost:8080/?shot=cover&seed=1`
- `http://localhost:8080/?shot=switchback&seed=1`
- `http://localhost:8080/?shot=bridge-save&seed=1`
- `http://localhost:8080/?shot=multiball&seed=1`
- `http://localhost:8080/?shot=end&seed=1`

Build the make.fun verification dossier locally:

```bash
MAKEFUN_OUTPUT_DIR=/tmp/switchback-out node main.ts
```

---

## License

Released under the [MIT License](LICENSE).
