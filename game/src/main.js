// KACA LAUT — main.js
// Mesin state: title -> cast -> wait -> fight -> catch -> (cast ...) -> dayend.
// Satu tombol + mouse: Spasi/klik = lempar / strike / reel, sesuai fase.
// Canvas 2D 1280x720, tanpa network, tanpa cookie, tanpa service worker.

import { VIEW, WATER, DAY, PANEL, SHOP } from './config.js';
import { speciesById, rollSize, coinValue, availableSpecies } from './fish.js';
import { drawSky, drawDock, drawWater, drawBubbles, drawRipples, drawFish, sunPos } from './water.js';
import { newCast, updatePower, castTarget, startFly, flyPos, newWait, updateWait, strikeWindowLeft, drawPowerBar, drawBobber, drawLine } from './cast.js';
import { newFight, updateFight, drawTension } from './fight.js';
import { fmtClock, advanceClock, saleSummary, drawBoat, drawSalePanel } from './day.js';
import { newUpgrades, coolerCapacity, buyUpgrade, sellCooler, drawShopPanel, shopClickAt } from './shop.js';
import { newCollection, makeCatchRecord, drawCatchCard, drawCollectionStrip } from './log.js';
import { drawTopBar, drawBanner, drawHint, drawFightInfo, drawTitle } from './hud.js';
import { unlockAudio, toggleMute, sfx } from './sound.js';
import { applyShot, seededRand } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.W;
canvas.height = VIEW.H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const SHOT_MODE = !!shotName;

// ---- State ----
function freshState() {
  return {
    phase: 'title',
    prevPhase: null,
    minuteOfDay: DAY.START_MIN,
    coins: 0,
    coinsEarned: 0,
    caught: [],
    caughtSpecies: newCollection(),
    cooler: [],
    held: null, // tangkapan menunggu peti es kosong
    upgrades: newUpgrades(),
    cast: newCast(),
    wait: null,
    fight: null,
    catchRecord: null,
    catchSpecies: null,
    sale: null,
    freeFish: [],
    bubbles: [],
    ripples: [],
    banner: null,
    aimX: 640,
    rodAngle: -0.5,
    spaceHeld: false,
    mouseHeld: false,
    time: 0,
    shot: null,
    stats: { casts: 0, strikes: 0, caught: 0, snapped: 0, escaped: 0 },
  };
}

const state = freshState();
const rand = Math.random;

function setBanner(text, sub, color, dur = 2.2) {
  state.banner = { text, sub: sub || '', color: color || '#ffffff', t0: state.time, dur };
}

// ---- Ikan bebas ----
function spawnFreeFish() {
  const pool = availableSpecies(state.minuteOfDay);
  state.freeFish = [];
  for (let i = 0; i < 5; i++) {
    const sp = pool[Math.floor(rand() * pool.length)];
    const zone = sp.zone;
    const y = zone === 'shallow' ? 300 + rand() * 70 : zone === 'mid' ? 440 + rand() * 80 : 590 + rand() * 80;
    state.freeFish.push({
      species: sp,
      x: 120 + rand() * 880,
      y,
      dir: rand() < 0.5 ? -1 : 1,
      speed: 14 + rand() * 18,
      phase: rand() * 6.28,
    });
  }
}

function updateFreeFish(dt) {
  for (const f of state.freeFish) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(state.time * 1.3 + f.phase) * 8 * dt;
    if (f.x > PANEL.X - 40) { f.x = PANEL.X - 40; f.dir = -1; }
    if (f.x < 60) { f.x = 60; f.dir = 1; }
  }
  // Gelembung baru sesekali
  if (rand() < dt * 0.5 && state.bubbles.length < 8) {
    state.bubbles.push({ x: 150 + rand() * 850, y: 380 + rand() * 260, r: 3 + rand() * 4, speed: 18 + rand() * 16 });
  }
}

// ---- Alur permainan ----
function startDay() {
  const keepUpgrades = false;
  const s = freshState();
  Object.assign(state, s);
  state.phase = 'cast';
  spawnFreeFish();
  setBanner('HARI BARU — 06:00', 'Isi peti es sebelum kapal datang 18:00!', '#ffd23c', 2.6);
}

function startCharging() {
  if (state.held) {
    setBanner('PETI PENUH!', 'Jual isi peti dulu [J] — tangkapanmu menunggu.', '#ff8080');
    return;
  }
  state.cast = newCast();
  state.cast.charging = true;
  state.phase = 'cast';
}

function releaseCast() {
  const cast = state.cast;
  if (!cast.charging) return;
  cast.charging = false;
  const target = castTarget(cast, state.upgrades.rod, state.aimX);
  const tip = rodTip();
  startFly(cast, tip.x, tip.y, target);
  state.castTarget = target;
  state.stats.casts++;
  sfx.cast();
}

function landBobber() {
  const cast = state.cast;
  cast.flying = false;
  cast.bobX = state.castTarget.x;
  cast.bobY = WATER.SURFACE_Y;
  state.ripples.push({ x: cast.bobX, t0: state.time });
  sfx.splash();
  const bubbleNear = state.bubbles.some((b) => Math.abs(b.x - cast.bobX) < 70);
  state.wait = newWait(state.castTarget, state.minuteOfDay, rand, state.upgrades.bait, bubbleNear);
  state.phase = 'wait';
  if (bubbleNear) setBanner('GELEMBUNG!', 'Umpan di gelembung — gigitan datang cepat.', '#7dd8f2', 1.8);
}

function strikeAttempt() {
  const w = state.wait;
  if (!w) return;
  state.stats.strikes++;
  if (w.biteAt < 0) {
    // Tarik saat nibble / sebelum gigitan: ikan kabur.
    sfx.escape();
    setBanner('IKAN KABUR!', 'Terlalu cepat — tunggu tanda "!" dulu.', '#ff8080');
    state.wait = null;
    state.phase = 'cast';
    state.stats.escaped++;
    return;
  }
  if (strikeWindowLeft(w) > 0) {
    sfx.strike();
    state.fight = newFight(w, state.upgrades);
    state.wait = null;
    state.phase = 'fight';
  }
  // Lewat jendela: update loop sudah membuat ikan kabur.
}

function finishCatch() {
  const f = state.fight;
  const perfect = f.perfect && !f.trash;
  const coins = f.trash ? 0 : coinValue(f.species, perfect);
  const record = makeCatchRecord(f.species, f.size, coins, perfect, f.trash);
  state.catchRecord = record;
  state.catchSpecies = f.species;
  state.stats.caught++;
  if (!f.trash) {
    state.caught.push(record);
    state.caughtSpecies.add(f.species.id);
    state.coinsEarned += coins;
    const cap = coolerCapacity(state.upgrades);
    if (state.cooler.length < cap) {
      state.cooler.push({ coins });
    } else {
      state.held = record; // peti penuh: tangkapan ditahan, tidak hilang
      setBanner('PETI PENUH!', 'Tangkapan ditahan — jual isi peti [J].', '#ff8080', 3);
    }
  }
  if (f.trash) sfx.denied();
  else if (perfect) sfx.perfect();
  else sfx.catch();
  state.fight = null;
  state.phase = 'catch';
}

function endDay() {
  state.sale = saleSummary(state);
  state.phase = 'dayend';
  sfx.boat();
}

function restartDay() {
  startDay();
}

// ---- Input ----
function rodTip() {
  // Ujung joran dihitung dari posisi Nara (sama seperti drawDock).
  const hx = 432 + Math.cos(state.rodAngle) * 34;
  const hy = 152 + Math.sin(state.rodAngle) * 34;
  return { x: hx + Math.cos(state.rodAngle) * 96, y: hy + Math.sin(state.rodAngle) * 96 };
}

function pressAction() {
  unlockAudio();
  if (state.phase === 'title') { startDay(); return; }
  if (state.phase === 'paused') { state.phase = state.prevPhase || 'cast'; return; }
  if (state.phase === 'cast') { startCharging(); return; }
  if (state.phase === 'wait') { strikeAttempt(); return; }
  if (state.phase === 'fight') { state.spaceHeld = true; return; }
  if (state.phase === 'catch') { state.phase = 'cast'; state.catchRecord = null; return; }
  if (state.phase === 'dayend') { return; }
}

function releaseAction() {
  if (state.phase === 'cast') releaseCast();
  if (state.phase === 'fight') state.spaceHeld = false;
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (VIEW.W / r.width),
    y: (e.clientY - r.top) * (VIEW.H / r.height),
  };
}

canvas.addEventListener('mousedown', (e) => {
  unlockAudio();
  const p = canvasPos(e);
  // Klik warung dulu: beli / jual.
  if (p.x >= PANEL.X) {
    const hit = shopClickAt(state, p.x, p.y);
    if (hit === 'sell') {
      const res = sellCooler(state);
      if (res.ok && state.held) {
        state.cooler.push({ coins: state.held.coins });
        state.held = null;
      }
      setBanner(res.ok ? 'TERJUAL!' : 'PETI KOSONG', res.reason, res.ok ? '#37c978' : '#ff8080');
      if (res.ok) sfx.sell();
      else sfx.denied();
      return;
    }
    if (hit) {
      const res = buyUpgrade(state, hit);
      setBanner(res.ok ? 'DIBELI!' : 'BELUM BISA', res.reason, res.ok ? '#37c978' : '#ff8080');
      if (res.ok) sfx.buy();
      else sfx.denied();
      return;
    }
  }
  // Bidik: klik bayangan ikan bebas = arahkan lemparan ke sana.
  if (state.phase === 'cast') {
    let best = null, bestD = 70;
    for (const f of state.freeFish) {
      const d = Math.hypot(f.x - p.x, f.y - p.y);
      if (d < bestD) { bestD = d; best = f; }
    }
    if (best) {
      state.aimX = best.x;
      setBanner('TARGET: ' + best.species.name, 'Lempar ke bayangan itu!', '#7dd8f2', 1.4);
    } else {
      state.aimX = Math.max(360, Math.min(p.x, PANEL.X - 60));
    }
  }
  state.mouseHeld = true;
  pressAction();
});

canvas.addEventListener('mouseup', () => {
  state.mouseHeld = false;
  releaseAction();
});

canvas.addEventListener('mousemove', (e) => {
  if (state.phase === 'cast') {
    const p = canvasPos(e);
    state.aimX = Math.max(360, Math.min(p.x, PANEL.X - 60));
  }
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) pressAction();
    return;
  }
  if (e.repeat) return;
  if (e.code === 'Enter') {
    unlockAudio();
    if (state.phase === 'title') startDay();
    else if (state.phase === 'catch') { state.phase = 'cast'; state.catchRecord = null; }
    else if (state.phase === 'dayend') restartDay();
    return;
  }
  if (e.code === 'Escape') {
    if (state.phase === 'paused') state.phase = state.prevPhase || 'cast';
    else if (state.phase !== 'title' && state.phase !== 'dayend') {
      state.prevPhase = state.phase;
      state.phase = 'paused';
    }
    return;
  }
  if (e.code === 'KeyR' && state.phase === 'dayend') { restartDay(); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (e.code === 'KeyJ') {
    const res = sellCooler(state);
    if (res.ok && state.held) {
      state.cooler.push({ coins: state.held.coins });
      state.held = null;
    }
    setBanner(res.ok ? 'TERJUAL!' : 'PETI KOSONG', res.reason, res.ok ? '#37c978' : '#ff8080');
    if (res.ok) sfx.sell();
    else sfx.denied();
    return;
  }
  const buyKeys = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
  if (e.code in buyKeys) {
    const item = SHOP[buyKeys[e.code]];
    const res = buyUpgrade(state, item.id);
    setBanner(res.ok ? 'DIBELI!' : 'BELUM BISA', res.reason, res.ok ? '#37c978' : '#ff8080');
    if (res.ok) sfx.buy();
    else sfx.denied();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') releaseAction();
});

// ---- Update ----
function update(dt) {
  state.time += dt;
  updateFreeFish(dt);

  // Jam berjalan di fase aktif (bukan saat duel — duel diselesaikan dulu).
  if (state.phase === 'cast' || state.phase === 'wait' || state.phase === 'catch') {
    if (advanceClock(state, dt)) {
      // Hari berakhir di antara lemparan: selesaikan fase dulu bila sedang menunggu.
      if (state.phase === 'wait') {
        state.wait = null;
      }
      endDay();
      return;
    }
  }

  if (state.phase === 'cast') {
    const cast = state.cast;
    if (cast.charging) updatePower(cast, dt);
    if (cast.flying) {
      cast.flyT += dt;
      const pos = flyPos(cast);
      if (pos.done) landBobber();
    }
    // Sudut joran mengikuti bidikan
    const targetAngle = Math.atan2(WATER.SURFACE_Y - 152, state.aimX - 432);
    state.rodAngle += (Math.max(-1.1, Math.min(-0.15, targetAngle)) - state.rodAngle) * dt * 4;
  }

  if (state.phase === 'wait' && state.wait) {
    const w = state.wait;
    const ev = updateWait(w, dt);
    if (ev === 'nibble') {
      sfx.nibble();
      state.ripples.push({ x: w.x, t0: state.time });
    } else if (ev === 'bite') {
      sfx.bite();
      setBanner('STRIKE!', 'Tekan Spasi SEKARANG!', '#ffd23c', 1.4);
    }
    // Lewat jendela strike: ikan kabur.
    if (w.biteAt >= 0 && strikeWindowLeft(w) <= 0) {
      sfx.escape();
      setBanner('IKAN KABUR!', 'Terlambat — gigitan hanya sesaat.', '#ff8080');
      state.wait = null;
      state.phase = 'cast';
      state.stats.escaped++;
    }
    const targetAngle = Math.atan2(w.fishY - 152, w.x - 432);
    state.rodAngle += (Math.max(-1.1, Math.min(0.4, targetAngle)) - state.rodAngle) * dt * 3;
  }

  if (state.phase === 'fight' && state.fight) {
    const f = state.fight;
    const ev = updateFight(f, dt, state.spaceHeld || state.mouseHeld);
    if (ev === 'snapped') {
      sfx.snap();
      setBanner('TALI PUTUS!', 'Tension merah terlalu lama. Beli Tali Kuat!', '#ff4444', 2.6);
      state.fight = null;
      state.phase = 'cast';
      state.stats.snapped++;
    } else if (ev === 'escaped') {
      sfx.escape();
      setBanner('KAIL LEPAS!', 'Terlalu kendur — tahan untuk reel.', '#ff8080', 2.6);
      state.fight = null;
      state.phase = 'cast';
      state.stats.escaped++;
    } else if (ev === 'caught') {
      finishCatch();
    }
    const targetAngle = Math.atan2(f.fishY - 152, f.fishX - 432);
    state.rodAngle += (Math.max(-1.1, Math.min(0.5, targetAngle)) - state.rodAngle) * dt * 3;
    if (state.spaceHeld && Math.random() < dt * 6) sfx.reel();
  }
}

// ---- Render ----
function render() {
  const t = state.time;
  drawSky(ctx, state.minuteOfDay, t);
  drawWater(ctx, state.minuteOfDay, t);
  drawBubbles(ctx, state.bubbles, t);
  drawRipples(ctx, state.ripples, t);

  // Ikan bebas berenang
  for (const f of state.freeFish) {
    const bobY = f.y + Math.sin(t * 1.5 + f.phase) * 6;
    drawFish(ctx, f.species, f.x, bobY, f.dir > 0 ? 0 : Math.PI, 0.8, { glow: false });
  }

  // Ikan target saat menunggu (mendekat ke umpan)
  if (state.phase === 'wait' && state.wait) {
    const w = state.wait;
    const ang = Math.sin(t * 2) * 0.08;
    drawFish(ctx, w.species, w.fishX, w.fishY, w.fishX > w.x ? Math.PI : 0, 0.85, {});
    if (w.trash) {
      ctx.fillStyle = '#8a5a33';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', w.fishX, w.fishY - 30);
    }
  }

  // Dermaga + Nara + joran
  const tip = drawDock(ctx, state.minuteOfDay, state.rodAngle, t);

  // Tali + bobber / ikan di ujung tali
  if (state.phase === 'cast' && state.cast.flying) {
    const pos = flyPos(state.cast);
    drawLine(ctx, tip.x, tip.y, pos.x, pos.y, 0.2);
    drawBobber(ctx, pos.x, pos.y, 0, false, t);
  } else if (state.phase === 'wait' && state.wait) {
    const w = state.wait;
    const biting = w.biteAt >= 0;
    const dip = biting ? 1 : (w.schedIdx > 0 && w.waiting < (w.schedule[w.schedIdx - 1]?.at ?? 0) + 0.3 ? 0.5 : 0);
    drawLine(ctx, tip.x, tip.y, w.x, WATER.SURFACE_Y, 0.25);
    drawBobber(ctx, w.x, WATER.SURFACE_Y, dip, biting, t);
  } else if (state.phase === 'fight' && state.fight) {
    const f = state.fight;
    const slack = 1 - f.tension;
    drawLine(ctx, tip.x, tip.y, f.fishX, f.fishY, slack);
    const ang = Math.sin(t * 3) * 0.12 + (f.tension > 0.7 ? 0.15 : 0);
    drawFish(ctx, f.species, f.fishX, f.fishY, ang, 1.0, {});
    drawTension(ctx, f, 120, 600, 520);
    drawFightInfo(ctx, f);
  }

  // Power bar saat mengisi lemparan (tetap terlihat saat bobber melayang)
  if (state.phase === 'cast' && (state.cast.charging || state.cast.flying)) {
    drawPowerBar(ctx, state.cast);
    // Penanda bidikan di permukaan air
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(state.aimX, WATER.SURFACE_Y + 2, 26, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Kartu tangkapan + strip koleksi
  if (state.phase === 'catch' && state.catchRecord) {
    drawCatchCard(ctx, state.catchRecord, state.catchSpecies, t);
    drawCollectionStrip(ctx, state.caughtSpecies, 150, 560);
  }

  // Akhir hari: kapal + panel penjualan
  if (state.phase === 'dayend' && state.sale) {
    drawBoat(ctx, 700, 244, 1.0, t);
    drawSalePanel(ctx, state.sale, 326, 380, 400);
  }

  // Judul
  if (state.phase === 'title') drawTitle(ctx, t);
  if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(8,16,26,0.6)';
    ctx.fillRect(0, 0, 1052, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('JEDA  —  ESC untuk lanjut', 526, 360);
  }

  // Panel kanan + HUD + banner + petunjuk (selalu di atas)
  drawShopPanel(ctx, state, t);
  drawTopBar(ctx, state);
  drawBanner(ctx, state.banner, t);
  drawHint(ctx, state);
}

// ---- Loop utama ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT_MODE) {
    if (state.phase !== 'paused') update(dt);
  } else {
    state.time += 0; // shot beku: satu frame deterministik
  }
  render();
  if (SHOT_MODE && !window.__shotReady) {
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

// ---- Boot ----
if (SHOT_MODE) {
  const ok = applyShot(state, shotName);
  if (!ok) document.title = 'KACA LAUT — shot tidak dikenal: ' + shotName;
  state.time = 2.0; // waktu tetap supaya riak/gelembung stabil
  render();
  window.__shotReady = true;
  // Tetap jalankan loop tanpa update supaya font/canvas stabil, tapi tanpa gerak.
  requestAnimationFrame(function still(now) {
    render();
    requestAnimationFrame(still);
  });
} else {
  spawnFreeFish();
  requestAnimationFrame(frame);
}

// API debug untuk playtest otomatis (dipakai skrip uji, bukan bagian gameplay).
window.__kaca = {
  state,
  startDay,
  pressAction,
  releaseAction,
  setClock(min) { state.minuteOfDay = min; },
  skipToBite() {
    if (state.wait) {
      state.wait.schedule = [{ at: state.wait.waiting + 0.05, kind: 'bite' }];
      state.wait.schedIdx = 0;
    }
  },
};
