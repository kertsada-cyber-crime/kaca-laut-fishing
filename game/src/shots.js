// KACA LAUT — shots.js
// State deterministik untuk 4 screenshot (`?shot=<nama>`): tiap shot membangun
// satu momen berbeda dari kode game yang sama — bukan mockup. RNG di-seed
// supaya render selalu sama.

import { SPECIES } from './config.js';
import { speciesById, rollSize, coinValue } from './fish.js';
import { newFight } from './fight.js';
import { newCast } from './cast.js';
import { makeCatchRecord } from './log.js';
import { saleSummary } from './day.js';

/** RNG deterministik (mulberry32) untuk shot. */
export function seededRand(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SHOT_NAMES = ['cover', 'cast', 'catch', 'dayend'];

/** Ikan bebas berenang untuk latar tiap shot (seeded, posisi tetap). */
function freeFish(rand, specs) {
  return specs.map(([id, x, y, dir]) => ({
    species: speciesById(id),
    x, y, dir, speed: 12 + rand() * 14, phase: rand() * 6.28,
  }));
}

function fakeCaught(rand, n, speciesIds) {
  const caught = [];
  const species = new Set();
  for (let i = 0; i < n; i++) {
    const sp = speciesById(speciesIds[i % speciesIds.length]);
    const size = rollSize(sp, rand);
    const coins = coinValue(sp, false);
    caught.push(makeCatchRecord(sp, size, coins, i === 2, null));
    species.add(sp.id);
  }
  return { caught, species };
}

/** Samakan angka shot: nilai hari = jumlah nilai tangkapan, koin = nilai - belanja. */
function tally(state, spent) {
  const total = state.caught.reduce((s, c) => s + c.coins, 0);
  state.coinsEarned = total;
  state.coins = Math.max(0, total - spent);
}

/** Terapkan satu shot ke state game. Mengembalikan true bila nama dikenal. */
export function applyShot(state, name) {
  const rand = seededRand(20261213);
  state.shot = name;
  state.phase = 'title';
  state.banner = null;

  if (name === 'cover') {
    // DUEL di palung saat senja: tali ke Raja Karang, tension di zona hijau.
    state.minuteOfDay = 17 * 60 + 20;
    const fake = fakeCaught(rand, 9, ['kaca', 'sarden', 'kunyit', 'bulan', 'karang', 'pita', 'topeng', 'kunang', 'bulan']);
    state.caught = fake.caught;
    state.caughtSpecies = fake.species;
    state.cooler = fake.caught.slice(0, 7).map((c) => ({ coins: c.coins }));
    state.upgrades = { line: 1, rod: 1, bait: 1, cooler: 0 };
    tally(state, 125); // tali 50 + joran 40 + umpan 35
    state.freeFish = freeFish(rand, [['kunyit', 620, 330, 1], ['pari', 800, 600, -1], ['pita', 900, 640, 1]]);
    const sp = speciesById('raja');
    const wait = {
      species: sp, trash: null, size: { cm: 84, kg: 12.4 },
      x: 640, zone: 'deep', schedule: [], schedIdx: 0, waiting: 0, biteAt: 0, struck: true,
      fishX: 640, fishY: 520, approach: 1,
    };
    const fight = newFight(wait, state.upgrades);
    fight.t = 14.2;
    fight.tension = 0.58;
    fight.greenCenter = 0.58;
    fight.stamina = 0.42;
    fight.distance = 0.35;
    fight.fishX = 640;
    fight.fishY = 520;
    fight.reeling = true;
    state.rodAngle = 0.5; // joran menunjuk ke ikan di palung
    state.fight = fight;
    state.phase = 'fight';
    return true;
  }

  if (name === 'cast') {
    // LEMPARAN pagi: power bar penuh, bobber melayang, gelembung di bawah.
    state.minuteOfDay = 7 * 60 + 40;
    const fake = fakeCaught(rand, 1, ['kaca']);
    state.caught = fake.caught;
    state.caughtSpecies = fake.species;
    state.cooler = fake.caught.map((c) => ({ coins: c.coins }));
    tally(state, 0);
    state.freeFish = freeFish(rand, [['kaca', 520, 320, 1], ['sarden', 700, 340, -1], ['kunyit', 880, 310, 1], ['bulan', 640, 470, -1]]);
    state.bubbles = [
      { x: 640, y: 420, r: 5, speed: 26 },
      { x: 668, y: 470, r: 4, speed: 30 },
      { x: 612, y: 500, r: 6, speed: 22 },
      { x: 690, y: 540, r: 4, speed: 28 },
    ];
    const cast = newCast();
    cast.power = 0.92;
    cast.charging = false;
    cast.flying = true;
    cast.flyT = 0.3;
    cast.fromX = 557;
    cast.fromY = 187;
    cast.toX = 640;
    cast.toY = 244;
    state.cast = cast;
    state.phase = 'cast';
    state.aimX = 640;
    state.rodAngle = 0.27; // joran mengarah ke titik jatuh umpan
    return true;
  }

  if (name === 'catch') {
    // KARTU TANGKAPAN Raja Karang 84 cm 12,4 kg SEMPURNA + log 7/12.
    state.minuteOfDay = 15 * 60 + 10;
    const fake = fakeCaught(rand, 7, ['kaca', 'sarden', 'kunyit', 'bulan', 'karang', 'pita', 'topeng']);
    state.caught = fake.caught;
    state.caughtSpecies = fake.species;
    state.cooler = fake.caught.map((c) => ({ coins: c.coins }));
    state.upgrades = { line: 1, rod: 0, bait: 1, cooler: 0 };
    tally(state, 85); // tali 50 + umpan 35
    state.freeFish = freeFish(rand, [['bulan', 300, 470, 1], ['karang', 780, 480, -1]]);
    const sp = speciesById('raja');
    const record = makeCatchRecord(sp, { cm: 84, kg: 12.4 }, coinValue(sp, true), true, null);
    state.catchRecord = record;
    state.catchSpecies = sp;
    state.phase = 'catch';
    return true;
  }

  if (name === 'dayend') {
    // AKHIR HARI: kapal merapat, layar penjualan, bintang 3.
    state.minuteOfDay = 18 * 60;
    const fake = fakeCaught(rand, 14, ['kaca', 'sarden', 'kunyit', 'bulan', 'karang', 'pita', 'topeng', 'kunang', 'pari', 'raja']);
    state.caught = fake.caught;
    state.caughtSpecies = fake.species;
    state.cooler = [];
    state.upgrades = { line: 2, rod: 1, bait: 1, cooler: 1 };
    tally(state, 305); // tali 50+120, joran 40, umpan 35, peti 60
    state.freeFish = freeFish(rand, [['kaca', 240, 330, 1], ['bulan', 820, 460, -1]]);
    state.sale = saleSummary(state);
    state.phase = 'dayend';
    return true;
  }

  return false;
}
