/**
 * PROMPT OR DIE — Main Orchestrator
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
import { AdCanvas }       from './systems/adCanvas.js';
import { interpretPrompt, WIN_TAUNTS, LOSE_TAUNTS, GAMEOVER_TAUNTS } from './systems/prompt.js';

// ── Stripe premium item lookup (mirrors server) ───────────────────────────────
const PREMIUM_ITEM_CFG = {
  hearts_3:  { qty: 3,  type: 'hearts'  },
  coins_50:  { qty: 50, type: 'coins'   },
  prompts_4: { qty: 4,  type: 'prompts' },
};

// ── Setup ────────────────────────────────────────────────────────────────────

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
const adCanvas = new AdCanvas();

// World context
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

let currentRuleset  = null;
let levelTimer      = 0;
let LEVEL_DURATION  = 12;
let announceTimer   = 0;
const ANNOUNCE_DURATION = 5.0;
let resultAutoTimer = 0;
const RESULT_AUTO_DELAY = 3;
let promptBarShown  = false;

// Set by payment interceptor — skips BOOT→CUTSCENE→MENU and lands in SHOP
let _returnToShop = false;

let _adContinueUsed = false; // One free ad-revive per run
let _sarcastText    = '';    // Text shown on the sarcastic restart screen

// ── Stripe / Mock checkout trigger (exposed on window for hud.js buttons) ─────
// Sandbox mode: always redirect directly to /mock-checkout.html.
// When STRIPE_SECRET_KEY is present on the server the same URL triggers a real
// Stripe hosted checkout via /api/create-checkout-session instead.

const _CHECKOUT_ITEMS = {
  hearts_3:  { name: '3 Extra Life Matrix',    price: '$0.99' },
  coins_50:  { name: '50 Cyber Currency Pack',  price: '$1.49' },
  prompts_4: { name: '4 Core Prompt Decoders',  price: '$1.99' },
};

window.triggerStripeCheckout = function(itemId, statusEl) {
  const item = _CHECKOUT_ITEMS[itemId] || { name: itemId, price: '' };

  // Persist economy AND current level so both survive the redirect
  economy.save();
  localStorage.setItem('pod_shop_level', String(worldCtx.level));

  // Go directly to the local sandbox checkout page — no API call required
  const params = new URLSearchParams({
    item_id:    itemId,
    item_name:  item.name,
    item_price: item.price,
  });
  window.location.href = `/mock-checkout.html?${params}`;
};

// ── Payment URL Interceptor — runs at module parse time, BEFORE state machine ──
// If a payment return is detected:
//   • Economy is loaded + items injected + re-saved immediately
//   • worldCtx.level is restored from localStorage so the shop round is correct
//   • _returnToShop flag tells STATE.BOOT to skip CUTSCENE/MENU and open SHOP
//   • URL params are wiped so a page refresh won't re-apply items

(function checkPaymentReturn() {
  const params = new URLSearchParams(window.location.search);
  const status = params.get('payment_status');
  if (!status) return;

  // Wipe params immediately — prevents infinite free-item exploit on refresh
  window.history.replaceState({}, document.title, window.location.pathname);

  // Restore the level the player was at when they clicked Buy
  const savedLevel = parseInt(localStorage.getItem('pod_shop_level') || '3', 10);
  worldCtx.level = isNaN(savedLevel) ? 3 : savedLevel;

  const notify = document.getElementById('payment-notify');
  const inner  = document.getElementById('payment-notify-inner');

  if (status === 'success') {
    const itemId = params.get('item_id');
    const cfg    = PREMIUM_ITEM_CFG[itemId];

    // Restore saved economy, inject purchased items, re-persist immediately
    economy.load();
    if (cfg) {
      if (cfg.type === 'hearts')  { for (let i = 0; i < cfg.qty; i++) economy.addHeart(); }
      if (cfg.type === 'coins')   economy.addCoins(cfg.qty);
      if (cfg.type === 'prompts') { for (let i = 0; i < cfg.qty; i++) economy.addPromptCharge(); }
      economy.save();
    }

    // Signal BOOT to jump straight to SHOP
    _returnToShop = true;

    // Show notification overlay — it sits above the shop, user dismisses it
    if (notify && inner) {
      inner.innerHTML = `
        <div class="pay-notify-icon">⚡</div>
        <div class="pay-notify-title">REALITY HACKED</div>
        <div class="pay-notify-msg">Premium data loaded successfully!<br>
          ${cfg ? `+${cfg.qty} ${cfg.type} injected into your run.` : ''}
        </div>
        <button id="pay-notify-ok" class="btn-primary">BACK TO SHOP</button>`;
      notify.classList.remove('hidden');
      document.getElementById('pay-notify-ok').addEventListener('click', () => {
        notify.classList.add('hidden');
      });
    }

  } else if (status === 'cancelled') {
    // Restore economy state (no items added) and return to shop
    economy.load();
    _returnToShop = true;

    if (notify && inner) {
      inner.innerHTML = `
        <div class="pay-notify-icon">🤖</div>
        <div class="pay-notify-title">TRANSACTION ABANDONED</div>
        <div class="pay-notify-msg">Couldn't afford the premium edge?<br>Your run state has been restored.</div>
        <button id="pay-notify-ok" class="btn-danger">BACK TO SHOP</button>`;
      notify.classList.remove('hidden');
      document.getElementById('pay-notify-ok').addEventListener('click', () => {
        notify.classList.add('hidden');
      });
    }
  }
})();

// ── Pause system ─────────────────────────────────────────────────────────────

let isPaused = false;

function setPause(val) {
  isPaused = val;
  if (isPaused) {
    hud.showPause();
    if (hud.$pauseBtn) hud.$pauseBtn.textContent = '▶';
  } else {
    hud.hidePause();
    if (hud.$pauseBtn) hud.$pauseBtn.textContent = '⏸';
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (sm.current === STATE.MICROGAME) {
      setPause(!isPaused);
    } else if (sm.current === STATE.CUTSCENE) {
      cutscene.skip();
    }
  }
});

const pauseBtn = document.getElementById('pause-btn');
if (pauseBtn) {
  pauseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (sm.current === STATE.MICROGAME) setPause(!isPaused);
  });
}

// ── State Machine ────────────────────────────────────────────────────────────

sm.register(STATE.BOOT, {
  enter() {
    // Always kill start-screen immediately — prevents flash on payment redirect
    const ss = document.getElementById('start-screen');
    if (ss) ss.classList.add('hidden');
    hud.hideAll();
    Audio.init();
    cutscene.reset();

    if (_returnToShop) {
      _returnToShop = false;
      sm.transition(STATE.SHOP);
    } else {
      sm.transition(STATE.START);
    }
  },
});

sm.register(STATE.START, {
  enter() {
    hud.hideAll();
    renderer.setZoom(1);
    renderer.setRotation(0);
    const ss = document.getElementById('start-screen');
    if (ss) ss.classList.remove('hidden');
    const playBtn = document.getElementById('start-play-btn');
    if (playBtn) {
      // Remove any old listener then attach fresh
      const newBtn = playBtn.cloneNode(true);
      playBtn.parentNode.replaceChild(newBtn, playBtn);
      newBtn.addEventListener('click', () => {
        Audio.init();
        economy.reset();
        worldCtx.level = 0;
        cutscene.reset();
        sm.transition(STATE.CUTSCENE);
      });
    }
  },
  exit() {
    const ss = document.getElementById('start-screen');
    if (ss) ss.classList.add('hidden');
  },
});

sm.register(STATE.CUTSCENE, {
  enter() {
    hud.hideAll();
    renderer.setZoom(1);
    renderer.setRotation(0);
  },
  update(dt) {
    // Space = advance ONE frame; click = skip entire cutscene
    if (input.pressed('Space')) cutscene.stepFrame();
    else if (input.mouse.justDown) cutscene.skip();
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
    menu.enter();
    economy.reset();
    worldCtx.level = 0;
  },
  exit() {
    menu.exit();
  },
  update(dt) {
    menu.update(dt);
    if (input.pressed('Space') || input.mouse.justDown) {
      Audio.init();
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
    hud.showPauseBtn();
    hud.setRound(worldCtx.level + 1);
    hud.setHearts(economy.hearts);
    hud.setCoins(economy.coins);
    isPaused = false;
    if (hud.$pauseBtn) hud.$pauseBtn.textContent = '⏸';

    renderer.resize();
    const W = renderer.W;
    // Reserve extra space at bottom if prompt bar will be shown this level
    const H = renderer.H - 50 - (economy.promptCharges > 0 ? 80 : 0);
    player.frozen = false;
    player.gravity = 0;

    mgr.pick(worldCtx.level);
    mgr.init(player, W, H, currentRuleset, worldCtx);
    levelTimer = 0;
    LEVEL_DURATION = Math.max(8, 14 - worldCtx.level * 0.3);

    if (economy.promptCharges > 0 && !promptBarShown) {
      promptBarShown = true;
      hud.showPromptBar(economy.promptCharges);
      setupPromptHandler();
    }
  },
  update(dt) {
    if (isPaused) return;

    if (worldCtx.timeFrozen) {
      hud.setTimer(1 - levelTimer / LEVEL_DURATION);
      return;
    }

    const effectiveDt = worldCtx.reverseTimer ? -dt : dt;
    levelTimer += effectiveDt;
    hud.setTimer(Math.max(0, Math.min(1, worldCtx.reverseTimer ? levelTimer / LEVEL_DURATION : 1 - levelTimer / LEVEL_DURATION)));
    hud.setCoins(economy.coins);
    hud.setHearts(economy.hearts);

    if (worldCtx.gravityPulseTimer !== null) {
      worldCtx.gravityPulseTimer += dt;
      if (worldCtx.gravityPulseTimer > 1.5) {
        worldCtx.gravityPulseTimer = 0;
        player.gravity = (Math.random() - 0.5) * 500;
      }
    }

    const remaining = LEVEL_DURATION - levelTimer;
    if (remaining < 4 && remaining > 0) {
      if (Math.floor(remaining * 2) !== Math.floor((remaining + dt) * 2)) Audio.tick();
    }

    if (worldCtx.worldRotation) {
      renderer.setRotation(Math.sin(Date.now() * 0.001 * worldCtx.rotSpeed * 0.1) * worldCtx.rotSpeed);
    }
    if (worldCtx.zoomBreathe) {
      renderer.setZoom(1 + Math.sin(Date.now() * 0.002) * 0.08);
    }
    if (worldCtx.baseShake > 0) {
      renderer.shake(worldCtx.baseShake * dt * 20);
    }

    const result = mgr.update(dt, input, player, worldCtx);

    if (levelTimer >= LEVEL_DURATION && !result.done) {
      sm.transition(STATE.RESULT, { won: mgr.timeoutWins });
      return;
    }

    if (result.done) {
      sm.transition(STATE.RESULT, { won: result.won === true });
      return;
    }
  },
  exit() {
    promptBarShown = false;
    isPaused = false;
    hud.hidePromptBar();
    hud.hidePauseBtn();
    hud.hidePause();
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
      onNext: () => { clearTimeout(this._autoTimer); advanceAfterResult(won); },
    });

    this._autoTimer = setTimeout(() => advanceAfterResult(won), RESULT_AUTO_DELAY * 1000);
  },
  update(dt) {
    resultAutoTimer += dt;
    // Live countdown label: 3 → 2 → 1
    const remaining = Math.max(0, Math.ceil(RESULT_AUTO_DELAY - resultAutoTimer));
    const label = remaining > 0 ? `next in ${remaining}...` : 'going...';
    const el = document.getElementById('result-progress-label');
    if (el && el.textContent !== label) el.textContent = label;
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
      economy.hearts,
      economy.promptCharges,
      SHOP_ITEMS,
      (item) => {
        if (!economy.spendCoins(item.cost)) return;
        Audio.purchase();
        if (item.id === 'heart')  economy.addHeart();
        if (item.id === 'prompt') economy.addPromptCharge();
        hud.updateShopCoins(economy.coins);
        hud.updateShopResources(economy.hearts, economy.promptCharges);
      },
      () => sm.transition(STATE.ANNOUNCE),
      // onWatchAdForCoins — watch a rewarded ad from the "not enough coins" modal
      () => {
        adCanvas.show().then(({ claimed }) => {
          if (claimed) {
            economy.addCoins(15);
            Audio.coin();
            // Re-enter shop fresh so item buttons update
            sm.transition(STATE.SHOP);
          }
        });
      },
      // onBuyCoinsExternal — trigger Stripe checkout for coins pack
      () => window.triggerStripeCheckout('coins_50', null)
    );
  },
  exit() { hud.hideShop(); },
});

sm.register(STATE.GAMEOVER, {
  enter() {
    hud.hideAll();
    Audio.gameover();
    document.body.className = '';
    _adContinueUsed = false;
    const taunt = GAMEOVER_TAUNTS[Math.floor(Math.random() * GAMEOVER_TAUNTS.length)];
    hud.showGameOver(economy.score, taunt, () => {
      worldCtx.level = 0;
      economy.reset();
      const lines = [
        "oh you're back already?",
        "that attempt was emotionally devastating.",
        "retrying won't improve your genetics.",
        "you lost to rotating squares.",
        "error: skill not found.",
      ];
      _sarcastText = lines[Math.floor(Math.random() * lines.length)];
      sm.transition('SARCAST');
    });
  },
  exit() { hud.hideGameOver(); },
});

// Sarcastic bypass screen — skip cutscene + menu on restart; shows for 2.5s
sm.register('SARCAST', {
  _timer: 0,
  enter() {
    hud.hideAll();
    renderer.setZoom(1);
    renderer.setRotation(0);
    this._timer = 0;
    worldCtx.level = 0;
    currentRuleset = generateRuleset(0);
    applyRuleset(currentRuleset, player, input, worldCtx);
    worldCtx._baseGlitch = worldCtx.glitchLevel;
  },
  update(dt) {
    this._timer += dt;
    if (this._timer >= 2.5) sm.transition(STATE.ANNOUNCE);
  },
});

// ── Helpers ──────────────────────────────────────────────────────────────────

function advanceAfterResult(won) {
  if (!won && economy.dead) {
    // Show continue window — one last chance before true game over
    hud.showContinueWindow(
      economy.coins,
      _adContinueUsed,
      () => { // onBuyHeart (costs 30 coins)
        if (!economy.spendCoins(30)) return;
        economy.addHeart();
        hud.hideContinueWindow();
        _doRevival();
      },
      () => { // onWatchAd (free, once per run)
        hud.hideContinueWindow();
        adCanvas.show().then(({ claimed }) => {
          if (claimed) {
            _adContinueUsed = true;
            economy.addHeart();
            _doRevival();
          } else {
            sm.transition(STATE.GAMEOVER);
          }
        });
      },
      () => { // onBuyCoins (external purchase)
        hud.hideContinueWindow();
        window.triggerStripeCheckout('coins_50', null);
      },
      () => { // onGiveUp
        hud.hideContinueWindow();
        sm.transition(STATE.GAMEOVER);
      }
    );
    return;
  }
  if ((worldCtx.level + 1) % 3 === 0) {
    worldCtx.level++;
    sm.transition(STATE.SHOP);
  } else {
    worldCtx.level++;
    sm.transition(STATE.ANNOUNCE);
  }
}

function _doRevival() {
  Audio.win();
  setTimeout(() => Audio.coin(), 180);
  hud.setHearts(economy.hearts);
  // Green flash overlay
  const fl = document.createElement('div');
  fl.style.cssText = 'position:fixed;inset:0;background:rgba(0,255,136,0.42);z-index:999997;pointer-events:none;animation:revival-flash 0.9s ease-out forwards';
  document.body.appendChild(fl);
  setTimeout(() => { try { fl.remove(); } catch (_) {} }, 950);
  // Heart pulse in HUD
  if (hud.$hearts) {
    hud.$hearts.style.animation = 'heart-pulse 0.5s ease-out 3';
    setTimeout(() => { if (hud.$hearts) hud.$hearts.style.animation = ''; }, 1600);
  }
  worldCtx.level++;
  sm.transition(STATE.ANNOUNCE);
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

// ── Render loop ───────────────────────────────────────────────────────────────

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

  if (sm.current === 'SARCAST') {
    renderer.beginFrame(0.016);
    const { ctx, W, H } = renderer;
    ctx.fillStyle = '#030305'; ctx.fillRect(0, 0, W, H);
    renderer.drawGrid(0.05);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 13px Orbitron, monospace';
    ctx.fillStyle = '#ff2244'; ctx.shadowColor = '#ff2244'; ctx.shadowBlur = 14;
    ctx.fillText('[ AI MOCKERY PROTOCOL ACTIVATED ]', W / 2, H / 2 - 52);
    ctx.shadowBlur = 0;
    ctx.font = '20px Share Tech Mono';
    ctx.fillStyle = '#00ffcc'; ctx.shadowColor = '#00ffcc'; ctx.shadowBlur = 10;
    ctx.fillText(`"${_sarcastText}"`, W / 2, H / 2 + 2);
    ctx.shadowBlur = 0;
    ctx.font = '11px Share Tech Mono';
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillText('Restarting from level 1...', W / 2, H / 2 + 50);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    renderer.endFrame(0.016, 0.04);
    return;
  }

  if (sm.current === STATE.MICROGAME || sm.current === STATE.ANNOUNCE) {
    const glitch = worldCtx.glitchLevel || 0;
    const neon   = worldCtx.neonPanic;

    renderer.palette.bg = neon
      ? `hsl(${Date.now() * 0.1 % 360},30%,3%)`
      : '#000004';

    renderer.beginFrame(0.016);
    mgr.draw(renderer, player, worldCtx);
    renderer.endFrame(0.016, glitch);
    return;
  }

  renderer.beginFrame(0.016);
  renderer.drawGrid(0.05);
  renderer.endFrame(0.016, 0);
}

// ── Game Loop ─────────────────────────────────────────────────────────────────

const loop = new GameLoop({
  update(dt) {
    input.update();
    sm.update(dt);
  },
  render,
});

// ── Boot ──────────────────────────────────────────────────────────────────────

const unlockAudio = () => {
  Audio.init();
  document.removeEventListener('click', unlockAudio);
  document.removeEventListener('keydown', unlockAudio);
};
document.addEventListener('click', unlockAudio);
document.addEventListener('keydown', unlockAudio);

sm.transition(STATE.BOOT);
loop.start();
