/**
 * Prompt or Die — entry point
 *
 * Wires together: GameLoop, StateMachine, Input, Player, Renderer, HUD.
 * Only the engine + a moving square are built here.
 * Microgame modules will be plugged in later via the state machine.
 */

import { GameLoop }     from './engine/loop.js';
import { StateMachine, STATE } from './engine/state.js';
import { Input }        from './engine/input.js';
import { Player }       from './game/player.js';
import { Renderer }     from './game/renderer.js';
import { HUD }          from './game/hud.js';

// ─── Constants ────────────────────────────────────────────────────────────────
const MICROGAME_DURATION = 12;   // seconds per round
const TRANSITION_DURATION = 2.5; // seconds between rounds
const PROMPT_EVERY_N_ROUNDS = 3; // player gets a prompt charge every N rounds
const STARTING_LIVES = 3;

// ─── Bootstrap ────────────────────────────────────────────────────────────────
const canvas   = document.getElementById('game-canvas');
const renderer = new Renderer(canvas);
const input    = new Input();
const hud      = new HUD();

// Player starts at centre; we'll set proper size after first resize
const player = new Player({ x: 400, y: 300, canvasWidth: 800, canvasHeight: 500 });

// Game state variables
let round          = 1;
let lives          = STARTING_LIVES;
let score          = 0;
let promptCharges  = 0;
let roundTimer     = MICROGAME_DURATION;
let transTimer     = 0;
let noiseIntensity = 0;

// Active modifiers set by the AI rule system (plugged in later per-microgame)
let activeModifiers = [];

// ─── Prompt command processor ─────────────────────────────────────────────────
const PROMPT_COMMANDS = {
  shield : () => { player.activateShield(5);  hud.showBanner('> SHIELD ACTIVE', { type: 'normal', duration: 1000 }); },
  freeze : () => { noiseIntensity = 0.8; setTimeout(() => noiseIntensity = 0, 3000); hud.showBanner('> FREEZE APPLIED', { duration: 1000 }); },
  gun    : () => { hud.showBanner('> SORRY, GUN NOT FOUND IN THIS BUILD', { type: 'warning', duration: 1500 }); },
  fast   : () => { player.speed = 380; setTimeout(() => player.speed = 220, 4000); hud.showBanner('> SPEED BOOST', { duration: 1000 }); },
  slow   : () => { player.speed = 80;  setTimeout(() => player.speed = 220, 4000); hud.showBanner('> SLOWED.', { type: 'warning', duration: 1000 }); },
  glitch : () => { player.activateGlitch(2); hud.showBanner('> GLITCH INDUCED', { type: 'danger', duration: 1000 }); },
};

function handlePromptSubmit() {
  const cmd = hud.getPromptValue();
  hud.clearPromptInput();
  if (promptCharges <= 0) return;

  const handler = PROMPT_COMMANDS[cmd];
  if (handler) {
    promptCharges--;
    hud.setCharges(promptCharges);
    handler();
  } else {
    hud.showBanner(`> UNKNOWN COMMAND: "${cmd}"`, { type: 'danger', duration: 1200 });
  }
}

// Wire up prompt input
document.getElementById('prompt-input').addEventListener('keydown', (e) => {
  if (e.code === 'Enter') handlePromptSubmit();
  e.stopPropagation(); // don't let input keys reach game controls
});

// ─── State Machine Handlers ───────────────────────────────────────────────────
const sm = new StateMachine();

// ── START ──
sm.register(STATE.START, {
  enter() {
    hud.hideBanner();
    hud.hidePromptBar();
    hud.setRound(round);
    hud.setLives(lives);
    hud.setScore(score);
    player.reset(renderer.width || 800, renderer.height || 500);
  },
  update(dt) {
    player.update(dt, { x: 0, y: 0 });
    if (input.pressed('Enter') || input.pressed('Space')) {
      sm.transition(STATE.PLAYING);
    }
  },
});

// ── PLAYING ──
sm.register(STATE.PLAYING, {
  enter() {
    roundTimer = MICROGAME_DURATION;
    noiseIntensity = 0;
    // Prompt bar appears if the player has charges
    if (promptCharges > 0) hud.showPromptBar(promptCharges);
    hud.hideBanner();
  },
  update(dt) {
    roundTimer -= dt;

    // Timer-based noise ramp as pressure builds
    const urgency = 1 - roundTimer / MICROGAME_DURATION;
    noiseIntensity = Math.max(0, urgency - 0.6) * 0.8;

    if (roundTimer <= 0) {
      // Survived!
      score += 100 + Math.floor(roundTimer * 0) + round * 10;
      hud.setScore(score);
      sm.transition(STATE.TRANSITION, { survived: true });
    }

    const move = input.getMovement();
    player.update(dt, move);
  },
  exit() {
    hud.hidePromptBar();
  },
});

// ── TRANSITION ──
sm.register(STATE.TRANSITION, {
  enter({ survived } = {}) {
    transTimer = TRANSITION_DURATION;
    if (survived) {
      hud.showBanner('SURVIVED', { duration: 0, type: 'normal' });
    } else {
      lives--;
      hud.setLives(lives);
      if (lives <= 0) {
        sm.transition(STATE.GAME_OVER);
        return;
      }
      hud.showBanner('TERMINATED', { duration: 0, type: 'danger' });
    }
    player.frozen = true;
    noiseIntensity = 0.5;
  },
  update(dt) {
    transTimer -= dt;
    noiseIntensity = Math.max(0, noiseIntensity - dt * 0.4);
    if (transTimer <= 0) {
      round++;
      // Award prompt charge every N rounds
      if (round % PROMPT_EVERY_N_ROUNDS === 0) {
        promptCharges++;
        hud.showBanner(`PROMPT CHARGE EARNED (${promptCharges})`, { duration: 1800, type: 'normal' });
      }
      hud.setRound(round);
      player.frozen = false;
      player.reset(renderer.width, renderer.height);
      sm.transition(STATE.PLAYING);
    }
  },
});

// ── GAME OVER ──
sm.register(STATE.GAME_OVER, {
  enter() {
    noiseIntensity = 0.9;
    hud.showBanner(`SYSTEM FAILURE\nSCORE: ${score}`, { duration: 0, type: 'danger' });
    player.frozen = true;
  },
  update(dt) {
    noiseIntensity = Math.min(1, noiseIntensity + dt * 0.02);
    if (input.pressed('Enter') || input.pressed('Space')) {
      // Reset everything
      round = 1;
      lives = STARTING_LIVES;
      score = 0;
      promptCharges = 0;
      hud.setRound(round);
      hud.setLives(lives);
      hud.setScore(score);
      player.frozen = false;
      player.reset(renderer.width, renderer.height);
      sm.transition(STATE.START);
    }
  },
});

// ─── Resize handler ───────────────────────────────────────────────────────────
function handleResize() {
  // Match canvas to the wrapper area (minus HUD bars)
  const hudH = document.getElementById('hud').offsetHeight;
  const promptH = document.getElementById('prompt-bar').classList.contains('hidden')
    ? 0 : document.getElementById('prompt-bar').offsetHeight;

  const wrapper = document.getElementById('game-wrapper');
  canvas.style.width  = wrapper.clientWidth  + 'px';
  canvas.style.height = (wrapper.clientHeight - hudH - promptH) + 'px';
  canvas.style.marginTop = hudH + 'px';

  renderer.resize();
  player.canvasWidth  = renderer.width;
  player.canvasHeight = renderer.height;
}

window.addEventListener('resize', handleResize);
handleResize();

// ─── Start ────────────────────────────────────────────────────────────────────
sm.transition(STATE.START);

const loop = new GameLoop({
  update(dt) {
    input.update();
    sm.update(dt);
  },
  render() {
    renderer.clear();
    renderer.drawGrid(0.5);

    // Draw player
    player.draw(renderer.ctx);

    // Timer (only when playing)
    if (sm.current === STATE.PLAYING) {
      renderer.drawTimer(roundTimer, MICROGAME_DURATION);
    }

    // Start screen overlay
    if (sm.current === STATE.START) {
      renderer.drawCenterText('PROMPT OR DIE', {
        color: '#00ff88',
        size: 38,
        sub: 'PRESS ENTER OR SPACE TO START  ·  WASD / ARROWS TO MOVE',
      });
    }

    // Active modifier labels (top-left info)
    if (activeModifiers.length > 0) {
      activeModifiers.forEach((mod, i) => {
        renderer.drawCornerWarning(`⚡ ${mod}`, '#ffaa00');
      });
    }

    // CRT effects
    renderer.drawScanlines(0.016);
    renderer.drawNoise(noiseIntensity);
  },
});

loop.start();
