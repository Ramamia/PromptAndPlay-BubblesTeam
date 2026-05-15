export class Player {
  constructor() {
    this.x = 400; this.y = 300;
    this.size = 22;
    this.vx = 0; this.vy = 0;
    this.W = 800; this.H = 500;

    this.speed = 220;
    this.gravity = 0;
    this.frozen = false;

    this._shield = false; this._shieldTimer = 0;
    this._glitch = false; this._glitchTimer = 0;
    this._fast = false;   this._fastTimer = 0;
    this._invincible = false; this._invincibleTimer = 0;

    this._trail = [];
    this.color = '#00ff88';
    this.alive = true;
  }

  reset(W, H) {
    this.W = W; this.H = H;
    this.x = W / 2; this.y = H / 2;
    this.vx = 0; this.vy = 0;
    this._trail = [];
    this._shield = false; this._shieldTimer = 0;
    this._glitch = false; this._glitchTimer = 0;
    this._fast = false; this._fastTimer = 0;
    this._invincible = false; this._invincibleTimer = 0;
    this.alive = true;
  }

  get shielded() { return this._shield; }
  get invincible() { return this._invincible; }

  activateShield(dur = 5) { this._shield = true; this._shieldTimer = dur; }
  activateGlitch(dur = 1.5) { this._glitch = true; this._glitchTimer = dur; }
  activateFast(dur = 4) { this._fast = true; this._fastTimer = dur; this.speed = 380; }
  activateInvincible(dur = 3) { this._invincible = true; this._invincibleTimer = dur; }

  update(dt, move) {
    if (this._shield && (this._shieldTimer -= dt) <= 0) this._shield = false;
    if (this._glitch && (this._glitchTimer -= dt) <= 0) { this._glitch = false; }
    if (this._fast && (this._fastTimer -= dt) <= 0) { this._fast = false; this.speed = 220; }
    if (this._invincible && (this._invincibleTimer -= dt) <= 0) this._invincible = false;

    if (this.frozen || !this.alive) return;

    const spd = this.speed;
    const lerp = 1 - Math.pow(0.003, dt);
    this.vx += (move.x * spd - this.vx) * lerp;
    this.vy += (move.y * spd - this.vy) * lerp;
    this.vy += this.gravity * dt;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const h = this.size / 2;
    if (this.x - h < 0)       { this.x = h;       this.vx =  Math.abs(this.vx) * 0.4; }
    if (this.x + h > this.W)  { this.x = this.W - h; this.vx = -Math.abs(this.vx) * 0.4; }
    if (this.y - h < 0)       { this.y = h;       this.vy =  Math.abs(this.vy) * 0.4; }
    if (this.y + h > this.H)  { this.y = this.H - h; this.vy = -Math.abs(this.vy) * 0.4; }

    this._trail.unshift({ x: this.x, y: this.y });
    if (this._trail.length > 10) this._trail.pop();
  }

  hitTest(x, y, r) {
    if (this._invincible || this._shield) return false;
    const h = this.size / 2;
    return x + r > this.x - h && x - r < this.x + h &&
           y + r > this.y - h && y - r < this.y + h;
  }

  rectHit(rx, ry, rw, rh) {
    if (this._invincible || this._shield) return false;
    const h = this.size / 2;
    return this.x + h > rx && this.x - h < rx + rw &&
           this.y + h > ry && this.y - h < ry + rh;
  }

  draw(ctx) {
    const h = this.size / 2;
    const gx = this._glitch ? (Math.random() - 0.5) * 10 : 0;
    const gy = this._glitch ? (Math.random() - 0.5) * 10 : 0;
    const px = this.x + gx, py = this.y + gy;

    // Trail
    for (let i = 1; i < this._trail.length; i++) {
      const t = this._trail[i];
      const a = (1 - i / this._trail.length) * 0.18;
      const sz = h * (1 - i / this._trail.length) * 0.8;
      ctx.fillStyle = `rgba(0,255,136,${a})`;
      ctx.fillRect(t.x - sz, t.y - sz, sz * 2, sz * 2);
    }

    // Shield ring
    if (this._shield) {
      ctx.shadowColor = '#00ccff'; ctx.shadowBlur = 20;
      ctx.strokeStyle = '#00ccff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, h + 12, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Invincible flicker
    if (this._invincible && Math.floor(Date.now() / 80) % 2 === 0) return;

    const col = this._glitch ? '#ff2244' : this.color;

    // Body glow
    ctx.shadowColor = col; ctx.shadowBlur = 14;
    ctx.fillStyle = col;
    ctx.fillRect(px - h, py - h, this.size, this.size);
    ctx.shadowBlur = 0;

    // ── Character face drawn on the box ──
    // Black hair on top
    ctx.fillStyle = '#111111';
    ctx.fillRect(px - h, py - h, this.size, 5);
    // Spiky hair tuft
    ctx.fillRect(px - 3, py - h - 4, 4, 5);
    ctx.fillRect(px + 2, py - h - 3, 4, 4);

    // Eyes
    ctx.fillStyle = '#fff';
    ctx.fillRect(px - h + 4, py - h + 7, 5, 5);
    ctx.fillRect(px + h - 9, py - h + 7, 5, 5);
    // Pupils
    ctx.fillStyle = '#000';
    ctx.fillRect(px - h + 5, py - h + 8, 3, 3);
    ctx.fillRect(px + h - 8, py - h + 8, 3, 3);
    // Eye shine
    ctx.fillStyle = '#fff';
    ctx.fillRect(px - h + 6, py - h + 8, 1, 1);
    ctx.fillRect(px + h - 7, py - h + 8, 1, 1);

    // Mouth — happy or worried
    ctx.fillStyle = '#cc4422';
    if (this._glitch) {
      // Screaming
      ctx.fillRect(px - 4, py - h + 15, 8, 5);
    } else {
      // Slight smile
      ctx.fillRect(px - 3, py - h + 15, 6, 2);
      ctx.fillRect(px - 4, py - h + 16, 2, 2);
      ctx.fillRect(px + 2, py - h + 16, 2, 2);
    }

    // Body stripe (shirt detail)
    ctx.fillStyle = `rgba(255,255,255,0.15)`;
    ctx.fillRect(px - h + 2, py, this.size - 4, this.size / 2 - 2);
  }
}
