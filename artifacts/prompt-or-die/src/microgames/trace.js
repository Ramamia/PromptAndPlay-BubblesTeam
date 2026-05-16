/**
 * CORRUPTED TRACING — Memorize the glowing path, then follow it from memory.
 * Phase 1 (showing): path is visible for a few seconds.
 * Phase 2 (tracing): path vanishes — navigate waypoints in order from memory.
 */

export class TraceMicrogame {
  constructor() {
    this.timeoutWins = false;
    this.W = 800; this.H = 500;
    this._phase     = 'showing';
    this._showTimer = 2.5;
    this._path      = [];
    this._decoy     = [];
    this._targetIdx = 1;
    this._tolerance = 48;
    this._pulseT    = 0;
    this._reachedFlash = 0;
  }

  init(player, W, H, ruleset, worldCtx) {
    this.W = W; this.H = H;
    const lv = worldCtx.level || 0;

    const nodes     = Math.min(6, 3 + Math.floor(lv / 2));
    this._tolerance = Math.max(30, 56 - lv * 2.5);
    this._showTimer = Math.max(1.6, 3.2 - lv * 0.08);
    this._showMax   = this._showTimer;
    this._path      = _genPath(W, H, nodes);
    this._decoy     = (lv >= 5 && Math.random() < 0.45) ? _genPath(W, H, 3) : [];

    this._targetIdx   = 1;
    this._phase       = 'showing';
    this._pulseT      = 0;
    this._reachedFlash = 0;

    player.reset(W, H);
    player.x = this._path[0].x;
    player.y = this._path[0].y;
    player.frozen = true;
  }

  update(dt, input, player, worldCtx) {
    this._pulseT += dt;

    if (this._phase === 'showing') {
      this._showTimer -= dt;
      if (this._showTimer <= 0) {
        this._phase = 'tracing';
        player.frozen = false;
      }
      return { done: false };
    }

    // Tracing phase
    const move = input.getMovement();
    player.update(dt, move);
    player.x = Math.max(0, Math.min(this.W, player.x));
    player.y = Math.max(55, Math.min(this.H, player.y));

    if (this._reachedFlash > 0) this._reachedFlash -= dt;

    const target = this._path[this._targetIdx];
    if (!target) return { done: true, won: true };

    const dist = Math.hypot(player.x - target.x, player.y - target.y);
    if (dist < this._tolerance) {
      this._targetIdx++;
      this._reachedFlash = 0.4;
      if (this._targetIdx >= this._path.length) return { done: true, won: true };
    }

    return { done: false };
  }

  draw(renderer, player, worldCtx) {
    const { ctx, W, H } = renderer;
    renderer.drawGrid(0.07);

    if (this._phase === 'showing') {
      // Decoy path (faint orange dashes)
      if (this._decoy.length > 1) {
        ctx.strokeStyle = 'rgba(255,100,0,0.28)';
        ctx.lineWidth = 3; ctx.setLineDash([6, 10]);
        ctx.beginPath();
        this._decoy.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.stroke(); ctx.setLineDash([]);
        this._decoy.forEach(p => {
          ctx.fillStyle = 'rgba(255,100,0,0.25)';
          ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
        });
      }

      // Main path — glowing dashed line
      ctx.strokeStyle = '#00ffcc';
      ctx.lineWidth = 5;
      ctx.shadowColor = '#00ffcc'; ctx.shadowBlur = 20;
      ctx.setLineDash([14, 7]);
      ctx.beginPath();
      this._path.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.stroke();
      ctx.setLineDash([]); ctx.shadowBlur = 0;

      // Waypoints
      this._path.forEach((p, i) => {
        const isStart = i === 0;
        const isEnd   = i === this._path.length - 1;
        const col = isStart ? '#00ff88' : isEnd ? '#ff4466' : '#00ffcc';
        const r   = isStart || isEnd ? 14 : 9;
        ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#000';
        ctx.font = `bold ${isStart || isEnd ? 11 : 10}px Share Tech Mono`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(isStart ? 'S' : isEnd ? 'E' : String(i), p.x, p.y);
      });

      // Countdown bar under waypoints
      const ratio = Math.max(0, this._showTimer / this._showMax);
      const bw = 360, bh = 7, bx = W / 2 - bw / 2, by = H - 38;
      ctx.fillStyle = '#0a0a12'; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#ffcc00'; ctx.shadowColor = '#ffcc00'; ctx.shadowBlur = 8;
      ctx.fillRect(bx, by, bw * ratio, bh);
      ctx.shadowBlur = 0;
      renderer.drawText(`MEMORIZE — ${Math.ceil(this._showTimer)}s`, W / 2, H - 18,
        { color: '#ffcc00', size: 14, align: 'center', glow: 8 });
    }

    if (this._phase === 'tracing') {
      // Ghost marks for already-reached waypoints
      for (let i = 0; i < this._targetIdx && i < this._path.length; i++) {
        const p = this._path[i];
        ctx.fillStyle = 'rgba(0,255,136,0.18)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(0,255,136,0.30)'; ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Current target — faint pulsing ring (memory aid, not full reveal)
      const target = this._path[this._targetIdx];
      if (target) {
        const pulse = 0.5 + 0.5 * Math.sin(this._pulseT * 5);
        const ringR = this._tolerance * (0.75 + pulse * 0.2);
        ctx.strokeStyle = `rgba(0,255,204,${0.18 + pulse * 0.22})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(target.x, target.y, ringR, 0, Math.PI * 2); ctx.stroke();
      }

      // Reached flash
      if (this._reachedFlash > 0) {
        renderer.drawText('✓ CHECKPOINT', W / 2, H - 30,
          { color: '#00ff88', size: 18, align: 'center', glow: 16 });
      }

      // Progress
      const done  = this._targetIdx - 1;
      const total = this._path.length - 1;
      renderer.drawText(`CHECKPOINTS  ${done} / ${total}`, W / 2, 88,
        { color: '#00ff88', size: 14, align: 'center', glow: 5 });
    }

    player.draw(ctx);

    renderer.drawText('⚡  TRACE THE HIDDEN PATH', W / 2, 68,
      { color: '#00ffcc', size: 17, align: 'center', glow: 10 });
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}

function _genPath(W, H, count) {
  const margin = 90;
  const path   = [];
  let px = margin + Math.random() * (W - margin * 2);
  let py = H * 0.45 + (Math.random() - 0.5) * H * 0.25;
  path.push({ x: px, y: py });

  for (let i = 1; i < count; i++) {
    let nx, ny, attempts = 0;
    do {
      const angle = (Math.random() - 0.5) * Math.PI * 1.3 + (i % 2 === 0 ? 0.4 : -0.4);
      const dist  = 110 + Math.random() * 90;
      nx = Math.max(margin, Math.min(W - margin, px + Math.cos(angle) * dist));
      ny = Math.max(105,    Math.min(H - 70,     py + Math.sin(angle) * dist));
      attempts++;
    } while (attempts < 12 && Math.hypot(nx - px, ny - py) < 80);
    px = nx; py = ny;
    path.push({ x: px, y: py });
  }
  return path;
}
