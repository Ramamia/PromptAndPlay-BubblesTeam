/** CLICK CHAOS: Find the ONE correct target among many distractors. */
import { Audio } from '../engine/audio.js';

export class ClickMicrogame {
  constructor() {
    this.timeoutWins = false; // must find all targets — timer expiry = fail
    this.items = [];
    this._round = 0;
    this._roundsNeeded = 5;
    this._score = 0;
    this.W = 800; this.H = 500;
    this._flashColor = null;
    this._flashTimer = 0;
    this._targetLabel = '';
    this._worldCtxRef = null;
  }

  init(player, W, H, ruleset, worldCtx) {
    this.W = W; this.H = H;
    this._round = 0;
    this._roundsNeeded = 4 + Math.floor((worldCtx.level || 0) * 0.5);
    this._score = 0;
    this._flashColor = null; this._flashTimer = 0;
    this._worldCtxRef = worldCtx;
    player.frozen = true;
    this._spawnRound(worldCtx);
  }

  _canvasCoords(mx, my) {
    const canvas = document.getElementById('game-canvas');
    const rect   = canvas.getBoundingClientRect();
    return {
      cx: (mx - rect.left) * (canvas.width  / rect.width),
      cy: (my - rect.top)  * (canvas.height / rect.height),
    };
  }

  _spawnRound(worldCtx) {
    const W = this.W, H = this.H;
    this.items = [];
    const LABELS = ['⚡','💀','🔥','👾','⚙','✦','◆','◉','✿','♠','♣','⊕','⊗','★','▲'];
    const correctLabel = LABELS[Math.floor(Math.random() * LABELS.length)];
    this._targetLabel = correctLabel;

    const count = 8 + Math.floor((worldCtx.level || 0) * 0.8);

    for (let i = 0; i < count; i++) {
      const x = 60 + Math.random() * (W - 120);
      const y = 90 + Math.random() * (H - 180);
      const isCorrect = i === 0;
      const label = isCorrect
        ? correctLabel
        : LABELS.filter(l => l !== correctLabel)[Math.floor(Math.random() * (LABELS.length - 1))];
      const hue = worldCtx.neonPanic ? Math.random() * 360 : (isCorrect ? 120 : 0);
      this.items.push({
        x, y, r: 24, label, isCorrect,
        col: isCorrect ? '#00ff88' : `hsl(${hue},80%,55%)`,
        wobble: Math.random() * Math.PI * 2,
      });
    }
    this.items.sort(() => Math.random() - 0.5);
  }

  update(dt, input, player, worldCtx) {
    if (worldCtx.timeFrozen) return { done: false };
    if (this._flashTimer > 0) { this._flashTimer -= dt; return { done: false }; }

    if (input.mouse.justDown) {
      // Convert mouse client coords to canvas-pixel coords for accurate hit testing
      const { cx: mx, cy: my } = this._canvasCoords(input.mouse.x, input.mouse.y);
      for (const item of this.items) {
        const dist = Math.hypot(mx - item.x, my - item.y);
        if (dist <= item.r + 6) {
          if (item.isCorrect) {
            Audio.coin();
            this._score++;
            this._round++;
            this._flashColor = '#00ff88'; this._flashTimer = 0.3;
            // Must complete ALL rounds — no early win
            if (this._round >= this._roundsNeeded) return { done: true, won: true };
            setTimeout(() => this._spawnRound(worldCtx), 300);
          } else {
            Audio.hit();
            this._flashColor = '#ff2244'; this._flashTimer = 0.4;
            return { done: true, won: false };
          }
          break;
        }
      }
    }
    return { done: false };
  }

  draw(renderer, player, worldCtx) {
    const { ctx, W, H } = renderer;
    renderer.drawGrid(0.08);

    if (this._flashTimer > 0 && this._flashColor) {
      ctx.fillStyle = `${this._flashColor}33`;
      ctx.fillRect(0, 0, W, H);
    }

    const t = Date.now() / 1000;
    for (const item of this.items) {
      const wb = Math.sin(t * 2 + item.wobble) * 3;
      ctx.shadowColor = item.col; ctx.shadowBlur = item.isCorrect ? 18 : 6;
      ctx.fillStyle = `${item.col}22`;
      ctx.beginPath(); ctx.arc(item.x, item.y + wb, item.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = item.col; ctx.lineWidth = item.isCorrect ? 2.5 : 1.5;
      ctx.beginPath(); ctx.arc(item.x, item.y + wb, item.r, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.font = '16px Share Tech Mono';
      ctx.fillStyle = item.isCorrect ? '#fff' : item.col;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(item.label, item.x, item.y + wb);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    // Target indicator (large, eye-catching)
    renderer.drawText(`FIND: ${this._targetLabel}`, W / 2, 48, { color: '#ffcc00', size: 20, align: 'center', font: 'display', glow: 14 });
    renderer.drawText(`FOUND: ${this._round}/${this._roundsNeeded}`, W / 2, H - 42, { color: '#00ff88', size: 14, align: 'center' });

    // Objective — 35% larger, bright cyan
    renderer.drawText(`CLICK ONLY THE MATCHING SYMBOL — WRONG CLICK = FAIL`, W / 2, H - 20,
      { color: '#00ffcc', size: 14, align: 'center', glow: 5 });
  }
}
