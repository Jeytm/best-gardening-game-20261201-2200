# Kebun Pelangi — Game Berkebun

[![make.fun competition](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![make.fun rank](https://make.fun/badge/best-gardening-game-20261201-2200/Jeytm/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![make.fun reward](https://make.fun/badge/best-gardening-game-20261201-2200/Jeytm/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Game berkebun 2D di kanvas: tanam benih, siram tiap hari, panen, dan jual hasil
kebunmu. Dibuat untuk [bounty best-gardening-game di make.fun](https://make.fun/bounty/best-gardening-game-20261201-2200).

## Cara main

- **Klik bedeng** untuk menanam, menyiram, atau memanen — sesuai alat di tangan.
- **💧 Tanah basah terbawa ke hari berikut**: satu kali siram cukup untuk dua hari.
- **🌱 1–5** pilih benih • **Q** penyiram • **E** sarung panen • **X** sekop.
- **📅 Jual panen di musim favorit tanamannya**: harga ×2. Wortel suka Musim
  Semi, Tomat & Cabai suka Musim Panas, Jagung & Labu suka Musim Gugur,
  dan Musim Dingin membuat semua tanaman tumbuh setengah cepat.
- **🌙 Spasi** mengakhiri hari. Kumpulkan **600 koin dalam 28 hari** untuk
  Panen Raya!

## Mainkan

```sh
node serve.ts
# buka http://localhost:8080
```

Game ini file statis di `game/` tanpa build step dan tanpa request jaringan.

## Struktur

- `game/index.html` — halaman game
- `game/src/config.js` — semua angka game (tanaman, musim, target)
- `game/src/crops.js` — katalog tanaman & aturan musim
- `game/src/world.js` — state kebun & aturan main
- `game/src/input.js` — mouse & keyboard
- `game/src/audio.js` — bunyi synth WebAudio (tanpa file)
- `game/src/render.js` — semua gambar kanvas
- `game/src/shots.js` — scene screenshot deterministik
- `game/src/main.js` — boot & loop
- `main.ts` — program hand-in: menyalin `game/` + `screenshots/` ke `/output`
  dan menulis `dossier.json`

## Lisensi

MIT — lihat [LICENSE](LICENSE).
