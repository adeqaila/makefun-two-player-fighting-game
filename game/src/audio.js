// Synthesized sound: every effect is a small WebAudio patch, and the music
// is a quiet pentatonic loop. Nothing is fetched; silence when audio is off.

/** Build the sound engine. Call `unlock()` from a user gesture. */
export function createAudio() {
  return {
    ctx: null,
    master: null,
    musicGain: null,
    muted: false,
    musicTimer: null,
    musicStep: 0,
  };
}

export function unlockAudio(audio) {
  if (audio.ctx) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
    audio.musicGain = audio.ctx.createGain();
    audio.musicGain.gain.value = 0.12;
    audio.musicGain.connect(audio.master);
  } catch {
    audio.ctx = null;
  }
}

function tone(audio, freq, dur, type, vol, slideTo = null, delay = 0) {
  if (!audio.ctx || audio.muted) return;
  const t0 = audio.ctx.currentTime + delay;
  const osc = audio.ctx.createOscillator();
  const gain = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(audio, dur, vol, lowpass = 1200, delay = 0) {
  if (!audio.ctx || audio.muted) return;
  const t0 = audio.ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(audio.ctx.sampleRate * dur));
  const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.ctx.createBufferSource();
  src.buffer = buffer;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = audio.ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  src.start(t0);
}

/** Play one named effect. */
export function playSfx(audio, name) {
  if (!audio.ctx || audio.muted) return;
  switch (name) {
    case 'jab':
      noise(audio, 0.08, 0.5, 2400);
      tone(audio, 220, 0.07, 'square', 0.18, 120);
      break;
    case 'heavy':
      noise(audio, 0.14, 0.7, 1400);
      tone(audio, 140, 0.14, 'sawtooth', 0.25, 60);
      break;
    case 'sweep':
      noise(audio, 0.12, 0.5, 900);
      tone(audio, 180, 0.1, 'triangle', 0.2, 90);
      break;
    case 'block':
      tone(audio, 620, 0.08, 'square', 0.16, 480);
      noise(audio, 0.05, 0.3, 3200);
      break;
    case 'special':
      tone(audio, 440, 0.3, 'sawtooth', 0.2, 880);
      tone(audio, 660, 0.3, 'sine', 0.15, 1320, 0.05);
      noise(audio, 0.25, 0.35, 2600);
      break;
    case 'ko':
      noise(audio, 0.5, 0.9, 700);
      tone(audio, 90, 0.5, 'sawtooth', 0.4, 30);
      tone(audio, 55, 0.6, 'sine', 0.4, 28, 0.05);
      break;
    case 'round':
      tone(audio, 523, 0.12, 'square', 0.2);
      tone(audio, 784, 0.2, 'square', 0.2, null, 0.12);
      break;
    case 'select':
      tone(audio, 660, 0.07, 'sine', 0.2);
      tone(audio, 880, 0.09, 'sine', 0.2, null, 0.06);
      break;
    case 'jump':
      noise(audio, 0.09, 0.25, 1800);
      tone(audio, 300, 0.1, 'sine', 0.12, 520);
      break;
    default:
      break;
  }
}

/** A quiet pentatonic loop over a soft drone; start once, stop on mute. */
const MELODY = [0, 3, 5, 7, 10, 12, 10, 7, 5, 3, 0, -2];
const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 493.88, 523.25];

export function startMusic(audio) {
  if (!audio.ctx || audio.musicTimer) return;
  audio.musicTimer = window.setInterval(() => {
    if (audio.muted || !audio.ctx) return;
    const step = MELODY[audio.musicStep % MELODY.length];
    audio.musicStep += 1;
    const note = SCALE[((step % 8) + 8) % 8];
    tone(audio, note, 0.5, 'triangle', 0.16);
    if (audio.musicStep % 4 === 1) tone(audio, 110, 1.4, 'sine', 0.1);
  }, 420);
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
}
