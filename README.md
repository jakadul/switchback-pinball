# SWITCHBACK — Alpine Express 3D Pinball

[![Bounty](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![Rank](https://make.fun/badge/best-pinball-game-20261208-1600/jakadul/switchback-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![Reward](https://make.fun/badge/best-pinball-game-20261208-1600/jakadul/switchback-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

Built for the [make.fun Best Pinball Game Bounty](https://make.fun/bounty/best-pinball-game-20261208-1600).

**Every ramp turns the turntable: follow the headlamp to build steam, burn steam to save your ball.**

SWITCHBACK is a 3D alpine mountain railway pinball table running offline in the browser on a deterministic **240 Hz** fixed-step collision solver, Three.js 3D dusk-gorge cabinet visuals, and **14 procedural Web Audio instruments** — zero network requests and zero external asset dependencies.

---

## Signature Pinball Mechanic

1. **Rotating Locomotive Turntable & Headlamp**: Every completed ramp mechanically pivots the central locomotive turntable (`x = 24.3, y = 70.5 cm`) and sweeps its emerald headlamp onto the next Switchback zigzag shot (`Tunnel Orbit`, `Timber Trestle`, `Roundhouse`, `Stone Viaduct`, `Gorge Orbit`).
2. **Boiler Steam Pressure (`1×`–`6×`)**: Following the lit headlamp builds Boiler Steam up to **6×** global scoring multiplier (`25,000 × Steam` per lit shot). Steam vents gradually when idle, rewarding controlled, deliberate shot chains.
3. **Burn Steam Brass Bridge Save (`[B]` / `[E]` / `[W]`)**: Trade **2 Steam bars** at any moment to pneumatically raise the Brass Drain Bridge post between the flippers (`0.18 s` rise time, `8.0 s` active hold). Every rebound pays `10,000` and keeps your ball alive at the direct cost of multiplier pressure.

---

## Features & Table Spec

| Category | Specification |
| --- | --- |
| **Physics Engine** | Deterministic **240 Hz** fixed-step solver (`dt = 1/240 s`, up to 8 micro-steps), `6.5°` playfield slope, `27 mm` (`1.35 cm` radius) solid steel ball (`5/7` rolling inertia factor), live catch, drop catch, cradle & post-pass detection |
| **Playfield Hardware** | `52 × 104 cm` cabinet (`48.6 cm` main playfield + shooter lane), **3 flippers** (Left, Right, Upper Express at `y = 68 cm`), **2 crossing 3D ramps** (`Timber Trestle` to `7.6 cm`, `Stone Viaduct` crossing `3.6 cm` overhead to `11.2 cm`), **3 Steam Dome pop bumpers**, **2 slingshots**, **S-T-E-A-M** (5) & **R-A-I-L** (4) drop-target banks, **3 top S-U-M-M-I-T rollover lanes**, Signal Spinner, Roundhouse Scoop, Canyon Kickback, and Brass Drain Bridge |
| **6 Alpine Routes** | **Timberline Run** (`1,420 m`), **Gorge Viaduct** (`1,680 m`), **Snowshed Sprint** (`1,960 m`), **Signal Switchyard** (`2,180 m`), **Iron Trestle Haul** (`2,490 m`, 3×+ Steam gate), and **Summit Night Mail** (`2,840 m`) — each with station narrative, elevation profile, stage rules, dispatch telegraph, and hurry-up bonus |
| **3-Ball Express Multiball** | Clear the `S-T-E-A-M` bank to qualify locks & relight Kickback; lock 3 carriages at the Roundhouse to launch 3-Ball Multiball with `75,000 × Steam` Ramp Jackpots, `2×` Cross-Ramp Double Jackpots, and `200,000 × Steam` Super Jackpots |
| **Summit Express Wizard Mode** | Unlocked by completing all **6 Alpine Routes** or **3 Express Multiballs**. 60-second 3-ball gold finale across **4 escalating stages**, locked `3×` Steam floor, and `350,000 × Steam` Grand Summit Payouts |
| **12 Practice Shot Drills** | Dedicated real-physics training drills (Forehand Trestle, Backhand Viaduct, Cross-Trestle Switchback, Tunnel & Gorge Orbits, Roundhouse Lock, Plunger Skill Shot, Brass Bridge Timing, Live Catch & Cradle, S-T-E-A-M & R-A-I-L Sweeps, Upper Express Flipper) with par time & star grading |
| **16 Table Challenges** | Live milestone challenges across Bronze, Silver, and Gold tiers (`+25,000` each) |
| **Live Telemetry & Service Menu** | Real-time Shot Accuracy, Flipper Bat Zone Heatmap (Base/Mid/Sweet/Tip), Ramp Velocity Histogram, Cradle Control Rating, Drain Forensics, Switchback Streak & Steam Dwell analytics, 50V Solenoid Coil Profiler, Rubber Elasticity Profiles, and **3 Operator Presets** (Standard Arcade, IFPA Tournament, Alpine Express 5-Ball) |
| **Conductor Leaderboard** | Persistent Top-5 ladder (`5,000,000` Grand Alpine Conductor, `3,800,000` Summit Express Chief, `2,500,000` Viaduct Master, `1,500,000` Timberline Engineer, `750,000` Gorge Dispatcher) with S/A/B/C grading and classic **3-letter arcade initials entry** |
| **Procedural Web Audio** | **14 Web Audio instruments**: flipper/rubber snaps, brass dome bells, steam whistle chords, turntable gear-motor hum, drop-target clunks, scoop solenoid kicker, metal wireform roll, wooden cabinet replay knocker, 60 Hz tilt relay buzz, Summit brass fanfare, high-score victory melody, and dynamic alpine dusk wind & boiler ambience |
| **Codebase Architecture** | **120 source modules** organized cleanly by domain (`physics/`, `table/`, `rules/`, `modes/`, `routes/`, `drills/`, `telemetry/`, `mechanics/`, `toys/`, `render3d/`, `lights/`, `hud/`, `audio/`, `input/`, `screens/`, `boot/`) |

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
| **12 Practice Shot Drills / 16 Challenges** | `D` / `C` *(from Attract Menu)* | Click button |
| **Operator Rule Presets & Diagnostics** | `O` *(keys `1` / `2` / `3` select preset)* | Click card |
| **Shot & Physics Telemetry Inspector** | `T` | — |
| **Rules & 6-Route Almanac** | `H` *(keys `1` / `2` / `3` switch tabs)* | Click tab |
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
