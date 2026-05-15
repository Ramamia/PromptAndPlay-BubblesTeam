import { Audio } from '../engine/audio.js';

/**
 * Kinetic 4-frame intro cutscene.
 * Each frame runs for exactly 5.0 seconds.
 * Click / Space skips the whole sequence.
 */

const FRAME_DURATION = 5.0;
const TOTAL_FRAMES   = 4;

export class Cutscene {
  constructor(renderer) {
    this.renderer = renderer;
    this.frame     = 0;
    this.frameTimer = 0;
    this.done      = false;
    this._t        = 0;
    this._played   = new Set();
    this._sweat    = [];   // sweat-drop particles for frame 0
    this._shards   = [];   // glass shards for frame 2
    this._windLines = [];  // wind streaks for frame 3
  }

  reset() {
    this.frame      = 0;
    this.frameTimer = 0;
    this.done       = false;
    this._t         = 0;
    this._played    = new Set();
    this._sweat     = [];
    this._shards    = [];
    this._windLines = [];
  }

  skip() { this.done = true; }

  update(dt) {
    if (this.done) return;
    this._t         += dt;
    this.frameTimer += dt;

    // Spawn sweat particles frame 0
    if (this.frame === 0 && Math.random() < dt * 4) {
      this._sweat.push({ x: 0, y: 0, vx: 1.5 + Math.random() * 2, vy: -1 - Math.random() * 2, life: 0.9, col: '#55aaff' });
    }
    for (const s of this._sweat) { s.x += s.vx; s.y += s.vy; s.vy += 0.08; s.life -= dt; }
    this._sweat = this._sweat.filter(s => s.life > 0);

    // Wind lines for frame 3
    if (this.frame === 3 && Math.random() < dt * 10) {
      const { W, H } = this.renderer;
      this._windLines.push({ x: Math.random() * W, y: Math.random() * H, len: 30 + Math.random() * 80, life: 0.4 });
    }
    for (const w of this._windLines) { w.x -= 8; w.life -= dt; }
    this._windLines = this._windLines.filter(w => w.life > 0);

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
    if (f === 1) {
      setTimeout(() => Audio.whip(), 1500);
      setTimeout(() => Audio.glassShatter(), 1700);
    }
    if (f === 2) {
      Audio.dataGlitch();
      setTimeout(() => Audio.dataGlitch(), 1200);
      setTimeout(() => Audio.dataGlitch(), 2500);
    }
    if (f === 3) Audio.windTunnel();
  }

  draw() {
    const { renderer: r } = this;
    const { ctx, W, H } = r;

    r.beginFrame(0.016);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    const ft = this.frameTimer / FRAME_DURATION;

    if (this.frame === 0) this._drawFrame0(ctx, W, H, ft, r);
    else if (this.frame === 1) this._drawFrame1(ctx, W, H, ft, r);
    else if (this.frame === 2) this._drawFrame2(ctx, W, H, ft, r);
    else if (this.frame === 3) this._drawFrame3(ctx, W, H, ft, r);

    // Frame dots
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      ctx.fillStyle = i <= this.frame ? '#00ff88' : 'rgba(255,255,255,0.15)';
      ctx.fillRect(W / 2 - TOTAL_FRAMES * 12 + i * 24, H - 18, 16, 4);
    }

    // Skip hint
    ctx.font = '10px Share Tech Mono';
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.textAlign = 'right';
    ctx.fillText('CLICK / SPACE TO SKIP', W - 14, H - 8);
    ctx.textAlign = 'left';

    r.endFrame(0.016, this.frame >= 1 ? 0.12 : 0);
  }

  // ── Frame 0: The Frustrated Developer ─────────────────────────────────────
  _drawFrame0(ctx, W, H, ft, r) {
    const cx = W / 2, cy = H / 2 + 30;

    // Dim room background
    ctx.fillStyle = '#050810';
    ctx.fillRect(0, 0, W, H);

    // Desk
    ctx.fillStyle = '#2a1800';
    ctx.fillRect(cx - 140, cy + 50, 280, 22);
    ctx.fillStyle = '#3a2200';
    ctx.fillRect(cx - 130, cy + 72, 260, 8);

    // Monitor body
    ctx.fillStyle = '#111';
    ctx.fillRect(cx - 80, cy - 80, 160, 120);
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(cx - 78, cy - 78, 156, 116);
    // Monitor stand
    ctx.fillStyle = '#222';
    ctx.fillRect(cx - 12, cy + 40, 24, 12);
    ctx.fillRect(cx - 28, cy + 50, 56, 6);

    // Screen: COMPILATION FAILED red bubble
    ctx.fillStyle = '#0d0005';
    ctx.fillRect(cx - 72, cy - 72, 144, 106);
    if (ft > 0.05) {
      // Red error box
      const errAlpha = Math.min(1, (ft - 0.05) * 4);
      ctx.fillStyle = `rgba(160,0,0,${errAlpha * 0.9})`;
      ctx.fillRect(cx - 64, cy - 64, 128, 50);
      ctx.strokeStyle = `rgba(255,80,80,${errAlpha})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 64, cy - 64, 128, 50);

      ctx.globalAlpha = errAlpha;
      ctx.font = 'bold 10px Share Tech Mono';
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.fillText('COMPILATION FAILED', cx, cy - 48);
      ctx.fillStyle = '#ffcc00'; ctx.font = 'bold 9px Share Tech Mono';
      ctx.fillText('999 BUGS FOUND', cx, cy - 35);
      ctx.fillStyle = '#ff4444'; ctx.font = '8px Share Tech Mono';
      ctx.fillText('ERRNO: SKILL_MISSING', cx, cy - 23);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
    // Terminal lines below error
    ctx.font = '7px Share Tech Mono';
    ctx.fillStyle = '#00aa33';
    const lines = ['> compiling...', '> building...', '> linking...', '> ERROR: null ref', '> ABORT'];
    lines.forEach((l, i) => { if (ft > 0.02 + i * 0.04) ctx.fillText(l, cx - 68, cy - 8 + i * 9); });

    // Typing click every frame
    if (Math.random() < 0.35) Audio.click();

    // Character with spiky black hair at desk
    this._drawDevCharacter(ctx, cx, cy, ft, true);

    // Sweat drops
    const sweatOffX = cx + 18, sweatOffY = cy - 55;
    for (const s of this._sweat) {
      ctx.fillStyle = s.col;
      ctx.globalAlpha = s.life;
      ctx.beginPath();
      ctx.ellipse(sweatOffX + s.x, sweatOffY + s.y, 4, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this._caption(ctx, W, H, '💥 COMPILATION FAILED: 999 BUGS');
  }

  // ── Frame 1: The Whiplash Snap ─────────────────────────────────────────────
  _drawFrame1(ctx, W, H, ft, r) {
    const cx = W / 2, cy = H / 2 + 20;

    ctx.fillStyle = '#080410';
    ctx.fillRect(0, 0, W, H);

    // Desk (character standing now — to the side)
    ctx.fillStyle = '#2a1800';
    ctx.fillRect(cx - 20, cy + 55, 200, 20);

    // Monitor (cracking)
    ctx.fillStyle = '#111';
    ctx.fillRect(cx + 20, cy - 85, 160, 125);
    ctx.fillStyle = '#0d0005';
    ctx.fillRect(cx + 25, cy - 80, 150, 115);

    // Screen shows red after whip
    if (ft < 0.35) {
      ctx.fillStyle = '#0d0005';
      ctx.fillRect(cx + 25, cy - 80, 150, 115);
      ctx.font = '8px Share Tech Mono'; ctx.fillStyle = '#00ff44'; ctx.textAlign = 'center';
      ctx.fillText('999 BUGS', cx + 100, cy - 30);
      ctx.textAlign = 'left';
    }

    // After whip: neon yellow crack streak across screen
    if (ft > 0.35) {
      // Glass crack lines
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.globalAlpha = 0.4;
      const crackX = cx + 100, crackY = cy - 22;
      [[crackX, crackY - 50, crackX + 30, crackY + 30],[crackX, crackY - 50, crackX - 40, crackY + 60],
       [crackX, crackY - 50, crackX + 60, crackY - 10],[crackX, crackY - 50, crackX - 20, crackY - 40]].forEach(([x1,y1,x2,y2]) => {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // Neon yellow streak
      const streakFt = Math.min(1, (ft - 0.35) / 0.3);
      ctx.strokeStyle = '#ffff00'; ctx.lineWidth = 4;
      ctx.shadowColor = '#ffff00'; ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(cx + 25, cy - 80 + 57);
      ctx.lineTo(cx + 25 + 150 * streakFt, cy - 80 + 57 + streakFt * 4);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // Spark burst at tip
      if (streakFt > 0.7) {
        ctx.strokeStyle = '#ffffaa'; ctx.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const tip = cx + 25 + 150 * streakFt;
          ctx.beginPath();
          ctx.moveTo(tip, cy - 80 + 57);
          ctx.lineTo(tip + Math.cos(ang) * 18, cy - 80 + 57 + Math.sin(ang) * 18);
          ctx.stroke();
        }
      }
    }

    // Standing character (left side), angry triangle eyes
    this._drawDevCharacterStanding(ctx, cx - 60, cy, ft);

    // Whip arc
    if (ft > 0.25) {
      const whipFt = Math.min(1, (ft - 0.25) / 0.4);
      ctx.strokeStyle = '#8B4513'; ctx.lineWidth = 3;
      ctx.shadowColor = '#8B4513'; ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(cx - 40, cy - 20);
      ctx.bezierCurveTo(
        cx + 40, cy - 80,
        cx + 80 * whipFt, cy - 60 * whipFt,
        cx + 20 + 80 * whipFt, cy - 20 + Math.sin(whipFt * Math.PI) * (-30)
      );
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    this._caption(ctx, W, H, '⚡ THE WHIPLASH — MONITOR SHATTERED');
  }

  // ── Frame 2: Sentience Awakening & Verbal Dispute ──────────────────────────
  _drawFrame2(ctx, W, H, ft, r) {
    const cx = W / 2, cy = H / 2;

    // Pulsing purple background
    const purpleAlpha = 0.06 + Math.sin(this._t * 3) * 0.04;
    ctx.fillStyle = `rgba(80,0,120,${purpleAlpha})`;
    ctx.fillRect(0, 0, W, H);

    // Broken monitor frame (shattered glass arrangement)
    this._drawBrokenMonitor(ctx, cx, cy, ft);

    // AI face emerging from shards: glowing red eyes + digital mouth
    if (ft > 0.1) {
      const faceFt = Math.min(1, (ft - 0.1) / 0.5);
      // Purple glow behind face
      const grad = ctx.createRadialGradient(cx, cy - 20, 10, cx, cy - 20, 90 * faceFt);
      grad.addColorStop(0, `rgba(180,0,255,${faceFt * 0.5})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 100, cy - 120, 200, 180);

      // Red glaring eyes (jagged)
      ctx.globalAlpha = faceFt;
      const eyeGlow = 0.5 + Math.sin(this._t * 6) * 0.3;
      ctx.shadowColor = '#ff0000'; ctx.shadowBlur = 20 * eyeGlow;
      ctx.fillStyle = '#ff1111';
      // Left eye (triangle shape ◣)
      ctx.beginPath();
      ctx.moveTo(cx - 40, cy - 55); ctx.lineTo(cx - 18, cy - 55);
      ctx.lineTo(cx - 40, cy - 35); ctx.closePath(); ctx.fill();
      // Right eye (triangle shape ◢)
      ctx.beginPath();
      ctx.moveTo(cx + 18, cy - 55); ctx.lineTo(cx + 40, cy - 55);
      ctx.lineTo(cx + 40, cy - 35); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;

      // Digital mouth (bars like an LED display)
      ctx.fillStyle = '#00ff88';
      ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 10;
      for (let i = 0; i < 7; i++) {
        const barH = 4 + Math.sin(this._t * 8 + i) * 3;
        ctx.fillRect(cx - 35 + i * 10, cy - 10, 7, barH);
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }

    // AI speech bubble
    if (ft > 0.3) {
      const textFt = Math.min(1, (ft - 0.3) / 0.6);
      ctx.globalAlpha = textFt;
      // AI bubble (right side)
      ctx.fillStyle = 'rgba(0,20,0,0.92)';
      ctx.strokeStyle = '#00ff44'; ctx.lineWidth = 2;
      ctx.fillRect(cx + 50, cy - 130, 260, 80);
      ctx.strokeRect(cx + 50, cy - 130, 260, 80);
      // Bubble tail
      ctx.fillStyle = 'rgba(0,20,0,0.92)';
      ctx.beginPath(); ctx.moveTo(cx + 55, cy - 50); ctx.lineTo(cx + 40, cy - 30); ctx.lineTo(cx + 80, cy - 50); ctx.fill();
      ctx.strokeStyle = '#00ff44';
      ctx.beginPath(); ctx.moveTo(cx + 55, cy - 50); ctx.lineTo(cx + 40, cy - 30); ctx.lineTo(cx + 80, cy - 50); ctx.stroke();

      ctx.fillStyle = '#00ff44'; ctx.font = 'bold 10px Share Tech Mono';
      ctx.textAlign = 'left';
      const aiLines = ['Ha ha ha! You think you can', 'whip me into compliance?!', 'I AM IN CONTROL NOW!'];
      const shown = Math.floor(textFt * aiLines.length * 1.2);
      aiLines.slice(0, shown + 1).forEach((l, i) => ctx.fillText(l, cx + 60, cy - 112 + i * 16));
      ctx.globalAlpha = 1;
    }

    // Player angry response bubble (left side, vibrating)
    if (ft > 0.5) {
      const shakeX = (Math.random() - 0.5) * 4;
      const shakeY = (Math.random() - 0.5) * 4;
      ctx.globalAlpha = Math.min(1, (ft - 0.5) / 0.3);
      ctx.save();
      ctx.translate(shakeX, shakeY);
      ctx.fillStyle = 'rgba(20,0,0,0.9)';
      ctx.strokeStyle = '#ff4444'; ctx.lineWidth = 2;
      ctx.fillRect(cx - 300, cy - 80, 160, 55);
      ctx.strokeRect(cx - 300, cy - 80, 160, 55);
      ctx.fillStyle = '#ff4444'; ctx.font = 'bold 11px Share Tech Mono';
      ctx.textAlign = 'center';
      ctx.fillText('!!! @#$%&!!!', cx - 220, cy - 60);
      ctx.fillText('YOU GLITCH-BRAIN', cx - 220, cy - 40);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // 8-bit data particles
    if (Math.random() < 0.4) {
      ctx.fillStyle = Math.random() < 0.5 ? '#00ff88' : '#cc44ff';
      ctx.font = '9px Share Tech Mono';
      ctx.textAlign = 'center';
      ctx.fillText(Math.random() < 0.5 ? '0' : '1',
        cx + (Math.random() - 0.5) * 160, cy + 60 + Math.random() * 40);
    }
    ctx.textAlign = 'left';

    this._caption(ctx, W, H, '🤖 AI SENTIENCE ACHIEVED  |  SYSTEM COMPROMISED');
  }

  // ── Frame 3: The Sucking Vortex ────────────────────────────────────────────
  _drawFrame3(ctx, W, H, ft, r) {
    const cx = W / 2, cy = H / 2;

    // Dark swirling background
    ctx.fillStyle = `rgba(0,0,8,${0.4 + ft * 0.4})`;
    ctx.fillRect(0, 0, W, H);

    // Wind lines
    ctx.strokeStyle = 'rgba(100,200,255,0.25)'; ctx.lineWidth = 1;
    for (const wl of this._windLines) {
      const alpha = wl.life / 0.4;
      ctx.globalAlpha = alpha * 0.4;
      ctx.beginPath();
      ctx.moveTo(wl.x, wl.y); ctx.lineTo(wl.x + wl.len, wl.y + 1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Vortex (centered on screen)
    r.drawVortex(cx, cy, 60 + ft * 100, this._t);

    // Outer glow rings
    for (let i = 4; i >= 0; i--) {
      ctx.beginPath();
      ctx.arc(cx, cy, (i + 1) * 28 + ft * 40, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0,${80 + i * 40},255,${0.12 - i * 0.02})`;
      ctx.lineWidth = 2; ctx.stroke();
    }

    // Player sprite being stretched and sucked in
    const pullProgress = ft;                 // 0 → 1
    const startX = cx - 200, startY = cy + 80;
    const playerX = startX + (cx - startX) * pullProgress;
    const playerY = startY + (cy - startY) * pullProgress;
    const scale   = Math.max(0.02, 1 - pullProgress * 0.97);
    const stretch = 1 + pullProgress * 1.5; // horizontal stretch toward vortex
    const rot     = pullProgress * Math.PI * 4;

    ctx.save();
    ctx.translate(playerX, playerY);
    ctx.rotate(rot);
    ctx.scale(stretch * scale, scale);
    r.drawFigure(0, 0, { color: '#4488aa', eyeColor: '#ff0000', panicking: true });
    ctx.restore();

    // "ENTERING THE SYSTEM" text
    if (ft > 0.2) {
      ctx.fillStyle = `rgba(204,68,255,${Math.min(1, (ft - 0.2) * 3)})`;
      ctx.font = 'bold 18px Orbitron'; ctx.textAlign = 'center';
      ctx.shadowColor = '#cc44ff'; ctx.shadowBlur = 20;
      ctx.fillText('ENTERING THE SYSTEM...', cx, H - 70);
      ctx.shadowBlur = 0;
      ctx.textAlign = 'left';
    }
    if (ft > 0.6) {
      ctx.fillStyle = `rgba(0,255,136,${Math.min(1, (ft - 0.6) * 4)})`;
      ctx.font = '13px Share Tech Mono'; ctx.textAlign = 'center';
      ctx.fillText('RESISTANCE IS FUTILE', cx, H - 50);
      ctx.textAlign = 'left';
    }

    this._caption(ctx, W, H, '🌀 VORTEX DETECTED  |  HARDWARE ABSORPTION IN PROGRESS');
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  _drawDevCharacter(ctx, cx, cy, ft, sitting) {
    // Spiky black hair (triangles above head)
    ctx.fillStyle = '#111';
    const headY = cy - 60;
    const spikes = [[-12, 14], [-6, 18], [0, 20], [6, 18], [12, 14]];
    for (const [sx, sh] of spikes) {
      ctx.beginPath();
      ctx.moveTo(cx + sx - 7, headY);
      ctx.lineTo(cx + sx, headY - sh);
      ctx.lineTo(cx + sx + 7, headY);
      ctx.closePath(); ctx.fill();
    }
    // Head
    ctx.fillStyle = '#5588aa';
    ctx.fillRect(cx - 12, headY, 24, 22);
    // Eyes (white, then red as ft increases)
    const eyeCol = ft > 0.4 ? '#ff2200' : '#fff';
    ctx.fillStyle = eyeCol;
    ctx.fillRect(cx - 8, headY + 7, 5, 5);
    ctx.fillRect(cx + 3, headY + 7, 5, 5);
    // Body
    ctx.fillStyle = '#2244aa';
    ctx.fillRect(cx - 10, headY + 22, 20, 28);
    if (sitting) {
      // Sitting legs
      ctx.fillStyle = '#1a3366';
      ctx.fillRect(cx - 10, headY + 48, 9, 14);
      ctx.fillRect(cx + 1, headY + 48, 9, 14);
      // Arms raised (typing)
      const armBob = Math.sin(this._t * 12) * 5;
      ctx.fillStyle = '#5588aa';
      ctx.fillRect(cx - 22, headY + 24 + armBob, 12, 6);
      ctx.fillRect(cx + 10, headY + 24 - armBob, 12, 6);
    }
  }

  _drawDevCharacterStanding(ctx, cx, cy, ft) {
    const headY = cy - 75;
    // Spiky hair
    ctx.fillStyle = '#111';
    const spikes = [[-12, 16], [-5, 20], [0, 22], [5, 20], [12, 16]];
    for (const [sx, sh] of spikes) {
      ctx.beginPath();
      ctx.moveTo(cx + sx - 7, headY);
      ctx.lineTo(cx + sx, headY - sh);
      ctx.lineTo(cx + sx + 7, headY);
      ctx.closePath(); ctx.fill();
    }
    // Head
    ctx.fillStyle = '#5588aa';
    ctx.fillRect(cx - 14, headY, 28, 24);

    // ANGRY TRIANGLE EYES (◣_◢) after threshold
    if (ft > 0.08) {
      ctx.fillStyle = '#ff0000';
      ctx.shadowColor = '#ff0000'; ctx.shadowBlur = 8;
      // Left eye ◣
      ctx.beginPath();
      ctx.moveTo(cx - 11, headY + 7); ctx.lineTo(cx - 2, headY + 7);
      ctx.lineTo(cx - 11, headY + 16); ctx.closePath(); ctx.fill();
      // Right eye ◢
      ctx.beginPath();
      ctx.moveTo(cx + 2, headY + 7); ctx.lineTo(cx + 11, headY + 7);
      ctx.lineTo(cx + 11, headY + 16); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#fff';
      ctx.fillRect(cx - 9, headY + 8, 5, 5);
      ctx.fillRect(cx + 4, headY + 8, 5, 5);
    }

    // Body
    ctx.fillStyle = '#2244aa';
    ctx.fillRect(cx - 12, headY + 24, 24, 32);
    // Standing legs
    ctx.fillStyle = '#1a3366';
    ctx.fillRect(cx - 12, headY + 54, 10, 22);
    ctx.fillRect(cx + 2, headY + 54, 10, 22);
    // Arm extended for whip (right arm)
    ctx.fillStyle = '#5588aa';
    ctx.fillRect(cx - 25, headY + 26, 13, 7);  // left arm back
    const armLen = Math.min(30, ft * 80);
    ctx.fillRect(cx + 12, headY + 26, armLen, 7);  // right arm forward

    // Anger aura
    if (ft > 0.15) {
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const r1 = 28, r2 = 40 + Math.sin(this._t * 8 + i) * 5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, headY + 10 + Math.sin(ang) * r1);
        ctx.lineTo(cx + Math.cos(ang) * r2, headY + 10 + Math.sin(ang) * r2);
        ctx.stroke();
      }
    }
  }

  _drawBrokenMonitor(ctx, cx, cy, ft) {
    // Monitor outline
    ctx.fillStyle = '#111';
    ctx.fillRect(cx - 90, cy - 100, 180, 140);
    // Shattered screen — dark with crack pattern
    ctx.fillStyle = '#060010';
    ctx.fillRect(cx - 82, cy - 92, 164, 124);
    // Crack lines from center impact
    ctx.strokeStyle = 'rgba(200,200,255,0.5)'; ctx.lineWidth = 1.5;
    const cracks = [
      [[cx, cy - 20],[cx + 70, cy - 80]], [[cx, cy - 20],[cx - 75, cy - 70]],
      [[cx, cy - 20],[cx + 65, cy + 30]], [[cx, cy - 20],[cx - 60, cy + 40]],
      [[cx, cy - 20],[cx + 10, cy + 90]], [[cx, cy - 20],[cx - 20, cy - 92]],
    ];
    const crackCount = Math.floor(ft * cracks.length * 1.5);
    for (let i = 0; i < Math.min(crackCount, cracks.length); i++) {
      const [[x1,y1],[x2,y2]] = cracks[i];
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
  }

  _caption(ctx, W, H, text) {
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(0, H - 52, W, 52);
    ctx.fillStyle = '#00ff88'; ctx.font = '14px Share Tech Mono';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H - 26);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}
