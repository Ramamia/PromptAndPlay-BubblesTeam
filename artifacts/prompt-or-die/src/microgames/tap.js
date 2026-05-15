/** TAP / RHYTHM MODE: Targets appear and must be clicked before they vanish. */
import { Audio } from '../engine/audio.js';

export class TapMicrogame {
  constructor() {
    this.targets = [];
    this._spawnTimer = 0;
    this._spawnInterval = 1.2;
    this._hits = 0;
    this._misses = 0;
    this._hitsNeeded = 8;
    this._maxMisses = 3;
    this.W = 800; this.H = 500;
    this._pulseT = 0;
  }

  init(player, W, H, ruleset, worldCtx) {
    this.W = W; this.H = H;
    this.targets = [];
    this._spawnTimer = 0;
    this._spawnInterval = Math.max(0.5, 1.3 - (worldCtx.level || 0) * 0.04);
    this._hits = 0; this._misses = 0;
    this._hitsNeeded = 6 + Math.floor((worldCtx.level || 0) * 0.5);
    this._maxMisses = 3;
    this._pulseT = 0;
    player.frozen = true; // player can't move in tap mode
  }

  update(dt, input, player, worldCtx) {
    if (worldCtx.timeFrozen) return { done: false };
    this._pulseT += dt;

    // Spawn targets
    this._spawnTimer += dt;
    if (this._spawnTimer >= this._spawnInterval) {
      this._spawnTimer = 0;
      this._spawnTarget(worldCtx);
    }

    // Update target lifetimes
    for (const t of this.targets) {
      t.life -= dt;
      if (t.life <= 0 && !t.hit) {
        this._misses++;
        Audio.hit();
        t.dead = true;
        if (this._misses >= this._maxMisses) return { done: true, won: false };
      }
    }
    this.targets = this.targets.filter(t => !t.dead);

    // Click detection
    if (input.mouse.justDown) {
      const mx = input.mouse.x, my = input.mouse.y;
      let hitAny = false;
      for (const t of this.targets) {
        const dist = Math.hypot(mx - t.screenX, my - t.screenY);
        if (dist <= t.r && !t.hit) {
          t.hit = true; t.dead = true; hitAny = true;
          this._hits++;
          Audio.coin();
          if (this._hits >= this._hitsNeeded) return { done: true, won: true };
          break;
        }
      }
      if (!hitAny) {
        // Missed click on empty space counts as a miss
      }
    }

    return { done: false };
  }

  _spawnTarget(worldCtx) {
    const margin = 60;
    const W = this.W, H = this.H;
    // canvas vs screen coords: we spawn at canvas coords, then project to screen
    // Since we draw on canvas, we need canvas coords. Mouse is in screen coords.
    // We'll store both canvas + screen position
    const cx = margin + Math.random() * (W - margin * 2);
    const cy = 80 + Math.random() * (H - margin * 2 - 60);
    const maxLife = 1.5 + Math.random() * 0.8;
    const r = 24 + Math.random() * 16;

    // Neon panic: random colors
    const hue = worldCtx.neonPanic ? Math.random() * 360 : (120 + Math.random() * 60);
    const col = `hsl(${hue},100%,55%)`;

    // Map canvas coords to screen coords for mouse hit test
    const canvas = document.getElementById('game-canvas');
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / W, scaleY = rect.height / H;

    this.targets.push({
      x: cx, y: cy,
      screenX: rect.left + cx * scaleX,
      screenY: rect.top + cy * scaleY,
      r, maxLife, life: maxLife,
      hit: false, dead: false, col,
      isFake: worldCtx.touchGood && Math.random() < 0.2,
    });
  }

  draw(renderer, player, worldCtx) {
    const { ctx, W, H } = renderer;
    renderer.drawGrid(0.08);

    for (const t of this.targets) {
      const frac = t.life / t.maxLife;
      const pulse = 1 + Math.sin(this._pulseT * 6) * 0.05;

      // Shrinking ring (timer)
      ctx.strokeStyle = t.isFake ? '#ff2244' : t.col;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r * pulse + 10, 0, Math.PI * 2 * frac);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Main circle
      ctx.shadowColor = t.col; ctx.shadowBlur = 14;
      ctx.fillStyle = t.isFake ? 'rgba(255,34,68,0.2)' : `rgba(0,200,100,0.15)`;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner icon
      ctx.font = '14px Share Tech Mono';
      ctx.fillStyle = t.isFake ? '#ff2244' : '#fff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t.isFake ? '✗' : '✓', t.x, t.y);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    // Progress
    renderer.drawText(`HITS: ${this._hits}/${this._hitsNeeded}`, W / 2, H - 40, { color: '#00ff88', size: 14, align: 'center', glow: 8 });
    renderer.drawText(`MISSES: ${this._misses}/${this._maxMisses}`, W / 2, H - 20, { color: this._misses > 0 ? '#ff2244' : 'rgba(200,255,212,0.35)', size: 11, align: 'center' });

    // Instruction
    if (this._hits === 0 && this._misses === 0) {
      renderer.drawText('CLICK THE TARGETS', W / 2, H / 2 - 60, { color: 'rgba(0,255,136,0.5)', size: 13, align: 'center' });
    }
  }
}
