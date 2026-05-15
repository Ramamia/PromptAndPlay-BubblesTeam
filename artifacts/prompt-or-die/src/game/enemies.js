/** Three enemy types, each with unique behaviour */

class GlitchCube {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.vx = (Math.random() - 0.5) * 180;
    this.vy = (Math.random() - 0.5) * 180;
    this.size = 18;
    this.type = 'glitch';
    this.hp = 1;
    this._glitchT = 0;
  }

  update(dt, player, W, H) {
    this._glitchT += dt;
    // Chase when close
    const dx = player.x - this.x, dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 150) {
      const spd = 120;
      this.vx += (dx / dist) * spd * dt * 3;
      this.vy += (dy / dist) * spd * dt * 3;
    }
    // Clamp speed
    const mag = Math.hypot(this.vx, this.vy);
    if (mag > 200) { this.vx = this.vx / mag * 200; this.vy = this.vy / mag * 200; }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x < 0 || this.x > W)  this.vx *= -1;
    if (this.y < 0 || this.y > H)  this.vy *= -1;
    this.x = Math.max(0, Math.min(W, this.x));
    this.y = Math.max(0, Math.min(H, this.y));
  }

  draw(ctx) {
    const h = this.size / 2;
    const gx = Math.random() < 0.15 ? (Math.random() - 0.5) * 6 : 0;
    const gy = Math.random() < 0.15 ? (Math.random() - 0.5) * 6 : 0;
    ctx.shadowColor = '#ff2244'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff2244';
    ctx.fillRect(this.x + gx - h, this.y + gy - h, this.size, this.size);
    ctx.fillStyle = '#fff';
    ctx.fillRect(this.x + gx - h + 3, this.y + gy - h + 3, 4, 4);
    ctx.shadowBlur = 0;
  }
}

class ErrorFace {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.size = 22;
    this.type = 'error';
    this.hp = 1;
    this._blink = 0;
  }

  update(dt, player, W, H) {
    this._blink += dt;
    // Direct chase, slow
    const dx = player.x - this.x, dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const spd = 80;
    this.vx += (dx / dist * spd - this.vx) * dt * 3;
    this.vy += (dy / dist * spd - this.vy) * dt * 3;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = Math.max(0, Math.min(W, this.x));
    this.y = Math.max(0, Math.min(H, this.y));
  }

  draw(ctx) {
    const r = this.size / 2;
    ctx.shadowColor = '#ffcc00'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#1a1000';
    ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffcc00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    // Face
    const blink = Math.sin(this._blink * 4) > 0.9;
    if (!blink) {
      ctx.fillStyle = '#ff2244';
      ctx.fillRect(this.x - 7, this.y - 6, 4, 5);
      ctx.fillRect(this.x + 3, this.y - 6, 4, 5);
    }
    // Angry brow
    ctx.strokeStyle = '#ffcc00'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(this.x - 8, this.y - 10); ctx.lineTo(this.x - 2, this.y - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(this.x + 8, this.y - 10); ctx.lineTo(this.x + 2, this.y - 8); ctx.stroke();
    // Mouth
    ctx.beginPath(); ctx.arc(this.x, this.y + 5, 5, 0.2, Math.PI - 0.2, true); ctx.stroke();
  }
}

class CorruptedDrone {
  constructor(x, y) {
    this.x = x; this.y = y;
    this._angle = Math.random() * Math.PI * 2;
    this._radius = 80 + Math.random() * 60;
    this._centerX = x; this._centerY = y;
    this._speed = 1.5 + Math.random();
    this.size = 14;
    this.type = 'drone';
    this.hp = 1;
    // Projectile list
    this.projectiles = [];
    this._shootTimer = 2 + Math.random() * 2;
  }

  update(dt, player, W, H) {
    // Orbit
    this._angle += this._speed * dt;
    // Drift center toward player slowly
    const dx = player.x - this._centerX, dy = player.y - this._centerY;
    this._centerX += dx * dt * 0.15;
    this._centerY += dy * dt * 0.15;
    this._centerX = Math.max(60, Math.min(W - 60, this._centerX));
    this._centerY = Math.max(60, Math.min(H - 60, this._centerY));
    this.x = this._centerX + Math.cos(this._angle) * this._radius;
    this.y = this._centerY + Math.sin(this._angle) * this._radius;

    // Shoot at player
    this._shootTimer -= dt;
    if (this._shootTimer <= 0) {
      this._shootTimer = 2.5 + Math.random() * 1.5;
      const d = Math.hypot(player.x - this.x, player.y - this.y) || 1;
      this.projectiles.push({
        x: this.x, y: this.y,
        vx: (player.x - this.x) / d * 140,
        vy: (player.y - this.y) / d * 140,
        life: 3,
      });
    }

    // Update projectiles
    for (const p of this.projectiles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    }
    this.projectiles = this.projectiles.filter(p => p.life > 0 && p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H);
  }

  draw(ctx) {
    // Projectiles
    for (const p of this.projectiles) {
      ctx.fillStyle = '#cc44ff';
      ctx.shadowColor = '#cc44ff'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    // Drone body
    const r = this.size / 2;
    ctx.fillStyle = '#1a0030';
    ctx.shadowColor = '#cc44ff'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#cc44ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    // Rotors (simple lines)
    ctx.strokeStyle = 'rgba(204,68,255,0.5)'; ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const a = this._angle + i * Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r);
      ctx.lineTo(this.x + Math.cos(a) * (r + 8), this.y + Math.sin(a) * (r + 8));
      ctx.stroke();
    }
  }

  hitsPlayer(player) {
    // Drone body
    if (player.hitTest(this.x, this.y, this.size / 2)) return true;
    // Projectiles
    for (const p of this.projectiles) {
      if (player.hitTest(p.x, p.y, 4)) return true;
    }
    return false;
  }
}

export function spawnEnemies(count, types, W, H) {
  const enemies = [];
  const margin = 60;
  for (let i = 0; i < count; i++) {
    const type = types[i % types.length];
    let x, y;
    do {
      x = margin + Math.random() * (W - margin * 2);
      y = margin + Math.random() * (H - margin * 2);
    } while (Math.hypot(x - W/2, y - H/2) < 120); // not too close to centre

    if (type === 'glitch') enemies.push(new GlitchCube(x, y));
    else if (type === 'error') enemies.push(new ErrorFace(x, y));
    else enemies.push(new CorruptedDrone(x, y));
  }
  return enemies;
}

export function updateEnemies(enemies, dt, player, W, H) {
  for (const e of enemies) e.update(dt, player, W, H);
}

export function drawEnemies(enemies, ctx) {
  for (const e of enemies) e.draw(ctx);
}

export function checkEnemyCollisions(enemies, player) {
  if (player.invincible || player.shielded || !player.alive) return false;
  for (const e of enemies) {
    if (e.type === 'drone') {
      if (e.hitsPlayer(player)) return true;
    } else if (player.hitTest(e.x, e.y, e.size / 2)) {
      return true;
    }
  }
  return false;
}
