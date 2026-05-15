export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this._scan = 0;
    this._shakeAmt = 0;
    this._shakeDecay = 8;
    this._zoom = 1;
    this._targetZoom = 1;
    this._rotation = 0;
    this.palette = { bg: '#000004', accent: '#00ff88', secondary: '#00ccff' };
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const w = Math.floor(r.width), h = Math.floor(r.height);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w; this.canvas.height = h; return true;
    }
    return false;
  }

  get W() { return this.canvas.width; }
  get H() { return this.canvas.height; }

  shake(amount = 8) { this._shakeAmt = Math.max(this._shakeAmt, amount); }
  setZoom(z) { this._targetZoom = z; }
  setRotation(deg) { this._rotation = deg; }

  beginFrame(dt) {
    this._shakeAmt = Math.max(0, this._shakeAmt - this._shakeDecay * dt);
    this._zoom += (this._targetZoom - this._zoom) * Math.min(1, dt * 6);
    const { ctx } = this;
    ctx.save();
    const sx = (Math.random() - 0.5) * this._shakeAmt * 2;
    const sy = (Math.random() - 0.5) * this._shakeAmt * 2;
    ctx.translate(this.W / 2 + sx, this.H / 2 + sy);
    ctx.rotate(this._rotation * Math.PI / 180);
    ctx.scale(this._zoom, this._zoom);
    ctx.translate(-this.W / 2, -this.H / 2);
    ctx.fillStyle = this.palette.bg;
    ctx.fillRect(0, 0, this.W, this.H);
  }

  endFrame(dt, glitch = 0, scanlines = true) {
    const { ctx } = this;
    ctx.restore();
    if (scanlines) {
      this._scan = (this._scan + dt * 30) % 4;
      ctx.fillStyle = 'rgba(0,0,0,0.07)';
      for (let y = this._scan; y < this.H; y += 4) ctx.fillRect(0, y, this.W, 1);
    }
    if (glitch > 0) {
      const bars = Math.floor(glitch * 8);
      for (let i = 0; i < bars; i++) {
        const y = Math.random() * this.H;
        const h = Math.random() * 5 + 1;
        ctx.fillStyle = `rgba(${Math.random()*255|0},0,${Math.random()*255|0},${Math.random() * 0.35 * glitch})`;
        ctx.fillRect(0, y, this.W, h);
      }
      if (glitch > 0.5 && Math.random() < glitch * 0.3) {
        const y = Math.random() * this.H;
        const h = Math.random() * 20 + 4;
        const src = ctx.getImageData(0, y, this.W, h);
        ctx.putImageData(src, Math.random() * 16 - 8, y);
      }
    }
  }

  drawGrid(alpha = 0.12, spacing = 40) {
    const { ctx } = this;
    ctx.strokeStyle = `rgba(0,255,136,${alpha})`;
    ctx.lineWidth = 0.5;
    for (let x = 0; x < this.W; x += spacing) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.H); ctx.stroke();
    }
    for (let y = 0; y < this.H; y += spacing) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.W, y); ctx.stroke();
    }
  }

  drawCenterText(text, { color = '#00ff88', size = 36, sub = '', subColor = 'rgba(200,255,212,0.65)' } = {}) {
    const { ctx } = this;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = color; ctx.shadowBlur = 22;
    ctx.fillStyle = color;
    ctx.font = `900 ${size}px 'Orbitron', monospace`;
    ctx.fillText(text, this.W / 2, this.H / 2 - (sub ? 20 : 0));
    if (sub) {
      ctx.shadowBlur = 8;
      ctx.font = `400 18px 'Share Tech Mono', monospace`;
      ctx.fillStyle = subColor;
      ctx.fillText(sub, this.W / 2, this.H / 2 + 26);
    }
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  drawTimerArc(remaining, total) {
    const { ctx } = this;
    const frac = Math.max(0, remaining / total);
    const cx = this.W / 2, cy = 28, r = 14;
    const color = frac > 0.4 ? '#00ff88' : frac > 0.2 ? '#ffcc00' : '#ff2244';
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.shadowColor = color; ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.font = `bold 10px 'Share Tech Mono', monospace`;
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(Math.ceil(remaining), cx, cy);
    ctx.restore();
  }

  /**
   * Draw a pixel-art character at (x,y) center.
   * Options: color, eyeColor, headTilt, armAng, panicking, hairColor, seated, scale
   */
  drawFigure(x, y, {
    color = '#4488aa',
    eyeColor = '#fff',
    headTilt = 0,
    armAng = 0,
    panicking = false,
    hairColor = '#111111',
    seated = false,
    scale = 1,
    mouthOpen = false,
    angry = false
  } = {}) {
    const { ctx } = this;
    const s = panicking ? Math.sin(Date.now() * 0.03) * 2 : 0;
    ctx.save();
    ctx.translate(x + s, y);
    ctx.scale(scale, scale);

    // ── Legs ──
    if (seated) {
      // Seated: legs forward
      ctx.fillStyle = color;
      ctx.fillRect(-9, 12, 7, 8);   // left thigh
      ctx.fillRect(2, 12, 7, 8);    // right thigh
      ctx.fillRect(-15, 16, 8, 5);  // left shin horizontal
      ctx.fillRect(8, 16, 8, 5);    // right shin horizontal
    } else {
      ctx.fillStyle = color;
      ctx.fillRect(-8, 10, 6, 14);
      ctx.fillRect(2, 10, 6, 14);
      // Shoes
      ctx.fillStyle = '#333';
      ctx.fillRect(-10, 22, 8, 4);
      ctx.fillRect(2, 22, 8, 4);
    }

    // ── Body ──
    ctx.fillStyle = color;
    ctx.fillRect(-10, -10, 20, 22);
    // Shirt detail
    ctx.fillStyle = angry ? '#ff4422' : 'rgba(255,255,255,0.15)';
    ctx.fillRect(-6, -4, 12, 10);

    // ── Arms ──
    ctx.fillStyle = color;
    ctx.save();
    ctx.translate(-10, -4);
    ctx.rotate(-armAng);
    ctx.fillRect(-14, -3, 14, 6);
    // Hand
    ctx.fillStyle = '#ffddcc';
    ctx.fillRect(-17, -3, 5, 6);
    ctx.restore();

    ctx.save();
    ctx.translate(10, -4);
    ctx.rotate(armAng);
    ctx.fillStyle = color;
    ctx.fillRect(0, -3, 14, 6);
    ctx.fillStyle = '#ffddcc';
    ctx.fillRect(13, -3, 5, 6);
    ctx.restore();

    // ── Neck ──
    ctx.fillStyle = '#ffddcc';
    ctx.fillRect(-4, -14, 8, 6);

    // ── Head ──
    ctx.save();
    ctx.rotate(headTilt);
    // Head base (skin)
    ctx.fillStyle = '#ffddcc';
    ctx.fillRect(-9, -32, 18, 20);

    // ── Hair ──
    ctx.fillStyle = hairColor;
    // Main hair block on top
    ctx.fillRect(-10, -35, 20, 8);
    // Side hair left
    ctx.fillRect(-11, -32, 4, 10);
    // Side hair right
    ctx.fillRect(8, -32, 4, 10);
    // Spiky top
    ctx.fillRect(-6, -38, 5, 6);
    ctx.fillRect(2, -38, 5, 6);
    ctx.fillRect(-1, -40, 4, 5);

    // ── Eyes ──
    ctx.fillStyle = eyeColor;
    ctx.fillRect(-7, -28, 5, 5);
    ctx.fillRect(3, -28, 5, 5);
    // Eye shine
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(-6, -28, 2, 2);
    ctx.fillRect(4, -28, 2, 2);
    // Eyebrows
    ctx.fillStyle = hairColor;
    if (angry || panicking) {
      // Angry eyebrows slanted
      ctx.fillRect(-8, -31, 6, 2);
      ctx.fillRect(3, -31, 6, 2);
      // Angry slant lines
      ctx.fillRect(-8, -32, 2, 2);
      ctx.fillRect(7, -32, 2, 2);
    } else {
      ctx.fillRect(-7, -31, 5, 2);
      ctx.fillRect(3, -31, 5, 2);
    }

    // ── Mouth ──
    ctx.fillStyle = '#cc5533';
    if (mouthOpen || panicking) {
      ctx.fillRect(-4, -22, 8, 5); // open mouth
      ctx.fillStyle = '#fff';
      ctx.fillRect(-3, -22, 3, 2); // teeth
      ctx.fillRect(1, -22, 3, 2);
    } else if (angry) {
      ctx.fillRect(-5, -21, 10, 3); // gritted teeth
      ctx.fillStyle = '#fff';
      ctx.fillRect(-4, -21, 8, 2);
    } else {
      ctx.fillRect(-3, -21, 6, 2); // neutral line
    }

    // ── Ears ──
    ctx.fillStyle = '#ffddcc';
    ctx.fillRect(-13, -28, 4, 7);
    ctx.fillRect(9, -28, 4, 7);

    ctx.restore();
    ctx.restore();
  }

  drawVortex(cx, cy, radius, t) {
    const { ctx } = this;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + t * 2;
      const r = radius * (0.3 + 0.7 * ((i / 12 + t) % 1));
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r * 0.5;
      const size = 4 + (1 - r / radius) * 8;
      ctx.fillStyle = `hsla(${(i * 30 + t * 60) % 360},100%,60%,${0.7 - r / radius * 0.4})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawRect(x, y, w, h, color, glow = 0) {
    const { ctx } = this;
    ctx.save();
    if (glow > 0) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  drawCircle(x, y, r, color, glow = 0) {
    const { ctx } = this;
    ctx.save();
    if (glow > 0) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  drawText(text, x, y, { color = '#fff', size = 16, align = 'left', font = 'mono', glow = 0 } = {}) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `${size}px '${font === 'display' ? 'Orbitron' : 'Share Tech Mono'}', monospace`;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (glow > 0) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
    ctx.fillText(text, x, y);
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  // Draw a monitor/computer at position
  drawMonitor(x, y, w, h, screenColor = '#001a08', content = null) {
    const { ctx } = this;
    // Bezel
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
    // Screen
    ctx.fillStyle = screenColor;
    ctx.fillRect(x, y, w, h);
    // Stand
    ctx.fillStyle = '#222';
    const standW = w * 0.18;
    ctx.fillRect(x + w/2 - standW/2, y + h, standW, h * 0.22);
    ctx.fillRect(x + w/2 - standW, y + h + h * 0.22, standW * 2, h * 0.08);
    // Bezel highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    if (content) content(ctx, x, y, w, h);
  }

  // Draw a chair at position
  drawChair(x, y) {
    const { ctx } = this;
    ctx.fillStyle = '#1a0e00';
    ctx.fillRect(x - 22, y + 28, 44, 6); // seat
    ctx.fillRect(x - 22, y - 10, 6, 40); // left leg
    ctx.fillRect(x + 16, y - 10, 6, 40); // right leg
    ctx.fillStyle = '#2a1800';
    ctx.fillRect(x - 24, y - 30, 48, 22); // backrest
    ctx.fillStyle = '#111';
    ctx.fillRect(x - 22, y - 28, 44, 18); // backrest padding
  }

  // Stars/city night background
  drawNightBackground(t) {
    const { ctx, W, H } = this;
    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H * 0.65);
    grad.addColorStop(0, '#050515');
    grad.addColorStop(1, '#0a0820');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H * 0.65);

    // Stars
    for (let i = 0; i < 40; i++) {
      const sx = ((i * 137.5 + 50) % W);
      const sy = ((i * 89.3 + 20) % (H * 0.55));
      const twinkle = 0.4 + 0.6 * Math.sin(t * 1.5 + i * 0.7);
      ctx.fillStyle = `rgba(255,255,255,${twinkle * 0.6})`;
      ctx.fillRect(sx, sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
    }

    // City silhouette
    ctx.fillStyle = '#080818';
    const buildings = [
      [0, 0.5, 0.08, 0.25], [0.07, 0.45, 0.05, 0.3], [0.11, 0.35, 0.07, 0.4],
      [0.17, 0.42, 0.06, 0.33], [0.22, 0.38, 0.09, 0.37], [0.3, 0.3, 0.06, 0.45],
      [0.35, 0.40, 0.08, 0.35], [0.42, 0.28, 0.06, 0.47], [0.47, 0.38, 0.07, 0.37],
      [0.53, 0.32, 0.09, 0.43], [0.61, 0.43, 0.06, 0.32], [0.66, 0.35, 0.08, 0.4],
      [0.73, 0.40, 0.05, 0.35], [0.77, 0.30, 0.07, 0.45], [0.83, 0.38, 0.08, 0.37],
      [0.9, 0.42, 0.06, 0.33], [0.95, 0.48, 0.06, 0.27],
    ];
    for (const [bx, by, bw, bh] of buildings) {
      ctx.fillRect(bx * W, by * H, bw * W, bh * H);
      // Random lit windows
      ctx.fillStyle = 'rgba(255,240,100,0.5)';
      for (let wi = 0; wi < 8; wi++) {
        if (Math.floor((wi * 13 + bx * 100) % 3) === 0) {
          ctx.fillRect(bx * W + (wi % 3) * (bw * W / 3) + 3, by * H + Math.floor(wi / 3) * 12 + 4, 5, 4);
        }
      }
      ctx.fillStyle = '#080818';
    }

    // Ground / floor
    ctx.fillStyle = '#100820';
    ctx.fillRect(0, H * 0.65, W, H * 0.35);
  }
}
