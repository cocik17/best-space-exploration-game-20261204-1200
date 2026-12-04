# SPACE EXPLORER

[![Best Space Exploration Game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/cocik17/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/cocik17/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Referral: [ydyxtegc](https://make.fun/r/ydyxtegc)

**SPACE EXPLORER: Kenanga Cluster Expedition** is a 2D top-down space exploration game for the bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200). Fly the ship KMP Cakrawala around the star Kenanga, scan 9 planets and 1 derelict ship, manage fuel and hull, dodge asteroids and the Kenanga star's Flare Zone, buy upgrades at Kenanga Station, then come home with 10 discoveries to complete the mission.

## How to play

Run a local server, then open http://localhost:8080:

```sh
node serve.ts
```

| Key | Action |
| --- | --- |
| ↑ / W | Thrust |
| ← → / A D | Turn the ship |
| ↓ / S | Brake |
| Click-hold | Thrust toward the cursor |
| Space | Scan the nearest site |
| E | Dock at the station / undock |
| 1 / 2 / 3 | Buy an upgrade in the station shop |
| P | Pause |
| M | Mute |
| Enter / R | Start / try again |

Win: find all 10 sites **and** dock back at Kenanga Station. Lose: fuel runs out (stranded) or the hull is destroyed.

## Planets & sites

- **Samudra** — blue ocean planet, near the station.
- **Katala** — barren desert swept by sandstorms.
- **Rimba** — green forest planet.
- **Safir** — deep-blue planet with a thin ring band, in the system's northwest corner.
- **Lumut** — yellow-green marsh planet, near the station.
- **Senja** — pink planet whose sky always looks like sunset, in the south of the system.
- **Bara** — volcanic planet near the Kenanga star's Flare Zone.
- **Eska** — pale ice planet, hidden in the Nilam Mist.
- **Puspa** — the farthest garden planet, richest in crystals.
- **Wreck of SS Melati** — a derelict ship with its final log, hidden in the Nilam Mist.

Planets hidden in the nebula do not appear on the map until the ship comes close. Helium Crystals drifting near the asteroid belt refill fuel.

## Upgrade shop (Kenanga Station)

1. **Large Tank** (40 Crystals) — max fuel 100 → 160.
2. **Long-Range Scanner** (30 Crystals) — scan range +60%.
3. **Hull Shield** (50 Crystals) — hull +50, damage halved.

## Sound

All sound effects are made procedurally with WebAudio (thrust hum, pickup blip, scan sweep, discovery fanfare, impacts, low-fuel alarm) — no audio files at all.

## Structure

- `game/index.html` — the game page (1280×900 canvas).
- `game/src/config.js` — all tuning numbers, palette, planet & upgrade definitions.
- `game/src/random.js` — seeded RNG (mulberry32) for a deterministic world.
- `game/src/world.js` — rules & state: physics, scanning/discovery, collisions, upgrades, win/lose, log.
- `game/src/input.js` — keyboard + mouse.
- `game/src/audio.js` — procedural WebAudio sound effects.
- `game/src/render.js` — all canvas drawing: star map, planets, ship, HUD, log panel, screens.
- `game/src/shots.js` — deterministic screenshot staging + autopilot.
- `game/src/main.js` — boot, main loop, `?shot=` modes, error trap.
- `main.ts` — hand-in program: copies `game/` + `screenshots/` and writes `dossier.json`.
- `serve.ts` — local static server for development.
- `shots.json` — list of 4 screenshots.
- `vendor/makefun-game.ts` — make.fun dossier library from the kit.
- `screenshots/` — 4 JPEG screenshots rendered from this game.

## License

MIT — see [LICENSE](LICENSE).
