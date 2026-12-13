// KACA LAUT — day.js
// Jam hari 06:00 -> 18:00, senja membuka spesies langka, kapal pembeli
// merapat di 18:00, layar penjualan menghitung total hari + bintang 1-3.

import { DAY, STARS } from './config.js';

/** Format menit hari menjadi "17:20". */
export function fmtClock(minuteOfDay) {
  const h = Math.floor(minuteOfDay / 60);
  const m = Math.floor(minuteOfDay % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

/** Apakah sudah senja (spesies langka keluar)? */
export function isDusk(minuteOfDay) {
  return minuteOfDay >= DAY.DUSK_MIN;
}

/** Majukan jam; kembalikan true tepat saat hari berakhir. */
export function advanceClock(state, dt) {
  if (state.phase === 'dayend' || state.phase === 'title') return false;
  state.minuteOfDay += DAY.MIN_PER_SEC * dt * 60 / 60;
  if (state.minuteOfDay >= DAY.END_MIN) {
    state.minuteOfDay = DAY.END_MIN;
    return true;
  }
  return false;
}

/** Bintang 1-3 dari total koin hari itu. */
export function starsFor(totalCoins) {
  for (const s of STARS) if (totalCoins >= s.min) return s.stars;
  return 0;
}

/** Ringkasan penjualan: total ekor, total koin, spesies baru, bintang. */
export function saleSummary(state) {
  const totalCoins = state.coinsEarned;
  const stars = starsFor(totalCoins);
  return {
    fish: state.caught.length,
    coins: totalCoins,
    species: state.caughtSpecies.size,
    stars,
    soldOut: state.caught.length > 0,
  };
}

/** Gambar kapal pembeli merapat di ujung dermaga (layar akhir hari). */
export function drawBoat(ctx, x, y, scale, time) {
  const bob = Math.sin(time * 1.6) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  // Lambung
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.moveTo(-150, 0);
  ctx.lineTo(150, 0);
  ctx.lineTo(120, 34);
  ctx.lineTo(-120, 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9743f';
  ctx.fillRect(-150, -6, 300, 8);
  // Kabin
  ctx.fillStyle = '#f2ead8';
  ctx.fillRect(-46, -58, 92, 52);
  ctx.fillStyle = '#2f6db3';
  ctx.fillRect(-36, -46, 22, 18);
  ctx.fillRect(14, -46, 22, 18);
  // Tiang + layar
  ctx.fillStyle = '#5a3a20';
  ctx.fillRect(-3, -128, 6, 122);
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath();
  ctx.moveTo(6, -124);
  ctx.lineTo(6, -42);
  ctx.lineTo(86, -42);
  ctx.closePath();
  ctx.fill();
  // Bendera
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(3, -128);
  ctx.lineTo(34, -120);
  ctx.lineTo(3, -112);
  ctx.closePath();
  ctx.fill();
  // Peti es di geladak
  ctx.fillStyle = '#bfe8f2';
  ctx.fillRect(-120, -34, 56, 30);
  ctx.fillStyle = '#2f6db3';
  ctx.fillRect(-120, -34, 56, 6);
  ctx.restore();
}

/** Panel layar penjualan akhir hari. */
export function drawSalePanel(ctx, summary, x, y, w) {
  ctx.fillStyle = 'rgba(10,18,28,0.88)';
  roundRect(ctx, x, y, w, 250, 14);
  ctx.fill();
  ctx.strokeStyle = '#f2c531';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, 250, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c531';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('HARI SELESAI', x + w / 2, y + 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText('Kapal pembeli merapat — peti es terjual!', x + w / 2, y + 70);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(summary.fish + ' ekor  •  ' + summary.species + '/12 spesies', x + w / 2, y + 108);
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(summary.coins + ' KOIN', x + w / 2, y + 152);
  // Bintang
  ctx.font = '40px sans-serif';
  let stars = '';
  for (let i = 0; i < 3; i++) stars += i < summary.stars ? '★' : '☆';
  ctx.fillText(stars, x + w / 2, y + 198);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px sans-serif';
  ctx.fillText('Tekan R / klik untuk main lagi', x + w / 2, y + 232);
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
