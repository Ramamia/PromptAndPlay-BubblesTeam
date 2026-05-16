/** SURVIVAL MODE: Enemies chase the player. Survive the timer. */
import { spawnEnemies, updateEnemies, drawEnemies, checkEnemyCollisions } from '../game/enemies.js';
import { Audio } from '../engine/audio.js';

const ENEMY_TYPES = ['glitch', 'error', 'drone'];

export class SurvivalMicrogame {
  constructor() {
    this.timeoutWins = true; // surviving the timer is a win
    this.enemies = [];
    this._hitCooldown = 0;
    this._waveTimer = 0;
    this._waveInterval = 6;
    this.W = 800; this.H = 500;
  }

  init(player, W, H, ruleset, worldCtx) {
    this.W = W; this.H = H;
    player.reset(W, H);
    const typeCount = 2 + (Math.floor((worldCtx.level || 0) / 3) % 2);
    const types = ENEMY_TYPES.slice().sort(() => Math.random() - 0.5).slice(0, typeCount);
    const count = 2 + Math.floor((worldCtx.level || 0) * 0.4);
    this.enemies = spawnEnemies(count, types, W, H);
    this._hitCooldown = 0;
    this._waveTimer = 0;
    this._waveInterval = 7;
  }

  update(dt, input, player, worldCtx) {
    if (worldCtx.timeFrozen) return { done: false };

    let move;
    if (worldCtx.spaceOnlyMode) {
      const pressed = input.pressed('Space');
      move = { x: pressed ? 1 : 0, y: 0 };
    } else {
      move = input.getMovement();
    }

    if (worldCtx.enemyCopyPlayer) {
      for (const e of this.enemies) {
        if (e.vx !== undefined) { e.vx += move.x * 80 * dt; e.vy += move.y * 80 * dt; }
      }
    }

    player.update(dt, move);
    updateEnemies(this.enemies, dt, player, this.W, this.H);

    if (worldCtx.spawnOnMove) {
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > 100 && Math.random() < dt * 0.8) {
        this.enemies.push(...spawnEnemies(1, ['glitch'], this.W, this.H));
      }
    }

    this._waveTimer += dt;
    if (this._waveTimer >= this._waveInterval) {
      this._waveTimer = 0;
      const t = Math.random() < 0.5 ? 'glitch' : 'error';
      this.enemies.push(...spawnEnemies(1, [t], this.W, this.H));
    }

    this._hitCooldown = Math.max(0, this._hitCooldown - dt);
    if (this._hitCooldown <= 0) {
      if (worldCtx.touchGood) {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if (player.hitTest(e.x, e.y, e.size / 2)) {
            player.activateShield(1.5);
            this.enemies.splice(i, 1);
            Audio.coin();
            this._hitCooldown = 0.3;
            break;
          }
        }
      } else if (checkEnemyCollisions(this.enemies, player)) {
        Audio.enemyHit();
        // Strict loss — no silent fallthrough
        return { done: true, won: false };
      }
    }

    if (worldCtx.stillDanger) {
      const spd = Math.hypot(player.vx, player.vy);
      if (spd < 15) {
        worldCtx._stillTimer = (worldCtx._stillTimer || 0) + dt;
        if (worldCtx._stillTimer > 2) return { done: true, won: false };
      } else {
        worldCtx._stillTimer = 0;
      }
    }

    return { done: false };
  }

  draw(renderer, player, worldCtx) {
    const { ctx, W, H } = renderer;
    renderer.drawGrid(0.1);
    drawEnemies(this.enemies, ctx);
    player.draw(ctx);

    if (worldCtx.touchGood) {
      renderer.drawText('TOUCHING ENEMIES HEALS YOU', W / 2, 56, { color: '#00ff88', size: 14, align: 'center', glow: 6 });
    }
    if (worldCtx.stillDanger && (worldCtx._stillTimer || 0) > 0.5) {
      renderer.drawText('KEEP MOVING!', W / 2, H - 50, { color: '#ff2244', size: 18, align: 'center', glow: 14 });
    }

    // Objective — 35% larger (11→15), bright cyan
    renderer.drawText('SURVIVE UNTIL THE TIMER RUNS OUT — DON\'T GET HIT', W / 2, H - 20,
      { color: '#00ffcc', size: 15, align: 'center', glow: 6 });
  }
}
