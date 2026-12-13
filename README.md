# KACA LAUT — Satu Hari di Dermaga Kaca

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/kertsada-cyber-crime/kaca-laut-fishing/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/kertsada-cyber-crime/kaca-laut-fishing/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

Game memancing orisinal untuk bounty [Make the best fishing game](https://make.fun/c/best-fishing-game-20261213-1200) di make.fun.

Di laguna kaca yang airnya bening sampai ke dasar, Nara si penjaga dermaga punya **satu hari (06:00 → 18:00)** untuk mengisi peti es sebelum kapal pembeli datang. Layar terbagi dua: dermaga + langit di atas, dan **potongan melintang air tembus pandang** di bawah — ikan berenang terlihat sebagai sosok utuh di zona kedalaman, tali kail menembus permukaan dengan riak.

## Cara main

- **Pilih target** — klik bayangan ikan yang berenang (ukuran bayangan = petunjuk nilai; bersirip/bercahaya = langka).
- **Lempar** — tahan Spasi/klik untuk power bar, lepas untuk jarak & kedalaman. Gelembung = gigitan 4× lebih cepat.
- **Tunggu** — ikan menggigit 1–3× (nibble) lalu GIGIT ("!" besar). Tarik saat nibble = ikan kabur.
- **Duel tension** — tahan untuk reel, lepas saat ikan lari; jaga tension di zona hijau yang bergerak. Merah ≥1 detik = tali putus, kendur ≥2 detik = kail lepas. 4 pola lari ikan yang bisa dipelajari.
- **Panen & belanja** — tiap tangkapan masuk peti es + log koleksi 12 spesies (termasuk mitos "Naga Kaca" yang hanya keluar di palung saat senja). Koin dibelanjakan di warung dermaga: Tali Kuat, Joran Panjang, Umpan Berkilau, Peti Es Besar.
- **Akhir hari** — 18:00 kapal merapat, peti es terjual, skor + bintang 1–3.

Kontrol: Spasi = lempar/strike/reel, mouse = bidik & klik, 1–4 = beli upgrade, J = jual peti, ESC = jeda, R = main lagi, M = bisu.

## Main lokal

```sh
node serve.ts
# buka http://localhost:8080
```

Game statis offline: semua file di bawah `game/`, tanpa network, tanpa cookie. Suara disintesis WebAudio.

## Struktur

- `game/index.html` — halaman game
- `game/src/config.js` — tuning, 12 spesies, zona, harga warung
- `game/src/fish.js` — spesies + 4 pola lari
- `game/src/water.js` — render langit, air tembus pandang, ikan
- `game/src/cast.js` — power bar, lemparan, bobber, nibble/strike
- `game/src/fight.js` — duel tension, stamina, putus/lepas
- `game/src/day.js` — jam hari, senja, kapal, penjualan
- `game/src/shop.js` — warung dermaga + log hari ini
- `game/src/log.js` — koleksi + kartu tangkapan
- `game/src/hud.js` — HUD, banner, layar judul
- `game/src/sound.js` — suara WebAudio sintetis
- `game/src/shots.js` — state deterministik untuk screenshot `?shot=`
- `game/src/main.js` — mesin state game
- `main.ts` — menyerahkan game + screenshot ke make.fun
- `vendor/makefun-game.ts` — pustaka dossier make.fun (dari kit, tanpa diubah)

## Lisensi

MIT — lihat [LICENSE](LICENSE).
