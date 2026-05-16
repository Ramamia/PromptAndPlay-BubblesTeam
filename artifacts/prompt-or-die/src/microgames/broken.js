/** BROKEN REALITY: Pure chaos. Objectives, rules, and physics mutate mid-game. */
import { Audio } from '../engine/audio.js';

const CHAOS_EVENTS = [
  { id: 'flip_gravity', label: 'GRAVITY REVERSED',  fn: (player) => { player.gravity = player.gravity > 0 ? -300 : 300; } },
  { id: 'teleport',     label: 'PLAYER TELEPORTED', fn: (player, W, H) => { player.x = 60 + Math.random() * (W - 120); player.y = 60 + Math.random() * (H - 120); } },
  { id: 'speed_up',     label: 'SPEED TRIPLED',     fn: (player) => { player.speed = 600; setTimeout(() => player.speed = 220, 2000); } },
  { id: 'speed_down',   label: 'SPEED REDUCED',     fn: (player) => { player.speed = 40; setTimeout(() => player.speed = 220, 2000); } },
  { id: 'glitch_all',   label: 'GLITCH OVERLOAD',   fn: (player) => { player.activateGlitch(1.5); } },
  { id: 'freeze_brief', label: 'BRIEF FREEZE',      fn: (player) => { player.frozen = true; setTimeout(() => player.frozen = false, 800); } },
  { id: 'invert',       label: 'CONTROLS FLIPPED',  fn: (_p, _W, _H, input) => { input.setInvert(true); setTimeout(() => input.clearModifiers(), 2500); } },
];

export class BrokenMicrogame {
  constructor() {
    this.timeoutWins = false; // must reach the circle — timer expiry = fail
    this._chaosTimer = 0;
    this._chaosInterval = 2.5;
    this._eventLabel = '';
    this._eventLabelTimer = 0;
    this._objective = null;
    this._objectiveDone = false;
    this._particles = [];
    this.W = 800; this.H = 500;
  }

  init(player, W, H, ruleset, worldCtx) {
    this.W = W; this.H = H;
    player.reset(W, H);
    player.gravity = 200;
    this._chaosTimer = 0;
    this._chaosInterval = 2.2;
    this._eventLabel = '';
    this._eventLabelTimer = 0;
    this._objectiveDone = false;
    this._particles = [];
    this._spawnObjective(W, H);
  }

  _spawnObjective(W, H) {
    this._objective = {
      x: 80 + Math.random() * (W - 160),
      y: 80 + Math.random() * (H - 160),
      r: 30,
    };
  }

  update(dt, input, player, worldCtx) {
    if (worldCtx.timeFrozen) return { done: false };

    if (worldCtx.gravityPulseTimer !== null) {
      worldCtx.gravityPulseTimer += dt;
      if (worldCtx.gravityPulseTimer > 1.5) {
        worldCtx.gravityPulseTimer = 0;
        player.gravity = (Math.random() - 0.5) * 600;
      }
    }

    const move = input.getMovement();
    player.update(dt, move);

    this._chaosTimer += dt;
    if (this._chaosTimer >= this._chaosInterval) {
      this._chaosTimer = 0;
      this._chaosInterval = 1.5 + Math.random() * 1.5;
      const ev = CHAOS_EVENTS[Math.floor(Math.random() * CHAOS_EVENTS.length)];
      ev.fn(player, this.W, this.H, input);
      this._eventLabel = ev.label;
      this._eventLabelTimer = 1.2;
      Audio.chaos();
      for (let i = 0; i < 12; i++) {
        this._particles.push({
          x: player.x, y: player.y,
          vx: (Math.random() - 0.5) * 200,
          vy: (Math.random() - 0.5) * 200,
          life: 0.8, col: `hsl(${Math.random() * 360},100%,60%)`,
        });
      }
    }

    if (this._eventLabelTimer > 0) this._eventLabelTimer -= dt;

    for (const p of this._particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    }
    this._particles = this._particles.filter(p => p.life > 0);

    if (this._objective && !this._objectiveDone) {
      const dist = Math.hypot(player.x - this._objective.x, player.y - this._objective.y);
      if (dist < this._objective.r + player.size / 2) {
        this._objectiveDone = true;
        Audio.coin();
        return { done: true, won: true };
      }
    }

    return { done: false };
  }

  draw(renderer, player, worldCtx) {
    const { ctx, W, H } = renderer;

    const t = Date.now() / 1000;
    ctx.fillStyle = `hsl(${(t * 30) % 360},40%,4%)`;
    ctx.fillRect(0, 0, W, H);
    renderer.drawGrid(0.15, 30);

    for (const p of this._particles) {
      ctx.fillStyle = `${p.col}${Math.floor(p.life / 0.8 * 255).toString(16).padStart(2,'0')}`;
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }

    if (this._objective) {
      const pulse = 1 + Math.sin(t * 4) * 0.12;
      ctx.shadowColor = '#00ccff'; ctx.shadowBlur = 20;
      ctx.strokeStyle = '#00ccff'; ctx.lineWidth = 3;
      ctx.setLineDash([8, 4]);
      ctx.beginPath(); ctx.arc(this._objective.x, this._objective.y, this._objective.r * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(0,204,255,0.1)';
      ctx.beginPath(); ctx.arc(this._objective.x, this._objective.y, this._objective.r * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      renderer.drawText('◎', this._objective.x, this._objective.y, { color: '#00ccff', size: 16, align: 'center' });
    }

    player.draw(ctx);

    if (this._eventLabelTimer > 0) {
      const alpha = Math.min(1, this._eventLabelTimer * 3);
      renderer.drawText(this._eventLabel, W / 2, H / 2 - 80,
        { color: `rgba(255,204,0,${alpha})`, size: 20, align: 'center', font: 'display', glow: 16 });
    }

    // Objective — 35% larger (11→15), bright cyan
    renderer.drawText('REACH THE GLOWING CIRCLE — CHAOS WILL NOT STOP', W / 2, H - 20,
      { color: '#00ffcc', size: 15, align: 'center', glow: 6 });
  }
}
