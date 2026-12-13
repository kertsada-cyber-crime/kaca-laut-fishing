// KACA LAUT — shop.js
// Warung dermaga: panel samping yang selalu terlihat. Koin dari tangkapan
// dibelanjakan kapan saja antar lemparan; tiap upgrade mengubah angka yang
// TERLIHAT (meter, jarak, gigitan, kapasitas) — bukan stat tersembunyi.

import { SHOP, PANEL } from './config.js';

/** Level upgrade baru: semua 0. */
export function newUpgrades() {
  return { line: 0, rod: 0, bait: 0, cooler: 0 };
}

/** Kapasitas peti es dari level cooler (dasar 10, +5 per level). */
export function coolerCapacity(upgrades) {
  return 10 + upgrades.cooler * 5;
}

/** Harga level berikutnya, atau null bila sudah maks. */
export function nextCost(item, upgrades) {
  const lvl = upgrades[item.id];
  if (lvl >= item.costs.length) return null;
  return item.costs[lvl];
}

/** Beli upgrade bila koin cukup. Kembalikan {ok, reason}. */
export function buyUpgrade(state, itemId) {
  const item = SHOP.find((s) => s.id === itemId);
  if (!item) return { ok: false, reason: 'Barang tidak ada.' };
  const cost = nextCost(item, state.upgrades);
  if (cost === null) return { ok: false, reason: item.name + ' sudah maks!' };
  if (state.coins < cost) return { ok: false, reason: 'Koin kurang! Butuh ' + cost + '.' };
  state.coins -= cost;
  state.upgrades[item.id]++;
  return { ok: true, reason: item.name + ' Lv' + state.upgrades[item.id] + ' dibeli!' };
}

/** Jual seluruh isi peti es sekaligus (dipanggil dari panel / tombol J).
 *  Nilai hari sudah dihitung saat tangkapan (coinsEarned); jual hanya
 *  mengubah isi peti menjadi koin. */
export function sellCooler(state) {
  const n = state.cooler.length;
  if (n === 0) return { ok: false, reason: 'Peti es kosong.' };
  let total = 0;
  for (const c of state.cooler) total += c.coins;
  state.coins += total;
  state.cooler = [];
  return { ok: true, reason: 'Terjual ' + n + ' ekor: +' + total + ' koin!' };
}

/** Gambar panel warung + log hari ini di sisi kanan layar. */
export function drawShopPanel(ctx, state, time) {
  const x = PANEL.X, w = PANEL.W;
  // Latar panel
  ctx.fillStyle = 'rgba(12,22,34,0.92)';
  ctx.fillRect(x, 44, w, 676);
  ctx.fillStyle = '#f2c531';
  ctx.fillRect(x, 44, w, 4);

  let y = 66;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WARUNG DERMAGA', x + 14, y);
  y += 8;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(x + 14, y);
  ctx.lineTo(x + w - 14, y);
  ctx.stroke();
  y += 22;

  // 4 barang, masing-masing satu baris: nama, level, harga, efek
  for (let i = 0; i < SHOP.length; i++) {
    const item = SHOP[i];
    const lvl = state.upgrades[item.id];
    const cost = nextCost(item, state.upgrades);
    const afford = cost !== null && state.coins >= cost;
    ctx.fillStyle = afford ? 'rgba(55,201,120,0.16)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, x + 8, y, w - 16, 64, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText((i + 1) + '. ' + item.name, x + 16, y + 18);
    ctx.fillStyle = '#f2c531';
    ctx.font = '12px sans-serif';
    ctx.fillText('Lv ' + lvl + '/3  •  ' + item.effect, x + 16, y + 36);
    ctx.textAlign = 'right';
    if (cost === null) {
      ctx.fillStyle = '#37c978';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('MAKS', x + w - 16, y + 24);
    } else {
      ctx.fillStyle = afford ? '#37c978' : '#ff8080';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(cost + ' koin', x + w - 16, y + 24);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '12px sans-serif';
    ctx.fillText(item.desc, x + 16, y + 54);
    y += 72;
  }

  // Peti es + tombol jual
  const cap = coolerCapacity(state.upgrades);
  y += 4;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('PETI ES  ' + state.cooler.length + '/' + cap, x + 14, y);
  y += 12;
  ctx.fillStyle = '#22303f';
  roundRect(ctx, x + 14, y, w - 28, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#7dd8f2';
  const fw = (w - 28) * (state.cooler.length / cap);
  if (fw > 0) { roundRect(ctx, x + 14, y, fw, 14, 7); ctx.fill(); }
  y += 30;
  const canSell = state.cooler.length > 0;
  ctx.fillStyle = canSell ? '#37c978' : '#55606c';
  roundRect(ctx, x + 14, y, w - 28, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(canSell ? 'JUAL ISI PETI  [J]' : 'PETI KOSONG', x + w / 2, y + 22);
  ctx.textAlign = 'left';
  y += 52;

  // Log hari ini: 5 tangkapan terakhir + total
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('LOG HARI INI', x + 14, y);
  y += 8;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(x + 14, y);
  ctx.lineTo(x + w - 14, y);
  ctx.stroke();
  y += 20;
  ctx.font = '13px sans-serif';
  const recent = state.caught.slice(-5).reverse();
  if (recent.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('Belum ada tangkapan.', x + 14, y);
    ctx.fillText('Lempar kailmu, Nara!', x + 14, y + 18);
  } else {
    for (const c of recent) {
      ctx.fillStyle = c.perfect ? '#ffd23c' : '#ffffff';
      const star = c.perfect ? ' ★' : '';
      ctx.fillText(truncate(c.name, 16) + ' ' + c.cm + 'cm' + star, x + 14, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#7dd8f2';
      ctx.fillText('+' + c.coins, x + w - 14, y);
      ctx.textAlign = 'left';
      y += 19;
    }
  }
  y += 12;
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('NILAI HARI INI: ' + state.coinsEarned + ' koin', x + 14, y);
}

/** Klik di panel warung: kembalikan id barang yang diklik, atau 'sell', atau null. */
export function shopClickAt(state, mx, my) {
  const x = PANEL.X, w = PANEL.W;
  let y = 66 + 8 + 22;
  for (let i = 0; i < SHOP.length; i++) {
    if (mx >= x + 8 && mx <= x + w - 8 && my >= y && my <= y + 64) return SHOP[i].id;
    y += 72;
  }
  // Tombol jual: posisinya mengikuti drawShopPanel
  // (judul 66 -> +8 +22 -> 4 barang x72 -> +4 -> teks peti -> +12 -> bar -> +30)
  const sellY = 66 + 8 + 22 + 4 * 72 + 4 + 12 + 30;
  if (mx >= x + 14 && mx <= x + w - 14 && my >= sellY && my <= sellY + 34) return 'sell';
  return null;
}

function truncate(s, n) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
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
