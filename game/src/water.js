// KACA LAUT — water.js
// Menggambar laguna kaca: langit, dermaga, air tembus pandang berzona,
// dasar laguna, rumput laut, batu, gelembung, riak, dan ikan yang berenang
// sebagai sosok yang TERLIHAT (bukan bayangan samar) di bawah permukaan.

import { WATER, ZONES, PANEL } from './config.js';

/** Gradien langit sesuai jam: pagi biru cerah, senja jingga. */
export function skyColor(minuteOfDay) {
  const dusk = Math.max(0, Math.min(1, (minuteOfDay - 15 * 60) / 120));
  const top = mix([126, 199, 235], [255, 150, 88], dusk);
  const bot = mix([214, 240, 250], [255, 205, 140], dusk);
  return { top: rgb(top), bot: rgb(bot), dusk };
}

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function rgb(c) {
  return `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
}

/** Matahari bergerak melintasi langit mengikuti jam hari. */
export function sunPos(minuteOfDay) {
  const f = (minuteOfDay - 360) / 720; // 06:00 -> 0, 18:00 -> 1
  return { x: 120 + f * 880, y: 150 - Math.sin(f * Math.PI) * 95 };
}

/** Langit + matahari + awan + dermaga kayu. */
export function drawSky(ctx, minuteOfDay, time) {
  const sky = skyColor(minuteOfDay);
  const g = ctx.createLinearGradient(0, 0, 0, WATER.SURFACE_Y);
  g.addColorStop(0, sky.top);
  g.addColorStop(1, sky.bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL.X, WATER.SURFACE_Y);

  // Matahari
  const sun = sunPos(minuteOfDay);
  ctx.fillStyle = sky.dusk > 0.5 ? '#ffdf8a' : '#fff3b0';
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,170,0.25)';
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 46, 0, Math.PI * 2);
  ctx.fill();

  // Awan pelan
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i++) {
    const cx = ((time * 6 + i * 380) % 1150) - 60;
    const cy = 62 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 64, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 44, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bukit jauh di seberang laguna
  ctx.fillStyle = sky.dusk > 0.5 ? '#8a6a7a' : '#7fae9e';
  ctx.beginPath();
  ctx.moveTo(0, WATER.SURFACE_Y);
  ctx.quadraticCurveTo(260, 158, 520, WATER.SURFACE_Y);
  ctx.quadraticCurveTo(760, 178, 1052, WATER.SURFACE_Y);
  ctx.closePath();
  ctx.fill();
}

/** Dermaga kayu + Nara si penjaga dermaga + joran. */
export function drawDock(ctx, minuteOfDay, rodAngle, time) {
  // Tiang + papan dermaga
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(216, 196, 12, 52);
  ctx.fillRect(420, 196, 12, 52);
  ctx.fillStyle = '#a9743f';
  ctx.fillRect(180, 196, 280, 16);
  ctx.fillStyle = '#96683a';
  for (let x = 180; x < 460; x += 28) ctx.fillRect(x, 196, 3, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(180, 208, 280, 4);

  // Nara: topi jerami, baju biru, berdiri di ujung dermaga
  const nx = 420, ny = 196;
  ctx.fillStyle = '#2f6db3'; // badan
  ctx.fillRect(nx - 11, ny - 52, 22, 34);
  ctx.fillStyle = '#f2c9a0'; // kepala
  ctx.beginPath();
  ctx.arc(nx, ny - 60, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c84a'; // topi jerami
  ctx.beginPath();
  ctx.ellipse(nx, ny - 66, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(nx - 8, ny - 76, 16, 10);
  ctx.fillStyle = '#2f6db3'; // kaki
  ctx.fillRect(nx - 9, ny - 18, 7, 18);
  ctx.fillRect(nx + 2, ny - 18, 7, 18);
  // Lengan memegang joran, mengikuti sudut joran
  const ax = nx + 12, ay = ny - 44;
  const hx = ax + Math.cos(rodAngle) * 34;
  const hy = ay + Math.sin(rodAngle) * 34;
  ctx.strokeStyle = '#2f6db3';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  // Joran
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hx - 8, hy + 6);
  ctx.lineTo(hx + Math.cos(rodAngle) * 96, hy + Math.sin(rodAngle) * 96);
  ctx.stroke();
  return { tipX: hx + Math.cos(rodAngle) * 96, tipY: hy + Math.sin(rodAngle) * 96 };
}

/** Air berzona + dasar laguna + rumput laut + batu + cahaya matahari. */
export function drawWater(ctx, minuteOfDay, time) {
  // Tiga zona dengan warna makin dalam
  for (const z of ZONES) {
    ctx.fillStyle = z.tint;
    ctx.globalAlpha = 0.82;
    ctx.fillRect(0, z.y0, PANEL.X, z.y1 - z.y0);
  }
  ctx.globalAlpha = 1;
  // Garis batas zona + label
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  for (const z of ZONES.slice(0, 2)) {
    ctx.beginPath();
    ctx.moveTo(0, z.y1);
    ctx.lineTo(PANEL.X, z.y1);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'left';
  ctx.fillText('DANGKAL', 14, 268);
  ctx.fillText('TENGAH', 14, 424);
  ctx.fillText('PALUNG', 14, 580);

  // Dasar laguna: pasir + batu
  ctx.fillStyle = '#d9c08a';
  ctx.beginPath();
  ctx.moveTo(0, 672);
  ctx.quadraticCurveTo(300, 652, 560, 676);
  ctx.quadraticCurveTo(820, 694, 1052, 668);
  ctx.lineTo(1052, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8d8578';
  for (const [bx, by, br] of [[180, 690, 16], [430, 696, 22], [700, 688, 14], [900, 694, 18]]) {
    ctx.beginPath();
    ctx.arc(bx, by, br, Math.PI, 0);
    ctx.fill();
  }

  // Rumput laut bergoyang
  ctx.strokeStyle = '#2e8f5b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const gx = 40 + i * 112 + Math.sin(i * 7) * 20;
    const sway = Math.sin(time * 1.4 + i * 1.7) * 10;
    ctx.beginPath();
    ctx.moveTo(gx, 700);
    ctx.quadraticCurveTo(gx + sway, 660, gx + sway * 1.6, 622 - (i % 3) * 14);
    ctx.stroke();
  }

  // Berkas cahaya matahari menembus air
  ctx.fillStyle = 'rgba(255,244,180,0.10)';
  const sun = sunPos(minuteOfDay);
  for (let i = 0; i < 3; i++) {
    const bx = sun.x - 90 + i * 110;
    ctx.beginPath();
    ctx.moveTo(bx, WATER.SURFACE_Y);
    ctx.lineTo(bx + 46, WATER.SURFACE_Y);
    ctx.lineTo(bx + 110, 700);
    ctx.lineTo(bx + 30, 700);
    ctx.closePath();
    ctx.fill();
  }

  // Garis permukaan air + kilau
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0, WATER.SURFACE_Y - 2, PANEL.X, 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < PANEL.X; x += 90) {
    const y = WATER.SURFACE_Y + 8 + Math.sin(time * 2 + x * 0.05) * 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 22, y - 4, x + 45, y);
    ctx.stroke();
  }
}

/** Gelembung naik: petunjuk lokasi gigitan cepat. */
export function drawBubbles(ctx, bubbles, time) {
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.5;
  for (const b of bubbles) {
    const y = b.y - ((time * b.speed) % 90);
    if (y < WATER.SURFACE_Y + 6) continue;
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(time * 2 + b.x) * 3, y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Riak melingkar di permukaan tempat bobber / kail masuk. */
export function drawRipples(ctx, ripples, time) {
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  for (const r of ripples) {
    const age = time - r.t0;
    if (age < 0 || age > 1.6) continue;
    const rad = 6 + age * 46;
    ctx.globalAlpha = 0.7 * (1 - age / 1.6);
    ctx.beginPath();
    ctx.ellipse(r.x, WATER.SURFACE_Y + 2, rad, rad * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Satu ikan, digambar sebagai sosok utuh: badan, ekor, sirip, mata, kilau.
 *  `scale` memperbesar untuk kartu tangkapan; `flip` menghadap kiri. */
export function drawFish(ctx, species, x, y, angle, scale, opts = {}) {
  const s = species.size * (opts.sizeMul || 1) * scale;
  const long = species.long ? 1.7 : 1;
  const wide = species.wide ? 1.5 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (opts.glow || species.glow) {
    ctx.shadowColor = species.color;
    ctx.shadowBlur = 18;
  }
  const bodyLen = s * long;
  const bodyH = s * 0.42 * wide;
  // Ekor
  ctx.fillStyle = species.color;
  ctx.beginPath();
  ctx.moveTo(-bodyLen * 0.42, 0);
  ctx.lineTo(-bodyLen * 0.72, -bodyH * 0.85);
  ctx.lineTo(-bodyLen * 0.72, bodyH * 0.85);
  ctx.closePath();
  ctx.fill();
  // Badan
  ctx.beginPath();
  ctx.ellipse(0, 0, bodyLen * 0.52, bodyH * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  // Perut terang
  ctx.fillStyle = species.belly;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.ellipse(bodyLen * 0.05, bodyH * 0.22, bodyLen * 0.36, bodyH * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Sirip punggung (langka = sirip tinggi mencolok)
  ctx.fillStyle = species.color;
  ctx.beginPath();
  ctx.moveTo(-bodyLen * 0.1, -bodyH * 0.45);
  ctx.lineTo(bodyLen * 0.08, -bodyH * (species.fin ? 1.25 : 0.8));
  ctx.lineTo(bodyLen * 0.3, -bodyH * 0.45);
  ctx.closePath();
  ctx.fill();
  // Mata
  ctx.fillStyle = '#14202e';
  ctx.beginPath();
  ctx.arc(bodyLen * 0.32, -bodyH * 0.12, Math.max(2.5, s * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bodyLen * 0.32 + 1.5, -bodyH * 0.12 - 1.5, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // Garis sisik
  ctx.strokeStyle = 'rgba(20,32,46,0.25)';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(bodyLen * 0.05 + i * bodyLen * 0.14, 0, bodyH * 0.34, -0.9, 0.9);
    ctx.stroke();
  }
  ctx.restore();
}
