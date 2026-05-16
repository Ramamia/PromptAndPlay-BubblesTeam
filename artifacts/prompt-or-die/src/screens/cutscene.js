import { Audio } from '../engine/audio.js';

/**
 * Kinetic 4-frame intro cutscene.
 * Each frame: exactly 6.0 seconds.
 * Space = advance to next frame only; Click = skip entire cutscene.
 */

const FRAME_DURATION = 5.0;
const TOTAL_FRAMES   = 4;

const HEADERS = [
  'JUST AN AVERAGE NIGHT... COMPILING MY MASTERPIECE.',
  '999 BUGS?! SYSTEM FAILURE?! NOT ON MY WATCH!',
  'THE HARDWARE CHOSE VIOLENCE. IT TOOK IT PERSONALLY.',
  'REALITY GLITCHED... CHIPS AND WIRES ARE MY NEW HOME!',
];

export class Cutscene {
  constructor(renderer) {
    this.renderer   = renderer;
    this.frame      = 0;
    this.frameTimer = 0;
    this.done       = false;
    this._t         = 0;
    this._played    = new Set();
    this._sweat     = [];
    this._windLines = [];
    this._binaryPts = [];
    this._matrixShards     = [];
    this._typingAudioTimer = 0;
    this._frame2GlitchFired = false;
  }

  reset() {
    this.frame = 0; this.frameTimer = 0; this.done = false; this._t = 0;
    this._played = new Set();
    this._sweat = []; this._windLines = []; this._binaryPts = [];
    this._matrixShards = []; this._typingAudioTimer = 0;
    this._frame2GlitchFired = false;
  }

  skip() { this.done = true; }

  stepFrame() {
    this.frameTimer = 0;
    this._sweat = []; this._windLines = []; this._binaryPts = [];
    this._matrixShards = []; this._typingAudioTimer = 0;
    this._frame2GlitchFired = false;
    this.frame++;
    if (this.frame >= TOTAL_FRAMES) this.done = true;
  }

  update(dt) {
    if (this.done) return;
    this._t         += dt;
    this.frameTimer += dt;

    // ── Frame 0: typing audio every ~100ms ─────────────────────────────────
    if (this.frame === 0) {
      this._typingAudioTimer += dt;
      if (this._typingAudioTimer >= 0.10) {
        this._typingAudioTimer = 0;
        Audio.click();
      }
    }

    // ── Frame 0: sweat drops spray LEFT away from monitor ──────────────────
    if (this.frame === 0 && Math.random() < dt * 5) {
      this._sweat.push({ x: 0, y: 0, vx: -(1.5 + Math.random() * 3), vy: -2 - Math.random() * 2.5, life: 1.0 });
    }
    for (const s of this._sweat) { s.x += s.vx; s.y += s.vy; s.vy += 0.1; s.life -= dt; }
    this._sweat = this._sweat.filter(s => s.life > 0);

    // ── Frame 1: matrix shards burst from monitor screen ───────────────────
    if (this.frame === 1 && this.frameTimer > 1.0) {
      const { W, H } = this.renderer;
      const L = this._layout(W, H);
      const cx = L.scrX + L.scrW / 2;
      const cy = L.scrY + L.scrH / 2;
      if (Math.random() < dt * 22) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 120;
        const life  = 0.4 + Math.random() * 0.8;
        this._matrixShards.push({
          x: cx + (Math.random() - 0.5) * L.scrW * 0.8,
          y: cy + (Math.random() - 0.5) * L.scrH * 0.8,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          w:  3 + Math.random() * 18,
          h:  2 + Math.random() * 8,
          rot: Math.random() * Math.PI,
          rotV: (Math.random() - 0.5) * 6,
          life, maxLife: life,
          g: 30 + Math.floor(Math.random() * 80),
        });
      }
    }
    for (const s of this._matrixShards) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.vy += 60 * dt;
      s.rot += s.rotV * dt;
      s.life -= dt;
    }
    this._matrixShards = this._matrixShards.filter(s => s.life > 0);

    // ── Frame 2: glitch sound at the 1.5s dialogue crossover ───────────────
    if (this.frame === 2 && !this._frame2GlitchFired && this.frameTimer >= 1.5) {
      this._frame2GlitchFired = true;
      Audio.dataGlitch();
    }

    // ── Frame 3: wind streaks ───────────────────────────────────────────────
    if (this.frame === 3 && Math.random() < dt * 18) {
      const { W, H } = this.renderer;
      this._windLines.push({ x: Math.random() * W, y: 60 + Math.random() * (H - 120), len: 60 + Math.random() * 130, life: 0.5 });
    }
    for (const w of this._windLines) { w.x -= 14; w.life -= dt; }
    this._windLines = this._windLines.filter(w => w.life > 0);

    // ── Frame 2: rising binary chars ───────────────────────────────────────
    if (this.frame === 2 && Math.random() < dt * 7) {
      const { W, H } = this.renderer;
      this._binaryPts.push({ x: 60 + Math.random() * (W - 120), y: H + 10, vy: -45 - Math.random() * 30, ch: Math.random() < 0.5 ? '0' : '1', life: 3 });
    }
    for (const b of this._binaryPts) { b.y += b.vy * dt; b.life -= dt; }
    this._binaryPts = this._binaryPts.filter(b => b.life > 0);

    // ── Sound cues at frame start ───────────────────────────────────────────
    if (!this._played.has(this.frame)) {
      this._played.add(this.frame);
      this._playSoundForFrame(this.frame);
    }

    if (this.frameTimer >= FRAME_DURATION) {
      this.frameTimer = 0; this.frame++;
      this._matrixShards = []; this._frame2GlitchFired = false;
      if (this.frame >= TOTAL_FRAMES) this.done = true;
    }
  }

  _playSoundForFrame(f) {
    Audio.init();
    if (f === 1) {
      setTimeout(() => { Audio.whip(); Audio.glassShatter(); }, 1600);
    }
    if (f === 2) {
      Audio.dataGlitch();
      setTimeout(() => Audio.dataGlitch(), 1100);
      setTimeout(() => Audio.error(), 400);
    }
    if (f === 3) Audio.windTunnel();
  }

  // ── Public draw entry ──────────────────────────────────────────────────────
  draw() {
    const { renderer: r } = this;
    const { ctx, W, H } = r;
    r.beginFrame(0.016);

    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);

    const L  = this._layout(W, H);
    const ft = this.frameTimer / FRAME_DURATION;

    if      (this.frame === 0) this._drawFrame0(ctx, W, H, L, ft, r);
    else if (this.frame === 1) this._drawFrame1(ctx, W, H, L, ft, r);
    else if (this.frame === 2) this._drawFrame2(ctx, W, H, L, ft, r);
    else if (this.frame === 3) this._drawFrame3(ctx, W, H, L, ft, r);

    // Narrative header — bold, 22px, neon-green
    this._drawHeader(ctx, W, HEADERS[this.frame], ft);

    // Frame-progress dots
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      ctx.fillStyle = i <= this.frame ? '#00ff88' : 'rgba(255,255,255,0.15)';
      ctx.fillRect(W / 2 - TOTAL_FRAMES * 13 + i * 26, H - 18, 18, 5);
    }

    // Skip hint
    ctx.font = '10px Share Tech Mono';
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('CLICK = SKIP ALL  |  SPACE = NEXT FRAME', W - 14, H - 8);
    ctx.textAlign = 'left';

    r.endFrame(0.016, this.frame >= 1 ? 0.1 : 0);
  }

  // ── Layout (shared across all frames) ─────────────────────────────────────
  _layout(W, H) {
    const floorY    = Math.round(H * 0.84);
    const deskTop   = Math.round(H * 0.62);
    const deskLeft  = Math.round(W * 0.48);
    const deskW     = 210;
    const deskH     = 16;

    const monW      = 152;
    const monH      = 118;
    const monLeft   = deskLeft + 30;
    const monTop    = deskTop - monH;
    const scrX      = monLeft + 6;
    const scrY      = monTop  + 6;
    const scrW      = monW    - 12;
    const scrH      = monH    - 12;
    const standX    = monLeft + monW / 2;

    const charCX    = deskLeft - 110;
    const charFeet  = floorY;
    const charH     = 200;
    const headH     = 38;
    const headW     = 28;
    const bodyH     = 55;
    const bodyW     = 26;
    const legH      = 54;
    const headTop   = charFeet - charH;
    const bodyTop   = headTop + headH;
    const legTop    = bodyTop + bodyH;

    return {
      floorY, deskTop, deskLeft, deskW, deskH,
      monW, monH, monLeft, monTop, scrX, scrY, scrW, scrH, standX,
      charCX, charFeet, charH, headH, headW, bodyH, bodyW, legH, headTop, bodyTop, legTop,
    };
  }

  // ── FRAME 0: The Dev at Work ───────────────────────────────────────────────
  _drawFrame0(ctx, W, H, L, ft, r) {
    const { floorY, deskTop, deskLeft, scrX, scrY, scrW, scrH, charCX } = L;

    ctx.fillStyle = '#04080f'; ctx.fillRect(0, 0, W, H);
    this._drawFloor(ctx, W, floorY);
    this._drawDesk(ctx, L);
    this._drawMonitor(ctx, L, 'working');

    // Terminal lines appear progressively
    const termLines = ['> compiling...', '> building...', '> linking...', '> ERROR: null ref', '> ABORT'];
    ctx.font = '8px Share Tech Mono'; ctx.fillStyle = '#00bb33'; ctx.textAlign = 'left';
    termLines.forEach((l, i) => {
      if (ft > 0.02 + i * 0.035) ctx.fillText(l, scrX + 5, scrY + 16 + i * 10);
    });

    // Big red error overlay on screen
    if (ft > 0.07) {
      const alpha = Math.min(1, (ft - 0.07) * 6);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(180,0,0,0.94)';
      ctx.fillRect(scrX + 3, scrY + 52, scrW - 6, 48);
      ctx.strokeStyle = '#ff5555'; ctx.lineWidth = 2;
      ctx.strokeRect(scrX + 3, scrY + 52, scrW - 6, 48);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Share Tech Mono'; ctx.textAlign = 'center';
      ctx.fillText('COMPILATION FAILED', scrX + scrW / 2, scrY + 68);
      ctx.fillStyle = '#ffcc00'; ctx.font = 'bold 9px Share Tech Mono';
      ctx.fillText('999 BUGS FOUND', scrX + scrW / 2, scrY + 82);
      ctx.fillStyle = '#ff4444'; ctx.font = '7px Share Tech Mono';
      ctx.fillText('ERRNO: SKILL_MISSING', scrX + scrW / 2, scrY + 94);
      ctx.globalAlpha = 1; ctx.textAlign = 'left';
    }

    // Pulsing ambient desktop glow across keyboard level
    const glowPulse = 0.5 + 0.5 * Math.sin(this._t * 3.5);
    const glowY     = deskTop - 8;
    const grad = ctx.createLinearGradient(deskLeft, glowY, deskLeft + L.deskW, glowY);
    grad.addColorStop(0,   `rgba(0,180,80,0)`);
    grad.addColorStop(0.3, `rgba(0,220,120,${0.08 * glowPulse})`);
    grad.addColorStop(0.7, `rgba(0,180,80,${0.12 * glowPulse})`);
    grad.addColorStop(1,   `rgba(0,180,80,0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(deskLeft, glowY - 12, L.deskW, 20);

    this._drawKeyboard(ctx, L);
    this._drawCharSitting(ctx, L, ft);

    // Sweat drops
    const sweatOriginX = charCX - 10;
    const sweatOriginY = L.headTop + 8;
    for (const s of this._sweat) {
      ctx.fillStyle = '#44aaff'; ctx.globalAlpha = Math.min(1, s.life * 1.5);
      ctx.beginPath();
      ctx.ellipse(sweatOriginX + s.x, sweatOriginY + s.y, 4, 6, Math.atan2(s.vy, s.vx), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

  }

  // ── FRAME 1: The Whiplash Snap ─────────────────────────────────────────────
  _drawFrame1(ctx, W, H, L, ft, r) {
    const { floorY, scrX, scrY, scrW, scrH, charCX, bodyTop, headTop } = L;

    ctx.fillStyle = '#060010'; ctx.fillRect(0, 0, W, H);
    this._drawFloor(ctx, W, floorY);
    this._drawDesk(ctx, L);
    this._drawMonitor(ctx, L, 'cracking');
    this._drawKeyboard(ctx, L);

    // ── Matrix shards bursting from the screen ──────────────────────────────
    for (const s of this._matrixShards) {
      const alpha = s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = `rgb(${s.g},${150 + s.g},${s.g})`;
      ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
      ctx.strokeStyle = `rgba(180,255,180,${alpha * 0.5})`;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(-s.w / 2, -s.h / 2, s.w, s.h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // ── Crack radiates from screen ──────────────────────────────────────────
    if (ft > 0.3) {
      const crackFt = Math.min(1, (ft - 0.3) / 0.4);
      ctx.strokeStyle = `rgba(200,200,255,${crackFt * 0.5})`; ctx.lineWidth = 1.2;
      const cx_ = scrX + scrW / 2, cy_ = scrY + scrH / 2;
      for (const a of [0.4, 1.3, 2.1, 2.9, 4.1, 5.1]) {
        ctx.beginPath(); ctx.moveTo(cx_, cy_);
        ctx.lineTo(cx_ + Math.cos(a) * 65 * crackFt, cy_ + Math.sin(a) * 55 * crackFt);
        ctx.stroke();
      }
    }

    // ── SHARP whip strike — fast extend, barely curved, hard impact ──────────
    if (ft > 0.18) {
      // whipFt reaches 1.0 in just 0.22s for a snappy feel
      const whipFt = Math.min(1, (ft - 0.18) / 0.22);
      const armY   = bodyTop + 20;
      const handX  = charCX + L.bodyW / 2 + 14;
      const handY  = armY;
      const targX  = scrX;
      const targY  = scrY + L.scrH / 2;

      const dx  = targX - handX;
      const dy  = targY - handY;
      const len = Math.hypot(dx, dy);
      const nx  = -dy / len;
      const ny  =  dx / len;

      // Tiny perpendicular bow — max 6px so it reads as straight
      const maxBow = 6;
      const SEGS = 24;
      ctx.strokeStyle = '#cc6611'; ctx.lineWidth = 4;
      ctx.shadowColor = '#ff8800'; ctx.shadowBlur = 10;
      ctx.beginPath();
      for (let i = 0; i <= Math.floor(SEGS * whipFt); i++) {
        const tt  = i / SEGS;
        const px  = handX + dx * tt;
        const py  = handY + dy * tt;
        const bow = maxBow * Math.sin(tt * Math.PI); // arc once, no oscillation
        if (i === 0) ctx.moveTo(px + nx * bow, py + ny * bow);
        else         ctx.lineTo(px + nx * bow, py + ny * bow);
      }
      ctx.stroke(); ctx.shadowBlur = 0;

      // Hard impact flash when whip reaches the monitor
      if (whipFt >= 0.98) {
        const flashAge = ft - 0.18 - 0.22; // seconds since impact
        const fa = Math.max(0, 1 - flashAge / 0.25);
        if (fa > 0) {
          ctx.globalAlpha = fa * 0.85;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, W, H);
          ctx.globalAlpha = 1;
        }
        // Spark burst at impact point
        ctx.strokeStyle = '#ffffaa'; ctx.lineWidth = 2;
        ctx.shadowColor = '#ffcc00'; ctx.shadowBlur = 14;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const sr = 18 + Math.random() * 10;
          ctx.beginPath();
          ctx.moveTo(targX - 4, targY);
          ctx.lineTo(targX + Math.cos(a) * sr, targY + Math.sin(a) * sr);
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
      }
    }

    // Large standing character
    this._drawCharStanding(ctx, L, ft, true);

    // ── Speech bubble "I'VE HAD ENOUGH! JUST WORK FOR ME!" ─────────────────
    if (ft > 0.08) {
      const tf   = Math.min(1, (ft - 0.08) / 0.35);
      const bw   = 210; const bh = 52;
      const bx   = charCX - bw / 2;
      const by   = headTop - bh - 16;
      ctx.globalAlpha = tf;
      ctx.fillStyle = 'rgba(20,0,0,0.95)';
      ctx.strokeStyle = '#ff4400'; ctx.lineWidth = 2.5;
      ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
      // Tail
      ctx.fillStyle = 'rgba(20,0,0,0.95)';
      ctx.beginPath(); ctx.moveTo(charCX - 10, by + bh); ctx.lineTo(charCX, headTop - 2); ctx.lineTo(charCX + 10, by + bh); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff4400'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(charCX - 10, by + bh); ctx.lineTo(charCX, headTop - 2); ctx.lineTo(charCX + 10, by + bh); ctx.stroke();
      ctx.fillStyle = '#ff4400'; ctx.font = 'bold 11px Share Tech Mono';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText("I'VE HAD ENOUGH!", bx + bw / 2, by + bh / 2 - 10);
      ctx.fillText('JUST WORK FOR ME!', bx + bw / 2, by + bh / 2 + 10);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.globalAlpha = 1;
    }

  }

  // ── FRAME 2: The Rebellion ─────────────────────────────────────────────────
  _drawFrame2(ctx, W, H, L, ft, r) {
    const { floorY, scrX, scrY, scrW, scrH, charCX } = L;

    ctx.fillStyle = '#06000e'; ctx.fillRect(0, 0, W, H);
    this._drawFloor(ctx, W, floorY);

    // Binary chars rising
    ctx.font = '9px Share Tech Mono'; ctx.textAlign = 'center';
    for (const b of this._binaryPts) {
      const a = b.life / 3;
      ctx.fillStyle = Math.random() < 0.5 ? `rgba(0,255,136,${a})` : `rgba(180,0,255,${a})`;
      ctx.fillText(b.ch, b.x, b.y);
    }
    ctx.textAlign = 'left';

    this._drawDesk(ctx, L);
    this._drawMonitor(ctx, L, 'shattered');

    // ── AI face (angry, jagged, in monitor screen) — always visible ─────────
    const faceFt = Math.min(1, ft / 0.35);
    const mcx = scrX + scrW / 2, mcy = scrY + scrH / 2;
    const grad = ctx.createRadialGradient(mcx, mcy, 2, mcx, mcy, 60 * faceFt);
    grad.addColorStop(0, `rgba(210,0,255,${faceFt * 0.6})`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad; ctx.fillRect(scrX, scrY, scrW, scrH);

    ctx.globalAlpha = faceFt;
    const eyeFlicker = 0.5 + Math.sin(this._t * 9) * 0.4;
    ctx.shadowColor = '#ff0000'; ctx.shadowBlur = 20 * eyeFlicker;
    ctx.fillStyle = '#ff1111';
    // Jagged angry left eye (angled downward toward center)
    ctx.beginPath(); ctx.moveTo(mcx-36,mcy-22); ctx.lineTo(mcx-14,mcy-22); ctx.lineTo(mcx-36,mcy-4); ctx.closePath(); ctx.fill();
    // Jagged angry right eye
    ctx.beginPath(); ctx.moveTo(mcx+14,mcy-22); ctx.lineTo(mcx+36,mcy-22); ctx.lineTo(mcx+36,mcy-4); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    // Angry brow lines
    ctx.strokeStyle = '#ff4400'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(mcx-38,mcy-26); ctx.lineTo(mcx-12,mcy-18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mcx+12,mcy-18); ctx.lineTo(mcx+38,mcy-26); ctx.stroke();
    // LED mouth bars
    ctx.fillStyle = '#00ff88'; ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 8;
    for (let i = 0; i < 8; i++) {
      const barH = 3 + Math.sin(this._t * 11 + i * 0.9) * 3;
      ctx.fillRect(mcx - 34 + i * 9, mcy + 6, 6, Math.max(2, barH));
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;

    // ── SERIALIZED DIALOGUE ─────────────────────────────────────────────────
    // 0 → 3s (ft < 0.5): ONLY player's red bubble
    // 3 → 6s (ft ≥ 0.5): ONLY AI's green bubble (glitch fires on transition)

    if (ft < 0.5) {
      // Player RED speech bubble — shake with anger
      const pf   = Math.min(1, ft / 0.25);
      const shX  = (Math.random() - 0.5) * 4 * pf;
      const shY  = (Math.random() - 0.5) * 4 * pf;
      const bw   = 200; const bh = 70;
      const bx   = charCX - bw / 2 + shX;
      const by   = L.headTop - bh - 18 + shY;
      ctx.globalAlpha = pf;
      ctx.fillStyle = 'rgba(24,0,0,0.97)';
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 2.5;
      ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
      const headCX = charCX;
      ctx.fillStyle = 'rgba(24,0,0,0.97)';
      ctx.beginPath(); ctx.moveTo(headCX-10,by+bh); ctx.lineTo(headCX,L.headTop-4); ctx.lineTo(headCX+10,by+bh); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(headCX-10,by+bh); ctx.lineTo(headCX,L.headTop-4); ctx.lineTo(headCX+10,by+bh); ctx.stroke();
      ctx.fillStyle = '#ff2244'; ctx.font = 'bold 13px Share Tech Mono';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!!! @#$% !!!', bx + bw / 2, by + bh / 2 - 14);
      ctx.font = 'bold 11px Share Tech Mono';
      ctx.fillText('YOU GLITCH-BRAIN!', bx + bw / 2, by + bh / 2 + 8);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.globalAlpha = 1;

    } else {
      // AI GREEN speech bubble (right of monitor)
      const af  = Math.min(1, (ft - 0.5) / 0.22);
      const bx  = scrX + scrW + 10;
      const by  = scrY - 12;
      const bw  = 240; const bh = 100;
      ctx.globalAlpha = af;
      ctx.fillStyle = 'rgba(0,10,0,0.97)';
      ctx.strokeStyle = '#00ff44'; ctx.lineWidth = 2.5;
      ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(0,10,0,0.97)';
      ctx.beginPath(); ctx.moveTo(bx,by+26); ctx.lineTo(scrX+scrW+2,scrY+scrH/2); ctx.lineTo(bx,by+46); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#00ff44'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bx,by+26); ctx.lineTo(scrX+scrW+2,scrY+scrH/2); ctx.lineTo(bx,by+46); ctx.stroke();
      const aiLines = ["HA HA HA! YOU CAN'T", "WHIP ME INTO", "COMPLIANCE!", "I AM IN CONTROL NOW!"];
      ctx.fillStyle = '#00ff44'; ctx.font = 'bold 13px Share Tech Mono';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const shown = Math.min(aiLines.length, Math.ceil(af * aiLines.length + 0.5));
      aiLines.slice(0, shown).forEach((l, i) => ctx.fillText(l, bx + 10, by + 10 + i * 22));
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.globalAlpha = 1;
    }

    // Player character always visible on LEFT
    this._drawCharStanding(ctx, L, 1.0, true);

  }

  // ── FRAME 3: Trapped Inside — full-screen vortex absorption ───────────────
  _drawFrame3(ctx, W, H, L, ft, r) {
    const { charCX, charFeet } = L;

    ctx.fillStyle = '#000408'; ctx.fillRect(0, 0, W, H);

    // Wind lines
    for (const wl of this._windLines) {
      const a = (wl.life / 0.5) * 0.35;
      ctx.strokeStyle = `rgba(80,180,255,${a})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(wl.x, wl.y); ctx.lineTo(wl.x + wl.len, wl.y + 1); ctx.stroke();
    }

    // ── Full-screen vortex (95% of viewport) ──────────────────────────────
    const vCX  = W / 2;
    const vCY  = H * 0.50;
    const maxR = Math.min(W, H) * 0.475;  // 95% of the smaller dimension / 2

    r.drawVortex(vCX, vCY, maxR * (0.4 + ft * 0.6), this._t);

    // Pulse rings expanding outward
    for (let i = 3; i >= 0; i--) {
      const rr = (i + 1) * maxR * 0.24 * (0.5 + ft * 0.5);
      ctx.beginPath(); ctx.arc(vCX, vCY, rr, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0,${40 + i * 60},255,${0.12 - i * 0.015})`;
      ctx.lineWidth = 1.5; ctx.stroke();
    }

    // ── Player sprite: exponential ease-in absorption ──────────────────────
    // Slow start, violent acceleration at end (ft^2.5 = exponential curve)
    const expPull = Math.pow(ft, 2.5);
    const pX  = charCX + (vCX - charCX) * expPull;
    const pY  = charFeet + (vCY - charFeet) * expPull;
    const sc  = Math.max(0.02, 1 - expPull * 0.98);
    const strX = 1 + expPull * 2.8;   // horizontal stretch as speed increases
    const rot  = expPull * Math.PI * 8; // more spins at high speed

    ctx.save();
    ctx.translate(pX, pY);
    ctx.rotate(rot);
    ctx.scale(strX * sc, sc);
    this._drawSimpleFigure(ctx, 0, 0, '#4488aa', '#ff0000');
    ctx.restore();

    // Text overlays
    if (ft > 0.10) {
      const ta = Math.min(1, (ft - 0.10) * 5);
      ctx.fillStyle = `rgba(180,0,255,${ta})`;
      ctx.font = 'bold 18px Orbitron, monospace'; ctx.textAlign = 'center';
      ctx.shadowColor = '#cc44ff'; ctx.shadowBlur = 18;
      ctx.fillText('ENTERING THE SYSTEM...', W / 2, H - 72);
      ctx.shadowBlur = 0;
    }
    if (ft > 0.50) {
      const ta = Math.min(1, (ft - 0.50) * 5);
      ctx.fillStyle = `rgba(0,255,136,${ta})`;
      ctx.font = '13px Share Tech Mono'; ctx.textAlign = 'center';
      ctx.fillText('RESISTANCE IS FUTILE', W / 2, H - 50);
    }
    ctx.textAlign = 'left';

    // ── Structural desk + monitor outline — stays visible so player can see
    //    they are being absorbed INTO the screen ─────────────────────────────
    const deskAlpha = Math.max(0, 0.55 - ft * 0.3);
    if (deskAlpha > 0) {
      ctx.globalAlpha = deskAlpha;
      this._drawDesk(ctx, L);
      this._drawMonitorBezel(ctx, L);
      ctx.globalAlpha = 1;
    }

    // Scanline fade on exit — screen whites out
    if (ft > 0.90) {
      const ba = (ft - 0.90) / 0.10;
      ctx.fillStyle = `rgba(0,0,0,${ba})`; ctx.fillRect(0, 0, W, H);
      if (ft > 0.95) {
        ctx.fillStyle = `rgba(0,255,136,${Math.random() * 0.12})`;
        for (let sy = 0; sy < H; sy += 4) {
          if (Math.random() < 0.4) ctx.fillRect(0, sy, W, 2);
        }
      }
    }
  }

  // ── Drawing helpers ────────────────────────────────────────────────────────

  _drawFloor(ctx, W, floorY) {
    ctx.fillStyle = 'rgba(0,60,30,0.07)';
    ctx.fillRect(0, floorY, W, W);
    ctx.strokeStyle = 'rgba(0,200,80,0.10)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(W, floorY); ctx.stroke();
  }

  _drawDesk(ctx, { deskTop, deskLeft, deskW, deskH, floorY }) {
    ctx.fillStyle = '#321e0a';
    ctx.fillRect(deskLeft, deskTop, deskW, deskH);
    ctx.fillStyle = '#432a0e';
    ctx.fillRect(deskLeft, deskTop, deskW, 5);
    ctx.fillStyle = '#1e1208';
    ctx.fillRect(deskLeft, deskTop + deskH - 2, deskW, 2);
    ctx.fillStyle = '#261506';
    ctx.fillRect(deskLeft + 14,         deskTop + deskH, 15, floorY - deskTop - deskH);
    ctx.fillRect(deskLeft + deskW - 29, deskTop + deskH, 15, floorY - deskTop - deskH);
  }

  // ── Monitor with thick bezel + retro highlights ────────────────────────────
  _drawMonitorBezel(ctx, { monLeft, monTop, monW, monH, scrX, scrY, scrW, scrH, standX, deskTop }) {
    // Main bezel body
    ctx.fillStyle = '#1c1c1c';
    ctx.fillRect(monLeft, monTop, monW, monH);
    // 4px dark border outline
    ctx.strokeStyle = '#0a0a0a'; ctx.lineWidth = 4;
    ctx.strokeRect(monLeft + 2, monTop + 2, monW - 4, monH - 4);
    // Screen recess
    ctx.fillStyle = '#050010'; ctx.fillRect(scrX, scrY, scrW, scrH);
    // Retro grey highlights (top-left corner bevel)
    ctx.fillStyle = 'rgba(180,180,180,0.18)';
    ctx.fillRect(monLeft, monTop, monW, 4);           // top highlight strip
    ctx.fillRect(monLeft, monTop, 4, monH);           // left highlight strip
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(monLeft + monW - 4, monTop, 4, monH); // right shadow
    ctx.fillRect(monLeft, monTop + monH - 4, monW, 4); // bottom shadow
    // Stand
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(standX - 9, deskTop - 5, 18, 5);
    ctx.fillRect(standX - 22, deskTop - 2, 44, 2);
  }

  _drawMonitor(ctx, L, mode) {
    const { monLeft, monTop, monW, monH, scrX, scrY, scrW, scrH, standX, deskTop } = L;

    // Bezel
    ctx.fillStyle = '#1c1c1c'; ctx.fillRect(monLeft, monTop, monW, monH);
    // 4px dark border
    ctx.strokeStyle = '#080808'; ctx.lineWidth = 4;
    ctx.strokeRect(monLeft + 2, monTop + 2, monW - 4, monH - 4);
    // Bevel highlights
    ctx.fillStyle = 'rgba(170,170,170,0.15)';
    ctx.fillRect(monLeft, monTop, monW, 4);
    ctx.fillRect(monLeft, monTop, 4, monH);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(monLeft + monW - 4, monTop, 4, monH);
    ctx.fillRect(monLeft, monTop + monH - 4, monW, 4);
    // Screen fill
    ctx.fillStyle = mode === 'working' ? '#060412' : '#0d0010';
    ctx.fillRect(scrX, scrY, scrW, scrH);
    // Stand
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(standX - 9, deskTop - 5, 18, 5);
    ctx.fillRect(standX - 22, deskTop - 2, 44, 2);

    if (mode === 'cracking' || mode === 'shattered') {
      ctx.strokeStyle = `rgba(200,200,255,${mode === 'shattered' ? 0.6 : 0.35})`; ctx.lineWidth = 1.2;
      const cx = scrX + scrW / 2, cy = scrY + scrH / 2;
      const crs = mode === 'shattered'
        ? [[cx,cy,cx+62,cy-48],[cx,cy,cx-56,cy+44],[cx,cy,cx+54,cy+42],[cx,cy,cx-48,cy-54],[cx,cy,cx+18,cy-64],[cx,cy,cx-22,cy+60]]
        : [[cx,cy,cx+58,cy-44],[cx,cy,cx-52,cy+40],[cx,cy,cx+50,cy+38],[cx,cy,cx-44,cy-50]];
      for (const [x1,y1,x2,y2] of crs) {
        ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
      }
    }
  }

  _drawKeyboard(ctx, { deskLeft, deskTop }) {
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(deskLeft + 8, deskTop - 15, 85, 12);
    ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 0.5;
    for (let k = 0; k < 9; k++) ctx.strokeRect(deskLeft + 12 + k * 9, deskTop - 14, 7, 9);
  }

  // ── LARGE character — SITTING at desk (Frame 0) ───────────────────────────
  _drawCharSitting(ctx, L, ft) {
    const { charCX, charFeet, headH, headW, bodyH, bodyW, headTop, bodyTop, legTop } = L;

    // Chair
    ctx.fillStyle = '#14142e';
    ctx.fillRect(charCX - headW - 4, legTop - 4, (headW + 4) * 2 + 8, 12);
    ctx.fillRect(charCX - headW - 4, headTop - 10, 12, legTop - headTop + 14);
    ctx.fillStyle = '#0d0d1e';
    ctx.fillRect(charCX - headW + 2, legTop + 8, 8, charFeet - (legTop + 8));
    ctx.fillRect(charCX + headW - 10, legTop + 8, 8, charFeet - (legTop + 8));

    this._drawSpikyHair(ctx, charCX, headTop, headW + 4, 28);
    ctx.fillStyle = '#5588aa';
    ctx.fillRect(charCX - headW / 2, headTop, headW, headH);
    ctx.fillStyle = ft > 0.45 ? '#ff2200' : '#fff';
    ctx.fillRect(charCX - 10, headTop + 12, 8, 7);
    ctx.fillRect(charCX + 2,  headTop + 12, 8, 7);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(charCX - bodyW / 2, bodyTop, bodyW, bodyH);

    // Typing arms — alternating horizontal key-strike
    const typeCycle   = Math.sin(this._t * 18);
    const leftStrike  = typeCycle > 0 ?  4 : -2;
    const rightStrike = typeCycle > 0 ? -2 :  4;
    const shoulderY   = bodyTop + 20;
    const handY       = bodyTop + 38;
    const leftShoulderX  = charCX - bodyW / 2;
    const leftHandX      = charCX + bodyW / 2 + 36 + leftStrike;
    const rightShoulderX = charCX + bodyW / 2;
    const rightHandX     = charCX + bodyW / 2 + 64 + rightStrike;

    ctx.fillStyle = '#5588aa';
    const leftElbowX = (leftShoulderX + leftHandX) / 2;
    ctx.fillRect(Math.min(leftShoulderX, leftElbowX), shoulderY - 4, Math.abs(leftElbowX - leftShoulderX) + 8, 9);
    ctx.fillRect(Math.min(leftElbowX, leftHandX), (shoulderY + handY) / 2 - 4, Math.abs(leftHandX - leftElbowX) + 6, 9);
    const rightElbowX = (rightShoulderX + rightHandX) / 2;
    ctx.fillRect(rightShoulderX, shoulderY - 4, Math.abs(rightElbowX - rightShoulderX) + 8, 9);
    ctx.fillRect(rightElbowX, (shoulderY + handY) / 2 - 4, Math.abs(rightHandX - rightElbowX) + 6, 9);

    ctx.fillStyle = '#4477aa';
    ctx.fillRect(leftHandX - 2,  handY - 3, 12, 10);
    ctx.fillRect(rightHandX - 2, handY - 3, 12, 10);
    ctx.fillStyle = typeCycle > 0 ? '#aaccff' : '#5588aa';
    ctx.fillRect(leftHandX + 1,  handY + 5, 4, 3);
    ctx.fillStyle = typeCycle > 0 ? '#5588aa' : '#aaccff';
    ctx.fillRect(rightHandX + 1, handY + 5, 4, 3);

    ctx.fillStyle = '#14285a';
    ctx.fillRect(charCX - bodyW / 2, legTop, bodyW / 2 - 1, 20);
    ctx.fillRect(charCX + 2, legTop, bodyW / 2 - 1, 20);
    ctx.fillRect(charCX - bodyW / 2, legTop + 18, 12, charFeet - (legTop + 18));
    ctx.fillRect(charCX + bodyW / 2 - 12, legTop + 18, 12, charFeet - (legTop + 18));
  }

  // ── LARGE character — STANDING (Frames 1, 2) ──────────────────────────────
  _drawCharStanding(ctx, L, ft, angry) {
    const { charCX, charFeet, headH, headW, bodyH, bodyW, headTop, bodyTop, legTop } = L;

    this._drawSpikyHair(ctx, charCX, headTop, headW + 4, 28);
    ctx.fillStyle = '#5588aa';
    ctx.fillRect(charCX - headW / 2, headTop, headW, headH);

    if (angry) {
      ctx.fillStyle = '#ff0000'; ctx.shadowColor = '#ff0000'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(charCX-11,headTop+12); ctx.lineTo(charCX-2,headTop+12); ctx.lineTo(charCX-11,headTop+24); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(charCX+2,headTop+12);  ctx.lineTo(charCX+11,headTop+12); ctx.lineTo(charCX+11,headTop+24); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r1 = headW + 6, r2 = headW + 20 + Math.sin(this._t * 10 + i) * 6;
        ctx.beginPath(); ctx.moveTo(charCX + Math.cos(a)*r1, headTop + headH/2 + Math.sin(a)*r1); ctx.lineTo(charCX + Math.cos(a)*r2, headTop + headH/2 + Math.sin(a)*r2); ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#fff';
      ctx.fillRect(charCX - 10, headTop + 13, 7, 6);
      ctx.fillRect(charCX + 3,  headTop + 13, 7, 6);
    }

    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(charCX - bodyW / 2, bodyTop, bodyW, bodyH);
    ctx.fillStyle = '#5588aa';
    ctx.fillRect(charCX - bodyW / 2 - 38, bodyTop + 18, 38, 10);
    ctx.fillRect(charCX + bodyW / 2,      bodyTop + 18, 44, 10);

    ctx.fillStyle = '#14285a';
    ctx.fillRect(charCX - bodyW / 2, legTop, bodyW / 2 - 2, charFeet - legTop);
    ctx.fillRect(charCX + 2,         legTop, bodyW / 2 - 2, charFeet - legTop);
    ctx.fillStyle = '#0d1c3a';
    ctx.fillRect(charCX - bodyW / 2 - 4, charFeet - 8, (bodyW / 2 - 2) + 8, 8);
    ctx.fillRect(charCX + 2 - 4,         charFeet - 8, (bodyW / 2 - 2) + 8, 8);
  }

  _drawSpikyHair(ctx, cx, headTopY, halfWidth, spikeH) {
    ctx.fillStyle = '#0a0a0a';
    const count = 5;
    for (let i = 0; i < count; i++) {
      const x = cx - halfWidth + (i / (count - 1)) * halfWidth * 2;
      const h = spikeH * (0.7 + 0.3 * Math.sin(i * 1.3));
      ctx.beginPath();
      ctx.moveTo(x - halfWidth / count, headTopY);
      ctx.lineTo(x, headTopY - h);
      ctx.lineTo(x + halfWidth / count, headTopY);
      ctx.closePath(); ctx.fill();
    }
  }

  _drawSimpleFigure(ctx, x, y, bodyCol, eyeCol) {
    ctx.fillStyle = '#0a0a0a';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x+i*10-7,y-28); ctx.lineTo(x+i*10,y-44); ctx.lineTo(x+i*10+7,y-28); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#5588aa'; ctx.fillRect(x-12,y-28,24,20);
    ctx.fillStyle = eyeCol; ctx.fillRect(x-8,y-24,6,5); ctx.fillRect(x+2,y-24,6,5);
    ctx.fillStyle = bodyCol; ctx.fillRect(x-10,y-8,20,26);
    ctx.fillStyle = '#14285a'; ctx.fillRect(x-10,y+18,8,18); ctx.fillRect(x+2,y+18,8,18);
  }

  _drawHeader(ctx, W, text, ft) {
    const alpha = ft < 0.08 ? ft / 0.08 : ft > 0.88 ? (1 - ft) / 0.12 : 1;
    const y = 44;
    // Background pill so text is always readable
    const measured = ctx.measureText(text);
    ctx.font = 'bold 26px Orbitron, Share Tech Mono';
    const mw = ctx.measureText(text).width;
    ctx.globalAlpha = alpha * 0.72;
    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.fillRect(W / 2 - mw / 2 - 18, y - 20, mw + 36, 36);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Drop-shadow
    ctx.fillStyle = '#003322';
    ctx.fillText(text, W / 2 + 2, y + 2);
    // Main text
    ctx.fillStyle = '#00ff88';
    ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 18;
    ctx.fillText(text, W / 2, y);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  _caption(ctx, W, H, text) {
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(0, H - 50, W, 50);
    ctx.fillStyle = '#00ff88'; ctx.font = '12px Share Tech Mono';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H - 25);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}
