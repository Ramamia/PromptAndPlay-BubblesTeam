/**
 * PROMPT OR DIE — Main Orchestrator
 * Wires together: state machine, game loop, input, audio,
 * renderer, cutscene, menu, HUD, chaos engine, economy,
 * prompt system, microgame manager, result/shop/gameover screens.
 */
import { GameLoop }       from './engine/loop.js';
import { Input }          from './engine/input.js';
import { StateMachine, STATE } from './engine/state.js';
import { Audio }          from './engine/audio.js';
import { Renderer }       from './game/renderer.js';
import { Player }         from './game/player.js';
import { HUD }            from './game/hud.js';
import { Cutscene }       from './screens/cutscene.js';
import { MenuScreen }     from './screens/menu.js';
import { MicrogameManager } from './microgames/manager.js';
import { generateRuleset, applyRuleset } from './systems/chaos.js';
import { Economy, SHOP_ITEMS } from './systems/economy.js';
import { interpretPrompt, getAIPersonality, WIN_TAUNTS, LOSE_TAUNTS, GAMEOVER_TAUNTS } from './systems/prompt.js';

// ── Setup ──────────────────────────────────────────────────────────────────

const canvas   = document.getElementById('game-canvas');
const renderer = new Renderer(canvas);
const input    = new Input();
const player   = new Player();
const hud      = new HUD();
const cutscene = new Cutscene(renderer);
const menu     = new MenuScreen(renderer);
const mgr      = new MicrogameManager();
const economy  = new Economy();
const sm       = new StateMachine();

// World context — shared bag of modifier flags
const worldCtx = {
  level: 0,
  glitchLevel: 0,
  baseShake: 0,
  worldRotation: false, rotSpeed: 0,
  zoomBreathe: false,
  worldSlide: false,
  arenaShrink: false,
  neonPanic: false,
  enemyCopyPlayer: false,
  stillDanger: false,
  touchGood: false,
  spawnOnMove: false,
  timedItems: false,
  reverseTimer: false,
  iceMode: false,
  spaceOnlyMode: false,
  gravityPulseTimer: null,
  timeFrozen: false,
  _baseGlitch: 0,
  _stillTimer: 0,
};

let currentRuleset = null;
let levelTimer = 0;
let LEVEL_DURATION = 12;   // seconds per microgame
let announceTimer = 0;
const ANNOUNCE_DURATION = 2.2;
let resultAutoTimer = 0;
const RESULT_AUTO_DELAY = 3;
let promptBarShown = false;

// ── State Machine ───────────────────────────────────────────────────────────

sm.register(STATE.BOOT, {
  enter() {
    hud.hideAll();
    Audio.init();
    cutscene.reset();
    sm.transition(STATE.CUTSCENE);
  },
});

sm.register(STATE.CUTSCENE, {
  enter() {
    hud.hideAll();
    renderer.setZoom(1);
    renderer.setRotation(0);
  },
  update(dt) {
    cutscene.update(dt);
    if (cutscene.done) sm.transition(STATE.MENU);
  },
});

sm.register(STATE.MENU, {
  enter() {
    hud.hideAll();
    renderer.setZoom(1);
    renderer.setRotation(0);
    document.body.className = '';
    Audio.beep();
  },
  update(dt) {
    menu.update(dt);
    if (input.pressed('Space') || input.mouse.justDown) {
      Audio.init();
      economy.reset();
      worldCtx.level = 0;
      sm.transition(STATE.ANNOUNCE);
    }
  },
});

sm.register(STATE.ANNOUNCE, {
  enter() {
    hud.hideAll();
    worldCtx.level = worldCtx.level || 0;
    currentRuleset = generateRuleset(worldCtx.level);
    applyRuleset(currentRuleset, player, input, worldCtx);
    worldCtx._baseGlitch = worldCtx.glitchLevel;
    hud.showAnnounce(currentRuleset.announcement, currentRuleset.labels);
    Audio.chaos();
    announceTimer = 0;
  },
  update(dt) {
    announceTimer += dt;
    if (announceTimer >= ANNOUNCE_DURATION) sm.transition(STATE.MICROGAME);
  },
});

sm.register(STATE.MICROGAME, {
  enter() {
    hud.hideAnnounce();
    hud.hideResult();
    hud.hideShop();
    hud.showHUD();
    hud.setRound(worldCtx.level + 1);
    hud.setHearts(economy.hearts);
    hud.setCoins(economy.coins);

    renderer.resize();
    const W = renderer.W, H = renderer.H - 50; // subtract HUD
    player.frozen = false;
    player.gravity = 0;

    // Pick microgame
    mgr.pick(worldCtx.level);
    mgr.init(player, W, H, currentRuleset, worldCtx);
    levelTimer = 0;
    LEVEL_DURATION = Math.max(8, 14 - worldCtx.level * 0.3);

    // Prompt bar every 3 rounds
    if (economy.promptCharges > 0 && !promptBarShown) {
      promptBarShown = true;
      hud.showPromptBar(economy.promptCharges);
      setupPromptHandler();
    }
  },
  update(dt) {
    if (worldCtx.timeFrozen) {
      hud.setTimer(1 - levelTimer / LEVEL_DURATION);
      return;
    }

    const effectiveDt = worldCtx.reverseTimer ? -dt : dt;
    levelTimer += effectiveDt;
    const frac = 1 - (worldCtx.reverseTimer ? (LEVEL_DURATION - levelTimer) / LEVEL_DURATION : levelTimer / LEVEL_DURATION);
    hud.setTimer(Math.max(0, Math.min(1, worldCtx.reverseTimer ? levelTimer / LEVEL_DURATION : 1 - levelTimer / LEVEL_DURATION)));
    hud.setCoins(economy.coins);
    hud.setHearts(economy.hearts);

    // Gravity pulse
    if (worldCtx.gravityPulseTimer !== null) {
      worldCtx.gravityPulseTimer += dt;
      if (worldCtx.gravityPulseTimer > 1.5) {
        worldCtx.gravityPulseTimer = 0;
        player.gravity = (Math.random() - 0.5) * 500;
      }
    }

    // Ice mode: reduce friction (handled in player by changing lerp — we simulate here)
    // Already driven by player speed settings in chaos.js

    // Countdown ticks
    const remaining = LEVEL_DURATION - levelTimer;
    if (remaining < 4 && remaining > 0) {
      if (Math.floor(remaining * 2) !== Math.floor((remaining + dt) * 2)) Audio.tick();
    }

    // Apply world camera effects
    if (worldCtx.worldRotation) {
      const rot = Math.sin(Date.now() * 0.001 * worldCtx.rotSpeed * 0.1) * worldCtx.rotSpeed;
      renderer.setRotation(rot);
    }
    if (worldCtx.zoomBreathe) {
      renderer.setZoom(1 + Math.sin(Date.now() * 0.002) * 0.08);
    }
    if (worldCtx.baseShake > 0) {
      renderer.shake(worldCtx.baseShake * dt * 20);
    }

    // Run microgame
    const result = mgr.update(dt, input, player, worldCtx);

    // Time expired → win
    if (levelTimer >= LEVEL_DURATION) {
      sm.transition(STATE.RESULT, { won: true });
      return;
    }

    // Microgame signalled done
    if (result.done) {
      sm.transition(STATE.RESULT, { won: result.won });
      return;
    }
  },
  exit() {
    promptBarShown = false;
    hud.hidePromptBar();
    renderer.setZoom(1);
    renderer.setRotation(0);
    player.frozen = false;
    worldCtx.timeFrozen = false;
  },
});

sm.register(STATE.RESULT, {
  enter({ won }) {
    hud.hideHUD();
    hud.hidePromptBar();

    let earned = 0;
    if (won) {
      earned = economy.onWin(worldCtx.level);
      Audio.win();
    } else {
      economy.onLose();
      Audio.lose();
    }

    const taunts = won ? WIN_TAUNTS : LOSE_TAUNTS;
    const aiComment = taunts[Math.floor(Math.random() * taunts.length)];

    resultAutoTimer = 0;

    hud.showResult({
      won,
      aiComment,
      coinsEarned: earned,
      onShop: () => sm.transition(STATE.SHOP),
      onNext: () => advanceAfterResult(won),
    });

    // Auto-advance after 3 seconds
    this._autoTimer = setTimeout(() => advanceAfterResult(won), RESULT_AUTO_DELAY * 1000);
  },
  exit() {
    clearTimeout(this._autoTimer);
    hud.hideResult();
  },
});

sm.register(STATE.SHOP, {
  enter() {
    hud.hideResult();
    Audio.beep();
    hud.showShop(
      economy.coins,
      SHOP_ITEMS,
      (item) => {
        if (item.id === 'ad') {
          economy.addCoins(15);
          hud.updateShopCoins(economy.coins);
          Audio.coin();
          return;
        }
        if (!economy.spendCoins(item.cost)) return;
        Audio.purchase();
        if (item.id === 'heart')   economy.addHeart();
        if (item.id === 'prompt')  economy.addPromptCharge();
        if (item.id === 'shield')  player.activateShield(5);
        hud.updateShopCoins(economy.coins);
      },
      () => sm.transition(STATE.ANNOUNCE)
    );
  },
  exit() { hud.hideShop(); },
});

sm.register(STATE.GAMEOVER, {
  enter() {
    hud.hideAll();
    Audio.gameover();
    document.body.className = '';
    const taunt = GAMEOVER_TAUNTS[Math.floor(Math.random() * GAMEOVER_TAUNTS.length)];
    hud.showGameOver(economy.score, taunt, () => {
      worldCtx.level = 0;
      economy.reset();
      sm.transition(STATE.CUTSCENE);
    });
  },
  exit() { hud.hideGameOver(); },
});

// ── Helpers ─────────────────────────────────────────────────────────────────

function advanceAfterResult(won) {
  if (!won && economy.dead) {
    sm.transition(STATE.GAMEOVER);
    return;
  }
  // Show shop every 3 rounds
  if ((worldCtx.level + 1) % 3 === 0) {
    worldCtx.level++;
    sm.transition(STATE.SHOP);
  } else {
    worldCtx.level++;
    sm.transition(STATE.ANNOUNCE);
  }
}

function setupPromptHandler() {
  const input_el = document.getElementById('prompt-input');
  if (!input_el) return;
  const handler = (e) => {
    if (e.key === 'Enter') {
      const word = hud.getPrompt();
      if (!word) return;
      if (!economy.usePromptCharge()) return;
      hud.setCharges(economy.promptCharges);
      const msg = interpretPrompt(word, player, worldCtx, hud, economy);
      hud.clearPrompt();
      // Flash message
      hud.showAnnounce(msg, []);
      setTimeout(() => hud.hideAnnounce(), 1800);
      if (economy.promptCharges <= 0) {
        setTimeout(() => hud.hidePromptBar(), 1900);
      }
    }
  };
  input_el.removeEventListener('keydown', handler);
  input_el.addEventListener('keydown', handler);
}

// ── Render loop ─────────────────────────────────────────────────────────────

function render() {
  renderer.resize();
  const { ctx, W, H } = renderer;

  if (sm.current === STATE.CUTSCENE) {
    cutscene.draw();
    return;
  }

  if (sm.current === STATE.MENU) {
    menu.draw();
    return;
  }

  if (sm.current === STATE.MICROGAME || sm.current === STATE.ANNOUNCE) {
    // Begin frame with camera transforms
    const glitch = worldCtx.glitchLevel || 0;
    const neon = worldCtx.neonPanic;

    if (neon) {
      renderer.palette.bg = `hsl(${Date.now() * 0.1 % 360},30%,3%)`;
    } else {
      renderer.palette.bg = '#000004';
    }

    renderer.beginFrame(0.016);
    mgr.draw(renderer, player, worldCtx);
    renderer.endFrame(0.016, glitch);
    return;
  }

  // All overlay states (RESULT, SHOP, GAMEOVER) — draw a dark background
  renderer.beginFrame(0.016);
  renderer.drawGrid(0.05);
  renderer.endFrame(0.016, 0);
}

// ── Game Loop ────────────────────────────────────────────────────────────────

const loop = new GameLoop({
  update(dt) {
    input.update();
    sm.update(dt);
  },
  render,
});

// ── Boot ─────────────────────────────────────────────────────────────────────

// Unlock audio on first interaction
const unlockAudio = () => { Audio.init(); document.removeEventListener('click', unlockAudio); document.removeEventListener('keydown', unlockAudio); };
document.addEventListener('click', unlockAudio);
document.addEventListener('keydown', unlockAudio);

sm.transition(STATE.BOOT);
loop.start();
