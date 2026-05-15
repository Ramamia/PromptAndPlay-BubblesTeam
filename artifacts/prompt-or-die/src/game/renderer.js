export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this._scan = 0;
    // Camera shake state
    this._shakeAmt = 0;
    this._shakeDecay = 8;
    // Zoom state
    this._zoom = 1;
    this._targetZoom = 1;
    // Rotation state
    this._rotation = 0;
    // Color palette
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

    // Camera shake
    const sx = (Math.random() - 0.5) * this._shakeAmt * 2;
    const sy = (Math.random() - 0.5) * this._shakeAmt * 2;

    // Apply camera transforms
    ctx.translate(this.W / 2 + sx, this.H / 2 + sy);
    ctx.rotate(this._rotation * Math.PI / 180);
    ctx.scale(this._zoom, this._zoom);
    ctx.translate(-this.W / 2, -this.H / 2);

    // Clear
    ctx.fillStyle = this.palette.bg;
    ctx.fillRect(0, 0, this.W, this.H);
  }

  endFrame(dt, glitch = 0, scanlines = true) {
    const { ctx } = this;
    ctx.restore();

    // Scanlines
    if (scanlines) {
      this._scan = (this._scan + dt * 30) % 4;
      ctx.fillStyle = 'rgba(0,0,0,0.07)';
      for (let y = this._scan; y < this.H; y += 4) ctx.fillRect(0, y, this.W, 1);
    }

    // Noise / glitch bars
    if (glitch > 0) {
      const bars = Math.floor(glitch * 8);
      for (let i = 0; i < bars; i++) {
        const y = Math.random() * this.H;
        const h = Math.random() * 5 + 1;
        ctx.fillStyle = `rgba(${Math.random()*255|0},0,${Math.random()*255|0},${Math.random() * 0.35 * glitch})`;
        ctx.fillRect(0, y, this.W, h);
      }
      // Chromatic offset bars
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
      ctx.font = `400 14px 'Share Tech Mono', monospace`;
      ctx.fillStyle = subColor;
      ctx.fillText(sub, this.W / 2, this.H / 2 + 22);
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

  // Draw a pixel-art style human figure at (x,y) center
  drawFigure(x, y, { color = '#00ff88', eyeColor = '#fff', headTilt = 0, armAng = 0, panicking = false } = {}) {
    const { ctx } = this;
    const s = panicking ? Math.sin(Date.now() * 0.03) * 2 : 0;
    ctx.save();
    ctx.translate(x + s, y);
    ctx.fillStyle = color;
    // Body
    ctx.fillRect(-8, -10, 16, 20);
    // Head
    ctx.save();
    ctx.rotate(headTilt);
    ctx.fillRect(-7, -26, 14, 16);
    // Eyes
    ctx.fillStyle = eyeColor;
    ctx.fillRect(-5, -23, 4, 4);
    ctx.fillRect(1, -23, 4, 4);
    ctx.restore();
    // Arms
    ctx.save();
    ctx.translate(-8, -6);
    ctx.rotate(-armAng);
    ctx.fillStyle = color;
    ctx.fillRect(-12, -2, 12, 4);
    ctx.restore();
    ctx.save();
    ctx.translate(8, -6);
    ctx.rotate(armAng);
    ctx.fillRect(0, -2, 12, 4);
    ctx.restore();
    // Legs
    ctx.fillRect(-7, 10, 5, 12);
    ctx.fillRect(2, 10, 5, 12);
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

  drawText(text, x, y, { color = '#fff', size = 14, align = 'left', font = 'mono', glow = 0 } = {}) {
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
}
