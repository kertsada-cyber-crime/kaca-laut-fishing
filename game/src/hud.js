// KACA LAUT — hud.js
// HUD atas: jam hari + matahari, koin, tangkapan, peti es, banner tengah,
// dan petunjuk kontrol yang berubah mengikuti fase permainan.

import { fmtClock, isDusk } from './day.js';
import { coolerCapacity } from './shop.js';

/** Bar atas layar: judul, jam, koin, tangkapan, peti es. */
export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,18,28,0.88)';
  ctx.fillRect(0, 0, 1280, 44);
  ctx.fillStyle = '#f2c531';
  ctx.fillRect(0, 44, 1280, 3);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2c531';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('🎣 KACA LAUT', 16, 29);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px sans-serif';
  ctx.fillText('Satu Hari di Dermaga Kaca', 195, 29);

  // Jam + matahari kecil
  const cx = 480;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('🕐 ' + fmtClock(state.minuteOfDay), cx, 29);
  if (isDusk(state.minuteOfDay)) {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('🌇 SENJA', cx + 115, 29);
  }
  // Progress bar hari di bawah jam
  const dayFrac = (state.minuteOfDay - 360) / 720;
  ctx.fillStyle = '#22303f';
  ctx.fillRect(cx, 36, 150, 4);
  ctx.fillStyle = '#ffd23c';
  ctx.fillRect(cx, 36, 150 * dayFrac, 4);

  // Koin
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('🪙 ' + state.coins + ' koin', 820, 29);
  // Tangkapan
  ctx.fillStyle = '#ffffff';
  ctx.fillText('🐟 ' + state.caught.length + ' ekor', 950, 29);
  // Peti es
  const cap = coolerCapacity(state.upgrades);
  const full = state.cooler.length >= cap;
  ctx.fillStyle = full ? '#ff8080' : '#7dd8f2';
  ctx.fillText('🧊 ' + state.cooler.length + '/' + cap, 1052 - 16, 29);
  ctx.textAlign = 'left';
  if (full) {
    ctx.fillStyle = '#ff8080';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('PETI PENUH — JUAL [J]!', 1062, 29);
  }
}

/** Banner besar di tengah layar (STRIKE!, TALI PUTUS!, dsb.) dengan timer. */
export function drawBanner(ctx, banner, time) {
  if (!banner) return;
  const age = time - banner.t0;
  if (age > banner.dur) return;
  const alpha = age < 0.15 ? age / 0.15 : age > banner.dur - 0.4 ? (banner.dur - age) / 0.4 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px sans-serif';
  ctx.strokeStyle = 'rgba(10,18,28,0.9)';
  ctx.lineWidth = 8;
  ctx.strokeText(banner.text, 526, 330);
  ctx.fillStyle = banner.color;
  ctx.fillText(banner.text, 526, 330);
  if (banner.sub) {
    ctx.font = 'bold 20px sans-serif';
    ctx.strokeText(banner.sub, 526, 366);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(banner.sub, 526, 366);
  }
  ctx.restore();
}

/** Petunjuk kontrol di bawah layar, berubah per fase. */
export function drawHint(ctx, state) {
  const hints = {
    title: 'ENTER / klik — mulai hari • 1-4 beli di warung • J jual peti',
    cast: 'TAHAN Spasi / klik — isi power, LEPAS untuk melempar • klik bayangan ikan untuk membidik',
    wait: 'Tunggu… jangan tarik saat nibble! Tekan Spasi saat "!" muncul',
    fight: 'TAHAN Spasi untuk reel — jaga tension di ZONA HIJAU • lepas saat ikan lari',
    catch: 'Spasi / klik — lanjut memancing',
    dayend: 'R — main lagi besok',
    paused: 'ESC — lanjutkan',
  };
  const text = hints[state.phase] || '';
  ctx.fillStyle = 'rgba(10,18,28,0.75)';
  const w = ctx.measureText(text).width + 36;
  roundRect(ctx, (1052 - w) / 2, 684, w, 28, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 526, 703);
}

/** Info ikan yang sedang dilawan: nama + pola + zona + stamina + jarak. */
export function drawFightInfo(ctx, fight) {
  ctx.fillStyle = 'rgba(10,18,28,0.8)';
  roundRect(ctx, 16, 60, 340, 104, 10);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(fight.species.name + (fight.species.mythic ? '  ★ MITOS ★' : fight.species.rare ? '  ◆ LANGKA' : ''), 28, 82);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px sans-serif';
  const patternNames = { dart: 'Peluncur', diver: 'Penyelam', cruiser: 'Pengembara', chaos: 'Pengacau' };
  ctx.fillText('Pola: ' + (patternNames[fight.species.pattern] || '') + '  •  ' + fight.size.cm + ' cm', 28, 104);
  // Stamina ikan
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('STAMINA', 28, 132);
  ctx.fillStyle = '#22303f';
  ctx.fillRect(104, 121, 130, 12);
  ctx.fillStyle = fight.stamina < 0.35 ? '#ffd23c' : '#37c978';
  ctx.fillRect(104, 121, 130 * fight.stamina, 12);
  if (fight.stamina < 0.35) {
    ctx.fillStyle = '#ffd23c';
    ctx.fillText('LELAH!', 242, 132);
  }
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText('JARAK ' + Math.max(0, Math.round(fight.distance * 30)) + 'm', 344, 132);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#aebfd0';
  ctx.font = '13px sans-serif';
  ctx.fillText(fight.species.mythic ? 'Hanya di palung saat senja.' : 'Tahan Spasi di zona hijau untuk menguras stamina.', 28, 154);
}

/** Layar judul: nama game, cara main singkat, tombol mulai. */
export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(8,16,26,0.55)';
  ctx.fillRect(0, 0, 1052, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c531';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('KACA LAUT', 526, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = '26px sans-serif';
  ctx.fillText('Satu Hari di Dermaga Kaca', 526, 230);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#dfe9f2';
  ctx.fillText('Air laguna ini bening sampai ke dasar — pilih bayangan ikannya,', 526, 290);
  ctx.fillText('lempar dengan tepat, dan menangkan duel tension sebelum 18:00.', 526, 318);
  ctx.fillText('Jual tangkapanmu di warung, isi peti es, dan sambut kapal pembeli.', 526, 346);
  const pulse = 0.65 + Math.sin(time * 3) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#37c978';
  roundRect(ctx, 376, 390, 300, 54, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('MULAI HARI  ▶  [ENTER]', 526, 425);
  ctx.fillStyle = '#aebfd0';
  ctx.font = '15px sans-serif';
  ctx.fillText('Spasi: lempar / strike / reel   •   Mouse: bidik & klik   •   1-4: beli   •   J: jual   •   ESC: jeda', 526, 480);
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
