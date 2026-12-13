// KACA LAUT — cast.js
// Lemparan: tahan untuk power bar berayun, lepas untuk jarak & kedalaman.
// Bobber mengapung, ikan mendekat, nibble palsu 1-3x lalu GIGIT. Tarik saat
// nibble = ikan kabur. Jendela strike 0,8-1,4 detik tergantung spesies.

import { WATER, CAST, PANEL } from './config.js';
import { pickSpeciesForZone, maybeTrash, rollSize } from './fish.js';

/** Buat state lemparan baru (power mulai 0, mengayun naik). */
export function newCast() {
  return {
    power: 0,
    dir: 1,
    charging: false,
    flying: false,
    flyT: 0,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
    bobX: 0,
    bobY: WATER.SURFACE_Y,
    bobDip: 0,
  };
}

/** Ayunkan power bar selama tombol ditahan (bolak-balik 0..1). */
export function updatePower(cast, dt) {
  cast.power += cast.dir * CAST.POWER_SPEED * dt;
  if (cast.power >= 1) { cast.power = 1; cast.dir = -1; }
  if (cast.power <= 0) { cast.power = 0; cast.dir = 1; }
}

/** Jarak lemparan dari power + level joran. Mengembalikan titik jatuh umpan. */
export function castTarget(cast, rodLevel, aimX) {
  const range = CAST.BASE_RANGE * (1 + rodLevel * 0.18);
  const dist = 120 + cast.power * range;
  const x = Math.min(aimX ?? 520, PANEL.X - 60);
  const tx = Math.max(360, Math.min(x, 360 + dist));
  const zone = tx < 560 ? 'shallow' : tx < 820 ? 'mid' : 'deep';
  return { x: tx, zone };
}

/** Mulai animasi bobber melayang dari ujung joran ke titik jatuh. */
export function startFly(cast, tipX, tipY, target) {
  cast.flying = true;
  cast.flyT = 0;
  cast.fromX = tipX;
  cast.fromY = tipY;
  cast.toX = target.x;
  cast.toY = WATER.SURFACE_Y;
}

/** Posisi bobber selama melayang (busur parabola). */
export function flyPos(cast) {
  const t = Math.min(1, cast.flyT / 0.55);
  const x = cast.fromX + (cast.toX - cast.fromX) * t;
  const y = cast.fromY + (cast.toY - cast.fromY) * t - Math.sin(t * Math.PI) * 90;
  return { x, y, done: t >= 1 };
}

/** Buat sesi menunggu: pilih spesies target + jadwal nibble & gigitan.
 *  Gelembung di titik jatuh = gigitan 4x lebih cepat. */
export function newWait(target, minuteOfDay, rand, baitLevel, onBubble) {
  const species = pickSpeciesForZone(target.zone, minuteOfDay, rand);
  const trash = maybeTrash(rand);
  const bubble = onBubble;
  const biteBase = species.bite / (1 + baitLevel * 0.5) / (bubble ? CAST.BUBBLE_BONUS : 1);
  const nibbles = 1 + Math.floor(rand() * 3); // 1..3 nibble palsu
  const schedule = [];
  let t = biteBase * 0.4;
  for (let i = 0; i < nibbles; i++) {
    schedule.push({ at: t, kind: 'nibble' });
    t += 0.5 + rand() * 0.7;
  }
  schedule.push({ at: t + 0.4 + rand() * 0.8, kind: 'bite' });
  const size = rollSize(species, rand);
  return {
    species, trash, size,
    x: target.x, zone: target.zone,
    schedule, schedIdx: 0,
    waiting: 0, // detik sejak umpan jatuh
    biteAt: -1, // detik gigitan (relatif waiting)
    struck: false,
    fishX: target.x + 220, // ikan mendekat dari kanan
    fishY: zoneDepthY(target.zone, rand),
    approach: 0,
  };
}

function zoneDepthY(zone, rand) {
  if (zone === 'shallow') return 300 + rand() * 70;
  if (zone === 'mid') return 440 + rand() * 80;
  return 590 + rand() * 80;
}

/** Majukan sesi menunggu; kembalikan event ('nibble' | 'bite' | null) yang terjadi. */
export function updateWait(wait, dt) {
  wait.waiting += dt;
  // Ikan mendekat perlahan ke umpan
  wait.approach = Math.min(1, wait.approach + dt * 0.25);
  wait.fishX += (wait.x + 60 - wait.fishX) * dt * 0.5;
  wait.fishY += (WATER.SURFACE_Y + 60 + (wait.zone === 'deep' ? 260 : wait.zone === 'mid' ? 150 : 60) - wait.fishY) * dt * 0.4;
  while (wait.schedIdx < wait.schedule.length && wait.schedule[wait.schedIdx].at <= wait.waiting) {
    const ev = wait.schedule[wait.schedIdx];
    wait.schedIdx++;
    if (ev.kind === 'bite') {
      wait.biteAt = wait.waiting;
      return 'bite';
    }
    return 'nibble';
  }
  return null;
}

/** Apakah masih dalam jendela strike? Lewat jendela = ikan kabur. */
export function strikeWindowLeft(wait) {
  if (wait.biteAt < 0) return 0;
  return wait.species.strikeWindow - (wait.waiting - wait.biteAt);
}

/** Gambar power bar vertikal di samping joran saat mengisi lemparan. */
export function drawPowerBar(ctx, cast) {
  const x = 372, y = 90, w = 26, h = 150;
  ctx.fillStyle = 'rgba(20,32,46,0.75)';
  roundRect(ctx, x - 6, y - 26, w + 12, h + 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POWER', x + w / 2, y - 8);
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#37c978');
  grad.addColorStop(0.6, '#f2c531');
  grad.addColorStop(1, '#ef4444');
  ctx.fillStyle = '#22303f';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = grad;
  const fillH = h * cast.power;
  ctx.fillRect(x, y + h - fillH, w, fillH);
  // Penanda zona ideal (70-90%)
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y + h * 0.1, w + 6, h * 0.2);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(Math.round(cast.power * 100) + '%', x + w / 2, y + h + 16);
}

/** Gambar bobber: pelampung merah-putih + goyangan saat nibble + tenggelam saat bite. */
export function drawBobber(ctx, x, y, dip, biting, time) {
  const bobY = y + Math.sin(time * 2.2) * 2 - dip * 14;
  ctx.strokeStyle = 'rgba(20,32,46,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y - 34);
  ctx.lineTo(x, bobY - 8);
  ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(x, bobY, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, bobY, 9, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#14202e';
  ctx.fillRect(x - 1.5, bobY - 16, 3, 8);
  if (biting) {
    // Tanda "!" besar di atas bobber saat gigitan sungguhan
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23c';
    ctx.strokeStyle = '#14202e';
    ctx.lineWidth = 6;
    ctx.strokeText('!', x, bobY - 52);
    ctx.fillText('!', x, bobY - 52);
  }
}

/** Gambar tali dari ujung joran ke bobber / ikan — garis utuh, kontras. */
export function drawLine(ctx, x0, y0, x1, y1, slack) {
  const midX = (x0 + x1) / 2;
  const sag = 14 + slack * 30;
  const midY = Math.max(y0, y1) + sag * 0.4 + (y1 > WATER.SURFACE_Y ? (y1 - WATER.SURFACE_Y) * 0.08 : 0);
  // Garis gelap di bawah + garis terang di atas supaya terbaca di langit dan air.
  ctx.strokeStyle = 'rgba(20,32,46,0.55)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(midX, midY, x1, y1);
  ctx.stroke();
  ctx.strokeStyle = slack > 0.6 ? 'rgba(255,255,255,0.7)' : '#fffbe8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(midX, midY, x1, y1);
  ctx.stroke();
  // Riak kecil tempat tali menembus permukaan
  if (y1 > WATER.SURFACE_Y && y0 < WATER.SURFACE_Y) {
    const t = (WATER.SURFACE_Y - y0) / (y1 - y0);
    const rx = x0 + (x1 - x0) * t;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(rx, WATER.SURFACE_Y + 2, 12, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
