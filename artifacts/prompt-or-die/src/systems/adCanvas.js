/**
 * Rewarded Ad Canvas — 15-second non-skippable canvas-rendered ad simulator.
 * Usage:
 *   const ad = new AdCanvas();
 *   const { claimed } = await ad.show();
 *   if (claimed) economy.addCoins(15);
 */
export class AdCanvas {
  constructor() {
    this._rafId    = null;
    this._interval = null;
    this._resolve  = null;
    this._viewport = null;
    this._canvas   = null;
    this._ctx      = null;
    this._particles = [];
    this._remaining = 15;
    this._muted    = false;
    this._t        = 0;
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
    });
  }

  // ── DOM construction ────────────────────────────────────────────────────────
  _build() {
    const vp = document.createElement('div');
    vp.id = 'video-ad-viewport';

    // Canvas
    const cvs = document.createElement('canvas');
    cvs.id = 'ad-canvas';
    cvs.width  = Math.min(window.innerWidth, 900);
    cvs.height = Math.min(window.innerHeight - 110, 480);
    vp.appendChild(cvs);

    // Timer label
    const timer = document.createElement('div');
    timer.id = 'ad-timer';
    timer.textContent = 'Ad Remaining: 15 Seconds';
    vp.appendChild(timer);

    // Controls row
    const controls = document.createElement('div');
    controls.id = 'ad-controls';

    const muteBtn = document.createElement('button');
    muteBtn.id = 'ad-mute-btn';
    muteBtn.className = 'ad-ctrl-btn';
    muteBtn.textContent = '🔊 Mute';
    muteBtn.addEventListener('click', () => {
      this._muted = !this._muted;
      muteBtn.textContent = this._muted ? '🔇 Unmute' : '🔊 Mute';
    });

    const skipBtn = document.createElement('button');
    skipBtn.id = 'ad-bypass-close-btn';
    skipBtn.className = 'ad-ctrl-btn hidden-kill-btn';
    skipBtn.textContent = '✕ Skip Ad';
    skipBtn.addEventListener('click', () => this._skipEarly());

    const claimBtn = document.createElement('button');
    claimBtn.id = 'ad-claim-btn';
    claimBtn.className = 'ad-ctrl-btn ad-claim-hidden';
    claimBtn.textContent = '⚡ CLAIM COINS & RESUME';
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

    // ── Dynamic background
    const hue = (t * 28) % 360;
    ctx.fillStyle = `hsl(${hue},45%,5%)`;
    ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = `hsla(${(hue + 120) % 360},60%,40%,0.1)`;
    ctx.lineWidth = 1;
    const gOff = (t * 30) % 40;
    for (let x = -gOff; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 40)      { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // ── Product headline
    const sz = 34 + Math.sin(t * 2.8) * 3;
    ctx.font = `bold ${sz}px Orbitron, monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = `hsl(${(hue + 180) % 360},100%,72%)`;
    ctx.shadowColor = `hsl(${(hue + 180) % 360},100%,55%)`; ctx.shadowBlur = 22;
    ctx.fillText('NEURAL BOOST™ SYRUP', W / 2, H * 0.30);
    ctx.shadowBlur = 0;

    ctx.font = '18px Share Tech Mono';
    ctx.fillStyle = '#00ff88';
    ctx.fillText('OVERCLOCK YOUR RUNS // SKIP BUGS PERMANENTLY', W / 2, H * 0.30 + 48);

    ctx.font = '12px Share Tech Mono';
    ctx.fillStyle = 'rgba(180,255,190,0.5)';
    ctx.fillText('[ WARNING: MAY CAUSE EXCESSIVE PRODUCTIVITY ]', W / 2, H * 0.30 + 74);

    // ── Scrolling tag strip
    const tags = ['> BUFF YOUR CPU', '> COMPILE FASTER', '> BUG FREE GUARANTEED*', '> *NOT GUARANTEED', '> PROMPT OR DIE? MORE LIKE PROMPT AND THRIVE'];
    ctx.font = '12px Share Tech Mono';
    const stripY = H * 0.60;
    tags.forEach((tag, i) => {
      const baseX = ((t * 55 + i * 190) % (W + 380)) - 380;
      ctx.fillStyle = `hsla(${(hue + i * 55) % 360},80%,68%,0.85)`;
      ctx.fillText(tag, baseX, stripY);
    });

    // ── Fake loading bar at bottom (particle stream)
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

    // ── Countdown pulsing circle
    const pct = Math.max(0, this._remaining / 15);
    const cX = W / 2, cY = H * 0.85, radius = 22;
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
        this._timerEl.textContent = '✅ Ad Complete — Claim your reward!';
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
    // Show AI warning overlay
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
    if (this._viewport) { this._viewport.remove(); this._viewport = null; }
  }
}
