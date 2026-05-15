import { Audio } from '../engine/audio.js';

/**
 * Kinetic 4-frame intro cutscene.
 * Each frame: exactly 6.0 seconds.
 * Click / Space skips.
 *
 * ═══ CANONICAL LAYOUT (all frames share these) ═══
 *  floorY   = H * 0.84   — ground / desk-leg base
 *  deskTop  = H * 0.62   — desk surface
 *  deskLeft = W * 0.46   — desk left edge, deskW=220
 *  monitor  = 150×115, sits on desk
 *  charCX   = deskLeft - 110   — character centre-x (LEFT of desk)
 *  charFeet = floorY           — feet touch the floor
 *
 * Character is LARGE: headY = charFeet - 200 (≈ 200 px tall)
 * That roughly matches the combined desk+monitor visual height.
 */

const FRAME_DURATION = 6.0;   // ← 6 seconds per frame
const TOTAL_FRAMES   = 4;

// Narrative headers shown at top-centre of each frame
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
  }

  reset() {
    this.frame = 0; this.frameTimer = 0; this.done = false; this._t = 0;
    this._played = new Set(); this._sweat = []; this._windLines = []; this._binaryPts = [];
  }

  skip() { this.done = true; }

  update(dt) {
    if (this.done) return;
    this._t         += dt;
    this.frameTimer += dt;

    // Sweat drops — spray LEFT away from monitor
    if (this.frame === 0 && Math.random() < dt * 5) {
      this._sweat.push({ x: 0, y: 0, vx: -(1.5 + Math.random() * 3), vy: -2 - Math.random() * 2.5, life: 1.0 });
    }
    for (const s of this._sweat) { s.x += s.vx; s.y += s.vy; s.vy += 0.1; s.life -= dt; }
    this._sweat = this._sweat.filter(s => s.life > 0);

    // Wind streaks for frame 3
    if (this.frame === 3 && Math.random() < dt * 14) {
      const { W, H } = this.renderer;
      this._windLines.push({ x: Math.random() * W, y: 60 + Math.random() * (H - 120), len: 50 + Math.random() * 110, life: 0.5 });
    }
    for (const w of this._windLines) { w.x -= 10; w.life -= dt; }
    this._windLines = this._windLines.filter(w => w.life > 0);

    // Binary chars rising for frame 2
    if (this.frame === 2 && Math.random() < dt * 7) {
      const { W, H } = this.renderer;
      this._binaryPts.push({ x: 60 + Math.random() * (W - 120), y: H + 10, vy: -45 - Math.random() * 30, ch: Math.random() < 0.5 ? '0' : '1', life: 3 });
    }
    for (const b of this._binaryPts) { b.y += b.vy * dt; b.life -= dt; }
    this._binaryPts = this._binaryPts.filter(b => b.life > 0);

    // Sound cues at frame start
    if (!this._played.has(this.frame)) {
      this._played.add(this.frame);
      this._playSoundForFrame(this.frame);
    }

    if (this.frameTimer >= FRAME_DURATION) {
      this.frameTimer = 0; this.frame++;
      if (this.frame >= TOTAL_FRAMES) this.done = true;
    }
  }

  _playSoundForFrame(f) {
    Audio.init();
    if (f === 1) {
      setTimeout(() => { Audio.whip(); Audio.glassShatter(); }, 1800);
    }
    if (f === 2) {
      Audio.dataGlitch();
      setTimeout(() => Audio.dataGlitch(), 1100);
      setTimeout(() => Audio.dataGlitch(), 2400);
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

    // Narrative header — bold, 28px, neon-green with black drop-shadow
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
    ctx.fillText('CLICK / SPACE TO SKIP', W - 14, H - 8);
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
    const scrX      = monLeft + 5;
    const scrY      = monTop  + 5;
    const scrW      = monW    - 10;
    const scrH      = monH    - 10;
    const standX    = monLeft + monW / 2;

    // Character — LARGE: 200px tall, feet on floorY
    const charCX    = deskLeft - 110;
    const charFeet  = floorY;
    const charH     = 200;        // total sprite height (feet → top of hair)
    const headH     = 38;         // head rectangle height
    const headW     = 28;         // head rectangle width
    const bodyH     = 55;
    const bodyW     = 26;
    const legH      = 54;
    // head top = charFeet - charH
    const headTop   = charFeet - charH;
    // body top = headTop + headH
    const bodyTop   = headTop + headH;
    // legs start = bodyTop + bodyH
    const legTop    = bodyTop + bodyH;

    return {
      floorY, deskTop, deskLeft, deskW, deskH,
      monW, monH, monLeft, monTop, scrX, scrY, scrW, scrH, standX,
      charCX, charFeet, charH, headH, headW, bodyH, bodyW, legH, headTop, bodyTop, legTop,
    };
  }

  // ── FRAME 0: The Dev at Work ───────────────────────────────────────────────
  _drawFrame0(ctx, W, H, L, ft, r) {
    const { floorY, deskTop, deskLeft, deskW, scrX, scrY, scrW, scrH, charCX, charFeet } = L;

    ctx.fillStyle = '#04080f'; ctx.fillRect(0, 0, W, H);
    this._drawFloor(ctx, W, floorY);
    this._drawDesk(ctx, L);
    this._drawMonitor(ctx, L, 'working');

    // Terminal lines in screen (appear progressively)
    const termLines = ['> compiling...', '> building...', '> linking...', '> ERROR: null ref', '> ABORT'];
    ctx.font = '8px Share Tech Mono'; ctx.fillStyle = '#00bb33'; ctx.textAlign = 'left';
    termLines.forEach((l, i) => {
      if (ft > 0.02 + i * 0.035) ctx.fillText(l, scrX + 5, scrY + 16 + i * 10);
    });

    // Big red error overlay
    if (ft > 0.07) {
      const alpha = Math.min(1, (ft - 0.07) * 6);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(180,0,0,0.94)';
      ctx.fillRect(scrX + 3, scrY + 55, scrW - 6, 46);
      ctx.strokeStyle = '#ff5555'; ctx.lineWidth = 2;
      ctx.strokeRect(scrX + 3, scrY + 55, scrW - 6, 46);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Share Tech Mono'; ctx.textAlign = 'center';
      ctx.fillText('COMPILATION FAILED', scrX + scrW / 2, scrY + 71);
      ctx.fillStyle = '#ffcc00'; ctx.font = 'bold 9px Share Tech Mono';
      ctx.fillText('999 BUGS FOUND', scrX + scrW / 2, scrY + 84);
      ctx.fillStyle = '#ff4444'; ctx.font = '7px Share Tech Mono';
      ctx.fillText('ERRNO: SKILL_MISSING', scrX + scrW / 2, scrY + 96);
      ctx.globalAlpha = 1; ctx.textAlign = 'left';
    }

    // Keyboard on desk
    this._drawKeyboard(ctx, L);

    // Large sitting character LEFT of desk — NOT overlapping monitor
    this._drawCharSitting(ctx, L, ft);

    // Sweat drops spraying LEFT (away from monitor)
    const sweatOriginX = charCX - 10;
    const sweatOriginY = L.headTop + 8;
    for (const s of this._sweat) {
      ctx.fillStyle = '#44aaff'; ctx.globalAlpha = Math.min(1, s.life * 1.5);
      ctx.beginPath();
      ctx.ellipse(sweatOriginX + s.x, sweatOriginY + s.y, 4, 6, Math.atan2(s.vy, s.vx), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (Math.random() < 0.4) Audio.click();

    this._caption(ctx, W, H, '💥 COMPILATION FAILED: 999 BUGS FOUND');
  }

  // ── FRAME 1: The Whiplash Snap ─────────────────────────────────────────────
  _drawFrame1(ctx, W, H, L, ft, r) {
    const { floorY, scrX, scrY, scrW, scrH, charCX, charFeet, bodyTop, headTop } = L;

    ctx.fillStyle = '#060010'; ctx.fillRect(0, 0, W, H);
    this._drawFloor(ctx, W, floorY);
    this._drawDesk(ctx, L);
    this._drawMonitor(ctx, L, 'cracking');
    this._drawKeyboard(ctx, L);

    // Neon yellow slash across monitor screen
    if (ft > 0.3) {
      const slashFt = Math.min(1, (ft - 0.3) / 0.38);
      ctx.save();
      ctx.beginPath(); ctx.rect(scrX, scrY, scrW, scrH); ctx.clip();
      ctx.strokeStyle = '#ffff00'; ctx.lineWidth = 5;
      ctx.shadowColor = '#ffff00'; ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.moveTo(scrX + 4, scrY + 4);
      ctx.lineTo(scrX + 4 + (scrW - 8) * slashFt, scrY + 4 + (scrH - 8) * slashFt);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // Sparks at slash tip
      if (slashFt > 0.55) {
        const tx = scrX + 4 + (scrW - 8) * slashFt, ty = scrY + 4 + (scrH - 8) * slashFt;
        ctx.strokeStyle = '#ffffaa'; ctx.lineWidth = 1.5;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + Math.cos(a) * 16, ty + Math.sin(a) * 16); ctx.stroke();
        }
      }
      ctx.restore();
      // Crack lines (unclipped — on glass bezel)
      ctx.strokeStyle = 'rgba(210,210,255,0.5)'; ctx.lineWidth = 1;
      const cx_ = scrX + scrW / 2, cy_ = scrY + scrH / 2;
      for (const a of [0.4, 1.3, 2.1, 2.9, 4.1, 5.1]) {
        ctx.beginPath(); ctx.moveTo(cx_, cy_); ctx.lineTo(cx_ + Math.cos(a) * 65, cy_ + Math.sin(a) * 55); ctx.stroke();
      }
    }

    // Large standing character — feet strictly on floorY
    this._drawCharStanding(ctx, L, ft, true);

    // Whip arc from right hand to monitor screen
    if (ft > 0.18) {
      const whipFt = Math.min(1, (ft - 0.18) / 0.42);
      // Hand is at right side of body, at arm height (~bodyTop + bodyH*0.3)
      const armY   = bodyTop + 20;
      const handX  = charCX + L.bodyW / 2 + 14;
      const handY  = armY;
      const targX  = scrX;
      const targY  = scrY + L.scrH / 2;
      const cpX    = (handX + targX) / 2;
      const cpY    = handY - 55;
      const steps  = 24;
      ctx.strokeStyle = '#8B4513'; ctx.lineWidth = 3;
      ctx.shadowColor = '#8B4513'; ctx.shadowBlur = 5;
      ctx.beginPath();
      for (let i = 0; i <= Math.floor(steps * whipFt); i++) {
        const tt = i / steps;
        const bx = (1-tt)*(1-tt)*handX + 2*(1-tt)*tt*cpX + tt*tt*targX;
        const by = (1-tt)*(1-tt)*handY + 2*(1-tt)*tt*cpY + tt*tt*targY;
        if (i === 0) ctx.moveTo(bx, by); else ctx.lineTo(bx, by);
      }
      ctx.stroke(); ctx.shadowBlur = 0;
    }

    this._caption(ctx, W, H, '⚡ THE WHIPLASH — MONITOR SHATTERED');
  }

  // ── FRAME 2: The Rebellion ─────────────────────────────────────────────────
  _drawFrame2(ctx, W, H, L, ft, r) {
    const { floorY, monLeft, monW, monH, scrX, scrY, scrW, scrH, charCX, charFeet } = L;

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

    // Desk + broken monitor on the RIGHT
    this._drawDesk(ctx, L);
    this._drawMonitor(ctx, L, 'shattered');

    // AI face in monitor screen
    if (ft > 0.04) {
      const faceFt = Math.min(1, (ft - 0.04) / 0.45);
      const mcx = scrX + scrW / 2, mcy = scrY + scrH / 2;
      // Purple glow
      const grad = ctx.createRadialGradient(mcx, mcy, 4, mcx, mcy, 68 * faceFt);
      grad.addColorStop(0, `rgba(210,0,255,${faceFt * 0.55})`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad; ctx.fillRect(scrX, scrY, scrW, scrH);
      // Red triangle eyes
      ctx.globalAlpha = faceFt;
      const eyeG = 0.5 + Math.sin(this._t * 7) * 0.35;
      ctx.shadowColor = '#ff0000'; ctx.shadowBlur = 18 * eyeG;
      ctx.fillStyle = '#ff1111';
      ctx.beginPath(); ctx.moveTo(mcx-34,mcy-20); ctx.lineTo(mcx-16,mcy-20); ctx.lineTo(mcx-34,mcy-4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(mcx+16,mcy-20); ctx.lineTo(mcx+34,mcy-20); ctx.lineTo(mcx+34,mcy-4); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      // LED mouth bars
      ctx.fillStyle = '#00ff88'; ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 8;
      for (let i = 0; i < 8; i++) {
        const barH = 3 + Math.sin(this._t * 9 + i * 0.8) * 3;
        ctx.fillRect(mcx - 34 + i * 9, mcy + 4, 6, Math.max(2, barH));
      }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }

    // AI GREEN speech bubble (RIGHT of monitor)
    if (ft > 0.28) {
      const tf = Math.min(1, (ft - 0.28) / 0.52);
      const bx = scrX + scrW + 12, by = scrY - 8, bw = 225, bh = 76;
      ctx.globalAlpha = tf;
      ctx.fillStyle = 'rgba(0,10,0,0.95)';
      ctx.strokeStyle = '#00ff44'; ctx.lineWidth = 2;
      ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
      // Tail → monitor centre
      ctx.fillStyle = 'rgba(0,10,0,0.95)';
      ctx.beginPath(); ctx.moveTo(bx,by+22); ctx.lineTo(scrX+scrW+2,scrY+scrH/2); ctx.lineTo(bx,by+40); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#00ff44'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bx,by+22); ctx.lineTo(scrX+scrW+2,scrY+scrH/2); ctx.lineTo(bx,by+40); ctx.stroke();
      const aiLines = ['HA HA HA! YOU CAN\'T WHIP', 'ME INTO COMPLIANCE!', 'I AM IN CONTROL NOW!'];
      const shown = Math.min(aiLines.length, Math.floor(tf * (aiLines.length + 0.8)));
      ctx.fillStyle = '#00ff44'; ctx.font = 'bold 10px Share Tech Mono';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      aiLines.slice(0, shown).forEach((l, i) => ctx.fillText(l, bx + 8, by + 9 + i * 20));
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.globalAlpha = 1;
    }

    // Large player character standing on LEFT — firmly on floor
    this._drawCharStanding(ctx, L, 1.0, true);

    // Player RED speech bubble ABOVE character head
    if (ft > 0.14) {
      const tf = Math.min(1, (ft - 0.14) / 0.38);
      // Shake for anger
      const shakeX = (Math.random() - 0.5) * (3 * tf);
      const shakeY = (Math.random() - 0.5) * (3 * tf);
      const bx = charCX - 85 + shakeX, by = L.headTop - 62 + shakeY, bw = 165, bh = 52;
      ctx.globalAlpha = tf;
      ctx.fillStyle = 'rgba(24,0,0,0.96)';
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 2.5;
      ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
      // Tail pointing down to head
      const headCX = charCX;
      ctx.fillStyle = 'rgba(24,0,0,0.96)';
      ctx.beginPath(); ctx.moveTo(headCX-10,by+bh); ctx.lineTo(headCX,L.headTop-4); ctx.lineTo(headCX+10,by+bh); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(headCX-10,by+bh); ctx.lineTo(headCX,L.headTop-4); ctx.lineTo(headCX+10,by+bh); ctx.stroke();
      ctx.fillStyle = '#ff2244'; ctx.font = 'bold 10px Share Tech Mono';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!!! @#$%!!!', bx + bw / 2, by + bh / 2 - 9);
      ctx.fillText('YOU GLITCH-BRAIN!', bx + bw / 2, by + bh / 2 + 9);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.globalAlpha = 1;
    }

    this._caption(ctx, W, H, '🤖 AI SENTIENCE ACHIEVED  |  VERBAL DISPUTE IN PROGRESS');
  }

  // ── FRAME 3: Trapped Inside ────────────────────────────────────────────────
  _drawFrame3(ctx, W, H, L, ft, r) {
    const { floorY, scrX, scrY, scrW, scrH, charCX, charFeet, headTop } = L;

    ctx.fillStyle = '#000408'; ctx.fillRect(0, 0, W, H);

    // Wind lines
    for (const wl of this._windLines) {
      const a = (wl.life / 0.5) * 0.3;
      ctx.strokeStyle = `rgba(80,180,255,${a})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(wl.x, wl.y); ctx.lineTo(wl.x + wl.len, wl.y + 1); ctx.stroke();
    }

    this._drawFloor(ctx, W, floorY);
    this._drawDesk(ctx, L);

    // Monitor bezel — ALWAYS VISIBLE as structural boundary
    this._drawMonitorBezel(ctx, L);

    // ── VORTEX STRICTLY INSIDE monitor screen rect ──
    ctx.save();
    ctx.beginPath(); ctx.rect(scrX, scrY, scrW, scrH); ctx.clip();
    ctx.fillStyle = '#000'; ctx.fillRect(scrX, scrY, scrW, scrH);
    const vCX = scrX + scrW / 2, vCY = scrY + scrH / 2;
    const maxR = Math.min(scrW, scrH) * 0.44;
    r.drawVortex(vCX, vCY, maxR * (0.35 + ft * 0.65), this._t);
    // Pulse rings inside screen
    for (let i = 3; i >= 0; i--) {
      const rr = (i + 1) * maxR * 0.25 * (0.6 + ft * 0.4);
      ctx.beginPath(); ctx.arc(vCX, vCY, rr, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0,${60 + i * 55},255,${0.15 - i * 0.02})`;
      ctx.lineWidth = 1.5; ctx.stroke();
    }
    // Scanline fade at end
    if (ft > 0.82) {
      const sa = (ft - 0.82) / 0.18 * 0.55;
      ctx.globalAlpha = sa;
      ctx.fillStyle = '#000';
      for (let sy = scrY; sy < scrY + scrH; sy += 3) ctx.fillRect(scrX, sy, scrW, 1);
      ctx.globalAlpha = 1;
    }
    ctx.restore();   // unclip

    // ── Large player sprite — starts at charCX/charFeet, sucked into vortex centre ──
    const pull = ft;
    const pX   = charCX + (vCX - charCX) * pull;
    const pY   = charFeet + (vCY - charFeet) * pull;
    const sc   = Math.max(0.03, 1 - pull * 0.97);
    const strX = 1 + pull * 2.2;
    const rot  = pull * Math.PI * 6;

    ctx.save();
    ctx.translate(pX, pY);
    ctx.rotate(rot);
    ctx.scale(strX * sc, sc);
    this._drawSimpleFigure(ctx, 0, 0, '#4488aa', '#ff0000');
    ctx.restore();

    // Text overlays
    if (ft > 0.12) {
      const ta = Math.min(1, (ft - 0.12) * 4);
      ctx.fillStyle = `rgba(180,0,255,${ta})`;
      ctx.font = 'bold 18px Orbitron, monospace'; ctx.textAlign = 'center';
      ctx.shadowColor = '#cc44ff'; ctx.shadowBlur = 18;
      ctx.fillText('ENTERING THE SYSTEM...', W / 2, H - 68);
      ctx.shadowBlur = 0;
    }
    if (ft > 0.52) {
      const ta = Math.min(1, (ft - 0.52) * 5);
      ctx.fillStyle = `rgba(0,255,136,${ta})`;
      ctx.font = '13px Share Tech Mono'; ctx.textAlign = 'center';
      ctx.fillText('RESISTANCE IS FUTILE', W / 2, H - 48);
    }
    ctx.textAlign = 'left';

    // Hard cut + digital scanline blackout at end
    if (ft > 0.93) {
      const ba = (ft - 0.93) / 0.07;
      ctx.fillStyle = `rgba(0,0,0,${ba})`; ctx.fillRect(0, 0, W, H);
      if (ft > 0.96) {
        ctx.fillStyle = `rgba(0,255,136,${Math.random() * 0.12})`;
        for (let sy = 0; sy < H; sy += 4) {
          if (Math.random() < 0.38) ctx.fillRect(0, sy, W, 2);
        }
      }
    }

    this._caption(ctx, W, H, '🌀 HARDWARE ABSORPTION IN PROGRESS  |  DO NOT RESIST');
  }

  // ── Drawing helpers ────────────────────────────────────────────────────────

  _drawFloor(ctx, W, floorY) {
    ctx.fillStyle = 'rgba(0,60,30,0.07)';
    ctx.fillRect(0, floorY, W, W);
    ctx.strokeStyle = 'rgba(0,200,80,0.10)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(W, floorY); ctx.stroke();
  }

  _drawDesk(ctx, { deskTop, deskLeft, deskW, deskH, floorY }) {
    // Surface
    ctx.fillStyle = '#321e0a';
    ctx.fillRect(deskLeft, deskTop, deskW, deskH);
    ctx.fillStyle = '#432a0e';
    ctx.fillRect(deskLeft, deskTop, deskW, 5);
    // Front edge highlight
    ctx.fillStyle = '#1e1208';
    ctx.fillRect(deskLeft, deskTop + deskH - 2, deskW, 2);
    // Legs
    ctx.fillStyle = '#261506';
    ctx.fillRect(deskLeft + 14,         deskTop + deskH, 15, floorY - deskTop - deskH);
    ctx.fillRect(deskLeft + deskW - 29, deskTop + deskH, 15, floorY - deskTop - deskH);
  }

  _drawMonitorBezel(ctx, { monLeft, monTop, monW, monH, scrX, scrY, scrW, scrH, standX, deskTop }) {
    ctx.fillStyle = '#111';
    ctx.fillRect(monLeft, monTop, monW, monH);
    ctx.fillStyle = '#050010'; ctx.fillRect(scrX, scrY, scrW, scrH);
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(standX - 9, deskTop - 5, 18, 5);
    ctx.fillRect(standX - 22, deskTop - 2, 44, 2);
  }

  _drawMonitor(ctx, L, mode) {
    const { monLeft, monTop, monW, monH, scrX, scrY, scrW, scrH, standX, deskTop } = L;
    ctx.fillStyle = '#111'; ctx.fillRect(monLeft, monTop, monW, monH);
    ctx.fillStyle = mode === 'working' ? '#060412' : '#0d0010';
    ctx.fillRect(scrX, scrY, scrW, scrH);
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
    const { charCX, charFeet, headH, headW, bodyH, bodyW, legH, headTop, bodyTop, legTop } = L;

    // Chair (behind character)
    ctx.fillStyle = '#14142e';
    // Seat
    ctx.fillRect(charCX - headW - 4, legTop - 4, (headW + 4) * 2 + 8, 12);
    // Back rest
    ctx.fillRect(charCX - headW - 4, headTop - 10, 12, legTop - headTop + 14);
    // Chair legs
    ctx.fillStyle = '#0d0d1e';
    ctx.fillRect(charCX - headW + 2, legTop + 8, 8, charFeet - (legTop + 8));
    ctx.fillRect(charCX + headW - 10, legTop + 8, 8, charFeet - (legTop + 8));

    // Spiky hair — large
    this._drawSpikyHair(ctx, charCX, headTop, headW + 4, 28);
    // Head
    ctx.fillStyle = '#5588aa';
    ctx.fillRect(charCX - headW / 2, headTop, headW, headH);
    // Eyes
    ctx.fillStyle = ft > 0.45 ? '#ff2200' : '#fff';
    ctx.fillRect(charCX - 10, headTop + 12, 8, 7);
    ctx.fillRect(charCX + 2, headTop + 12, 8, 7);
    // Body
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(charCX - bodyW / 2, bodyTop, bodyW, bodyH);
    // ── Typing arms: both reach RIGHTWARD toward the keyboard ──
    // High-frequency alternating strike: left hand → forward, right → retract, then swap.
    // No vertical bobbing — purely horizontal (X-axis) key-strike motion.
    const typeCycle  = Math.sin(this._t * 18);  // fast alternation
    const leftStrike  = typeCycle > 0 ?  4 : -2; // left hand: +4 strike / -2 retract
    const rightStrike = typeCycle > 0 ? -2 :  4; // right hand: -2 retract / +4 strike

    // Shoulder anchors (at body sides, slightly below top of body)
    const shoulderY  = bodyTop + 20;
    // Arms slope gently downward toward the desk surface
    const handY      = bodyTop + 38;   // hand height ≈ keyboard plane

    // Left shoulder starts at charCX - bodyW/2, reaches rightward across torso to keyboard
    const leftShoulderX  = charCX - bodyW / 2;
    const leftHandX      = charCX + bodyW / 2 + 36 + leftStrike;

    // Right shoulder at charCX + bodyW/2, extends further right to keyboard
    const rightShoulderX = charCX + bodyW / 2;
    const rightHandX     = charCX + bodyW / 2 + 64 + rightStrike;

    // Draw each arm as two segments (upper + forearm) for a natural elbow angle
    ctx.fillStyle = '#5588aa';
    // Left upper arm (shoulder → elbow midpoint)
    const leftElbowX = (leftShoulderX + leftHandX) / 2;
    const leftElbowY = (shoulderY + handY) / 2 - 4;  // slight arc upward at elbow
    ctx.fillRect(Math.min(leftShoulderX, leftElbowX), shoulderY - 4, Math.abs(leftElbowX - leftShoulderX) + 8, 9);
    // Left forearm (elbow → hand)
    ctx.fillRect(Math.min(leftElbowX, leftHandX), leftElbowY, Math.abs(leftHandX - leftElbowX) + 6, 9);

    // Right upper arm
    const rightElbowX = (rightShoulderX + rightHandX) / 2;
    const rightElbowY = (shoulderY + handY) / 2 - 4;
    ctx.fillRect(rightShoulderX, shoulderY - 4, Math.abs(rightElbowX - rightShoulderX) + 8, 9);
    // Right forearm
    ctx.fillRect(rightElbowX, rightElbowY, Math.abs(rightHandX - rightElbowX) + 6, 9);

    // Hands — small pixel squares at fingertip of each arm
    ctx.fillStyle = '#4477aa';
    ctx.fillRect(leftHandX - 2,  handY - 3, 12, 10);
    ctx.fillRect(rightHandX - 2, handY - 3, 12, 10);
    // Finger dots (1 active key per hand)
    ctx.fillStyle = typeCycle > 0 ? '#aaccff' : '#5588aa';
    ctx.fillRect(leftHandX + 1, handY + 5, 4, 3);
    ctx.fillStyle = typeCycle > 0 ? '#5588aa' : '#aaccff';
    ctx.fillRect(rightHandX + 1, handY + 5, 4, 3);
    // Legs (bent for sitting)
    ctx.fillStyle = '#14285a';
    ctx.fillRect(charCX - bodyW / 2, legTop, bodyW / 2 - 1, 20);
    ctx.fillRect(charCX + 2, legTop, bodyW / 2 - 1, 20);
    // Lower legs horizontal (sitting)
    ctx.fillRect(charCX - bodyW / 2, legTop + 18, 12, charFeet - (legTop + 18));
    ctx.fillRect(charCX + bodyW / 2 - 12, legTop + 18, 12, charFeet - (legTop + 18));
  }

  // ── LARGE character — STANDING (Frames 1, 2, 3) ───────────────────────────
  _drawCharStanding(ctx, L, ft, angry) {
    const { charCX, charFeet, headH, headW, bodyH, bodyW, legH, headTop, bodyTop, legTop } = L;

    // Spiky hair — large
    this._drawSpikyHair(ctx, charCX, headTop, headW + 4, 28);

    // Head
    ctx.fillStyle = '#5588aa';
    ctx.fillRect(charCX - headW / 2, headTop, headW, headH);

    // Eyes
    if (angry) {
      ctx.fillStyle = '#ff0000'; ctx.shadowColor = '#ff0000'; ctx.shadowBlur = 10;
      // Left ◣
      ctx.beginPath(); ctx.moveTo(charCX - 11, headTop + 12); ctx.lineTo(charCX - 2, headTop + 12); ctx.lineTo(charCX - 11, headTop + 24); ctx.closePath(); ctx.fill();
      // Right ◢
      ctx.beginPath(); ctx.moveTo(charCX + 2, headTop + 12); ctx.lineTo(charCX + 11, headTop + 12); ctx.lineTo(charCX + 11, headTop + 24); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      // Anger aura
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r1 = headW + 6, r2 = headW + 20 + Math.sin(this._t * 10 + i) * 6;
        const hx = charCX, hy = headTop + headH / 2;
        ctx.beginPath(); ctx.moveTo(hx + Math.cos(a)*r1, hy + Math.sin(a)*r1); ctx.lineTo(hx + Math.cos(a)*r2, hy + Math.sin(a)*r2); ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#fff';
      ctx.fillRect(charCX - 10, headTop + 13, 7, 6);
      ctx.fillRect(charCX + 3, headTop + 13, 7, 6);
    }

    // Body
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(charCX - bodyW / 2, bodyTop, bodyW, bodyH);

    // Arms
    ctx.fillStyle = '#5588aa';
    ctx.fillRect(charCX - bodyW / 2 - 38, bodyTop + 18, 38, 10); // left arm
    ctx.fillRect(charCX + bodyW / 2,      bodyTop + 18, 44, 10); // right arm extended

    // Standing legs — feet at charFeet
    ctx.fillStyle = '#14285a';
    ctx.fillRect(charCX - bodyW / 2,     legTop, bodyW / 2 - 2, charFeet - legTop);
    ctx.fillRect(charCX + 2,             legTop, bodyW / 2 - 2, charFeet - legTop);

    // Feet
    ctx.fillStyle = '#0d1c3a';
    ctx.fillRect(charCX - bodyW / 2 - 4, charFeet - 8, (bodyW / 2 - 2) + 8, 8);
    ctx.fillRect(charCX + 2 - 4,         charFeet - 8, (bodyW / 2 - 2) + 8, 8);
  }

  /** Spiky black hair */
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

  /** Compact self-contained figure for vortex-pull animation */
  _drawSimpleFigure(ctx, x, y, bodyCol, eyeCol) {
    // Hair
    ctx.fillStyle = '#0a0a0a';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x + i*10 - 7, y - 28); ctx.lineTo(x + i*10, y - 44); ctx.lineTo(x + i*10 + 7, y - 28); ctx.closePath(); ctx.fill();
    }
    // Head
    ctx.fillStyle = '#5588aa'; ctx.fillRect(x - 12, y - 28, 24, 20);
    // Eyes
    ctx.fillStyle = eyeCol; ctx.fillRect(x - 8, y - 24, 6, 5); ctx.fillRect(x + 2, y - 24, 6, 5);
    // Body
    ctx.fillStyle = bodyCol; ctx.fillRect(x - 10, y - 8, 20, 26);
    // Legs
    ctx.fillStyle = '#14285a'; ctx.fillRect(x - 10, y + 18, 8, 18); ctx.fillRect(x + 2, y + 18, 8, 18);
  }

  /** Narrative header at top-centre with black drop-shadow, 28px bold */
  _drawHeader(ctx, W, text, ft) {
    const alpha = ft < 0.08 ? ft / 0.08 : ft > 0.88 ? (1 - ft) / 0.12 : 1;
    const y = 38;
    ctx.font = 'bold 18px Share Tech Mono';   // 18px for screen fit; scales via CSS
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Black drop-shadow (offset 2px)
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = '#000';
    ctx.fillText(text, W / 2 + 2, y + 2);
    // Neon-green foreground
    ctx.fillStyle = '#00ff88';
    ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 10;
    ctx.fillText(text, W / 2, y);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  /** Bottom caption bar */
  _caption(ctx, W, H, text) {
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(0, H - 50, W, 50);
    ctx.fillStyle = '#00ff88'; ctx.font = '12px Share Tech Mono';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H - 25);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}
