/**
 * Renderer — all canvas drawing utilities that aren't entity-specific.
 */
export class Renderer {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this._scanlineOffset = 0;
    this._noiseFrames = 0;
    this._chromaShift = 0;
  }

  /** Resize canvas to match its CSS display size. Returns true if size changed. */
  resize() {
    const { canvas } = this;
    const rect = canvas.getBoundingClientRect();
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      return true;
    }
    return false;
  }

  get width()  { return this.canvas.width; }
  get height() { return this.canvas.height; }

  /** Clear canvas with the dark background. */
  clear(color = '#000004') {
    const { ctx } = this;
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  /**
   * Draw the grid of the corrupted AI environment.
   * @param {number} intensity 0–1
   */
  drawGrid(intensity = 0.35) {
    const { ctx } = this;
    const spacing = 40;
    ctx.strokeStyle = `rgba(0, 255, 136, ${intensity * 0.15})`;
    ctx.lineWidth = 0.5;
    for (let x = 0; x < this.width; x += spacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = 0; y < this.height; y += spacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
  }

  /**
   * CRT scanlines overlay.
   * @param {number} dt
   */
  drawScanlines(dt) {
    const { ctx } = this;
    this._scanlineOffset = (this._scanlineOffset + dt * 40) % 4;
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = this._scanlineOffset; y < this.height; y += 4) {
      ctx.fillRect(0, y, this.width, 1);
    }
  }

  /**
   * Random glitch noise bars.
   * @param {number} intensity 0–1 (applied when > 0.1)
   */
  drawNoise(intensity = 0) {
    if (intensity < 0.1) return;
    const { ctx } = this;
    const bars = Math.floor(intensity * 6);
    for (let i = 0; i < bars; i++) {
      const y = Math.random() * this.height;
      const h = Math.random() * 6 + 1;
      const alpha = Math.random() * 0.3 * intensity;
      const r = Math.floor(Math.random() * 256);
      ctx.fillStyle = `rgba(${r},0,${255-r},${alpha})`;
      ctx.fillRect(0, y, this.width, h);
    }
  }

  /**
   * Chromatic aberration on a rect.
   * @param {Function} drawFn  called with ctx as arg, should draw shape
   * @param {number} shift pixels of offset
   */
  drawWithChroma(drawFn, shift = 2) {
    const { ctx } = this;
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.4;
    ctx.translate(-shift, 0);
    ctx.fillStyle = '#ff0033';
    drawFn(ctx);
    ctx.translate(shift * 2, 0);
    ctx.fillStyle = '#0033ff';
    drawFn(ctx);
    ctx.translate(-shift, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /**
   * Draw a banner text in the centre of the canvas.
   * @param {string} text
   * @param {{ color?: string, size?: number, sub?: string }} opts
   */
  drawCenterText(text, { color = '#00ff88', size = 36, sub = '' } = {}) {
    const { ctx } = this;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Glow
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
    ctx.fillStyle = color;
    ctx.font = `900 ${size}px 'Orbitron', monospace`;
    ctx.fillText(text, this.width / 2, this.height / 2 - (sub ? 18 : 0));

    if (sub) {
      ctx.shadowBlur = 10;
      ctx.font = `400 14px 'Share Tech Mono', monospace`;
      ctx.fillStyle = 'rgba(200,255,212,0.7)';
      ctx.fillText(sub, this.width / 2, this.height / 2 + 24);
    }
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  /**
   * Draw a corner warning message.
   * @param {string} text
   * @param {string} color
   */
  drawCornerWarning(text, color = '#ffaa00') {
    const { ctx } = this;
    ctx.save();
    ctx.font = `bold 11px 'Share Tech Mono', monospace`;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(text, 10, 50);
    ctx.restore();
  }

  /**
   * Draw a countdown timer arc.
   * @param {number} remaining  seconds left
   * @param {number} total      total seconds for round
   */
  drawTimer(remaining, total) {
    const { ctx } = this;
    const cx = this.width / 2;
    const cy = 30;
    const r = 16;
    const frac = Math.max(0, remaining / total);

    ctx.save();

    // Background ring
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Timer arc (starts from top, goes clockwise)
    const color = frac > 0.4 ? '#00ff88' : frac > 0.2 ? '#ffaa00' : '#ff2244';
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Time text
    ctx.shadowBlur = 0;
    ctx.font = `bold 11px 'Share Tech Mono', monospace`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(Math.ceil(remaining), cx, cy);

    ctx.restore();
  }
}
