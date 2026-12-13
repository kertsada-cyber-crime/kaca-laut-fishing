// KACA LAUT — fight.js
// Duel tension: meter horizontal dengan zona hijau yang BERGERAK mengikuti
// arah lari ikan. Tahan untuk reel, lepas saat ikan lari. Terlalu tegang
// >=1 detik = tali PUTUS; terlalu kendur >=2 detik = kail LEPAS. Stamina
// ikan terkuras saat di-reel di zona hijau; ikan lelah = reel lebih cepat.

import { FIGHT, PANEL } from './config.js';
import { RUNNERS } from './fish.js';

/** State duel baru untuk satu ikan. */
export function newFight(wait, upgrades) {
  return {
    species: wait.species,
    trash: wait.trash,
    size: wait.size,
    t: 0,
    tension: 0.35,
    greenCenter: 0.5, // pusat zona hijau, bergerak mengikuti ikan
    stamina: 1,
    distance: 1, // 1 = jauh, 0 = tertangkap
    redTime: 0,
    slackTime: 0,
    perfect: true, // gugur bila tension pernah keluar zona hijau
    reeling: false,
    fishX: wait.x + 40,
    fishY: wait.fishY,
    lineLevel: upgrades.line,
    result: null, // 'caught' | 'snapped' | 'escaped' | null
  };
}

/** Majukan duel satu frame. `reeling` = pemain menahan tombol.
 *  Mengembalikan event: null | 'snapped' | 'escaped' | 'caught'. */
export function updateFight(f, dt, reeling) {
  f.t += dt;
  f.reeling = reeling;
  const runner = RUNNERS[f.species.pattern] || RUNNERS.cruiser;
  const run = runner(f.t, f.stamina);
  const tired = run.tired;

  // Zona hijau mengikuti arah lari: ikan lari keras -> zona bergeser ke tension tinggi.
  const targetCenter = 0.42 + run.pull * 0.3;
  f.greenCenter += (targetCenter - f.greenCenter) * dt * 2.2;

  // Tension: reel menaikkan, ikan lari menaikkan, lepas menurunkan.
  let dT = 0;
  if (reeling) dT += FIGHT.REEL_RATE * (tired ? 1.35 : 1);
  dT += run.pull * 0.5;
  if (!reeling) dT -= FIGHT.RELAX_RATE;
  f.tension += dT * dt;
  f.tension = Math.max(0, Math.min(1, f.tension));

  const inGreen = Math.abs(f.tension - f.greenCenter) <= FIGHT.GREEN_HALF;
  if (!inGreen) f.perfect = false;

  // Stamina terkuras hanya saat reel di zona hijau — hadiah untuk membaca ikan.
  if (reeling && inGreen) f.stamina = Math.max(0, f.stamina - FIGHT.STAMINA_DRAIN * dt);

  // Jarak: reel di hijau mendekatkan ikan; ikan lari menjauhkan.
  if (reeling && inGreen) f.distance -= dt * (0.11 + (1 - f.stamina) * 0.12);
  if (run.pull > 0.7 && !reeling) f.distance += dt * 0.05;
  f.distance = Math.max(0, Math.min(1.15, f.distance));

  // Gerak ikan di air: tarikan vertikal + goyangan horizontal
  f.fishY += run.vy * 42 * dt;
  f.fishY = Math.max(280, Math.min(660, f.fishY));
  f.fishX += Math.sin(f.t * 2.4) * 26 * dt + (reeling ? -14 * dt : 8 * dt);
  f.fishX = Math.max(120, Math.min(PANEL.X - 80, f.fishX));

  // Tali putus: tension di merah (>=0.9) cukup lama. Tali Kuat memperlambat.
  if (f.tension >= FIGHT.SNAP_RED) {
    f.redTime += dt;
    const limit = FIGHT.SNAP_TIME + f.lineLevel * 0.6;
    if (f.redTime >= limit) { f.result = 'snapped'; return 'snapped'; }
  } else {
    f.redTime = Math.max(0, f.redTime - dt * 2);
  }

  // Kail lepas: tension terlalu kendur cukup lama.
  if (f.tension <= FIGHT.SLACK_LOW) {
    f.slackTime += dt;
    if (f.slackTime >= FIGHT.SLACK_TIME) { f.result = 'escaped'; return 'escaped'; }
  } else {
    f.slackTime = Math.max(0, f.slackTime - dt * 2);
  }

  if (f.distance <= 0) { f.result = 'caught'; return 'caught'; }
  return null;
}

/** Gambar meter tension: bar horizontal, zona hijau bergerak, angka, panah arah. */
export function drawTension(ctx, f, x, y, w) {
  const h = 30;
  const gx0 = x + (f.greenCenter - FIGHT.GREEN_HALF) * w;
  const gx1 = x + (f.greenCenter + FIGHT.GREEN_HALF) * w;
  // Bingkai (stamina + jarak pindah ke panel info ikan di kiri atas)
  ctx.fillStyle = 'rgba(10,18,28,0.82)';
  roundRect(ctx, x - 8, y - 30, w + 16, h + 46, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TENSION', x, y - 10);
  ctx.textAlign = 'right';
  ctx.fillText(Math.round(f.tension * 100) + '%', x + w, y - 10);

  // Latar bar: merah di ujung kanan, abu di kiri
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#3a5a78');
  grad.addColorStop(0.7, '#3a5a78');
  grad.addColorStop(0.9, '#ef4444');
  grad.addColorStop(1, '#ef4444');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();

  // Zona hijau (pola garis supaya terbaca tanpa warna)
  ctx.fillStyle = '#37c978';
  ctx.fillRect(gx0, y, gx1 - gx0, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.5;
  for (let gx = gx0 + 8; gx < gx1; gx += 14) {
    ctx.beginPath();
    ctx.moveTo(gx, y + 4);
    ctx.lineTo(gx + 6, y + h - 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ZONA AMAN', (gx0 + gx1) / 2, y + h + 13);

  // Jarum tension
  const nx = x + f.tension * w;
  const inGreen = Math.abs(f.tension - f.greenCenter) <= FIGHT.GREEN_HALF;
  ctx.fillStyle = f.tension >= FIGHT.SNAP_RED ? '#ff2222' : inGreen ? '#ffffff' : '#ffd23c';
  ctx.beginPath();
  ctx.moveTo(nx, y - 6);
  ctx.lineTo(nx - 8, y - 18);
  ctx.lineTo(nx + 8, y - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(nx - 2, y - 2, 4, h + 4);

  // Peringatan putus / lepas dengan hitung mundur (di atas meter, tidak menutup air)
  if (f.redTime > 0.15) {
    ctx.fillStyle = '#ff4444';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('! TALI MAU PUTUS — LEPAS!', x, y - 40);
  } else if (f.slackTime > 0.3) {
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Kail kendur — TAHAN untuk reel!', x, y - 40);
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
