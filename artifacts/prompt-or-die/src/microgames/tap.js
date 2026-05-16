/** TAP / RHYTHM MODE: Targets appear and must be clicked before they vanish. */
import { Audio } from '../engine/audio.js';

export class TapMicrogame {
  constructor() {
    this.timeoutWins = false; // must hit all targets — timer expiry = fail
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
    player.frozen = true;
  }

  _canvasCoords(mx, my) {
    const canvas = document.getElementById('game-canvas');
    const rect   = canvas.getBoundingClientRect();
    return {
      cx: (mx - rect.left) * (canvas.width  / rect.width),
      cy: (my - rect.top)  * (canvas.height / rect.height),
    };
  }

  update(dt, input, player, worldCtx) {
    if (worldCtx.timeFrozen) return { done: false };
    this._pulseT += dt;

    this._spawnTimer += dt;
    if (this._spawnTimer >= this._spawnInterval) {
      this._spawnTimer = 0;
      this._spawnTarget(worldCtx);
    }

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

    // Click detection using canvas-relative coordinates (accurate regardless of scaling)
    if (input.mouse.justDown) {
      const { cx: mx, cy: my } = this._canvasCoords(input.mouse.x, input.mouse.y);
      let hitAny = false;
      for (const t of this.targets) {
        const dist = Math.hypot(mx - t.x, my - t.y);
        if (dist <= t.r && !t.hit) {
          t.hit = true; t.dead = true; hitAny = true;
          this._hits++;
          Audio.coin();
          // Must hit ALL hitsNeeded — no premature win
          if (this._hits >= this._hitsNeeded) return { done: true, won: true };
          break;
        }
      }
      // Miss on empty space — no penalty (intentional design)
      void hitAny;
    }

    return { done: false };
  }

  _spawnTarget(worldCtx) {
    const margin = 60;
    const W = this.W, H = this.H;
    const x = margin + Math.random() * (W - margin * 2);
    const y = 80 + Math.random() * (H - margin * 2 - 60);
    const maxLife = 1.5 + Math.random() * 0.8;
    const r = 24 + Math.random() * 16;
    const hue = worldCtx.neonPanic ? Math.random() * 360 : (120 + Math.random() * 60);
    const col = `hsl(${hue},100%,55%)`;

    this.targets.push({
      x, y, r, maxLife, life: maxLife,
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

      ctx.strokeStyle = t.isFake ? '#ff2244' : t.col;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r * pulse + 10, 0, Math.PI * 2 * frac);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.shadowColor = t.col; ctx.shadowBlur = 14;
      ctx.fillStyle = t.isFake ? 'rgba(255,34,68,0.2)' : `rgba(0,200,100,0.15)`;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.font = '14px Share Tech Mono';
      ctx.fillStyle = t.isFake ? '#ff2244' : '#fff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t.isFake ? '✗' : '✓', t.x, t.y);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    // Progress
    renderer.drawText(`HITS: ${this._hits}/${this._hitsNeeded}`, W / 2, H - 40, { color: '#00ff88', size: 16, align: 'center', glow: 8 });
    renderer.drawText(`MISSES LEFT: ${this._maxMisses - this._misses}`, W / 2, H - 20,
      { color: this._misses > 0 ? '#ff2244' : 'rgba(200,255,212,0.5)', size: 13, align: 'center' });

    // Objective — 35% larger, bright cyan
    renderer.drawText(`CLICK ALL ${this._hitsNeeded} TARGETS — ${this._maxMisses} MISSES = FAIL`, W / 2, 44,
      { color: '#00ffcc', size: 16, align: 'center', glow: 7 });
  }
}
