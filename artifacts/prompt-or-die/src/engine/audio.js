/**
 * Procedural audio engine — no audio files needed.
 * All sounds synthesised via Web Audio API.
 */

let ctx = null;
let masterGain = null;

function getCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.55;
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function playTone({ freq = 440, type = 'square', duration = 0.12, vol = 0.3, attack = 0.005, decay = 0.08, detune = 0 } = {}) {
  const ac = getCtx();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.detune.value = detune;
  gain.gain.setValueAtTime(0, ac.currentTime);
  gain.gain.linearRampToValueAtTime(vol, ac.currentTime + attack);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(ac.currentTime);
  osc.stop(ac.currentTime + duration);
}

function playNoise({ duration = 0.1, vol = 0.2, lowFreq = 20, highFreq = 1000 } = {}) {
  const ac = getCtx();
  const bufSize = ac.sampleRate * duration;
  const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = (lowFreq + highFreq) / 2;
  filter.Q.value = 1;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start();
  src.stop(ac.currentTime + duration);
}

export const Audio = {
  init() { getCtx(); },

  // UI / menu beep
  beep() { playTone({ freq: 880, type: 'square', duration: 0.08, vol: 0.2 }); },

  // Player moves (very subtle)
  step() { playTone({ freq: 200 + Math.random()*80, type: 'square', duration: 0.04, vol: 0.05 }); },

  // Player hit
  hit() {
    playNoise({ duration: 0.18, vol: 0.45, lowFreq: 80, highFreq: 600 });
    playTone({ freq: 150, type: 'sawtooth', duration: 0.15, vol: 0.3 });
  },

  // Coin collected / level win
  coin() {
    [0,1,2].forEach(i => playTone({ freq: 660 + i*220, type: 'sine', duration: 0.1, vol: 0.25, attack: 0.01 }));
  },

  // Win jingle
  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => setTimeout(() => playTone({ freq: f, type: 'sine', duration: 0.18, vol: 0.3 }), i * 90));
  },

  // Lose jingle
  lose() {
    const notes = [440, 330, 220, 180];
    notes.forEach((f, i) => setTimeout(() => playTone({ freq: f, type: 'sawtooth', duration: 0.2, vol: 0.35 }), i * 100));
  },

  // Game over
  gameover() {
    [0,1,2,3,4].forEach(i => setTimeout(() => playNoise({ duration: 0.3, vol: 0.4 - i*0.07, lowFreq: 40, highFreq: 200 }), i*150));
  },

  // Chaos modifier applied
  chaos() {
    playTone({ freq: 220, type: 'sawtooth', duration: 0.3, vol: 0.35 });
    setTimeout(() => playTone({ freq: 440, type: 'square', duration: 0.2, vol: 0.2 }), 150);
  },

  // Prompt used
  prompt() {
    playTone({ freq: 1760, type: 'sine', duration: 0.06, vol: 0.25 });
    setTimeout(() => playTone({ freq: 880, type: 'triangle', duration: 0.12, vol: 0.2 }), 60);
  },

  // Whip crack (cutscene)
  whip() {
    playNoise({ duration: 0.05, vol: 0.7, lowFreq: 800, highFreq: 4000 });
    setTimeout(() => playNoise({ duration: 0.15, vol: 0.3, lowFreq: 200, highFreq: 800 }), 50);
  },

  // Portal whoosh (cutscene)
  whoosh() {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(60, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, ac.currentTime + 1.2);
    gain.gain.setValueAtTime(0, ac.currentTime);
    gain.gain.linearRampToValueAtTime(0.5, ac.currentTime + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.4);
    osc.connect(gain); gain.connect(masterGain);
    osc.start(); osc.stop(ac.currentTime + 1.5);
  },

  // Error buzz (cutscene)
  error() {
    playNoise({ duration: 0.5, vol: 0.55, lowFreq: 40, highFreq: 300 });
    playTone({ freq: 80, type: 'sawtooth', duration: 0.6, vol: 0.4 });
  },

  // Typing click
  click() { playTone({ freq: 1200 + Math.random()*400, type: 'square', duration: 0.025, vol: 0.08 }); },

  // Enemy hit player
  enemyHit() {
    playNoise({ duration: 0.12, vol: 0.5, lowFreq: 60, highFreq: 400 });
    playTone({ freq: 110, type: 'sawtooth', duration: 0.2, vol: 0.3 });
  },

  // Shop purchase
  purchase() {
    playTone({ freq: 440, type: 'sine', duration: 0.1, vol: 0.25 });
    setTimeout(() => playTone({ freq: 660, type: 'sine', duration: 0.15, vol: 0.25 }), 80);
  },

  // Countdown tick
  tick() { playTone({ freq: 1100, type: 'square', duration: 0.05, vol: 0.15 }); },

  setVolume(v) {
    if (masterGain) masterGain.gain.value = Math.max(0, Math.min(1, v));
  },
};
