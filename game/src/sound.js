// KACA LAUT — sound.js
// Semua suara disintesis dengan WebAudio — tanpa file audio, tanpa network.
// AudioContext dibuat saat gestur pertama pemain (aturan autoplay browser).

let audio = null;
let muted = false;

function ensure() {
  if (audio) return audio;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio = new AC();
  } catch {
    return null;
  }
  return audio;
}

/** Panggil dari gestur pertama (klik / tombol) supaya suara diizinkan. */
export function unlockAudio() {
  const ctx = ensure();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Satu nada pendek: frekuensi, durasi, bentuk gelombang, volume. */
function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
  if (muted) return;
  const ctx = ensure();
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Derau pendek untuk debuk air (noise buffer sekali pakai). */
function splashNoise(dur, vol) {
  if (muted) return;
  const ctx = ensure();
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

export const sfx = {
  cast() { tone(420, 0.18, 'sine', 0.12, 0, 900); },
  splash() { splashNoise(0.25, 0.25); tone(180, 0.2, 'sine', 0.1, 0, 90); },
  nibble() { tone(660, 0.07, 'square', 0.08); },
  bite() { tone(880, 0.12, 'square', 0.14); tone(1320, 0.16, 'square', 0.12, 0.08); },
  strike() { tone(520, 0.1, 'triangle', 0.16, 0, 1040); },
  reel() { tone(300 + Math.random() * 120, 0.05, 'sawtooth', 0.04); },
  snap() { tone(220, 0.3, 'sawtooth', 0.18, 0, 60); splashNoise(0.15, 0.12); },
  escape() { tone(330, 0.35, 'sine', 0.12, 0, 110); },
  catch() {
    tone(523, 0.12, 'triangle', 0.15);
    tone(659, 0.12, 'triangle', 0.15, 0.1);
    tone(784, 0.2, 'triangle', 0.16, 0.2);
    tone(1046, 0.3, 'triangle', 0.14, 0.3);
  },
  perfect() {
    tone(784, 0.12, 'sine', 0.14);
    tone(988, 0.12, 'sine', 0.14, 0.09);
    tone(1175, 0.12, 'sine', 0.14, 0.18);
    tone(1568, 0.35, 'sine', 0.13, 0.27);
  },
  buy() { tone(740, 0.08, 'triangle', 0.14); tone(988, 0.14, 'triangle', 0.14, 0.07); },
  denied() { tone(160, 0.16, 'square', 0.1); },
  sell() { tone(587, 0.1, 'triangle', 0.14); tone(880, 0.18, 'triangle', 0.14, 0.08); },
  boat() { tone(196, 0.5, 'sine', 0.12); tone(262, 0.5, 'sine', 0.1, 0.4); },
};
