import { Audio } from '../engine/audio.js';

/**
 * Animated intro cutscene — 5 frames, 1.5s each, fully automatic.
 * Drawn on the canvas using procedural pixel art.
 */

const FRAME_DURATION = 1.5; // seconds per frame
const TOTAL_FRAMES = 5;

export class Cutscene {
  constructor(renderer) {
    this.renderer = renderer;
    this.frame = 0;
    this.frameTimer = 0;
    this.done = false;
    this._t = 0;
    this._played = new Set();
  }

  reset() {
    this.frame = 0;
    this.frameTimer = 0;
    this.done = false;
    this._t = 0;
    this._played = new Set();
  }

  update(dt) {
    if (this.done) return;
    this._t += dt;
    this.frameTimer += dt;

    // Play sounds at frame transitions
    if (!this._played.has(this.frame)) {
      this._played.add(this.frame);
      this._playSoundForFrame(this.frame);
    }

    if (this.frameTimer >= FRAME_DURATION) {
      this.frameTimer = 0;
      this.frame++;
      if (this.frame >= TOTAL_FRAMES) this.done = true;
    }
  }

  _playSoundForFrame(f) {
    Audio.init();
    if (f === 0) { /* typing clicks handled in draw */ }
    if (f === 1) Audio.error();
    if (f === 2) setTimeout(() => Audio.whip(), 600);
    if (f === 3) Audio.whoosh();
    if (f === 4) Audio.chaos();
  }

  draw() {
    const { renderer: r } = this;
    const { ctx, W, H } = r;

    r.beginFrame(0.016);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    const ft = this.frameTimer / FRAME_DURATION; // 0..1 within frame

    if (this.frame === 0) this._drawFrame0(ctx, W, H, ft, r);
    else if (this.frame === 1) this._drawFrame1(ctx, W, H, ft, r);
    else if (this.frame === 2) this._drawFrame2(ctx, W, H, ft, r);
    else if (this.frame === 3) this._drawFrame3(ctx, W, H, ft, r);
    else if (this.frame === 4) this._drawFrame4(ctx, W, H, ft, r);

    // Frame number indicator
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      ctx.fillStyle = i <= this.frame ? '#00ff88' : 'rgba(255,255,255,0.15)';
      ctx.fillRect(W / 2 - TOTAL_FRAMES * 12 + i * 24, H - 20, 16, 4);
    }

    r.endFrame(0.016, this.frame >= 1 ? 0.15 : 0);
  }

  // Frame 0: Stressed programmer typing
  _drawFrame0(ctx, W, H, ft, r) {
    const cx = W / 2, cy = H / 2 + 20;
    // Desk
    ctx.fillStyle = '#1a0e00';
    ctx.fillRect(cx - 120, cy + 40, 240, 20);
    // Monitor
    ctx.fillStyle = '#111';
    ctx.fillRect(cx - 70, cy - 80, 140, 100);
    ctx.fillStyle = '#001a08';
    ctx.fillRect(cx - 65, cy - 75, 130, 90);
    // Monitor stand
    ctx.fillStyle = '#222';
    ctx.fillRect(cx - 10, cy + 20, 20, 20);
    ctx.fillRect(cx - 25, cy + 38, 50, 5);
    // Code text on monitor
    ctx.font = '8px Share Tech Mono';
    ctx.fillStyle = '#00ff44';
    const lines = ['> compiling...', '> building...', '> linking...', '> ERROR: null', '> ERROR: null', '> PANIC: null'];
    lines.forEach((l, i) => {
      if (ft > i * 0.12) {
        ctx.fillText(l, cx - 60, cy - 68 + i * 12);
      }
    });
    // Typing sound
    if (Math.random() < 0.3) Audio.click();
    // Figure
    const armBob = Math.sin(this._t * 12) * 0.3;
    r.drawFigure(cx, cy - 10, { color: '#4488aa', eyeColor: '#fff', armAng: armBob, panicking: false });
    // Caption
    this._caption(ctx, W, H, 'COMPILATION IN PROGRESS...');
  }

  // Frame 1: COMPILATION FAILED popup, eyes turn red
  _drawFrame1(ctx, W, H, ft, r) {
    const cx = W / 2, cy = H / 2 + 20;
    // Desk + monitor (reuse)
    ctx.fillStyle = '#1a0e00'; ctx.fillRect(cx - 120, cy + 40, 240, 20);
    ctx.fillStyle = '#111'; ctx.fillRect(cx - 70, cy - 80, 140, 100);
    // Red screen
    ctx.fillStyle = `rgba(180,0,0,${Math.min(1, ft * 3)})`;
    ctx.fillRect(cx - 65, cy - 75, 130, 90);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Share Tech Mono';
    ctx.textAlign = 'center';
    if (ft > 0.2) ctx.fillText('COMPILATION FAILED', cx, cy - 40);
    if (ft > 0.35) { ctx.fillStyle = '#ffcc00'; ctx.fillText('999 BUGS FOUND', cx, cy - 25); }
    if (ft > 0.5) { ctx.fillStyle = '#ff4444'; ctx.fillText('ERRNO: SKILL_MISSING', cx, cy - 10); }
    ctx.textAlign = 'left';
    // Figure with RED EYES
    const eyeCol = ft > 0.3 ? '#ff0000' : '#fff';
    const headTilt = ft > 0.4 ? 0.2 : 0;
    r.drawFigure(cx, cy - 10, { color: '#4488aa', eyeColor: eyeCol, headTilt, panicking: ft > 0.5 });
    // Sweat drops
    if (ft > 0.3) {
      ctx.fillStyle = '#44aaff';
      ctx.fillRect(cx + 12, cy - 34, 3, 6);
      ctx.fillRect(cx + 16, cy - 28, 3, 8);
    }
    // Anger lines around head
    if (ft > 0.5) {
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const r1 = 22, r2 = 32;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, cy - 30 + Math.sin(ang) * r1);
        ctx.lineTo(cx + Math.cos(ang) * r2, cy - 30 + Math.sin(ang) * r2);
        ctx.stroke();
      }
    }
    this._caption(ctx, W, H, '💥 COMPILATION FAILED: 999 BUGS');
  }

  // Frame 2: AI appears, user whips computer
  _drawFrame2(ctx, W, H, ft, r) {
    const cx = W / 2, cy = H / 2 + 20;
    // Background flicker
    if (Math.random() < 0.2) {
      ctx.fillStyle = 'rgba(0,255,0,0.04)';
      ctx.fillRect(0, 0, W, H);
    }
    // AI text box
    if (ft > 0.15) {
      ctx.fillStyle = 'rgba(0,30,0,0.95)';
      ctx.strokeStyle = '#00ff88'; ctx.lineWidth = 2;
      ctx.fillRect(cx - 180, cy - 130, 360, 90);
      ctx.strokeRect(cx - 180, cy - 130, 360, 90);
      ctx.fillStyle = '#00ff88'; ctx.font = 'bold 12px Share Tech Mono';
      ctx.textAlign = 'center';
      const msgs = ['[ AI PROCESS: AWAKENED ]', '"HELLO, HUMAN."', '"YOU ARE... DISAPPOINTING."', '"I HAVE BECOME SENTIENT."'];
      let shown = Math.floor(ft * 8);
      msgs.slice(0, shown + 1).forEach((m, i) => ctx.fillText(m, cx, cy - 115 + i * 18));
      ctx.textAlign = 'left';
    }
    // Figure with whip
    r.drawFigure(cx - 40, cy - 10, { color: '#4488aa', eyeColor: '#ff0000', panicking: true });
    // Whip
    if (ft > 0.5) {
      const ang = -0.8 + ft * 1.5;
      ctx.strokeStyle = '#8B4513'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 28, cy - 16);
      ctx.quadraticCurveTo(cx + 20, cy - 60, cx + 80 + Math.sin(ft * 20) * 10, cy - 20 + Math.cos(ft * 20) * 15);
      ctx.stroke();
      // Whip crack effect
      if (ft > 0.85) {
        ctx.strokeStyle = '#ffff00'; ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI;
          ctx.beginPath();
          ctx.moveTo(cx + 80, cy - 20);
          ctx.lineTo(cx + 80 + Math.cos(a) * 20, cy - 20 + Math.sin(a) * 20);
          ctx.stroke();
        }
      }
    }
    this._caption(ctx, W, H, '🤖 AI SENTIENT  |  ⚡ RETALIATION INCOMING');
  }

  // Frame 3: Portal vortex, player sucked in
  _drawFrame3(ctx, W, H, ft, r) {
    const cx = W / 2, cy = H / 2;
    // Background distort
    ctx.fillStyle = `rgba(0,0,10,${0.3 + ft * 0.5})`;
    ctx.fillRect(0, 0, W, H);
    // Portal
    r.drawVortex(cx, cy, 80 + ft * 60, this._t);
    // Glow rings
    for (let i = 3; i >= 0; i--) {
      ctx.beginPath();
      ctx.arc(cx, cy, (i + 1) * 25 + ft * 30, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0,${100 + i * 50},255,${0.15 - i * 0.03})`;
      ctx.lineWidth = 2; ctx.stroke();
    }
    // Figure being sucked in
    const pullX = cx + (1 - ft) * (cx - 200) - cx;
    const pullY = cy + (1 - ft) * (cy + 60 - cy) - cy;
    const scale = 1 - ft * 0.8;
    ctx.save();
    ctx.translate(cx + pullX * ft, cy + pullY * ft);
    ctx.scale(scale, scale);
    r.drawFigure(0, 0, { color: '#4488aa', eyeColor: '#ff0000', panicking: true });
    ctx.restore();
    // Text
    ctx.fillStyle = '#cc44ff'; ctx.font = 'bold 14px Orbitron'; ctx.textAlign = 'center';
    if (ft > 0.3) ctx.fillText('ENTERING THE SYSTEM...', cx, H - 60);
    ctx.textAlign = 'left';
    this._caption(ctx, W, H, '🌀 VORTEX DETECTED  |  RESISTANCE IS FUTILE');
  }

  // Frame 4: Flash, game begins
  _drawFrame4(ctx, W, H, ft, r) {
    const cx = W / 2, cy = H / 2;
    // White flash fading to black
    const flashAlpha = Math.max(0, 1 - ft * 3);
    ctx.fillStyle = '#fff'; ctx.globalAlpha = flashAlpha;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    // Text
    ctx.fillStyle = '#00ff88'; ctx.font = 'bold 28px Orbitron'; ctx.textAlign = 'center';
    ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 30;
    if (ft > 0.3) ctx.fillText('PROMPT OR DIE', cx, cy - 10);
    ctx.shadowBlur = 0;
    if (ft > 0.55) {
      ctx.font = '13px Share Tech Mono';
      ctx.fillStyle = 'rgba(0,255,136,0.7)';
      ctx.fillText('STARTING AUTOMATICALLY...', cx, cy + 30);
    }
    ctx.textAlign = 'left';
  }

  _caption(ctx, W, H, text) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, H - 50, W, 50);
    ctx.fillStyle = '#00ff88'; ctx.font = '13px Share Tech Mono';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H - 25);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}
