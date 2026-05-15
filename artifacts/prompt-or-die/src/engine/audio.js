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

  beep() { playTone({ freq: 880, type: 'square', duration: 0.08, vol: 0.2 }); },
  step() { playTone({ freq: 200 + Math.random()*80, type: 'square', duration: 0.04, vol: 0.05 }); },

  hit() {
    playNoise({ duration: 0.18, vol: 0.45, lowFreq: 80, highFreq: 600 });
    playTone({ freq: 150, type: 'sawtooth', duration: 0.15, vol: 0.3 });
  },

  coin() {
    [0,1,2].forEach(i => playTone({ freq: 660 + i*220, type: 'sine', duration: 0.1, vol: 0.25, attack: 0.01 }));
  },

  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => setTimeout(() => playTone({ freq: f, type: 'sine', duration: 0.18, vol: 0.3 }), i * 90));
  },

  lose() {
    const notes = [440, 330, 220, 180];
    notes.forEach((f, i) => setTimeout(() => playTone({ freq: f, type: 'sawtooth', duration: 0.2, vol: 0.35 }), i * 100));
  },

  gameover() {
    [0,1,2,3,4].forEach(i => setTimeout(() => playNoise({ duration: 0.3, vol: 0.4 - i*0.07, lowFreq: 40, highFreq: 200 }), i*150));
  },

  chaos() {
    playTone({ freq: 220, type: 'sawtooth', duration: 0.3, vol: 0.35 });
    setTimeout(() => playTone({ freq: 440, type: 'square', duration: 0.2, vol: 0.2 }), 150);
  },

  prompt() {
    playTone({ freq: 1760, type: 'sine', duration: 0.06, vol: 0.25 });
    setTimeout(() => playTone({ freq: 880, type: 'triangle', duration: 0.12, vol: 0.2 }), 60);
  },

  whip() {
    playNoise({ duration: 0.05, vol: 0.7, lowFreq: 800, highFreq: 4000 });
    setTimeout(() => playNoise({ duration: 0.15, vol: 0.3, lowFreq: 200, highFreq: 800 }), 50);
  },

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

  error() {
    playNoise({ duration: 0.5, vol: 0.55, lowFreq: 40, highFreq: 300 });
    playTone({ freq: 80, type: 'sawtooth', duration: 0.6, vol: 0.4 });
  },

  click() { playTone({ freq: 1200 + Math.random()*400, type: 'square', duration: 0.025, vol: 0.08 }); },

  enemyHit() {
    playNoise({ duration: 0.12, vol: 0.5, lowFreq: 60, highFreq: 400 });
    playTone({ freq: 110, type: 'sawtooth', duration: 0.2, vol: 0.3 });
  },

  purchase() {
    playTone({ freq: 440, type: 'sine', duration: 0.1, vol: 0.25 });
    setTimeout(() => playTone({ freq: 660, type: 'sine', duration: 0.15, vol: 0.25 }), 80);
  },

  tick() { playTone({ freq: 1100, type: 'square', duration: 0.05, vol: 0.15 }); },

  // AI binary chatter — rapid electronic beeps simulating digital speech
  binary() {
    const ac = getCtx();
    const bits = 12;
    for (let i = 0; i < bits; i++) {
      setTimeout(() => {
        const f = Math.random() < 0.5 ? 1200 : 600;
        playTone({ freq: f, type: 'square', duration: 0.04, vol: 0.12 });
      }, i * 45);
    }
  },

  // Angry player shout — aggressive burst
  angry() {
    playNoise({ duration: 0.25, vol: 0.5, lowFreq: 100, highFreq: 500 });
    playTone({ freq: 180, type: 'sawtooth', duration: 0.3, vol: 0.35 });
    setTimeout(() => playNoise({ duration: 0.15, vol: 0.3, lowFreq: 200, highFreq: 700 }), 200);
  },

  // Electrical zap — lightning from computer
  zap() {
    playNoise({ duration: 0.08, vol: 0.6, lowFreq: 2000, highFreq: 8000 });
    playTone({ freq: 120, type: 'sawtooth', duration: 0.2, vol: 0.4 });
    setTimeout(() => playNoise({ duration: 0.12, vol: 0.4, lowFreq: 1500, highFreq: 5000 }), 80);
  },

  // Digitize — player being sucked into computer
  digitize() {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(4000, ac.currentTime + 1.0);
    gain.gain.setValueAtTime(0.4, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.2);
    osc.connect(gain); gain.connect(masterGain);
    osc.start(); osc.stop(ac.currentTime + 1.3);
    // Accompanying noise burst
    setTimeout(() => playNoise({ duration: 0.5, vol: 0.3, lowFreq: 500, highFreq: 4000 }), 100);
  },

  setVolume(v) {
    if (masterGain) masterGain.gain.value = Math.max(0, Math.min(1, v));
  },
};
