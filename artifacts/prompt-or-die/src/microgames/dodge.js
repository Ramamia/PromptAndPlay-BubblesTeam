/** DODGE MODE: Objects fall from the top. Survive until timer runs out. */
export class DodgeMicrogame {
  constructor() {
    this.timeoutWins = true; // surviving the timer is a win
    this.objects = [];
    this._spawnTimer = 0;
    this._spawnRate = 0.7;
    this._objSpeed = 200;
    this.W = 800; this.H = 500;
    this._sliderX = 0;
    this._shrinkBorder = 0;
  }

  init(player, W, H, ruleset, worldCtx) {
    this.W = W; this.H = H;
    this.objects = [];
    this._spawnTimer = 0;
    this._spawnRate = Math.max(0.25, 0.8 - (worldCtx.level || 0) * 0.04);
    this._objSpeed = 160 + (worldCtx.level || 0) * 8;
    this._sliderX = 0;
    this._shrinkBorder = 0;
    player.reset(W, H);
    player.y = H * 0.8;
  }

  update(dt, input, player, worldCtx) {
    if (worldCtx.timeFrozen) return { done: false };

    if (worldCtx.worldSlide) {
      this._sliderX = (this._sliderX + dt * 60) % this.W;
    }

    if (worldCtx.arenaShrink) {
      this._shrinkBorder = Math.min(80, this._shrinkBorder + dt * 5);
    }

    let move;
    if (worldCtx.spaceOnlyMode) {
      move = { x: input.pressed('Space') ? 1 : 0, y: 0 };
    } else {
      move = input.getMovement();
    }
    player.update(dt, move);

    const b = this._shrinkBorder;
    player.x = Math.max(b + player.size / 2, Math.min(this.W - b - player.size / 2, player.x));
    player.y = Math.max(b + player.size / 2, Math.min(this.H - b - player.size / 2, player.y));

    if (worldCtx.stillDanger) {
      const spd = Math.hypot(player.vx, player.vy);
      if (spd < 20) {
        worldCtx._stillTimer = (worldCtx._stillTimer || 0) + dt;
        if (worldCtx._stillTimer > 1.5) return { done: true, won: false };
      } else {
        worldCtx._stillTimer = 0;
      }
    }

    this._spawnTimer += dt;
    if (this._spawnTimer >= this._spawnRate) {
      this._spawnTimer = 0;
      const x = this._shrinkBorder + Math.random() * (this.W - this._shrinkBorder * 2);
      this.objects.push({
        x, y: -20,
        vx: (Math.random() - 0.5) * 60,
        vy: this._objSpeed + Math.random() * 40,
        size: 12 + Math.random() * 10,
        col: `hsl(${Math.random() * 30},100%,55%)`,
        type: Math.random() < 0.2 ? 'bonus' : 'hazard',
      });
    }

    for (const obj of this.objects) {
      obj.x += (obj.vx + (worldCtx.worldSlide ? -60 : 0)) * dt;
      obj.y += obj.vy * dt;
    }
    this.objects = this.objects.filter(o => o.y < this.H + 40);

    for (const obj of this.objects) {
      if (player.rectHit(obj.x - obj.size / 2, obj.y - obj.size / 2, obj.size, obj.size)) {
        if (obj.type === 'bonus') {
          obj.y = 999;
          worldCtx._bonusHits = (worldCtx._bonusHits || 0) + 1;
        } else if (!worldCtx.touchGood) {
          return { done: true, won: false };
        }
      }
    }

    return { done: false };
  }

  draw(renderer, player, worldCtx) {
    const { ctx, W, H } = renderer;
    renderer.drawGrid(0.1);

    if (worldCtx.arenaShrink && this._shrinkBorder > 0) {
      ctx.strokeStyle = '#ff2244'; ctx.lineWidth = this._shrinkBorder * 2;
      ctx.strokeRect(this._shrinkBorder, this._shrinkBorder,
        W - this._shrinkBorder * 2, H - this._shrinkBorder * 2);
    }

    for (const obj of this.objects) {
      ctx.shadowColor = obj.type === 'bonus' ? '#ffcc00' : obj.col;
      ctx.shadowBlur = 10;
      ctx.fillStyle = obj.type === 'bonus' ? '#ffcc00' : obj.col;
      if (obj.type === 'bonus') {
        ctx.fillRect(obj.x - 8, obj.y - 8, 16, 16);
        ctx.fillStyle = '#000'; ctx.font = '10px Share Tech Mono';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('★', obj.x, obj.y);
      } else {
        ctx.fillRect(obj.x - obj.size / 2, obj.y - obj.size / 2, obj.size, obj.size);
      }
      ctx.shadowBlur = 0;
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    player.draw(ctx);

    if (worldCtx.stillDanger && (worldCtx._stillTimer || 0) > 0.5) {
      renderer.drawText('MOVE OR DIE', W / 2, H - 50, { color: '#ff2244', size: 18, align: 'center', glow: 14 });
    }

    // Objective — top-right corner below HUD, never overlaps prompt bar
    renderer.drawText('⚡  DODGE BLOCKS — SURVIVE', W / 2, 68, { color: '#00ffcc', size: 17, align: 'center', glow: 10 });
  }
}
