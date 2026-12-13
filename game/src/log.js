// KACA LAUT — log.js
// Koleksi 12 spesies (yang belum tertangkap tampil sebagai siluet "?") dan
// kartu tangkapan: nama, panjang, berat, nilai koin, bintang sempurna.

import { SPECIES } from './config.js';
import { drawFish } from './water.js';

/** Koleksi baru: set id spesies yang sudah tertangkap. */
export function newCollection() {
  return new Set();
}

/** Kartu tangkapan untuk satu hasil tangkapan. */
export function makeCatchRecord(species, size, coins, perfect, trash) {
  if (trash) {
    return { name: trash.name, joke: trash.joke, cm: 0, kg: 0, coins: 0, perfect: false, trash: true, speciesId: null };
  }
  return { name: species.name, cm: size.cm, kg: size.kg, coins, perfect, trash: false, speciesId: species.id, pattern: species.pattern, rare: species.rare, mythic: species.mythic };
}

/** Gambar kartu tangkapan di tengah layar (fase catch). */
export function drawCatchCard(ctx, record, species, time) {
  const w = 520, h = 300;
  const x = (1052 - w) / 2, y = 190;
  // Bayangan + bingkai
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, x + 6, y + 8, w, h, 16);
  ctx.fill();
  ctx.fillStyle = record.perfect ? '#fff3c4' : '#fdf8ec';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = record.mythic ? '#a8e6ff' : record.rare ? '#f2c531' : '#2f6db3';
  ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();

  ctx.textAlign = 'center';
  if (record.trash) {
    ctx.fillStyle = '#8a5a33';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('BUKAN IKAN!', x + w / 2, y + 44);
    ctx.font = 'bold 34px sans-serif';
    ctx.fillStyle = '#14202e';
    ctx.fillText(record.name, x + w / 2, y + 92);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#5a6b84';
    ctx.fillText(record.joke, x + w / 2, y + 130);
    ctx.fillStyle = '#8a5a33';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Nilai: 0 koin — dibuang kembali.', x + w / 2, y + 172);
  } else {
    ctx.fillStyle = record.perfect ? '#b8860b' : '#2f6db3';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(record.perfect ? '★ TANGKAPAN SEMPURNA ★' : 'TANGKAPAN!', x + w / 2, y + 40);
    // Ikan besar di tengah kartu
    drawFish(ctx, species, x + w / 2, y + 130, Math.sin(time * 1.2) * 0.06, 1.6, { sizeMul: 1 });
    ctx.fillStyle = '#14202e';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(record.name, x + w / 2, y + 200);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#33475c';
    ctx.fillText(record.cm + ' cm   •   ' + record.kg + ' kg', x + w / 2, y + 232);
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('+' + record.coins + ' koin', x + w / 2, y + 270);
  }
  ctx.fillStyle = '#5a6b84';
  ctx.font = '15px sans-serif';
  ctx.fillText('Spasi / klik untuk lanjut', x + w / 2, y + h - 14);
}

/** Gambar strip koleksi: 12 slot, tertangkap = ikan mini, belum = "?". */
export function drawCollectionStrip(ctx, caughtSpecies, x, y) {
  ctx.fillStyle = 'rgba(10,18,28,0.8)';
  roundRect(ctx, x - 10, y - 8, 12 * 62 + 20, 66, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KOLEKSI ' + caughtSpecies.size + '/12', x, y - 16);
  for (let i = 0; i < SPECIES.length; i++) {
    const sp = SPECIES[i];
    const cx = x + i * 62 + 26;
    const cy = y + 26;
    const got = caughtSpecies.has(sp.id);
    ctx.fillStyle = got ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    if (got) {
      drawFish(ctx, sp, cx, cy, 0, 0.42, {});
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', cx, cy + 8);
    }
    if (sp.mythic) {
      ctx.fillStyle = '#a8e6ff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MITOS', cx, cy + 36);
    }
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
