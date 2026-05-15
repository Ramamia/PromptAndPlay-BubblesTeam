import { Audio } from '../engine/audio.js';

/**
 * Kinetic 4-frame intro cutscene.
 * Each frame runs for exactly 5.0 seconds.
 * Click / Space skips the whole sequence.
 *
 * === CANONICAL LAYOUT CONSTANTS ===
 * All frames share the same desk/monitor/floor geometry.
 *
 *  FLOOR_Y     = H * 0.82   — visible ground line, desk-leg base
 *  DESK_TOP    = H * 0.64   — top surface of desk
 *  DESK_LEFT   = W * 0.46   — left edge of desk
 *  DESK_W      = 220
 *  MON_W       = 150, MON_H = 115
 *  MON_LEFT    = DESK_LEFT + 35
 *  MON_TOP     = DESK_TOP - MON_H
 *  MON_SCR_*   — inner screen rect (4 px inset)
 *  CHAR_CX     = DESK_LEFT - 80  — character sits LEFT of desk
 *  CHAR_FEET   = DESK_TOP        — feet at desk-top level
 */

const FRAME_DURATION = 5.0;
const TOTAL_FRAMES   = 4;

export class Cutscene {
  constructor(renderer) {
    this.renderer   = renderer;
    this.frame      = 0;
    this.frameTimer = 0;
    this.done       = false;
    this._t         = 0;
    this._played    = new Set();
    // Particles
    this._sweat     = [];   // frame 0 — sweat drops
    this._windLines = [];   // frame 3 — wind streaks
    this._binaryPts = [];   // frame 2 — floating binary chars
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

    // ── Sweat drops (frame 0) ──
    if (this.frame === 0 && Math.random() < dt * 4) {
      this._sweat.push({ x: 0, y: 0, vx: 1.5 + Math.random() * 2.5, vy: -1.5 - Math.random() * 2, life: 0.9 });
    }
    for (const s of this._sweat) { s.x += s.vx; s.y += s.vy; s.vy += 0.1; s.life -= dt; }
    this._sweat = this._sweat.filter(s => s.life > 0);

    // ── Wind lines (frame 3) ──
    if (this.frame === 3 && Math.random() < dt * 12) {
      const { W, H } = this.renderer;
      this._windLines.push({ x: Math.random() * W, y: 80 + Math.random() * (H - 160), len: 40 + Math.random() * 90, life: 0.5 });
    }
    for (const w of this._windLines) { w.x -= 9; w.life -= dt; }
    this._windLines = this._windLines.filter(w => w.life > 0);

    // ── Binary particles (frame 2) ──
    if (this.frame === 2 && Math.random() < dt * 6) {
      const { W, H } = this.renderer;
      this._binaryPts.push({ x: 80 + Math.random() * (W - 160), y: H + 10, vy: -40 - Math.random() * 30, ch: Math.random() < 0.5 ? '0' : '1', life: 3 });
    }
    for (const b of this._binaryPts) { b.y += b.vy * dt; b.life -= dt; }
    this._binaryPts = this._binaryPts.filter(b => b.life > 0);

    // ── Sound cues ──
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
      setTimeout(() => { Audio.whip(); Audio.glassShatter(); }, 1600);
    }
    if (f === 2) {
      Audio.dataGlitch();
      setTimeout(() => Audio.dataGlitch(), 1000);
      setTimeout(() => Audio.dataGlitch(), 2200);
      setTimeout(() => { // low-bit growl for player text
        Audio.error();
      }, 300);
    }
    if (f === 3) Audio.windTunnel();
  }

  // ── Public draw entry ──────────────────────────────────────────────────────
  draw() {
    const { renderer: r } = this;
    const { ctx, W, H } = r;
    r.beginFrame(0.016);

    // Compute layout (same in every frame)
    const L = this._layout(W, H);

    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);

    const ft = this.frameTimer / FRAME_DURATION;

    if      (this.frame === 0) this._drawFrame0(ctx, W, H, L, ft, r);
    else if (this.frame === 1) this._drawFrame1(ctx, W, H, L, ft, r);
    else if (this.frame === 2) this._drawFrame2(ctx, W, H, L, ft, r);
    else if (this.frame === 3) this._drawFrame3(ctx, W, H, L, ft, r);

    // Frame-progress dots
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      ctx.fillStyle = i <= this.frame ? '#00ff88' : 'rgba(255,255,255,0.15)';
      ctx.fillRect(W / 2 - TOTAL_FRAMES * 12 + i * 24, H - 18, 16, 4);
    }

    // Skip hint
    ctx.font = '10px Share Tech Mono';
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('CLICK / SPACE TO SKIP', W - 14, H - 8);
    ctx.textAlign = 'left';

    r.endFrame(0.016, this.frame >= 1 ? 0.1 : 0);
  }

  // ── Shared layout ─────────────────────────────────────────────────────────
  _layout(W, H) {
    const floorY    = Math.round(H * 0.82);  // floor / desk-leg base
    const deskTop   = Math.round(H * 0.64);  // desk surface top
    const deskLeft  = Math.round(W * 0.46);  // desk left edge
    const deskW     = 220;
    const deskH     = 18;

    const monW      = 150;
    const monH      = 115;
    const monLeft   = deskLeft + 35;
    const monTop    = deskTop - monH;
    // Inner screen rect (4 px inset)
    const scrX      = monLeft + 4;
    const scrY      = monTop  + 4;
    const scrW      = monW    - 8;
    const scrH      = monH    - 8;

    // Monitor stand
    const standX    = monLeft + monW / 2;

    // Character sits LEFT of desk
    const charCX    = deskLeft - 80;
    const charFeet  = deskTop;          // feet at desk-top level
    // Chair (simple: a rect behind the character)
    const chairY    = charFeet - 50;    // seat top

    return { floorY, deskTop, deskLeft, deskW, deskH, monW, monH, monLeft, monTop, scrX, scrY, scrW, scrH, standX, charCX, charFeet, chairY };
  }

  // ── FRAME 0: Frustrated Developer ─────────────────────────────────────────
  _drawFrame0(ctx, W, H, L, ft, r) {
    const { floorY, deskTop, deskLeft, deskW, deskH, monW, monH, monLeft, monTop, scrX, scrY, scrW, scrH, standX, charCX, charFeet, chairY } = L;

    // Room — dark
    ctx.fillStyle = '#05080e'; ctx.fillRect(0, 0, W, H);

    // Floor plane hint
    ctx.fillStyle = 'rgba(0,80,40,0.08)';
    ctx.fillRect(0, floorY, W, H - floorY);
    ctx.strokeStyle = 'rgba(0,200,80,0.12)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(W, floorY); ctx.stroke();

    // Draw desk + monitor first (BEHIND character)
    this._drawDesk(ctx, L);
    this._drawMonitor(ctx, L, ft, 'working');

    // Terminal output lines inside screen
    const lines = ['> compiling...', '> building...', '> linking...', '> ERROR: null ref', '> ABORT'];
    ctx.font = '7px Share Tech Mono'; ctx.fillStyle = '#00aa33'; ctx.textAlign = 'left';
    lines.forEach((l, i) => {
      if (ft > 0.02 + i * 0.04) ctx.fillText(l, scrX + 4, scrY + 14 + i * 9);
    });

    // Error box (appears slightly into the frame)
    if (ft > 0.06) {
      const alpha = Math.min(1, (ft - 0.06) * 5);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(160,0,0,0.92)';
      ctx.fillRect(scrX + 4, scrY + 52, scrW - 8, 48);
      ctx.strokeStyle = '#ff5050'; ctx.lineWidth = 1.5;
      ctx.strokeRect(scrX + 4, scrY + 52, scrW - 8, 48);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Share Tech Mono'; ctx.textAlign = 'center';
      ctx.fillText('COMPILATION FAILED', scrX + scrW / 2, scrY + 67);
      ctx.fillStyle = '#ffcc00'; ctx.font = 'bold 8px Share Tech Mono';
      ctx.fillText('999 BUGS FOUND', scrX + scrW / 2, scrY + 80);
      ctx.fillStyle = '#ff4444'; ctx.font = '7px Share Tech Mono';
      ctx.fillText('ERRNO: SKILL_MISSING', scrX + scrW / 2, scrY + 92);
      ctx.globalAlpha = 1; ctx.textAlign = 'left';
    }

    // Keyboard on desk (in front of monitor)
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(deskLeft + 10, deskTop - 14, 80, 10);
    ctx.strokeStyle = '#333'; ctx.lineWidth = 0.5;
    for (let k = 0; k < 8; k++) ctx.strokeRect(deskLeft + 14 + k * 9, deskTop - 13, 7, 8);

    // Character sitting to LEFT of desk (feet at deskTop / chairY)
    this._drawCharSitting(ctx, charCX, charFeet, ft, false /* not yet angry */);

    // Sweat drops — spray LEFTWARD from character head (away from monitor)
    const headX = charCX;
    const headY = charFeet - 80;
    for (const s of this._sweat) {
      ctx.fillStyle = '#55aaff';
      ctx.globalAlpha = Math.min(1, s.life * 1.5);
      ctx.beginPath();
      // Spray to the left and upward so they never reach the monitor
      ctx.ellipse(headX - s.x * 2 - 5, headY + s.y, 3, 5, Math.atan2(s.vy, -s.vx), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Typing sound every frame
    if (Math.random() < 0.4) Audio.click();

    this._caption(ctx, W, H, '💥 COMPILATION FAILED: 999 BUGS FOUND');
  }

  // ── FRAME 1: The Whiplash Snap ─────────────────────────────────────────────
  _drawFrame1(ctx, W, H, L, ft, r) {
    const { floorY, deskTop, deskLeft, deskW, deskH, monW, monH, monLeft, monTop, scrX, scrY, scrW, scrH, standX, charCX, charFeet } = L;

    ctx.fillStyle = '#060210'; ctx.fillRect(0, 0, W, H);

    // Floor
    ctx.fillStyle = 'rgba(0,80,40,0.08)'; ctx.fillRect(0, floorY, W, H - floorY);
    ctx.strokeStyle = 'rgba(0,200,80,0.12)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(W, floorY); ctx.stroke();

    // Desk and monitor (behind everything)
    this._drawDesk(ctx, L);
    this._drawMonitor(ctx, L, ft, 'cracking');

    // Neon yellow whip slash across monitor screen (after ft 0.35)
    if (ft > 0.35) {
      const slashFt = Math.min(1, (ft - 0.35) / 0.35);
      // Diagonal slash from top-left to bottom-right of screen
      const sx1 = scrX + 2, sy1 = scrY + 2;
      const sx2 = scrX + scrW * slashFt, sy2 = scrY + scrH * slashFt;
      ctx.strokeStyle = '#ffff00'; ctx.lineWidth = 4;
      ctx.shadowColor = '#ffff00'; ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.moveTo(sx1, sy1); ctx.lineTo(sx2, sy2); ctx.stroke();
      ctx.shadowBlur = 0;
      // Sparks at tip
      if (slashFt > 0.6) {
        ctx.strokeStyle = '#ffffa0'; ctx.lineWidth = 1;
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(sx2, sy2);
          ctx.lineTo(sx2 + Math.cos(ang) * 14, sy2 + Math.sin(ang) * 14);
          ctx.stroke();
        }
      }
      // Glass crack lines radiating from slash center
      ctx.strokeStyle = 'rgba(220,220,255,0.55)'; ctx.lineWidth = 1;
      const cx_ = scrX + scrW / 2, cy_ = scrY + scrH / 2;
      const crackAngles = [0.3, 1.2, 2.0, 2.8, 4.0, 5.0];
      for (const a of crackAngles) {
        ctx.beginPath(); ctx.moveTo(cx_, cy_);
        ctx.lineTo(cx_ + Math.cos(a) * 60, cy_ + Math.sin(a) * 55);
        ctx.stroke();
      }
    }

    // Character: standing on the floor line to the LEFT of desk
    // Feet strictly at charFeet which equals deskTop
    this._drawCharStanding(ctx, charCX, charFeet, ft, true /* angry */);

    // Whip arc from character's right hand toward monitor
    if (ft > 0.22) {
      const whipFt = Math.min(1, (ft - 0.22) / 0.45);
      // Hand position: right side of character, at arm height
      const handX = charCX + 14;
      const handY = charFeet - 55;   // mid-body / arm level
      // Target: left edge of monitor screen
      const targX = scrX;
      const targY = scrY + scrH / 2;
      // Control point for bezier arc
      const cpX = charCX + (targX - charCX) * 0.4;
      const cpY = handY - 50;
      // Draw whip up to whipFt fraction
      const steps = 20;
      ctx.strokeStyle = '#8B4513'; ctx.lineWidth = 2.5;
      ctx.shadowColor = '#8B4513'; ctx.shadowBlur = 4;
      ctx.beginPath();
      for (let i = 0; i <= Math.floor(steps * whipFt); i++) {
        const tt = i / steps;
        const bx = (1 - tt) * (1 - tt) * handX + 2 * (1 - tt) * tt * cpX + tt * tt * targX;
        const by = (1 - tt) * (1 - tt) * handY + 2 * (1 - tt) * tt * cpY + tt * tt * targY;
        if (i === 0) ctx.moveTo(bx, by); else ctx.lineTo(bx, by);
      }
      ctx.stroke(); ctx.shadowBlur = 0;
    }

    this._caption(ctx, W, H, '⚡ THE WHIPLASH — MONITOR SHATTERED');
  }

  // ── FRAME 2: Verbal Dispute — Dual Character Presence ─────────────────────
  _drawFrame2(ctx, W, H, L, ft, r) {
    const { floorY, deskTop, monLeft, monTop, monW, monH, scrX, scrY, scrW, scrH, charCX, charFeet } = L;

    // Purple pulsing bg
    const purp = 0.05 + Math.sin(this._t * 3) * 0.03;
    ctx.fillStyle = `rgba(30,0,60,${purp})`; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#06000e'; ctx.fillRect(0, 0, W, H);

    // ── Binary chars rising from bottom ──
    ctx.font = '9px Share Tech Mono'; ctx.textAlign = 'center';
    for (const b of this._binaryPts) {
      ctx.fillStyle = Math.random() < 0.5 ? `rgba(0,255,136,${b.life / 3})` : `rgba(180,0,255,${b.life / 3})`;
      ctx.fillText(b.ch, b.x, b.y);
    }
    ctx.textAlign = 'left';

    // Floor hint
    ctx.fillStyle = 'rgba(0,80,40,0.06)'; ctx.fillRect(0, floorY, W, H - floorY);
    ctx.strokeStyle = 'rgba(0,200,80,0.1)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(W, floorY); ctx.stroke();

    // ── LEFT: Player character standing firmly, looking right ──
    this._drawCharStanding(ctx, charCX, charFeet, 1.0, true /* angry */);

    // Player RED speech bubble ABOVE character
    if (ft > 0.15) {
      const bubbleFt = Math.min(1, (ft - 0.15) / 0.4);
      const bx = charCX - 55, by = charFeet - 155;
      const bw = 148, bh = 48;
      ctx.globalAlpha = bubbleFt;
      ctx.fillStyle = 'rgba(28,0,0,0.95)';
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 2;
      ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
      // Tail pointing down to character head
      ctx.fillStyle = 'rgba(28,0,0,0.95)';
      ctx.beginPath();
      ctx.moveTo(charCX - 10, by + bh); ctx.lineTo(charCX + 2, charFeet - 100); ctx.lineTo(charCX + 12, by + bh);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(charCX - 10, by + bh); ctx.lineTo(charCX + 2, charFeet - 100); ctx.lineTo(charCX + 12, by + bh);
      ctx.stroke();
      // Text
      ctx.fillStyle = '#ff2244'; ctx.font = 'bold 11px Share Tech Mono';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!!! @#$%!!! ', bx + bw / 2, by + bh / 2 - 8);
      ctx.fillText('YOU GLITCH-BRAIN!', bx + bw / 2, by + bh / 2 + 8);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.globalAlpha = 1;
    }

    // ── RIGHT: Broken monitor housing AI ──
    this._drawDesk(ctx, L);
    this._drawMonitor(ctx, L, ft, 'shattered');

    // AI face in monitor screen: red triangle eyes + LED mouth
    if (ft > 0.05) {
      const faceFt = Math.min(1, (ft - 0.05) / 0.5);
      const mcx = scrX + scrW / 2;
      const mcy = scrY + scrH / 2;

      // Purple glow behind AI face
      const grad = ctx.createRadialGradient(mcx, mcy, 5, mcx, mcy, 70 * faceFt);
      grad.addColorStop(0, `rgba(200,0,255,${faceFt * 0.55})`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad; ctx.fillRect(scrX, scrY, scrW, scrH);

      // Red triangle eyes
      ctx.globalAlpha = faceFt;
      const eyeGlow = 0.5 + Math.sin(this._t * 7) * 0.3;
      ctx.shadowColor = '#ff0000'; ctx.shadowBlur = 16 * eyeGlow;
      ctx.fillStyle = '#ff1111';
      // Left eye ◣
      ctx.beginPath();
      ctx.moveTo(mcx - 34, mcy - 20); ctx.lineTo(mcx - 16, mcy - 20);
      ctx.lineTo(mcx - 34, mcy - 4); ctx.closePath(); ctx.fill();
      // Right eye ◢
      ctx.beginPath();
      ctx.moveTo(mcx + 16, mcy - 20); ctx.lineTo(mcx + 34, mcy - 20);
      ctx.lineTo(mcx + 34, mcy - 4); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;

      // LED digital mouth bars
      ctx.fillStyle = '#00ff88'; ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 8;
      for (let i = 0; i < 7; i++) {
        const barH = 3 + Math.sin(this._t * 9 + i) * 3;
        ctx.fillRect(mcx - 30 + i * 9, mcy + 2, 6, barH);
      }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }

    // AI GREEN speech bubble from monitor, to the right
    if (ft > 0.3) {
      const textFt = Math.min(1, (ft - 0.3) / 0.55);
      const monCX = scrX + scrW / 2;
      const bx = scrX + scrW + 14;
      const by = scrY - 10;
      const bw = 220; const bh = 72;
      ctx.globalAlpha = textFt;
      ctx.fillStyle = 'rgba(0,12,0,0.95)';
      ctx.strokeStyle = '#00ff44'; ctx.lineWidth = 2;
      ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
      // Tail pointing left toward monitor
      ctx.fillStyle = 'rgba(0,12,0,0.95)';
      ctx.beginPath();
      ctx.moveTo(bx, by + 20); ctx.lineTo(monCX + monW / 2 + 2, scrY + scrH / 2);
      ctx.lineTo(bx, by + 38); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#00ff44'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx, by + 20); ctx.lineTo(monCX + monW / 2 + 2, scrY + scrH / 2);
      ctx.lineTo(bx, by + 38); ctx.stroke();

      const aiLines = ['HA HA HA! YOU CAN\'T WHIP', 'ME INTO COMPLIANCE!', 'I AM IN CONTROL NOW!'];
      const shown = Math.min(aiLines.length, Math.floor(textFt * (aiLines.length + 0.8)));
      ctx.fillStyle = '#00ff44'; ctx.font = 'bold 10px Share Tech Mono';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      aiLines.slice(0, shown).forEach((l, i) => ctx.fillText(l, bx + 8, by + 8 + i * 18));
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.globalAlpha = 1;
    }

    this._caption(ctx, W, H, '🤖 AI SENTIENCE ACHIEVED  |  VERBAL DISPUTE IN PROGRESS');
  }

  // ── FRAME 3: Hardware Absorption Matrix ────────────────────────────────────
  _drawFrame3(ctx, W, H, L, ft, r) {
    const { floorY, deskTop, deskLeft, monLeft, monTop, monW, monH, scrX, scrY, scrW, scrH, charCX, charFeet } = L;

    ctx.fillStyle = '#000408'; ctx.fillRect(0, 0, W, H);

    // Wind lines (atmospheric)
    ctx.lineWidth = 1;
    for (const wl of this._windLines) {
      const alpha = (wl.life / 0.5) * 0.35;
      ctx.strokeStyle = `rgba(80,180,255,${alpha})`;
      ctx.beginPath(); ctx.moveTo(wl.x, wl.y); ctx.lineTo(wl.x + wl.len, wl.y + 1); ctx.stroke();
    }

    // Floor
    ctx.fillStyle = 'rgba(0,80,40,0.06)'; ctx.fillRect(0, floorY, W, H - floorY);
    ctx.strokeStyle = 'rgba(0,200,80,0.10)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(W, floorY); ctx.stroke();

    // Desk (always visible as structural boundary)
    this._drawDesk(ctx, L);

    // Monitor bezel — always visible as the boundary
    this._drawMonitorBezel(ctx, L);

    // ── VORTEX LOCKED INSIDE THE MONITOR SCREEN RECT ──
    ctx.save();
    ctx.beginPath();
    ctx.rect(scrX, scrY, scrW, scrH);
    ctx.clip();

    // Dark bg inside screen
    ctx.fillStyle = '#000';
    ctx.fillRect(scrX, scrY, scrW, scrH);

    // Vortex centered inside screen
    const vCX = scrX + scrW / 2;
    const vCY = scrY + scrH / 2;
    const maxR = Math.min(scrW, scrH) * 0.45;
    r.drawVortex(vCX, vCY, maxR * (0.4 + ft * 0.6), this._t);

    // Outer pulse rings inside screen
    for (let i = 3; i >= 0; i--) {
      const rr = (i + 1) * (maxR / 4) * (0.6 + ft * 0.4);
      ctx.beginPath(); ctx.arc(vCX, vCY, rr, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0,${60 + i * 50},255,${0.15 - i * 0.02})`;
      ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.restore();  // unclip

    // Thin scanline overlay on screen
    if (ft > 0.8) {
      const scanAlpha = (ft - 0.8) / 0.2 * 0.6;
      ctx.globalAlpha = scanAlpha;
      ctx.fillStyle = '#000';
      for (let sy = scrY; sy < scrY + scrH; sy += 3) {
        ctx.fillRect(scrX, sy, scrW, 1);
      }
      ctx.globalAlpha = 1;
    }

    // ── Player character — being sucked into monitor ──
    // Starts standing beside desk (charCX, charFeet), moves to vortex center
    const pull = ft;                         // 0 → 1
    const startX = charCX;
    const startY = charFeet;
    // Target: vortex center on screen
    const endX = vCX;
    const endY = vCY;
    const pX = startX + (endX - startX) * pull;
    const pY = startY + (endY - startY) * pull;
    const baseScale = Math.max(0.04, 1 - pull * 0.97);
    const stretchX  = 1 + pull * 2;           // horizontal stretch toward vortex
    const rot       = pull * Math.PI * 5;      // spin faster as they approach

    ctx.save();
    ctx.translate(pX, pY);
    ctx.rotate(rot);
    ctx.scale(stretchX * baseScale, baseScale);
    // Simple figure (no renderer.drawFigure dependency to avoid null issues)
    this._drawSimpleFigure(ctx, 0, 0, '#4488aa', '#ff0000');
    ctx.restore();

    // "ENTERING SYSTEM" text
    if (ft > 0.15) {
      const ta = Math.min(1, (ft - 0.15) * 3);
      ctx.fillStyle = `rgba(180,0,255,${ta})`;
      ctx.font = 'bold 16px Orbitron, monospace'; ctx.textAlign = 'center';
      ctx.shadowColor = '#cc44ff'; ctx.shadowBlur = 16;
      ctx.fillText('ENTERING THE SYSTEM...', W / 2, H - 70);
      ctx.shadowBlur = 0;
    }
    if (ft > 0.55) {
      const ta = Math.min(1, (ft - 0.55) * 4);
      ctx.fillStyle = `rgba(0,255,136,${ta})`;
      ctx.font = '12px Share Tech Mono'; ctx.textAlign = 'center';
      ctx.fillText('RESISTANCE IS FUTILE', W / 2, H - 50);
    }
    ctx.textAlign = 'left';

    // Hard cut to black at the very end
    if (ft > 0.94) {
      ctx.fillStyle = `rgba(0,0,0,${(ft - 0.94) / 0.06})`;
      ctx.fillRect(0, 0, W, H);
      // Digital scanline noise
      if (ft > 0.96) {
        ctx.fillStyle = `rgba(0,255,136,${(Math.random() * 0.15)})`;
        for (let sy = 0; sy < H; sy += 4) {
          if (Math.random() < 0.4) ctx.fillRect(0, sy, W, 2);
        }
      }
    }

    this._caption(ctx, W, H, '🌀 HARDWARE ABSORPTION IN PROGRESS  |  DO NOT RESIST');
  }

  // ── Shared drawing helpers ─────────────────────────────────────────────────

  /** Desk surface + legs */
  _drawDesk(ctx, { deskTop, deskLeft, deskW, deskH, floorY }) {
    // Desk surface
    ctx.fillStyle = '#2e1a08';
    ctx.fillRect(deskLeft, deskTop, deskW, deskH);
    ctx.fillStyle = '#3d2410';
    ctx.fillRect(deskLeft, deskTop, deskW, 5);
    // Desk legs
    ctx.fillStyle = '#251406';
    ctx.fillRect(deskLeft + 12,        deskTop + deskH,     14, floorY - deskTop - deskH);
    ctx.fillRect(deskLeft + deskW - 26, deskTop + deskH,    14, floorY - deskTop - deskH);
  }

  /** Monitor bezel only (no screen fill) — used in frame 3 */
  _drawMonitorBezel(ctx, { monLeft, monTop, monW, monH, scrX, scrY, scrW, scrH, standX, deskTop }) {
    ctx.fillStyle = '#111';
    ctx.fillRect(monLeft, monTop, monW, monH);
    // Screen border
    ctx.fillStyle = '#0d0010';
    ctx.fillRect(scrX, scrY, scrW, scrH);
    // Monitor stand
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(standX - 8, deskTop - 4, 16, 4);
    ctx.fillRect(standX - 20, deskTop - 2, 40, 2);
  }

  /** Full monitor draw — screen content depends on mode */
  _drawMonitor(ctx, L, ft, mode) {
    const { monLeft, monTop, monW, monH, scrX, scrY, scrW, scrH, standX, deskTop } = L;

    // Monitor body
    ctx.fillStyle = '#111'; ctx.fillRect(monLeft, monTop, monW, monH);
    // Screen bg
    ctx.fillStyle = mode === 'working' ? '#060410' : '#0d0005';
    ctx.fillRect(scrX, scrY, scrW, scrH);
    // Monitor stand
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(standX - 8, deskTop - 4, 16, 4);
    ctx.fillRect(standX - 20, deskTop - 2, 40, 2);

    if (mode === 'cracking') {
      // Crack lines on the glass bezel
      ctx.strokeStyle = 'rgba(200,200,255,0.4)'; ctx.lineWidth = 1;
      const cx = scrX + scrW / 2, cy = scrY + scrH / 2;
      [[cx,cy,cx+55,cy-45],[cx,cy,cx-50,cy+40],[cx,cy,cx+48,cy+35],[cx,cy,cx-44,cy-50]].forEach(([x1,y1,x2,y2]) => {
        ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
      });
    }

    if (mode === 'shattered') {
      // Heavier crack web
      ctx.strokeStyle = 'rgba(200,200,255,0.55)'; ctx.lineWidth = 1.2;
      const cx = scrX + scrW / 2, cy = scrY + scrH / 2;
      const cr = [[cx,cy,cx+60,cy-50],[cx,cy,cx-54,cy+42],[cx,cy,cx+52,cy+40],[cx,cy,cx-46,cy-52],
                  [cx,cy,cx+20,cy-60],[cx,cy,cx-20,cy+58]];
      for (const [x1,y1,x2,y2] of cr) {
        ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
      }
    }
  }

  /** Character — seated at desk, arms forward to type */
  _drawCharSitting(ctx, cx, feetY, ft, angry) {
    const headY = feetY - 85;
    // Chair back
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(cx - 18, headY - 10, 36, 65);
    ctx.fillStyle = '#111';
    ctx.fillRect(cx - 18, feetY - 22, 36, 8); // seat
    ctx.fillStyle = '#0d0d20'; ctx.fillRect(cx - 8, feetY - 14, 6, 18); // left leg
    ctx.fillRect(cx + 2, feetY - 14, 6, 18);  // right leg

    // Spiky black hair
    this._drawSpikyHair(ctx, cx, headY, 18);
    // Head
    ctx.fillStyle = '#5588aa'; ctx.fillRect(cx - 12, headY, 24, 22);
    // Eyes
    ctx.fillStyle = angry && ft > 0.4 ? '#ff2200' : '#fff';
    ctx.fillRect(cx - 8, headY + 7, 5, 5); ctx.fillRect(cx + 3, headY + 7, 5, 5);
    // Body
    ctx.fillStyle = '#1e3a8a'; ctx.fillRect(cx - 10, headY + 22, 20, 26);
    // Arms extended RIGHTWARD toward keyboard
    const armBob = Math.sin(this._t * 12) * 3;
    ctx.fillStyle = '#5588aa';
    ctx.fillRect(cx + 10, headY + 26 + armBob, 30, 6);   // right arm → keyboard
    ctx.fillRect(cx - 24, headY + 26 - armBob, 14, 6);  // left arm visible
    // Legs (folded under chair)
    ctx.fillStyle = '#14285a';
    ctx.fillRect(cx - 11, feetY - 20, 9, 18);
    ctx.fillRect(cx + 2, feetY - 20, 9, 18);
  }

  /** Character — standing on floor plane, arms extended for whip or confrontation */
  _drawCharStanding(ctx, cx, feetY, ft, angry) {
    const headY = feetY - 90;
    // Spiky black hair
    this._drawSpikyHair(ctx, cx, headY, 20);
    // Head
    ctx.fillStyle = '#5588aa'; ctx.fillRect(cx - 13, headY, 26, 24);
    // Angry triangle eyes
    if (angry) {
      ctx.fillStyle = '#ff0000'; ctx.shadowColor = '#ff0000'; ctx.shadowBlur = 8;
      // Left ◣
      ctx.beginPath(); ctx.moveTo(cx - 11, headY + 7); ctx.lineTo(cx - 2, headY + 7); ctx.lineTo(cx - 11, headY + 17); ctx.closePath(); ctx.fill();
      // Right ◢
      ctx.beginPath(); ctx.moveTo(cx + 2, headY + 7); ctx.lineTo(cx + 11, headY + 7); ctx.lineTo(cx + 11, headY + 17); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#fff';
      ctx.fillRect(cx - 9, headY + 8, 5, 5); ctx.fillRect(cx + 4, headY + 8, 5, 5);
    }
    // Anger aura
    if (angry) {
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r1 = 24, r2 = 36 + Math.sin(this._t * 9 + i) * 5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, headY + 10 + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, headY + 10 + Math.sin(a) * r2);
        ctx.stroke();
      }
    }
    // Body
    ctx.fillStyle = '#1e3a8a'; ctx.fillRect(cx - 12, headY + 24, 24, 34);
    // Legs (standing — feet at feetY)
    ctx.fillStyle = '#14285a';
    ctx.fillRect(cx - 12, headY + 56, 10, feetY - (headY + 56));
    ctx.fillRect(cx + 2,  headY + 56, 10, feetY - (headY + 56));
    // Left arm (pulled back) / Right arm (extended forward for whip)
    ctx.fillStyle = '#5588aa';
    ctx.fillRect(cx - 26, headY + 26, 14, 7);  // left arm back
    ctx.fillRect(cx + 12, headY + 26, 26, 7);  // right arm extended right
  }

  /** Spiky black hair (triangles above head) */
  _drawSpikyHair(ctx, cx, headY, halfWidth) {
    ctx.fillStyle = '#0a0a0a';
    const spikes = [[-halfWidth + 2, 14], [-halfWidth / 2, 18], [0, 20], [halfWidth / 2, 18], [halfWidth - 2, 14]];
    for (const [sx, sh] of spikes) {
      ctx.beginPath();
      ctx.moveTo(cx + sx - 7, headY);
      ctx.lineTo(cx + sx, headY - sh);
      ctx.lineTo(cx + sx + 7, headY);
      ctx.closePath(); ctx.fill();
    }
  }

  /** Simple self-contained figure for the vortex pull (no renderer dependency) */
  _drawSimpleFigure(ctx, x, y, bodyCol, eyeCol) {
    // Head
    ctx.fillStyle = '#5588aa'; ctx.fillRect(x - 8, y - 30, 16, 15);
    // Eyes
    ctx.fillStyle = eyeCol; ctx.fillRect(x - 5, y - 27, 4, 4); ctx.fillRect(x + 1, y - 27, 4, 4);
    // Spiky hair (simplified)
    ctx.fillStyle = '#0a0a0a';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 7 - 5, y - 30); ctx.lineTo(x + i * 7, y - 42); ctx.lineTo(x + i * 7 + 5, y - 30); ctx.closePath(); ctx.fill();
    }
    // Body
    ctx.fillStyle = bodyCol; ctx.fillRect(x - 8, y - 15, 16, 20);
    // Legs
    ctx.fillStyle = '#14285a'; ctx.fillRect(x - 8, y + 5, 6, 14); ctx.fillRect(x + 2, y + 5, 6, 14);
  }

  /** Bottom caption bar */
  _caption(ctx, W, H, text) {
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, H - 52, W, 52);
    ctx.fillStyle = '#00ff88'; ctx.font = '13px Share Tech Mono';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H - 26);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}
