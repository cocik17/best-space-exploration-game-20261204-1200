# PENJELAJAH ANTARIKSA

[![Best Space Exploration Game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/cocik17/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/cocik17/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Referral: [ydyxtegc](https://make.fun/r/ydyxtegc)

**PENJELAJAH ANTARIKSA: Ekspedisi Gugus Kenanga** adalah game eksplorasi antariksa 2D top-down untuk bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200). Terbanglah dengan kapal KMP Cakrawala mengelilingi bintang Kenanga, pindai 9 planet dan 1 kapal karam, kelola bahan bakar dan lambung, hindari asteroid dan Zona Suar bintang Kenanga, beli upgrade di Stasiun Kenanga, lalu pulang dengan 10 penemuan untuk menyelesaikan misi.

## Cara bermain

Jalankan server lokal lalu buka http://localhost:8080:

```sh
node serve.ts
```

| Tombol | Aksi |
| --- | --- |
| ↑ / W | Dorong (thrust) |
| ← → / A D | Putar kapal |
| ↓ / S | Rem |
| Klik-tahan | Dorong ke arah kursor |
| Spasi | Pindai (scan) situs terdekat |
| E | Docking di stasiun / lepas landas |
| 1 / 2 / 3 | Beli upgrade di toko stasiun |
| P | Jeda |
| M | Bisu |
| Enter / R | Mulai / coba lagi |

Menang: temukan semua 10 situs **dan** kembali docking di Stasiun Kenanga. Kalah: bahan bakar habis (terdampar) atau lambung hancur.

## Planet & situs

- **Samudra** — planet samudra biru, dekat stasiun.
- **Katala** — gurun tandus berbadai pasir.
- **Rimba** — planet hutan hijau.
- **Safir** — planet biru tua bercincin tipis, di sudut barat laut sistem.
- **Lumut** — planet rawa hijau kekuningan, dekat stasiun.
- **Senja** — planet merah muda yang langitnya selalu seperti matahari terbenam, di selatan sistem.
- **Bara** — planet vulkanik di dekat Zona Suar bintang Kenanga.
- **Eska** — planet es pucat, tersembunyi di Kabut Nilam.
- **Puspa** — planet taman terjauh, paling kaya kristal.
- **Kapal Karam SS Melati** — bangkai kapal dengan log terakhirnya, tersembunyi di Kabut Nilam.

Planet yang tersembunyi di nebula tidak muncul di peta sampai kapal mendekat. Kristal Helium yang melayang di dekat sabuk asteroid mengisi bahan bakar.

## Toko upgrade (Stasiun Kenanga)

1. **Tangki Besar** (40 Kristal) — bahan bakar maks 100 → 160.
2. **Pemindai Jauh** (30 Kristal) — jangkauan pindai +60%.
3. **Pelindung Lambung** (50 Kristal) — lambung +50, kerusakan separuh.

## Suara

Semua efek suara dibuat prosedural dengan WebAudio (dengung thrust, blip pickup, sapuan pindai, fanfare penemuan, benturan, alarm bahan bakar) — tanpa file audio sama sekali.

## Struktur

- `game/index.html` — halaman game (canvas 1280×900).
- `game/src/config.js` — semua angka tuning, palet, definisi planet & upgrade.
- `game/src/random.js` — RNG seeded (mulberry32) untuk dunia yang deterministik.
- `game/src/world.js` — aturan & state: fisika, pindai/penemuan, tabrakan, upgrade, menang/kalah, log.
- `game/src/input.js` — keyboard + mouse.
- `game/src/audio.js` — efek suara WebAudio prosedural.
- `game/src/render.js` — semua gambar canvas: peta bintang, planet, kapal, HUD, panel log, layar.
- `game/src/shots.js` — staging screenshot deterministik + autopilot.
- `game/src/main.js` — boot, loop utama, mode `?shot=`, jebakan error.
- `main.ts` — program hand-in: menyalin `game/` + `screenshots/` dan menulis `dossier.json`.
- `serve.ts` — server statis lokal untuk development.
- `shots.json` — daftar 4 screenshot.
- `vendor/makefun-game.ts` — library dossier dari kit make.fun.
- `screenshots/` — 4 screenshot JPEG hasil render game ini.

## Lisensi

MIT — lihat [LICENSE](LICENSE).
