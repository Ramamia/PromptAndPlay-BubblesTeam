import { Audio } from '../engine/audio.js';

export class MenuScreen {
  constructor(renderer) {
    this.r = renderer;
    this._t = 0;
    this._droneStarted = false;
    this._glitchTimer = 0;
    this._glitchActive = false;
    this._particles = Array.from({ length: 25 }, () => ({
      x: Math.random() * 800, y: Math.random() * 500,
      vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30,
      size: 1 + Math.random() * 2, col: `hsl(${Math.random() * 60 + 120},100%,60%)`,
    }));
  }

  enter() {
    this._t = 0;
    this._droneStarted = false;
    this._glitchTimer = 0;
    this._glitchActive = false;
    setTimeout(() => {
      Audio.menuDrone();
      this._droneStarted = true;
    }, 300);
  }

  exit() {
    Audio.stopMenuDrone();
    this._droneStarted = false;
  }

  update(dt) {
    this._t += dt;
    // Random glitch bursts every ~2-4 seconds
    this._glitchTimer += dt;
    const interval = 2.2 + Math.sin(this._t * 0.7) * 1.2;
    if (this._glitchTimer > interval) {
      this._glitchTimer = 0;
      this._glitchActive = true;
      setTimeout(() => { this._glitchActive = false; }, 140);
    }
  }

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

    // Title — "BYTE BACK" with exaggerated glitch-shake
    const wobble = Math.sin(this._t * 1.5) * 2;
    const titleY = H / 2 - 60;
    ctx.save();
    ctx.translate(0, wobble);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 clamp(30px,5.5vw,56px) Orbitron, monospace`;

    const grd = ctx.createLinearGradient(W / 2 - 200, 0, W / 2 + 200, 0);
    grd.addColorStop(0, '#ff2244'); grd.addColorStop(0.3, '#ff8800');
    grd.addColorStop(0.6, '#00ccff'); grd.addColorStop(1, '#cc44ff');

    if (this._glitchActive) {
      // Chromatic aberration layers for glitch-shake burst
      const gOff = 5 + Math.random() * 6;
      const vOff = (Math.random() - 0.5) * 8;
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = '#ff2244';
      ctx.fillText('BYTE BACK', W / 2 + gOff, titleY + vOff);
      ctx.fillStyle = '#00ccff';
      ctx.fillText('BYTE BACK', W / 2 - gOff, titleY - vOff);
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = grd;
    ctx.shadowColor = '#ff4400'; ctx.shadowBlur = 38;
    ctx.fillText('BYTE BACK', W / 2, titleY);
    ctx.shadowBlur = 0;
    ctx.restore();

    // Tagline — 35% larger than original (13px base → 24px)
    ctx.textAlign = 'center';
    ctx.font = '24px Share Tech Mono';
    ctx.fillStyle = 'rgba(0,255,136,0.82)';
    ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 10;
    ctx.fillText('an angry AI is rewriting the game rules while you play', W / 2, H / 2 - 14);
    ctx.shadowBlur = 0;

    // Blinking START
    if (Math.floor(this._t * 2) % 2 === 0) {
      ctx.font = '15px Orbitron';
      ctx.fillStyle = '#fff';
      ctx.shadowColor = '#00ccff'; ctx.shadowBlur = 14;
      ctx.fillText('PRESS SPACE OR CLICK TO START', W / 2, H / 2 + 34);
      ctx.shadowBlur = 0;
    }

    // Controls hint
    ctx.font = '16px Share Tech Mono';
    ctx.fillStyle = '#00ffcc';
    ctx.shadowColor = '#00ffcc'; ctx.shadowBlur = 6;
    ctx.fillText('WASD / ARROWS = MOVE  ·  TYPE PROMPTS EVERY 3 ROUNDS TO CHEAT (badly)', W / 2, H / 2 + 76);
    ctx.shadowBlur = 0;

    // ESC hint — 50% bigger, high-contrast cyan
    ctx.font = '17px Share Tech Mono';
    ctx.fillStyle = '#00ffcc';
    ctx.shadowColor = '#00ffcc'; ctx.shadowBlur = 8;
    ctx.fillText('ESC = PAUSE DURING LEVELS', W / 2, H / 2 + 104);
    ctx.shadowBlur = 0;

    // Bottom credit
    ctx.font = '10px Share Tech Mono';
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillText('SYSTEM VERSION 0.99b  ·  BUGS ARE FEATURES', W / 2, H - 20);

    ctx.textAlign = 'left';
    r.endFrame(0.016, 0.05);
  }
}
