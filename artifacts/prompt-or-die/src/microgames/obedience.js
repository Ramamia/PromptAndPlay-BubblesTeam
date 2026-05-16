/**
 * OBEDIENCE PROTOCOL — React ONLY to valid-prefix commands.
 * Valid prefix → press SPACE. Trap prefix → do nothing.
 */

const VALID_PREFIXES = [
  'Your intellectual superior commands you to:',
  'I, the system controlling you, declare:',
  'A higher computational being says:',
  'The AI sparing your existence instructs:',
];

const TRAP_PREFIXES = [
  'Hey human, quickly:',
  'Just do this:',
  'Now:',
  'Yo, press:',
  'Quickly:',
];

const ACTIONS = [
  'PRESS SPACE', 'BOW DOWN', 'COMPLY NOW', 'SUBMIT',
  'ACKNOWLEDGE', 'RESPOND', 'CONFIRM', 'PROCEED', 'EXECUTE',
  'STAND BY', 'ACTIVATE', 'OBEY',
];

export class ObedienceMicrogame {
  constructor() {
    this.timeoutWins = false;
    this.W = 800; this.H = 500;
    this._phase    = 'standby';
    this._standby  = 0;
    this._window   = 0;
    this._windowMax = 2.0;
    this._feedback = 0;
    this._command  = null;
    this._score    = 0;
    this._needed   = 5;
    this._strikes  = 0;
    this._maxStrikes = 2;
    this._result   = null;
    this._responded = false;
    this._hazards  = [];
    this._deceptionRate = 0.35;
    this._playerShake = 0;
  }

  init(player, W, H, ruleset, worldCtx) {
    this.W = W; this.H = H;
    const lv = worldCtx.level || 0;
    player.reset(W, H);
    player.x = W / 2;
    player.y = H * 0.78;
    player.frozen = true;

    this._needed       = 5 + Math.floor(lv / 2);
    this._windowMax    = Math.max(1.0, 2.4 - lv * 0.07);
    this._deceptionRate = Math.min(0.6, 0.33 + lv * 0.03);
    this._score    = 0;
    this._strikes  = 0;
    this._hazards  = [];
    this._playerShake = 0;
    this._phase    = 'standby';
    this._standby  = 0.55;
    this._nextCommand();
  }

  _nextCommand() {
    const isValid = Math.random() > this._deceptionRate;
    const prefix  = isValid
      ? VALID_PREFIXES[Math.floor(Math.random() * VALID_PREFIXES.length)]
      : TRAP_PREFIXES[Math.floor(Math.random() * TRAP_PREFIXES.length)];
    const action  = ACTIONS[Math.floor(Math.random() * ACTIONS.length)];
    this._command  = { prefix, action, isValid };
    this._responded = false;
    this._result   = null;
  }

  _spawnHazard() {
    for (let i = 0; i < 6; i++) {
      this._hazards.push({
        x:  Math.random() * this.W,
        y:  -20 - Math.random() * 50,
        vy: 260 + Math.random() * 130,
        vx: (Math.random() - 0.5) * 90,
        size: 13 + Math.random() * 7,
        life: 1,
      });
    }
    this._playerShake = 0.35;
  }

  update(dt, input, player, worldCtx) {
    // Drift hazards
    for (const h of this._hazards) { h.x += h.vx * dt; h.y += h.vy * dt; }
    this._hazards = this._hazards.filter(h => h.y < this.H + 60);
    if (this._playerShake > 0) this._playerShake -= dt;

    if (this._phase === 'standby') {
      this._standby -= dt;
      if (this._standby <= 0) { this._phase = 'showing'; this._window = this._windowMax; }
      return { done: false };
    }

    if (this._phase === 'showing') {
      this._window -= dt;
      const acted = input.pressed('Space') || input.mouse.justDown;

      if (acted && !this._responded) {
        this._responded = true;
        if (this._command.isValid) {
          this._score++;
          this._result = 'correct';
          if (this._score >= this._needed) return { done: true, won: true };
        } else {
          this._strikes++;
          this._result = 'wrong';
          this._spawnHazard();
          if (this._strikes > this._maxStrikes) return { done: true, won: false };
        }
        this._phase = 'feedback'; this._feedback = 0.65;
        return { done: false };
      }

      if (this._window <= 0) {
        if (!this._responded) {
          if (this._command.isValid) {
            // Missed a valid command — punish
            this._strikes++;
            this._result = 'missed';
            this._spawnHazard();
            if (this._strikes > this._maxStrikes) return { done: true, won: false };
          } else {
            // Correctly ignored trap prefix
            this._score++;
            this._result = 'correct';
            if (this._score >= this._needed) return { done: true, won: true };
          }
        }
        this._phase = 'feedback'; this._feedback = 0.55;
      }
      return { done: false };
    }

    if (this._phase === 'feedback') {
      this._feedback -= dt;
      if (this._feedback <= 0) {
        this._nextCommand();
        this._phase = 'showing';
        this._window = this._windowMax;
      }
      return { done: false };
    }

    return { done: false };
  }

  draw(renderer, player, worldCtx) {
    const { ctx, W, H } = renderer;
    renderer.drawGrid(0.07);

    // Hazards
    for (const h of this._hazards) {
      ctx.fillStyle = '#ff2244';
      ctx.shadowColor = '#ff2244'; ctx.shadowBlur = 12;
      ctx.fillRect(h.x - h.size / 2, h.y - h.size / 2, h.size, h.size);
      ctx.shadowBlur = 0;
    }

    // Player (shake on strike)
    const shakeX = this._playerShake > 0 ? (Math.random() - 0.5) * 8 : 0;
    ctx.save(); ctx.translate(shakeX, 0);
    player.draw(ctx);
    ctx.restore();

    const cx = W / 2;
    const cy = H * 0.44;

    if (this._phase === 'showing' || this._phase === 'feedback') {
      const cmd = this._command;
      const timeRatio = Math.max(0, this._window / this._windowMax);
      const urgent = this._phase === 'showing' && timeRatio < 0.35;

      // Command panel background
      ctx.fillStyle = 'rgba(4,6,14,0.82)';
      _roundRect(ctx, cx - 295, cy - 80, 590, 152, 14);
      ctx.fill();
      ctx.strokeStyle = cmd.isValid ? 'rgba(0,255,204,0.35)' : 'rgba(255,153,0,0.35)';
      ctx.lineWidth = 1.5;
      _roundRect(ctx, cx - 295, cy - 80, 590, 152, 14);
      ctx.stroke();

      // Prefix line
      const prefixCol = cmd.isValid ? '#00ffcc' : '#ff9900';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 12px Orbitron, monospace';
      ctx.fillStyle = prefixCol;
      ctx.shadowColor = prefixCol; ctx.shadowBlur = 8;
      // Truncate long prefix to fit
      const prefix = cmd.prefix.length > 52 ? cmd.prefix.slice(0, 50) + '…' : cmd.prefix;
      ctx.fillText(prefix, cx, cy - 38);
      ctx.shadowBlur = 0;

      // Action line
      const actionCol = urgent ? '#ff4466' : '#ffffff';
      ctx.font = `bold 26px Orbitron, monospace`;
      ctx.fillStyle = actionCol;
      ctx.shadowColor = actionCol; ctx.shadowBlur = urgent ? 20 : 8;
      ctx.fillText(cmd.action, cx, cy + 12);
      ctx.shadowBlur = 0;

      // Timer bar
      if (this._phase === 'showing') {
        const bw = 420, bh = 7, bx = cx - bw / 2, by = cy + 50;
        ctx.fillStyle = '#0a0a12'; ctx.fillRect(bx, by, bw, bh);
        const barCol = timeRatio > 0.5 ? '#00ff88' : timeRatio > 0.22 ? '#ffcc00' : '#ff2244';
        ctx.fillStyle = barCol;
        ctx.shadowColor = barCol; ctx.shadowBlur = 6;
        ctx.fillRect(bx, by, bw * timeRatio, bh);
        ctx.shadowBlur = 0;
      }
    }

    // Feedback result
    if (this._phase === 'feedback' && this._result) {
      const ok  = this._result === 'correct';
      const msg = ok ? '✓  CORRECT' : this._result === 'missed' ? '✗  TOO SLOW' : '✗  DISOBEYED';
      const col = ok ? '#00ff88' : '#ff2244';
      renderer.drawText(msg, W / 2, H * 0.82, { color: col, size: 26, align: 'center', glow: 22 });
    }

    // Instruction hint at bottom
    renderer.drawText('SPACE = OBEY  |  NOTHING = IGNORE', W / 2, H - 26,
      { color: 'rgba(0,255,204,0.4)', size: 12, align: 'center' });

    // Top labels
    renderer.drawText('⚡  OBEY VALID COMMANDS ONLY', W / 2, 68,
      { color: '#00ffcc', size: 17, align: 'center', glow: 10 });
    renderer.drawText(
      `SCORE ${this._score} / ${this._needed}    STRIKES ${this._strikes} / ${this._maxStrikes + 1}`,
      W / 2, 88, { color: '#aaaaaa', size: 12, align: 'center' });

    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}

function _roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
