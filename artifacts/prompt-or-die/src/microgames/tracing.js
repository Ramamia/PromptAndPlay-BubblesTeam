import { Audio } from '../engine/audio.js';

/**
 * Corrupted Tracing — Memory / Precision
 * A glowing path flashes briefly on a grid.
 * Player must trace the invisible path from memory using the mouse.
 * Deviate too far → trap triggers. Reach the end → win.
 */

export class TracingMicrogame {
  get title() { return 'TRACE THE PATH!'; }

  init(player, W, H) {
    this.W = W; this.H = H;
    this._done = false;
    this._won = false;

    // Grid
    this._cols = 7;
    this._rows = 5;
    const cellMax = Math.min(W / (this._cols + 2), H / (this._rows + 2), 72);
    this._cellW = cellMax;
    this._cellH = cellMax;
    this._gridX = (W - this._cols * this._cellW) / 2;
    this._gridY = (H - this._rows * this._cellH) / 2;

    // Generate path
    this._path = this._generatePath();
    this._pathSet = new Set(this._path.map(p => `${p.c},${p.r}`));

    // Phases
    this._phase = 'showing';
    this._showTimer = 2.2;
    this._traced = new Set();
    this._traceOrder = [];
    this._errors = 0;
    this._maxErrors = 3;
    this._mouseWasDown = false;
    this._glitchCells = new Set(); // trap cells

    // Put player at start cell
    const start = this._cellCenter(this._path[0].c, this._path[0].r);
    player.x = start.x; player.y = start.y;
    player.frozen = true;

    // Add some decoy trap cells
    this._traps = new Set();
    let attempts = 0;
    while (this._traps.size < 5 && attempts < 40) {
      const c = Math.floor(Math.random() * this._cols);
      const r = Math.floor(Math.random() * this._rows);
      const key = `${c},${r}`;
      if (!this._pathSet.has(key)) this._traps.add(key);
      attempts++;
    }

    this._t = 0;
  }

  _generatePath() {
    const path = [];
    let c = 0;
    let r = Math.floor(this._rows / 2);
    const visited = new Set([`${c},${r}`]);
    path.push({ c, r });

    while (c < this._cols - 1) {
      const moves = [];
      // Always allow moving right
      if (!visited.has(`${c + 1},${r}`)) moves.push({ c: c + 1, r });
      // Occasionally move up/down
      if (r > 0 && !visited.has(`${c},${r - 1}`) && Math.random() < 0.38) moves.push({ c, r: r - 1 });
      if (r < this._rows - 1 && !visited.has(`${c},${r + 1}`) && Math.random() < 0.38) moves.push({ c, r: r + 1 });
      if (moves.length === 0) break;
      const next = moves[Math.floor(Math.random() * moves.length)];
      c = next.c; r = next.r;
      visited.add(`${c},${r}`);
      path.push({ c, r });
    }
    return path;
  }

  _cellCenter(c, r) {
    return {
      x: this._gridX + c * this._cellW + this._cellW / 2,
      y: this._gridY + r * this._cellH + this._cellH / 2,
    };
  }

  _getCellAt(mx, my) {
    const c = Math.floor((mx - this._gridX) / this._cellW);
    const r = Math.floor((my - this._gridY) / this._cellH);
    if (c < 0 || c >= this._cols || r < 0 || r >= this._rows) return null;
    return { c, r };
  }

  update(dt, inputSys, player) {
    if (this._done) return { done: true, won: this._won };
    this._t += dt;

    if (this._phase === 'showing') {
      this._showTimer -= dt;
      if (this._showTimer <= 0) {
        this._phase = 'tracing';
        Audio.beep();
      }
      return { done: false };
    }

    // Tracing phase — follow mouse
    const { mouse } = inputSys;
    if (mouse.down) {
      const cell = this._getCellAt(mouse.x, mouse.y);
      if (cell) {
        const key = `${cell.c},${cell.r}`;
        if (!this._traced.has(key)) {
          if (this._pathSet.has(key)) {
            // Correct cell
            this._traced.add(key);
            this._traceOrder.push(key);
            const pos = this._cellCenter(cell.c, cell.r);
            player.x = pos.x; player.y = pos.y;
            Audio.click();

            // Check win: traced last cell
            const last = this._path[this._path.length - 1];
            if (key === `${last.c},${last.r}`) {
              this._won = true;
              this._done = true;
              return { done: true, won: true };
            }
          } else if (this._traps.has(key)) {
            // Trap cell!
            this._errors++;
            player.activateGlitch(0.6);
            Audio.hit();
            this._traced.add(key + '_err');
            if (this._errors >= this._maxErrors) {
              this._won = false;
              this._done = true;
              return { done: true, won: false };
            }
          }
        }
      }
    }

    return { done: false };
  }

  draw(renderer, player) {
    const { ctx, W, H } = renderer;
    const cx = W / 2;

    renderer.drawGrid(0.04);

    // Header
    const instrText = this._phase === 'showing'
      ? `MEMORIZE THE PATH! (${Math.ceil(this._showTimer)}s)`
      : 'DRAG YOUR MOUSE ALONG THE HIDDEN PATH!';
    renderer.drawText(instrText, cx, 36, { align: 'center', color: '#00ccff', size: 18, glow: this._phase === 'showing' ? 10 : 0 });

    // Error pips
    for (let i = 0; i < this._maxErrors; i++) {
      ctx.fillStyle = i < this._errors ? '#ff2244' : 'rgba(255,34,68,0.2)';
      ctx.beginPath();
      ctx.arc(cx - 24 + i * 24, H - 28, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw grid cells
    for (let r = 0; r < this._rows; r++) {
      for (let c = 0; c < this._cols; c++) {
        const pos = this._cellCenter(c, r);
        const key = `${c},${r}`;
        const hw = this._cellW / 2 - 5;
        const hh = this._cellH / 2 - 5;
        const isPath = this._pathSet.has(key);
        const isTraced = this._traced.has(key);
        const isTrap = this._traps.has(key);
        const isStart = this._path[0].c === c && this._path[0].r === r;
        const isEnd = this._path[this._path.length - 1].c === c && this._path[this._path.length - 1].r === r;

        let bg = 'rgba(0,255,136,0.04)';
        let stroke = 'rgba(0,255,136,0.12)';
        let strokeW = 1;

        if (this._phase === 'showing') {
          if (isPath) {
            const pulse = 0.6 + 0.4 * Math.sin(this._t * 6 + c * 0.5 + r * 0.3);
            bg = `rgba(0,200,255,${0.35 * pulse})`;
            stroke = '#00ccff';
            strokeW = 2;
          } else if (isTrap) {
            // Show traps briefly during show phase? No — keep them hidden
          }
        } else {
          if (isTraced) {
            bg = 'rgba(0,255,136,0.3)';
            stroke = '#00ff88';
            strokeW = 2;
          }
        }

        // Start / End always visible
        if (isStart) {
          bg = 'rgba(0,255,136,0.5)';
          stroke = '#00ff88';
          strokeW = 2;
        }
        if (isEnd) {
          const pulse = 0.6 + 0.4 * Math.sin(this._t * 4);
          bg = `rgba(255,50,50,${0.4 * pulse})`;
          stroke = '#ff2244';
          strokeW = 2;
        }

        ctx.fillStyle = bg;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = strokeW;
        if (strokeW > 0) {
          ctx.shadowColor = stroke;
          ctx.shadowBlur = strokeW > 1 ? 8 : 0;
        }
        ctx.fillRect(pos.x - hw, pos.y - hh, hw * 2, hh * 2);
        ctx.strokeRect(pos.x - hw, pos.y - hh, hw * 2, hh * 2);
        ctx.shadowBlur = 0;
      }
    }

    // Draw path line during show phase
    if (this._phase === 'showing' && this._path.length > 1) {
      ctx.strokeStyle = `rgba(0,200,255,${0.7 + 0.3 * Math.sin(this._t * 5)})`;
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = '#00ccff';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      this._path.forEach((p, i) => {
        const pos = this._cellCenter(p.c, p.r);
        if (i === 0) ctx.moveTo(pos.x, pos.y);
        else ctx.lineTo(pos.x, pos.y);
      });
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Draw traced line during trace phase
    if (this._phase === 'tracing' && this._traceOrder.length > 1) {
      ctx.strokeStyle = 'rgba(0,255,136,0.5)';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      this._traceOrder.forEach((key, i) => {
        const [c, r] = key.split(',').map(Number);
        const pos = this._cellCenter(c, r);
        if (i === 0) ctx.moveTo(pos.x, pos.y);
        else ctx.lineTo(pos.x, pos.y);
      });
      ctx.stroke();
    }

    // Start / End labels
    const startPos = this._cellCenter(this._path[0].c, this._path[0].r);
    const endPos = this._cellCenter(this._path[this._path.length - 1].c, this._path[this._path.length - 1].r);
    renderer.drawText('START', startPos.x, startPos.y - this._cellH / 2 - 12, { align: 'center', color: '#00ff88', size: 13 });
    renderer.drawText('END', endPos.x, endPos.y - this._cellH / 2 - 12, { align: 'center', color: '#ff2244', size: 13 });

    // Countdown bar during show phase
    if (this._phase === 'showing') {
      const totalShow = 2.2;
      const frac = this._showTimer / totalShow;
      const barW = Math.min(300, W * 0.55);
      const barY = H - 50;
      ctx.fillStyle = 'rgba(0,200,255,0.15)';
      ctx.fillRect(cx - barW / 2, barY, barW, 12);
      ctx.fillStyle = '#00ccff';
      ctx.fillRect(cx - barW / 2, barY, barW * frac, 12);
      renderer.drawText('PATH VISIBLE', cx, barY - 10, { align: 'center', color: 'rgba(0,200,255,0.6)', size: 14 });
    }

    // Player cursor indicator
    if (this._phase === 'tracing') {
      player.draw(ctx);
    }
  }
}
