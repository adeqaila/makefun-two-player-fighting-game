# SILAT STORM — Two-Player Fighting Game (entry slot 1)

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/adeqaila/makefun-two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/adeqaila/makefun-two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Kompetisi: `best-two-player-fighting-game-20261129-1200` — $100, deadline
30 Nov 2026 19:00 WIB. Status saat build: LIVE, accepting, tanpa fee.

## Yang dibangun

Game fighting 2 pemain di satu keyboard, canvas 2D, file statis offline
(tanpa network saat runtime), deterministik (seeded RNG, fixed step 60fps):

- 10 petarung (roster pilih di character select), 5 stage, masing-masing
  dengan frame data sendiri: jab / heavy / sweep (low) / uppercut launcher /
  special (projectile atau rush, biaya 50 meter).
- Sistem: block high/low (low menembus block berdiri, high menembus block
  jongkok), chip damage, counter hit (+50%), combo counter, hitstop, hit
  spark, screen shake, damage number, dash, KO slow-mo, best-of-3, timer
  60 detik, mode 2P / vs CPU / demo CPU-vs-CPU, pause dengan tabel frame
  data, SFX + musik synth WebAudio (tanpa file).
- Screenshot deterministik: `?shot=title|select|fight|ko&cfg=c1..c5&seed=N`
  memainkan game sungguhan maju N langkah lalu memotret satu frame.

## Pemenang turnamen: c1 SILAT STORM

BIMA (Macan Api) vs ARUNA (Garuda Bayu), stage Dusk Rooftop. Alasan juri
lengkap di `candidates.md`. Screenshot entry di `screenshots/` (4 PNG,
1280×720, semua < 256 KiB).

## Struktur (kriteria 5 juri: satu file, satu tugas)

- `game/index.html` — page shell + canvas
- `game/src/main.js` — bootstrap + mode `?shot=`
- `game/src/game.js` — match, screens, ronde, timer, loop
- `game/src/combat.js` — state machine, hitbox, block, combo, proyektil
- `game/src/fighters.js` — roster 10 petarung + frame data + 5 kandidat
- `game/src/stages.js` — 5 stage
- `game/src/render.js` — stage, petarung, efek, HUD, layar menu
- `game/src/ai.js` — pilot CPU (deterministik)
- `game/src/audio.js` — SFX + musik synth
- `game/src/input.js` — keyboard P1/P2
- `game/src/rng.js` — RNG seeded (mulberry32)
- `game/src/shots.js` — scene screenshot deterministik
- `game/src/config.js` — semua angka tuning + palet
- `main.ts` — hand-in: copy game/ + screenshots/ ke /output, tulis
  dossier.json via `vendor/makefun-game.ts` (ditulis dalam 2 pesan)
- `serve.ts` — server statis lokal (`node serve.ts`, :8080)

## Verifikasi (29 Nov 2026, ~21:40 WIB)

- Semua modul `node --import` OK; live load di headless Chromium render
  title screen dengan benar.
- Screenshot fight c1 seed 7: sha256 identik 3× (deterministik).
- `main.ts` 2× run: `dossier.json` sha256 identik
  (`7411604751b103057b9e180f5bdff26d888ef92c96457ed45654a7129c10f47a`),
  output byte-identik; dossier schema `makefun/dossier/v1`, teks 100.900
  byte (< 163.840); 13 source file, 0 vendored, 0 asset eksternal.
- Tidak ada referensi network di `game/` (grep `http/fetch` kosong).
- `competition.yaml`: TIDAK ada `strict_transcripts` — tidak butuh sealed
  recording; transcript gate biasa tetap berlaku (parent yang bundle/submit).

## Yang TIDAK dilakukan (tugas parent)

- TIDAK submit, TIDAK push GitHub, TIDAK buat repo.
- Catatan: repo harus dibuat SETELAH kompetisi buka (sudah buka 29 Nov
  12:00 UTC) dan `main.ts` + game ditulis di sesi ini (thinking_in_window
  terpenuhi: sesi mulai 29 Nov 21:15 WIB).

## Catatan scope

- Field 3.781 entry, 905 entry/jam terakhir; blind rounds (tidak ada rank
  publik). Top 200 dev board lolos ke final heat; 50 besar dibayar ($20–$1).
- Peluang jujur: field sangat padat dan banyak entry multi-fighter yang
  kuat; entry ini lengkap + orisinal + terbaca di contact sheet, tapi
  menembus top 200 dari 3.781 butuh juri menilai screenshot kita di atas
  ratusan game sejenis — realistis sebagai penantang papan tengah-atas,
  bukan favorit juara.
