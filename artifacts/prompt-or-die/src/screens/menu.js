import { Audio } from '../engine/audio.js';

export class MenuScreen {
  constructor(renderer) {
    this.r = renderer;
    this._t = 0;
    this._droneStarted = false;
    this._particles = Array.from({ length: 25 }, () => ({
      x: Math.random() * 800, y: Math.random() * 500,
      vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30,
      size: 1 + Math.random() * 2, col: `hsl(${Math.random() * 60 + 120},100%,60%)`,
    }));
  }

  enter() {
    this._t = 0;
    this._droneStarted = false;
    // Slight delay before starting drone so AudioContext is unlocked
    setTimeout(() => {
      Audio.menuDrone();
      this._droneStarted = true;
    }, 300);
  }

  exit() {
    Audio.stopMenuDrone();
    this._droneStarted = false;
  }

  update(dt) { this._t += dt; }

  draw() {
    const { r } = this;
    const { ctx, W, H } = r;
    r.beginFrame(0.016);

    // Background particles
    for (const p of this._particles) {
      p.x += p.vx * 0.016; p.y += p.vy * 0.016;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
      ctx.fillStyle = p.col;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    r.drawGrid(0.08);

    // Title
    const wobble = Math.sin(this._t * 1.5) * 2;
    ctx.save();
    ctx.translate(0, wobble);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 clamp(28px,5vw,52px) Orbitron, monospace`;
    const grd = ctx.createLinearGradient(W/2 - 200, 0, W/2 + 200, 0);
    grd.addColorStop(0, '#00ff88'); grd.addColorStop(0.5, '#00ccff'); grd.addColorStop(1, '#cc44ff');
    ctx.fillStyle = grd;
    ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 30;
    ctx.fillText('PROMPT OR DIE', W / 2, H / 2 - 60);
    ctx.shadowBlur = 0;
    ctx.restore();

    // Tagline — 40% larger than original (13px → 18px)
    ctx.textAlign = 'center';
    ctx.font = '18px Share Tech Mono';
    ctx.fillStyle = 'rgba(0,255,136,0.75)';
    ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 8;
    ctx.fillText('an angry AI is rewriting the game rules while you play', W / 2, H / 2 - 18);
    ctx.shadowBlur = 0;

    // Blinking START
    if (Math.floor(this._t * 2) % 2 === 0) {
      ctx.font = '14px Orbitron';
      ctx.fillStyle = '#fff';
      ctx.shadowColor = '#00ccff'; ctx.shadowBlur = 14;
      ctx.fillText('PRESS SPACE OR CLICK TO START', W / 2, H / 2 + 30);
      ctx.shadowBlur = 0;
    }

    // Controls — 50% larger (11px → 17px), bright #00ffcc
    ctx.font = '17px Share Tech Mono';
    ctx.fillStyle = '#00ffcc';
    ctx.shadowColor = '#00ffcc'; ctx.shadowBlur = 6;
    ctx.fillText('WASD / ARROWS = MOVE  ·  TYPE PROMPTS EVERY 3 ROUNDS TO CHEAT (badly)', W / 2, H / 2 + 72);
    ctx.shadowBlur = 0;

    // ESC hint
    ctx.font = '11px Share Tech Mono';
    ctx.fillStyle = 'rgba(0,255,204,0.4)';
    ctx.fillText('ESC = PAUSE DURING LEVELS', W / 2, H / 2 + 96);

    // Bottom credit
    ctx.font = '10px Share Tech Mono';
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillText('SYSTEM VERSION 0.99b  ·  BUGS ARE FEATURES', W / 2, H - 20);

    ctx.textAlign = 'left';
    r.endFrame(0.016, 0.05);
  }
}
