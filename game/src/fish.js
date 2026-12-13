// KACA LAUT — fish.js
// Spesies + pola lari ikan. Tiap spesies punya pola gerak satu kalimat yang
// bisa dipelajari pemain: pola menentukan bagaimana ikan menarik tali saat duel.

import { SPECIES, TRASH, ZONES, PATTERNS } from './config.js';

/** Cari spesies dari id-nya. */
export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

/** Zona tempat spesies hidup. */
export function zoneOf(species) {
  return ZONES.find((z) => z.id === species.zone) || ZONES[0];
}

/** Spesies yang boleh muncul pada jam tertentu (senja membuka yang duskOnly). */
export function availableSpecies(minuteOfDay, caughtIds) {
  const dusk = minuteOfDay >= 16 * 60;
  return SPECIES.filter((s) => !s.duskOnly || dusk);
}

/** Pilih spesies target dari bayangan yang diklik / zona lemparan.
 *  Bobot: umum lebih sering, langka jarang, mitos sangat jarang dan hanya senja. */
export function pickSpeciesForZone(zoneId, minuteOfDay, rand) {
  const pool = availableSpecies(minuteOfDay).filter((s) => s.zone === zoneId);
  if (pool.length === 0) return SPECIES[0];
  let total = 0;
  const weights = pool.map((s) => {
    const w = s.mythic ? 0.4 : s.rare ? 1.2 : 4;
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

/** Kadang yang menggigit justru sampah (8%) — lelucon bernilai 0. */
export function maybeTrash(rand) {
  if (rand() < 0.08) return TRASH[Math.floor(rand() * TRASH.length)];
  return null;
}

/** Panjang & berat acak dalam rentang spesies; berat tumbuh ~ kubik panjang. */
export function rollSize(species, rand) {
  const cm = species.minCm + rand() * (species.maxCm - species.minCm);
  const mid = (species.minCm + species.maxCm) / 2;
  const kg = species.weight * Math.pow(cm / mid, 2.6);
  return { cm: Math.round(cm), kg: Math.round(kg * 10) / 10 };
}

/** Nilai koin: nilai dasar x pengali zona, dibulatkan. */
export function coinValue(species, perfect) {
  const zone = zoneOf(species);
  let v = Math.round(species.value * zone.value);
  if (perfect) v = Math.round(v * 1.5);
  return v;
}

// ---- Pola lari: tiap pola mengembalikan tarikan (-1..1) dan dorongan vertikal ----
// t = detik sejak duel mulai. Pola dibaca pemain dari arah gerak ikan + panah
// di meter tension, bukan dari label semata.

/** Peluncur: lari cepat pendek-pendek, lalu diam sejenak. */
export function runDart(t, stamina) {
  const burst = Math.sin(t * 3.1) > 0.55;
  const pull = burst ? 0.95 : 0.12;
  const vy = burst ? Math.sin(t * 5.7) * 0.8 : 0.05;
  return { pull, vy, tired: stamina < 0.35 };
}

/** Penyelam: menarik ke bawah terus-menerus, stabil tapi berat. */
export function runDiver(t, stamina) {
  const pull = 0.62 + Math.sin(t * 1.3) * 0.18;
  const vy = 0.85;
  return { pull, vy, tired: stamina < 0.35 };
}

/** Pengembara: gerak halus seperti ombak, mudah dibaca dan diikuti. */
export function runCruiser(t, stamina) {
  const pull = 0.45 + Math.sin(t * 0.9) * 0.28;
  const vy = Math.sin(t * 1.7) * 0.45;
  return { pull, vy, tired: stamina < 0.35 };
}

/** Pengacau: loncatan tak terduga — diam lama lalu menyentak ke arah acak. */
export function runChaos(t, stamina) {
  const phase = Math.floor(t * 0.8);
  const seed = Math.sin(phase * 12.9898) * 43758.5453;
  const frac = seed - Math.floor(seed);
  const jumping = frac > 0.62;
  const dir = frac > 0.81 ? 1 : -1;
  const pull = jumping ? 0.9 : 0.1;
  const vy = jumping ? dir * 0.9 : Math.sin(t * 2.2) * 0.15;
  return { pull, vy, tired: stamina < 0.35 };
}

export const RUNNERS = { dart: runDart, diver: runDiver, cruiser: runCruiser, chaos: runChaos };

/** Nama + petunjuk pola, untuk kartu tangkapan dan HUD duel. */
export function patternInfo(patternId) {
  return PATTERNS[patternId] || PATTERNS.cruiser;
}
