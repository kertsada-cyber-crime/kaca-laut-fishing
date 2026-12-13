// KACA LAUT — config.js
// Semua angka tuning, spesies, zona kedalaman, dan harga warung.
// Satu-satunya tempat angka gameplay tinggal, supaya balancing bisa diubah
// tanpa menyentuh logika di file lain.

export const VIEW = { W: 1280, H: 720 };

// Garis permukaan air dan batas zona kedalaman (koordinat layar).
export const WATER = {
  SURFACE_Y: 244,
  SHALLOW_END: 400, // Dangkal: 244..400
  MID_END: 556, // Tengah: 400..556
  DEEP_END: 700, // Palung: 556..700
  FLOOR_Y: 700,
};

// Panel kanan: warung + log hari ini.
export const PANEL = { X: 1052, W: 228, TOP: 48 };

// Jam hari: 06:00 -> 18:00. Satu detik nyata = 1,6 menit game (~7,5 menit/hari).
export const DAY = {
  START_MIN: 6 * 60,
  END_MIN: 18 * 60,
  DUSK_MIN: 16 * 60,
  MIN_PER_SEC: 1.6,
};

// Zona kedalaman: nama, rentang y, warna air, pengali nilai.
export const ZONES = [
  { id: 'shallow', name: 'DANGKAL', y0: 244, y1: 400, tint: '#3fb7c9', value: 1.0 },
  { id: 'mid', name: 'TENGAH', y0: 400, y1: 556, tint: '#2b7fb8', value: 1.6 },
  { id: 'deep', name: 'PALUNG', y0: 556, y1: 700, tint: '#1d4e89', value: 2.6 },
];

// Pola lari ikan — satu kalimat per pola, dibaca pemain dari kartu + gerak ikan.
export const PATTERNS = {
  dart: { name: 'Peluncur', hint: 'Lari cepat pendek-pendek, lalu diam.' },
  diver: { name: 'Penyelam', hint: 'Menarik ke bawah terus-menerus.' },
  cruiser: { name: 'Pengembara', hint: 'Gerak halus, mudah dibaca.' },
  chaos: { name: 'Pengacau', hint: 'Loncatan tak terduga, jarang.' },
};

// 12 spesies orisinal. value = koin dasar (dikalikan zona + bonus sempurna).
// size = panjang tubuh px saat digambar; shadow = ukuran bayangan di air.
// bite = detik rata-rata sampai gigitan pertama; strikeWindow = detik jendela strike.
export const SPECIES = [
  { id: 'kaca', name: 'Ikan Kaca', zone: 'shallow', pattern: 'cruiser', color: '#cfeef2', belly: '#ffffff', value: 8, minCm: 14, maxCm: 22, weight: 0.4, size: 46, bite: 2.2, strikeWindow: 1.4, rare: false, fin: false, glow: false },
  { id: 'sarden', name: 'Sarden Kaca', zone: 'shallow', pattern: 'dart', color: '#b8d9e8', belly: '#e8f4f8', value: 6, minCm: 11, maxCm: 18, weight: 0.3, size: 38, bite: 1.8, strikeWindow: 1.4, rare: false, fin: false, glow: false },
  { id: 'kunyit', name: 'Ikan Kunyit', zone: 'shallow', pattern: 'cruiser', color: '#f2c531', belly: '#ffe9a8', value: 12, minCm: 16, maxCm: 26, weight: 0.6, size: 52, bite: 2.6, strikeWindow: 1.3, rare: false, fin: false, glow: false },
  { id: 'bulan', name: 'Ikan Bulan', zone: 'mid', pattern: 'cruiser', color: '#dfe6f2', belly: '#ffffff', value: 20, minCm: 24, maxCm: 38, weight: 1.1, size: 64, bite: 3.0, strikeWindow: 1.3, rare: false, fin: false, glow: false },
  { id: 'kunang', name: 'Kunang Air', zone: 'mid', pattern: 'dart', color: '#8ef0c8', belly: '#d8ffe9', value: 35, minCm: 18, maxCm: 30, weight: 0.7, size: 54, bite: 3.4, strikeWindow: 1.1, rare: true, fin: false, glow: true, duskOnly: true },
  { id: 'karang', name: 'Ikan Karang', zone: 'mid', pattern: 'diver', color: '#ef7d54', belly: '#ffd9c4', value: 28, minCm: 26, maxCm: 44, weight: 1.8, size: 72, bite: 3.2, strikeWindow: 1.2, rare: false, fin: true, glow: false },
  { id: 'pita', name: 'Belut Pita', zone: 'deep', pattern: 'diver', color: '#7a5fd0', belly: '#c9b8f2', value: 45, minCm: 55, maxCm: 90, weight: 2.2, size: 96, bite: 3.8, strikeWindow: 1.1, rare: false, fin: false, glow: false, long: true },
  { id: 'topeng', name: 'Ikan Topeng', zone: 'deep', pattern: 'chaos', color: '#3ec6b8', belly: '#c8fff4', value: 40, minCm: 22, maxCm: 36, weight: 1.4, size: 66, bite: 3.6, strikeWindow: 1.0, rare: false, fin: true, glow: false },
  { id: 'pari', name: 'Pari Kaca', zone: 'deep', pattern: 'cruiser', color: '#9aa7bd', belly: '#e6ebf2', value: 60, minCm: 60, maxCm: 95, weight: 4.5, size: 110, bite: 4.2, strikeWindow: 1.2, rare: true, fin: true, glow: false, wide: true },
  { id: 'raja', name: 'Raja Karang', zone: 'deep', pattern: 'diver', color: '#e8a13c', belly: '#ffe1a8', value: 90, minCm: 68, maxCm: 96, weight: 12.4, size: 118, bite: 4.6, strikeWindow: 1.0, rare: true, fin: true, glow: true },
  { id: 'hiu', name: 'Hiu Bayangan', zone: 'deep', pattern: 'dart', color: '#5a6b84', belly: '#c7d2e0', value: 120, minCm: 90, maxCm: 140, weight: 18.0, size: 132, bite: 5.0, strikeWindow: 0.9, rare: true, fin: true, glow: false, duskOnly: true },
  { id: 'naga', name: 'Naga Kaca', zone: 'deep', pattern: 'chaos', color: '#a8e6ff', belly: '#ffffff', value: 300, minCm: 120, maxCm: 180, weight: 22.0, size: 150, bite: 5.5, strikeWindow: 0.8, rare: true, fin: true, glow: true, duskOnly: true, mythic: true },
];

// Barang lelucon: bukan spesies, nilai 0, masuk log dengan kalimat lucu.
export const TRASH = [
  { name: 'Kaleng Tua', joke: 'Rasanya seperti besi. Bukan ikan.' },
  { name: 'Sepatu Bot', joke: 'Ukuran 43. Pemiliknya entah di mana.' },
  { name: 'Ban Bekas', joke: 'Tidak bisa dimakan. Sudah dicoba.' },
];

// Warung dermaga: 4 upgrade, 3 level. cost = harga level berikutnya.
export const SHOP = [
  { id: 'line', name: 'Tali Kuat', desc: 'Tali putus lebih lambat', costs: [50, 120, 220], effect: 'tahan +0,6 dtk' },
  { id: 'rod', name: 'Joran Panjang', desc: 'Lemparan lebih jauh', costs: [40, 100, 180], effect: 'jarak +18%' },
  { id: 'bait', name: 'Umpan Berkilau', desc: 'Gigitan datang lebih cepat', costs: [35, 90, 160], effect: 'gigit 2x cepat' },
  { id: 'cooler', name: 'Peti Es Besar', desc: 'Muat 5 ekor lebih banyak', costs: [60, 130, 240], effect: 'kapasitas +5' },
];

// Duel tension: angka-angka yang menentukan putus / lepas / sempurna.
export const FIGHT = {
  TENSION_MAX: 1,
  GREEN_HALF: 0.16, // lebar setengah zona hijau di sekitar target
  SNAP_RED: 0.9, // di atas ini tali memerah
  SNAP_TIME: 1.0, // detik di merah sebelum putus
  SLACK_LOW: 0.15, // di bawah ini kail kendur
  SLACK_TIME: 2.0, // detik kendur sebelum lepas
  REEL_RATE: 0.55, // tension naik per detik saat reel
  RELAX_RATE: 0.7, // tension turun per detik saat lepas
  STAMINA_DRAIN: 0.16, // stamina terkuras per detik reel di zona hijau
  PERFECT_BONUS: 1.5,
};

// Lemparan: power 0..1, jarak = power * jangkauan.
export const CAST = {
  POWER_SPEED: 1.4, // ayunan power bar per detik (bolak-balik)
  BASE_RANGE: 620, // px terjauh dari ujung dermaga
  BUBBLE_BONUS: 4, // gigitan 4x lebih cepat di atas gelembung
};

// Skor akhir: bintang dari total koin hari itu.
export const STARS = [
  { min: 400, stars: 3 },
  { min: 220, stars: 2 },
  { min: 80, stars: 1 },
];
