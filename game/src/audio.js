// Suara sintetis Runtuh Raya lewat WebAudio — tanpa aset luar.
// Dibuat hanya setelah gestur pertama pemain (aturan autoplay browser).

let ctx = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
}

export function isSoundEnabled() {
  return enabled;
}

/** Panggil dari gestur pemain pertama; aman dipanggil berkali-kali. */
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!enabled) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain, lowFreq) {
  if (!enabled) return;
  const ac = ensureAudio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start();
}

/** Bunyi benturan ringan saat balok jatuh. */
export function playThud(strength = 1) {
  tone(90 + strength * 40, 0.09, 'sine', 0.10 * Math.min(1, strength));
}

/** Bunyi patah saat sambungan putus. */
export function playCrack() {
  noiseBurst(0.08, 0.12, 2400);
  tone(320, 0.06, 'square', 0.05, 140);
}

/** Ledakan bom. */
export function playBoom() {
  noiseBurst(0.5, 0.5, 500);
  tone(70, 0.45, 'sine', 0.4, 30);
}

/** Klik alat / letak balok. */
export function playClick() {
  tone(660, 0.05, 'triangle', 0.08);
}

/** Nada menang. */
export function playWin() {
  tone(523, 0.14, 'triangle', 0.14);
  setTimeout(() => tone(659, 0.14, 'triangle', 0.14), 130);
  setTimeout(() => tone(784, 0.26, 'triangle', 0.16), 260);
}
