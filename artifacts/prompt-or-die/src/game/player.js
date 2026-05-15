/**
 * Player — a glowing square the player controls.
 * Modifiers (speed, gravity, invertedControls) can be set externally by the
 * AI rule system later.
 */
export class Player {
  /**
   * @param {{ x: number, y: number, canvasWidth: number, canvasHeight: number }} opts
   */
  constructor({ x, y, canvasWidth, canvasHeight }) {
    this.x = x;
    this.y = y;
    this.size = 22;
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;

    this.vx = 0;
    this.vy = 0;

    // Modifiers — changed by AI rule system
    this.speed = 220;       // pixels per second
    this.gravity = 0;       // pixels per second²; 0 = none
    this.invertedControls = false;
    this.frozen = false;    // true = no movement

    // Visual state
    this.color = '#00ff88';
    this.trailAlpha = 0;
    this._trail = [];       // last N positions for motion trail
    this._maxTrail = 10;

    // Timed effects
    this._shield = false;
    this._shieldTimer = 0;
    this._glitching = false;
    this._glitchTimer = 0;
  }

  get shielded() { return this._shield; }

  activateShield(duration = 4) {
    this._shield = true;
    this._shieldTimer = duration;
  }

  activateGlitch(duration = 1.5) {
    this._glitching = true;
    this._glitchTimer = duration;
  }

  /**
   * @param {number} dt
   * @param {{ x: number, y: number }} moveInput  — normalised movement vector
   */
  update(dt, moveInput) {
    // Timed effects
    if (this._shield) {
      this._shieldTimer -= dt;
      if (this._shieldTimer <= 0) this._shield = false;
    }
    if (this._glitching) {
      this._glitchTimer -= dt;
      if (this._glitchTimer <= 0) this._glitching = false;
    }

    if (this.frozen) return;

    const dir = this.invertedControls ? -1 : 1;
    const targetVx = moveInput.x * dir * this.speed;
    const targetVy = moveInput.y * dir * this.speed;

    // Smooth acceleration (lerp toward target velocity)
    const lerpFactor = 1 - Math.pow(0.004, dt);
    this.vx += (targetVx - this.vx) * lerpFactor;
    this.vy += (targetVy - this.vy) * lerpFactor;

    // Gravity
    this.vy += this.gravity * dt;

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Boundary clamp (wall bounce)
    const half = this.size / 2;
    if (this.x - half < 0)                      { this.x = half;                    this.vx = Math.abs(this.vx) * 0.5; }
    if (this.x + half > this.canvasWidth)        { this.x = this.canvasWidth - half;  this.vx = -Math.abs(this.vx) * 0.5; }
    if (this.y - half < 0)                      { this.y = half;                    this.vy = Math.abs(this.vy) * 0.5; }
    if (this.y + half > this.canvasHeight)       { this.y = this.canvasHeight - half; this.vy = -Math.abs(this.vy) * 0.5; }

    // Motion trail
    this._trail.unshift({ x: this.x, y: this.y });
    if (this._trail.length > this._maxTrail) this._trail.pop();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    const half = this.size / 2;

    // Motion trail
    for (let i = 1; i < this._trail.length; i++) {
      const t = this._trail[i];
      const alpha = (1 - i / this._trail.length) * 0.25;
      ctx.fillStyle = `rgba(0, 255, 136, ${alpha})`;
      const s = half * (1 - i / this._trail.length);
      ctx.fillRect(t.x - s, t.y - s, s * 2, s * 2);
    }

    // Glitch offset
    const gx = this._glitching ? (Math.random() - 0.5) * 8 : 0;
    const gy = this._glitching ? (Math.random() - 0.5) * 8 : 0;

    // Outer glow
    ctx.shadowColor = this._shield ? '#00ccff' : '#00ff88';
    ctx.shadowBlur = this._shield ? 24 : 14;

    // Shield ring
    if (this._shield) {
      ctx.strokeStyle = '#00ccff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x + gx, this.y + gy, half + 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Main square
    ctx.fillStyle = this._glitching ? '#ff2244' : this.color;
    ctx.fillRect(this.x + gx - half, this.y + gy - half, this.size, this.size);

    // Inner highlight
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(this.x + gx - half + 3, this.y + gy - half + 3, 5, 5);

    ctx.shadowBlur = 0;
  }

  reset(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.x = canvasWidth / 2;
    this.y = canvasHeight / 2;
    this.vx = 0;
    this.vy = 0;
    this._trail = [];
    this._shield = false;
    this._shieldTimer = 0;
    this._glitching = false;
    this._glitchTimer = 0;
    this.speed = 220;
    this.gravity = 0;
    this.invertedControls = false;
    this.frozen = false;
  }
}
