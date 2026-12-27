import { state } from './gameState.js';

let ctx = null;
let musicTimer = null;
let step = 0;

const MELODY = [
  293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 0,
  392.0, 440.0, 493.88, 587.33, 493.88, 440.0, 392.0, 0,
  329.63, 392.0, 440.0, 329.63, 293.66, 0, 293.66, 0,
  440.0, 392.0, 329.63, 293.66, 0, 0, 0, 0,
];

function getCtx() {
  if (state.muted) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur = 0.16, type = 'triangle', vol = 0.08, slideTo = null) {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noise(dur = 0.18, vol = 0.1, filterFreq = 900) {
  const c = getCtx();
  if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = c.createGain();
  gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start();
}

export const sound = {
  unlock() {
    getCtx();
    if (!musicTimer) {
      musicTimer = window.setInterval(() => {
        if (state.muted || !state.musicEnabled || state.mode === 'paused' || !ctx || ctx.state !== 'running') return;
        const f = MELODY[step++ % MELODY.length];
        if (f > 0) tone(f, 0.42, 'sine', 0.024);
        if (step % 8 === 1 && f > 0) tone(f / 2, 0.6, 'triangle', 0.015);
      }, 460);
    }
  },
  finaleFanfare() {
    [392.0, 493.88, 587.33, 783.99, 987.77].forEach((n, i) => {
      setTimeout(() => tone(n, 0.48, 'triangle', 0.08), i * 110);
    });
  },
  setMusic(enabled) {
    state.musicEnabled = enabled;
  },
  coin() {
    tone(987.77, 0.09, 'sine', 0.08);
    setTimeout(() => tone(1318.51, 0.16, 'sine', 0.07), 55);
  },
  splash() {
    noise(0.16, 0.08, 1200);
    tone(380, 0.1, 'sine', 0.05, 620);
  },
  tear() {
    noise(0.24, 0.12, 600);
    tone(250, 0.22, 'sawtooth', 0.05, 110);
  },
  shot() {
    tone(320, 0.08, 'triangle', 0.12, 120);
    noise(0.08, 0.07, 1700);
  },
  hit() {
    tone(760, 0.11, 'triangle', 0.1, 1120);
  },
  ok() {
    tone(587.33, 0.1, 'triangle', 0.08);
    setTimeout(() => tone(880, 0.18, 'triangle', 0.09), 70);
  },
  bad() {
    tone(210, 0.18, 'sawtooth', 0.06, 155);
  },
  charm() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => setTimeout(() => tone(n, 0.34, 'triangle', 0.08), i * 95));
  },
  bell() {
    tone(528, 0.9, 'sine', 0.1);
    tone(1056, 0.65, 'sine', 0.05);
  },
  launch() {
    tone(210, 0.38, 'sine', 0.032, 840);
  },
  boom() {
    noise(0.45, 0.13, 520);
    tone(120, 0.35, 'triangle', 0.08, 48);
  },
  click() {
    tone(620, 0.06, 'sine', 0.045);
  },
  toggleMute() {
    state.muted = !state.muted;
    return state.muted;
  },
};
