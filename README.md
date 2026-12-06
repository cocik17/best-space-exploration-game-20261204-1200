# SPACE EXPLORER

[![Best Space Exploration Game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/cocik17/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/cocik17/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Referral: [ydyxtegc](https://make.fun/r/ydyxtegc)

**SPACE EXPLORER: Kenanga, Nilam & Kirana Expedition** is a 2D top-down space exploration game for the bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200). Fly the ship KMP Cakrawala across **3 star systems** — Kenanga (orange star), Nilam (teal star) and Kirana (violet star) — scan **30 sites** (9 planets + 1 derelict in each system), manage fuel and hull, dodge asteroids and each star's Flare Zone, buy **6 upgrades** at the stations, warp between systems, then come home to Kenanga Station with every site found to complete the mission.

## How to play

Run a local server, then open http://localhost:8080:

```sh
node serve.ts
```

| Key | Action |
| --- | --- |
| ↑ / W | Thrust (W also warps while docked) |
| ← → / A D | Turn the ship |
| ↓ / S | Brake |
| Click-hold | Thrust toward the cursor |
| Space | Scan the nearest site |
| E | Dock at the station (refuel + repair hull) / undock |
| W (docked) | Warp to the next system (30 fuel, 15 with Warp Drive) |
| M | Open / close the star map |
| 1 – 6 | Buy an upgrade in the station shop |
| P | Pause |
| N | Mute |
| Enter / R | Start / try again |

Win: find all 30 sites **and** dock back at Kenanga Station (docking at another station with 30/30 does not win — the expedition ends where it started). Lose: fuel runs out (stranded) or the hull is destroyed.

## Star systems & sites

### Kenanga Cluster (orange star, home)

- **Samudra** — blue ocean planet, near the station.
- **Katala** — barren desert swept by sandstorms.
- **Rimba** — green forest planet.
- **Bara** — volcanic planet near the Kenanga star's Flare Zone.
- **Eska** — pale ice planet, hidden in the Nilam Mist.
- **Puspa** — the farthest garden planet, richest in crystals.
- **Wreck of SS Melati** — a derelict ship with its final log, hidden in the Nilam Mist.
- **Safir** — deep-blue planet with a thin ring band, in the system's northwest corner.
- **Lumut** — yellow-green marsh planet, near the station.
- **Senja** — pink planet whose sky always looks like sunset, in the south of the system.

### Nilam Cluster (teal star)

- **Ombak** — ocean planet, waves without shores.
- **Topas** — golden desert hiding topaz crystals.
- **Zamrud** — emerald jungle planet.
- **Delima** — ruby lava world under a cracked crust.
- **Mutiara** — pearl-white ice planet, hidden in the Emerald Mist.
- **Intan** — the farthest jewel, crystal fields farthest from home.
- **Wreck of SS Cempaka** — a derelict ship with its final log, hidden in the Emerald Mist.
- **Bayu** — storm planet racing around pale bands.
- **Kala** — dark marsh planet.
- **Arunika** — dawn planet whose sky always looks like sunrise.

### Kirana Cluster (violet star)

- **Tirta** — sacred blue ocean planet.
- **Cendana** — sandalwood desert under twin moons.
- **Lestari** — untouched green preserve planet.
- **Fajar** — dawn lava planet near the flare zone.
- **Purnama** — pale full-moon world of white glaciers, hidden in the Violet Veil.
- **Kencana** — the farthest garden, golden fields farthest from home.
- **Wreck of SS Aruna** — a derelict ship with its final log, hidden in the Violet Veil.
- **Mawar** — rose planet with pink bands.
- **Nusa** — marsh planet, green islands in shallow seas.
- **Anggrek** — orchid planet where violet dusk never leaves the sky.

Planets hidden in a nebula do not appear on the map until the ship comes close. Helium Crystals drifting near the asteroid belt refill fuel. Press **M** any time to open the star map: the three systems, each with its discovered/total count, visited markers, warp lines, and the ship's position.

## Upgrade shop (any station)

1. **Large Tank** (40 Crystals) — max fuel 100 → 160.
2. **Long-Range Scanner** (30 Crystals) — scan range +60%.
3. **Hull Shield** (50 Crystals) — hull +50, damage halved.
4. **Warp Drive** (35 Crystals) — warp fuel cost 30 → 15.
5. **Magnet** (25 Crystals) — Helium pickup radius doubled.
6. **Turbo Thrust** (45 Crystals) — max speed +40%.

## Sound

All sound effects are made procedurally with WebAudio (thrust hum, pickup blip, scan sweep, discovery fanfare, warp sweep, impacts, low-fuel alarm) — no audio files at all.

## Structure

- `game/index.html` — the game page (1280×900 canvas).
- `game/src/config.js` — all tuning numbers, palette, the three star systems (one shared layout, three instances) and the 30-site list.
- `game/src/random.js` — seeded RNG (mulberry32) for a deterministic world.
- `game/src/world.js` — rules & state: physics, scanning/discovery, collisions, upgrades, warp between systems, win/lose, log.
- `game/src/input.js` — keyboard + mouse.
- `game/src/audio.js` — procedural WebAudio sound effects.
- `game/src/render.js` — all canvas drawing: star map, planets, ship, HUD, log panel, shop, star map overlay, screens.
- `game/src/shots.js` — deterministic screenshot staging + autopilot (30-site route with warps).
- `game/src/main.js` — boot, main loop, `?shot=` modes, error trap.
- `main.ts` — hand-in program: copies `game/` + `screenshots/` and writes `dossier.json`.
- `serve.ts` — local static server for development.
- `shots.json` — list of 4 screenshots.
- `vendor/makefun-game.ts` — make.fun dossier library from the kit.
- `screenshots/` — 4 JPEG screenshots rendered from this game.

## License

MIT — see [LICENSE](LICENSE).
