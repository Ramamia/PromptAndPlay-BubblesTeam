import { Audio } from '../engine/audio.js';

/**
 * Obedience Protocol — Simon Says / Reaction
 * Commands appear on screen. Only obey if prefixed with "AI SAYS:".
 * Press correct key when commanded, stay still when not commanded.
 * Success: 8 correct responses. Fail: 3 errors (hazard hits).
 */

const COMMANDS = ['LEFT', 'RIGHT', 'UP', 'DOWN', 'STILL'];
const COMMAND_KEYS = {
  LEFT:  ['ArrowLeft'],
  RIGHT: ['ArrowRight'],
  UP:    ['ArrowUp'],
  DOWN:  ['ArrowDown'],
  STILL: [],
};

export class ObedienceMicrogame {
  get title() { return 'OBEY AI SAYS!'; }

  init(player, W, H, ruleset, worldCtx) {
    this.W = W; this.H = H;
    this.player = player;
    player.reset(W, H);
    player.frozen = true;

    this._phase = 'waiting';
    this._phaseTimer = 0.4;
    this._aiSays = false;
    this._command = null;
    this._commandTimer = 0;
    this._REACTION_WINDOW = 1.6;
    this._hazards = [];
    this._failures = 0;
    this._MAX_FAILURES = 3;
    this._successes = 0;
    this._GOAL = 8;
    this._acted = false;
    this._done = false;
    this._won = false;
    this._prevKeys = {};
    this._feedback = null;
    this._feedbackTimer = 0;
  }

  update(dt, inputSys, player, worldCtx) {
    if (this._done) return { done: true, won: this._won };

    // Move hazards
    for (const h of this._hazards) {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
    }
    this._hazards = this._hazards.filter(
      h => h.x > -30 && h.x < this.W + 30 && h.y > -30 && h.y < this.H + 30
    );

    // Hazard collision
    for (let i = this._hazards.length - 1; i >= 0; i--) {
      const h = this._hazards[i];
      const dx = Math.abs(player.x - h.x), dy = Math.abs(player.y - h.y);
      if (dx < 18 && dy < 18) {
        this._hazards.splice(i, 1);
        this._recordFailure('OUCH!');
        player.activateGlitch(0.5);
        if (this._done) return { done: true, won: false };
      }
    }

    if (this._feedbackTimer > 0) this._feedbackTimer -= dt;

    if (this._phase === 'waiting') {
      this._phaseTimer -= dt;
      if (this._phaseTimer <= 0) this._spawnCommand();
      return { done: false };
    }

    if (this._phase === 'showing') {
      this._commandTimer -= dt;

      // Detect any movement key press (just-pressed logic via state diff)
      const anyMove = inputSys.pressed('ArrowLeft') || inputSys.pressed('ArrowRight') ||
                      inputSys.pressed('ArrowUp')   || inputSys.pressed('ArrowDown');

      if (anyMove && !this._acted) {
        this._acted = true;
        if (this._command === 'STILL') {
          // STILL command: any movement is wrong
          if (this._aiSays) {
            this._recordFailure('YOU MOVED!');
          } else {
            this._recordSuccess('SMART!');
          }
        } else {
          // Check if they pressed the right key
          const keys = COMMAND_KEYS[this._command];
          const correctKey = keys.some(k => inputSys.pressed(k));
          if (!this._aiSays) {
            // Acted without AI Says → wrong
            this._recordFailure('NO AI SAYS!');
          } else if (correctKey) {
            this._recordSuccess('CORRECT!');
          } else {
            // Wrong direction
            this._recordFailure('WRONG KEY!');
          }
        }
        if (this._done) return { done: true, won: this._won };
      }

      if (this._commandTimer <= 0) {
        // Time expired without action
        if (!this._acted) {
          if (this._aiSays && this._command !== 'STILL') {
            // Should have acted
            this._recordFailure('TOO SLOW!');
          } else if (this._aiSays && this._command === 'STILL') {
            // Correctly stayed still
            this._recordSuccess('STILL! NICE!');
          } else {
            // No AI Says, correctly stayed still
            this._recordSuccess('RESISTED!');
          }
        }
        if (this._done) return { done: true, won: this._won };
        this._phase = 'waiting';
        this._phaseTimer = 0.5;
      }
    }

    return { done: false };
  }

  _spawnCommand() {
    this._aiSays = Math.random() < 0.55;
    this._command = COMMANDS[Math.floor(Math.random() * COMMANDS.length)];
    this._phase = 'showing';
    this._commandTimer = this._REACTION_WINDOW;
    this._acted = false;
    Audio.binary();
  }

  _recordSuccess(msg) {
    this._successes++;
    this._feedback = { text: msg, color: '#00ff88', positive: true };
    this._feedbackTimer = 0.7;
    Audio.coin();
    if (this._successes >= this._GOAL) {
      this._won = true;
      this._done = true;
    }
  }

  _recordFailure(msg) {
    this._failures++;
    this._feedback = { text: msg, color: '#ff2244', positive: false };
    this._feedbackTimer = 0.7;
    this._spawnHazard();
    Audio.hit();
    if (this._failures >= this._MAX_FAILURES) {
      this._won = false;
      this._done = true;
    }
  }

  _spawnHazard() {
    const side = Math.floor(Math.random() * 4);
    const spd = 210 + this._successes * 8;
    let x, y, vx = 0, vy = 0;
    if (side === 0) { x = -10; y = Math.random() * this.H; vx = spd; }
    else if (side === 1) { x = this.W + 10; y = Math.random() * this.H; vx = -spd; }
    else if (side === 2) { x = Math.random() * this.W; y = -10; vy = spd; }
    else { x = Math.random() * this.W; y = this.H + 10; vy = -spd; }
    this._hazards.push({ x, y, vx, vy });
  }

  draw(renderer, player, worldCtx) {
    const { ctx, W, H } = renderer;
    const cx = W / 2, cy = H / 2;

    renderer.drawGrid(0.05);

    // Score bar
    renderer.drawText(
      `✓ ${this._successes}/${this._GOAL}   ✗ ${this._failures}/${this._MAX_FAILURES}`,
      cx, 36, { align: 'center', color: '#00ccff', size: 20, font: 'display' }
    );

    // Command display box
    if (this._phase === 'showing') {
      const boxW = Math.min(480, W * 0.85), boxH = 150;
      const bx = cx - boxW / 2, by = cy - boxH / 2 - 30;

      // Box BG
      ctx.fillStyle = this._aiSays ? 'rgba(0,30,10,0.94)' : 'rgba(30,0,0,0.94)';
      ctx.strokeStyle = this._aiSays ? '#00ff88' : '#ff2244';
      ctx.lineWidth = 3;
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeRect(bx, by, boxW, boxH);

      // Corner decorations
      const corners = [[bx, by], [bx + boxW, by], [bx, by + boxH], [bx + boxW, by + boxH]];
      corners.forEach(([cx2, cy2]) => {
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fillRect(cx2 - 4, cy2 - 4, 8, 8);
      });

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // AI SAYS prefix
      if (this._aiSays) {
        ctx.fillStyle = '#00ff88';
        ctx.font = 'bold 18px Share Tech Mono';
        ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 12;
        ctx.fillText('[ AI SAYS: ]', cx, by + 38);
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = '#ff6644';
        ctx.font = 'bold 18px Share Tech Mono';
        ctx.fillText('[ ??? ]', cx, by + 38);
      }

      // The command
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.min(44, W * 0.06)}px Orbitron`;
      ctx.shadowColor = this._aiSays ? '#00ff88' : '#ff4444';
      ctx.shadowBlur = 20;
      const cmdText = this._command === 'STILL' ? 'STAY STILL' : `PRESS ${this._command}`;
      ctx.fillText(cmdText, cx, by + 100);
      ctx.shadowBlur = 0;

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

      // Reaction timer bar
      const frac = this._commandTimer / this._REACTION_WINDOW;
      const barW = Math.min(320, W * 0.6);
      const barY = cy + 60;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(cx - barW / 2, barY, barW, 10);
      const barColor = frac > 0.5 ? '#00ff88' : frac > 0.25 ? '#ffcc00' : '#ff2244';
      ctx.fillStyle = barColor;
      ctx.fillRect(cx - barW / 2, barY, barW * frac, 10);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - barW / 2, barY, barW, 10);

    } else {
      // Waiting phase
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = `rgba(0,255,136,${0.3 + 0.3 * Math.sin(Date.now() * 0.005)})`;
      ctx.font = '20px Share Tech Mono';
      ctx.fillText('NEXT COMMAND INCOMING...', cx, cy);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    // Hazards
    for (const h of this._hazards) {
      ctx.save();
      ctx.shadowColor = '#ff2244'; ctx.shadowBlur = 14;
      ctx.fillStyle = '#ff2244';
      ctx.fillRect(h.x - 10, h.y - 10, 20, 20);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffaaaa';
      ctx.fillRect(h.x - 6, h.y - 6, 6, 6);
      ctx.restore();
    }

    // Feedback flash
    if (this._feedbackTimer > 0 && this._feedback) {
      const alpha = this._feedbackTimer / 0.7;
      ctx.fillStyle = `rgba(${this._feedback.color === '#00ff88' ? '0,255,136' : '255,34,68'},${alpha * 0.12})`;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = this._feedback.color;
      ctx.font = 'bold 32px Orbitron';
      ctx.globalAlpha = alpha;
      ctx.fillText(this._feedback.text, cx, cy - 120);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    // Failure pips
    const pipY = H - 28;
    for (let i = 0; i < this._MAX_FAILURES; i++) {
      ctx.fillStyle = i < this._failures ? '#ff2244' : 'rgba(255,34,68,0.2)';
      ctx.beginPath();
      ctx.arc(cx - 24 + i * 24, pipY, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player
    player.draw(ctx);
  }
}
