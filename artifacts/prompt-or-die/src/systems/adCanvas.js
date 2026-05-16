/**
 * Rewarded Ad Canvas — 15-second non-skippable canvas-rendered ad simulator.
 * Includes a retro Web Audio API jingle with mute control.
 * Usage:
 *   const ad = new AdCanvas();
 *   const { claimed } = await ad.show();
 *   if (claimed) economy.addCoins(15);
 */
export class AdCanvas {
  constructor() {
    this._rafId     = null;
    this._interval  = null;
    this._resolve   = null;
    this._viewport  = null;
    this._canvas    = null;
    this._ctx       = null;
    this._particles = [];
    this._remaining = 15;
    this._muted     = false;
    this._t         = 0;

    // Audio
    this._audioCtx   = null;
    this._jingleGain = null;
    this._jingleBass = null;
    this._jingleTimer= null;
  }

  show() {
    return new Promise((resolve) => {
      this._resolve   = resolve;
      this._remaining = 15;
      this._particles = [];
      this._t         = 0;
      this._muted     = false;
      this._build();
      this._startRender();
      this._startCountdown();
      this._startJingle();
    });
  }

  // ── DOM construction ────────────────────────────────────────────────────────
  _build() {
    const vp = document.createElement('div');
    vp.id = 'video-ad-viewport';

    const cvs = document.createElement('canvas');
    cvs.id = 'ad-canvas';
    cvs.width  = Math.min(window.innerWidth, 900);
    cvs.height = Math.min(window.innerHeight - 110, 480);
    vp.appendChild(cvs);

    const timer = document.createElement('div');
    timer.id = 'ad-timer';
    timer.textContent = 'Ad Remaining: 15 Seconds';
    vp.appendChild(timer);

    const controls = document.createElement('div');
    controls.id = 'ad-controls';

    const muteBtn = document.createElement('button');
    muteBtn.id = 'ad-mute-btn';
    muteBtn.className = 'ad-ctrl-btn';
    muteBtn.textContent = '🔊 Mute';
    muteBtn.addEventListener('click', () => {
      this._muted = !this._muted;
      muteBtn.textContent = this._muted ? '🔇 Unmute' : '🔊 Mute';
      // Instant gain control — mute drops to 0, unmute restores to 0.05
      if (this._jingleGain) {
        this._jingleGain.gain.value = this._muted ? 0 : 0.05;
      }
    });

    const skipBtn = document.createElement('button');
    skipBtn.id = 'ad-bypass-close-btn';
    skipBtn.className = 'ad-ctrl-btn hidden-kill-btn';
    skipBtn.textContent = '✕ Skip Ad';
    skipBtn.addEventListener('click', () => this._skipEarly());

    const claimBtn = document.createElement('button');
    claimBtn.id = 'ad-claim-btn';
    claimBtn.className = 'ad-ctrl-btn ad-claim-hidden';
    claimBtn.textContent = '⚡ CLAIM +15 COINS & RESUME';
    claimBtn.addEventListener('click', () => this._claim());

    controls.appendChild(muteBtn);
    controls.appendChild(skipBtn);
    controls.appendChild(claimBtn);
    vp.appendChild(controls);

    document.body.appendChild(vp);

    this._viewport  = vp;
    this._canvas    = cvs;
    this._ctx       = cvs.getContext('2d');
    this._timerEl   = timer;
    this._skipBtn   = skipBtn;
    this._claimBtn  = claimBtn;
  }

  // ── Web Audio retro jingle ───────────────────────────────────────────────────
  // Upbeat square-wave melody over a bouncy 220Hz triangle bassline.
  _startJingle() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this._audioCtx = new AC();

      // Master gain — start at 0.05 (quiet but audible)
      this._jingleGain = this._audioCtx.createGain();
      this._jingleGain.gain.value = 0.05;
      this._jingleGain.connect(this._audioCtx.destination);

      // ── Bassline: continuous 220Hz triangle ─────────────────────────────────
      const bass = this._audioCtx.createOscillator();
      bass.type = 'triangle';
      bass.frequency.value = 220;
      const bassGain = this._audioCtx.createGain();
      bassGain.gain.value = 0.6;
      bass.connect(bassGain);
      bassGain.connect(this._jingleGain);
      bass.start();
      this._jingleBass = bass;

      // ── Melody: fast square-wave note sequence ───────────────────────────────
      // C-E-G-E-C-A-G-C progression at BPM=240 (one note every 250ms)
      const NOTES = [
        523, 659, 784, 659, 523, 440, 392, 523,
        659, 784, 880, 784, 659, 523, 392, 440,
        523, 587, 659, 698, 784, 698, 659, 587,
        523, 440, 392, 349, 392, 440, 523, 392,
      ];
      const BPM  = 240;
      const beat = (60 / BPM) * 1000; // ms per beat
      let idx    = 0;

      const playNote = () => {
        if (!this._audioCtx || this._audioCtx.state === 'closed') return;
        const beatSec = beat / 1000;
        const osc     = this._audioCtx.createOscillator();
        const env     = this._audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.value = NOTES[idx % NOTES.length];
        env.gain.value = 0.4;
        env.gain.setTargetAtTime(0, this._audioCtx.currentTime + beatSec * 0.7, 0.025);
        osc.connect(env);
        env.connect(this._jingleGain);
        osc.start(this._audioCtx.currentTime);
        osc.stop(this._audioCtx.currentTime + beatSec);
        idx++;
        this._jingleTimer = setTimeout(playNote, beat);
      };
      playNote();
    } catch (_) { /* AudioContext unavailable — no-op */ }
  }

  _stopJingle() {
    if (this._jingleTimer) { clearTimeout(this._jingleTimer); this._jingleTimer = null; }
    if (this._jingleBass)  { try { this._jingleBass.stop(); } catch (_) {} this._jingleBass = null; }
    if (this._audioCtx)    { try { this._audioCtx.close();  } catch (_) {} this._audioCtx = null; }
    this._jingleGain = null;
  }

  // ── Canvas render loop ───────────────────────────────────────────────────────
  _startRender() {
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      this._t += dt;
      this._draw();
      this._rafId = requestAnimationFrame(loop);
    };
    this._rafId = requestAnimationFrame(loop);
  }

  _draw() {
    const ctx = this._ctx;
    const W   = this._canvas.width;
    const H   = this._canvas.height;
    const t   = this._t;

    // Dynamic background
    const hue = (t * 28) % 360;
    ctx.fillStyle = `hsl(${hue},45%,5%)`;
    ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = `hsla(${(hue + 120) % 360},60%,40%,0.1)`;
    ctx.lineWidth = 1;
    const gOff = (t * 30) % 40;
    for (let x = -gOff; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 40)      { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Product headline
    const sz = 34 + Math.sin(t * 2.8) * 3;
    ctx.font = `bold ${sz}px Orbitron, monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = `hsl(${(hue + 180) % 360},100%,72%)`;
    ctx.shadowColor = `hsl(${(hue + 180) % 360},100%,55%)`; ctx.shadowBlur = 22;
    ctx.fillText('NEURAL BOOST™ SYRUP', W / 2, H * 0.28);
    ctx.shadowBlur = 0;

    ctx.font = '18px Share Tech Mono';
    ctx.fillStyle = '#00ff88';
    ctx.fillText('OVERCLOCK YOUR RUNS // SKIP BUGS PERMANENTLY', W / 2, H * 0.28 + 46);

    ctx.font = '12px Share Tech Mono';
    ctx.fillStyle = 'rgba(180,255,190,0.5)';
    ctx.fillText('[ WARNING: MAY CAUSE EXCESSIVE PRODUCTIVITY ]', W / 2, H * 0.28 + 72);

    // Music note visualiser (pulses with simulated beat)
    const beatPhase = (t * 4) % 1; // ~240bpm visually
    const noteAmp   = Math.pow(Math.max(0, 1 - beatPhase * 4), 2);
    const noteHues  = [0, 60, 120, 180, 240, 300];
    for (let i = 0; i < 6; i++) {
      const barX = W / 2 - 90 + i * 36;
      const barH = 10 + noteAmp * 35 * (0.5 + 0.5 * Math.sin(t * 8 + i * 1.1));
      ctx.fillStyle = `hsl(${(hue + noteHues[i]) % 360},100%,65%)`;
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
      ctx.fillRect(barX - 10, H * 0.50 - barH, 18, barH);
    }
    ctx.shadowBlur = 0;

    // Scrolling tag strip
    const tags = ['> BUFF YOUR CPU', '> COMPILE FASTER', '> BUG FREE GUARANTEED*', '> *NOT GUARANTEED', '> PROMPT OR DIE? MORE LIKE PROMPT AND THRIVE'];
    ctx.font = '12px Share Tech Mono';
    const stripY = H * 0.62;
    tags.forEach((tag, i) => {
      const baseX = ((t * 55 + i * 190) % (W + 380)) - 380;
      ctx.fillStyle = `hsla(${(hue + i * 55) % 360},80%,68%,0.85)`;
      ctx.fillText(tag, baseX, stripY);
    });

    // Particle stream
    const trackY = H * 0.80;
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, trackY); ctx.lineTo(W, trackY); ctx.stroke();

    if (Math.random() < 0.35) {
      this._particles.push({ x: 0, y: trackY + (Math.random() - 0.5) * 14, vx: 3 + Math.random() * 6, hue: Math.random() * 360, size: 4 + Math.random() * 5 });
    }
    this._particles = this._particles.filter(p => p.x < W + 20);
    for (const p of this._particles) {
      p.x += p.vx;
      ctx.fillStyle = `hsl(${p.hue},100%,70%)`;
      ctx.shadowColor = `hsl(${p.hue},100%,55%)`; ctx.shadowBlur = 6;
      ctx.fillRect(p.x, p.y, p.size, p.size * 0.5);
    }
    ctx.shadowBlur = 0;

    // Countdown ring
    const pct = Math.max(0, this._remaining / 15);
    const cX = W / 2, cY = H * 0.89, radius = 22;
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cX, cY, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = pct > 0.5 ? '#00ff88' : pct > 0.25 ? '#ffcc00' : '#ff2244';
    ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(cX, cY, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct); ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 13px Share Tech Mono';
    ctx.fillStyle = '#fff';
    ctx.fillText(this._remaining > 0 ? String(this._remaining) : '✓', cX, cY);
  }

  // ── 15-second countdown ─────────────────────────────────────────────────────
  _startCountdown() {
    this._interval = setInterval(() => {
      this._remaining = Math.max(0, this._remaining - 1);
      if (this._remaining > 0) {
        this._timerEl.textContent = `Ad Remaining: ${this._remaining} Seconds`;
      } else {
        clearInterval(this._interval);
        this._timerEl.textContent = '✅ Ad Complete — Claim your +15 coins!';
        if (this._skipBtn)  this._skipBtn.classList.add('ad-ctrl-hidden');
        if (this._claimBtn) {
          this._claimBtn.classList.remove('ad-claim-hidden');
          this._claimBtn.classList.add('ad-claim-pulse');
        }
      }
    }, 1000);
  }

  // ── User actions ────────────────────────────────────────────────────────────
  _skipEarly() {
    this._cleanup();
    const warn = document.createElement('div');
    warn.id = 'ad-skip-warning';
    warn.innerHTML = `
      <div class="skip-warn-box">
        <div class="skip-warn-icon">⚠️</div>
        <div class="skip-warn-title">SKIP DETECTED</div>
        <div class="skip-warn-msg">Nice try. No shortcut rewards for ad-skippers.</div>
        <button id="skip-warn-ok" class="btn-danger">RESUME WITHOUT REWARD</button>
      </div>`;
    document.body.appendChild(warn);
    document.getElementById('skip-warn-ok').addEventListener('click', () => {
      warn.remove();
      this._resolve({ claimed: false });
    });
  }

  _claim() {
    this._cleanup();
    this._resolve({ claimed: true });
  }

  _cleanup() {
    if (this._rafId)    cancelAnimationFrame(this._rafId);
    if (this._interval) clearInterval(this._interval);
    this._rafId = null; this._interval = null;
    this._stopJingle();
    if (this._viewport) { this._viewport.remove(); this._viewport = null; }
  }
}
