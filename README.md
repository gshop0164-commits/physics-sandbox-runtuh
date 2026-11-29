# Runtuh Raya — Physics Sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/gshop0164-commits/physics-sandbox-runtuh/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/gshop0164-commits/physics-sandbox-runtuh/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

**Runtuh Raya** adalah physics sandbox 2D: bangun menara dari balok kayu,
baja, dan beton, lalu runtuhkan dengan bola penghancur di ujung crane, bom,
dan kontrol gravitasi. Mesin fisikanya verlet buatan sendiri — partikel,
sambungan yang bisa putus, tabrakan, dan ledakan radial.

## Cara main

- **Bangun**: pilih alat di toolbar kiri (balok kayu/baja/beton, gelagar,
  bola), klik untuk meletakkan. Seret untuk meletakkan berderet.
- **Hancurkan**: ayunkan **Bola Penghancur** dari crane, letakkan **Bom**
  (berfuse 1,25 detik), atau balik gravitasi.
- **Pegang**: alat Pegang/Tarik menarik benda apa pun, termasuk bola
  penghancur — tarik ke belakang, lepaskan, dan saksikan runtuhnya.
- **Gravitasi**: slider 0,2×–2×, plus tombol Balik Gravitasi.
- **Misi**: Runtuhkan Menara (jatuhkan semua balok sasaran merah ★),
  Jembatan Kilat (bangun jembatan, uji dengan bola baja), Lindungi Telur
  (bangun pelindung sebelum hujan puing), atau Main Bebas.
- **Keyboard**: `1`–`0` ganti alat, `Spasi` jeda, `R` ulang, `G` balik
  gravitasi. Suara sintetis WebAudio (tanpa aset luar).

## Menjalankan

```sh
node serve.ts   # lalu buka http://localhost:8080
```

Game berupa file statis di `game/` tanpa build step dan tanpa request
jaringan. Screenshot deterministik lewat `?shot=cover|build|blast|goal`.

## Struktur

- `game/index.html` — halaman + toolbar/HUD
- `game/src/main.js` — loop, alat, misi, skor
- `game/src/physics.js` — mesin verlet: partikel, sambungan, tabrakan, ledakan
- `game/src/world.js` — pembangun menara/piramida/jembatan + logika misi
- `game/src/render.js` — gambar canvas (langit sore, balok bertekstur, crane)
- `game/src/input.js` — mouse/sentuh/keyboard
- `game/src/audio.js` — suara sintetis WebAudio
- `game/src/shots.js` — adegan screenshot deterministik
- `game/src/config.js`, `game/src/random.js` — konstanta + RNG ber-seed
- `main.ts` — program penyerahan (menyalin `game/` + `screenshots/`,
  menulis `dossier.json`)

Dibangun untuk bounty [Make the best physics sandbox game](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
di make.fun. Lisensi MIT.
