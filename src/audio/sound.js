import { gameState } from '../state/gameState.js';

let ctx = null;
let musicTimer = null;
let musicStep = 0;

// Gentle Yo/Pentatonic Japanese summer festival melody (D4, E4, G4, A4, B4, D5)
const MELODY_NOTES = [
  293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 0,
  392.0, 440.0, 493.88, 587.33, 493.88, 440.0, 392.0, 0,
  329.63, 392.0, 440.0, 329.63, 293.66, 0, 293.66, 0,
  440.0, 392.0, 329.63, 293.66, 293.66, 0, 0, 0,
];

function ensureCtx() {
  if (gameState.muted) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(freq, duration = 0.16, type = 'triangle', volume = 0.08, slideTo = null) {
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
  }
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoiseBurst(duration = 0.18, volume = 0.12, filterFreq = 800) {
  const c = ensureCtx();
  if (!c) return;
  const sampleCount = Math.floor(c.sampleRate * duration);
  const buffer = c.createBuffer(1, sampleCount, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.35));
  }

  const source = c.createBufferSource();
  source.buffer = buffer;

  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;

  const gain = c.createGain();
  gain.gain.value = volume;

  source.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  source.start();
}

export const sound = {
  unlock() {
    ensureCtx();
    this.startMusic();
  },

  startMusic() {
    if (musicTimer) return;
    musicTimer = window.setInterval(() => {
      if (gameState.muted || gameState.paused) return;
      if (!ctx || ctx.state !== 'running') return;
      const freq = MELODY_NOTES[musicStep % MELODY_NOTES.length];
      musicStep += 1;
      if (freq > 0) {
        playTone(freq, 0.42, 'sine', 0.024);
        if (musicStep % 8 === 1) {
          playTone(freq / 2, 0.65, 'triangle', 0.018);
        }
      }
    }, 460);
  },

  coin() {
    playTone(987.77, 0.09, 'sine', 0.09);
    setTimeout(() => playTone(1318.51, 0.18, 'sine', 0.08), 55);
  },

  splash() {
    playNoiseBurst(0.16, 0.08, 1200);
    playTone(420, 0.1, 'sine', 0.05, 620);
  },

  scoopBreak() {
    playNoiseBurst(0.22, 0.12, 600);
    playTone(260, 0.25, 'sawtooth', 0.06, 110);
  },

  corkShot() {
    playTone(320, 0.08, 'triangle', 0.12, 120);
    playNoiseBurst(0.08, 0.08, 1800);
  },

  targetHit() {
    playTone(740, 0.1, 'triangle', 0.1, 1080);
  },

  correctOrder() {
    playTone(587.33, 0.12, 'triangle', 0.08);
    setTimeout(() => playTone(880, 0.2, 'triangle', 0.09), 75);
  },

  wrongOrder() {
    playTone(220, 0.18, 'sawtooth', 0.06, 165);
  },

  charm() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => playTone(n, 0.34, 'triangle', 0.09), idx * 95);
    });
  },

  shrineBell() {
    playTone(528, 0.9, 'sine', 0.1);
    playTone(1056, 0.65, 'sine', 0.05);
    playNoiseBurst(0.12, 0.06, 2200);
  },

  fireworkLaunch() {
    playTone(220, 0.38, 'sine', 0.035, 860);
  },

  fireworkBoom() {
    playNoiseBurst(0.45, 0.14, 520);
    playTone(120, 0.35, 'triangle', 0.09, 48);
  },

  uiClick() {
    playTone(620, 0.06, 'sine', 0.05);
  },

  toggleMute() {
    gameState.muted = !gameState.muted;
    return gameState.muted;
  },
};
