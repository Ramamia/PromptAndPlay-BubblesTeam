// Frontend item config — mirrors server ITEMS
const PREMIUM_ITEMS = [
  { id: 'hearts_3',  label: '❤️ Buy 3 Hearts',     price: '$0.99' },
  { id: 'coins_50',  label: '🪙 Buy 50 Coins',      price: '$1.49' },
  { id: 'prompts_4', label: '⌨️ Buy 4 Prompts',     price: '$1.99' },
];

export class HUD {
  constructor() {
    this.$hud      = document.getElementById('hud');
    this.$round    = document.getElementById('round-num');
    this.$hearts   = document.getElementById('hud-hearts');
    this.$timer    = document.getElementById('timer-bar');
    this.$coins    = document.getElementById('coin-num');
    this.$prompt   = document.getElementById('prompt-bar');
    this.$input    = document.getElementById('prompt-input');
    this.$charges  = document.getElementById('charges-num');
    this.$announce      = document.getElementById('ai-announce');
    this.$announceMsg   = document.getElementById('ai-msg');
    this.$announceRules = document.getElementById('ai-rules');
    this.$result   = document.getElementById('result-screen');
    this.$verdict  = document.getElementById('result-verdict');
    this.$aiComment   = document.getElementById('result-ai-comment');
    this.$resultCoins = document.getElementById('result-coins');
    this.$btnShop  = document.getElementById('btn-shop');
    this.$btnNext  = document.getElementById('btn-next');
    this.$progressBar   = document.getElementById('result-progress-bar');
    this.$progressLabel = document.getElementById('result-progress-label');
    this.$shop     = document.getElementById('shop-screen');
    this.$shopItems  = document.getElementById('shop-items');
    this.$shopCoins  = document.getElementById('shop-coin-num');
    this.$shopHearts  = document.getElementById('shop-hearts-num');
    this.$shopPrompts = document.getElementById('shop-prompts-num');
    this.$gameover   = document.getElementById('gameover-screen');
    this.$goScore    = document.getElementById('gameover-score');
    this.$goAi       = document.getElementById('gameover-ai');
    this.$btnRestart = document.getElementById('btn-restart');
    this.$pauseOverlay = document.getElementById('pause-overlay');
    this.$pauseBtn   = document.getElementById('pause-btn');
    // Callbacks stored for not-enough-coins modal
    this._shopOnWatchAd  = null;
    this._shopOnBuyCoins = null;
  }

  showHUD() { this.$hud.classList.remove('hidden'); }
  hideHUD() { this.$hud.classList.add('hidden'); }

  setRound(n)  { this.$round.textContent = n; }
  setHearts(n) {
    this.$hearts.textContent = '♥'.repeat(Math.max(0, n)) + '♡'.repeat(Math.max(0, 3 - n));
  }
  setCoins(n)  { this.$coins.textContent = n; }
  setTimer(frac) {
    this.$timer.style.width = `${Math.max(0, frac * 100).toFixed(1)}%`;
    const color = frac > 0.4 ? '#00ff88' : frac > 0.2 ? '#ffcc00' : '#ff2244';
    this.$timer.style.background = color;
  }

  showPauseBtn() { if (this.$pauseBtn) this.$pauseBtn.classList.remove('hidden'); }
  hidePauseBtn() { if (this.$pauseBtn) this.$pauseBtn.classList.add('hidden'); }

  showPause() { if (this.$pauseOverlay) this.$pauseOverlay.classList.remove('hidden'); }
  hidePause() { if (this.$pauseOverlay) this.$pauseOverlay.classList.add('hidden'); }

  showAnnounce(msg, rules = []) {
    this.$announceMsg.textContent = msg;
    this.$announceRules.innerHTML = rules.map(r => `⚡ ${r}`).join('<br>');
    this.$announce.classList.remove('hidden');
  }
  hideAnnounce() { this.$announce.classList.add('hidden'); }

  showPromptBar(charges) {
    this.$prompt.classList.remove('hidden');
    this.$charges.textContent = charges;
    this.$input.value = '';
    // Offset ai-announce so prompt bar doesn't overlap rules text
    if (this.$announce) this.$announce.classList.add('prompt-active');
    setTimeout(() => this.$input.focus(), 50);
  }
  hidePromptBar() {
    this.$prompt.classList.add('hidden');
    this.$input.blur();
    if (this.$announce) this.$announce.classList.remove('prompt-active');
  }
  getPrompt()   { return this.$input.value.trim().toLowerCase(); }
  clearPrompt() { this.$input.value = ''; }
  setCharges(n) { this.$charges.textContent = n; }

  showResult({ won, aiComment, coinsEarned, onShop, onNext }) {
    this.$verdict.textContent = won ? 'SURVIVED' : 'TERMINATED';
    this.$verdict.style.color = won ? '#00ff88' : '#ff2244';
    this.$aiComment.textContent = `"${aiComment}"`;
    this.$resultCoins.textContent = coinsEarned > 0 ? `+${coinsEarned} 💰` : '';
    this.$btnShop.onclick = onShop;
    this.$btnNext.onclick = onNext;
    this.$progressBar.style.transition = 'none';
    this.$progressBar.style.width = '0';
    this.$result.classList.remove('hidden');
    setTimeout(() => {
      this.$progressBar.style.transition = 'width 3s linear';
      this.$progressBar.style.width = '120px';
    }, 50);
  }
  hideResult() { this.$result.classList.add('hidden'); }

  showShop(coins, hearts, prompts, items, onBuy, onLeave, onWatchAdForCoins, onBuyCoinsExternal) {
    this._shopOnWatchAd  = onWatchAdForCoins  || null;
    this._shopOnBuyCoins = onBuyCoinsExternal || null;

    this.$shopCoins.textContent  = coins;
    if (this.$shopHearts)  this.$shopHearts.textContent  = hearts;
    if (this.$shopPrompts) this.$shopPrompts.textContent = prompts;

    // Standard in-game items
    this.$shopItems.innerHTML = '';
    for (const item of items) {
      const btn = document.createElement('button');
      const cantAfford = item.cost > 0 && coins < item.cost;
      const costLabel  = item.cost > 0 ? `${item.cost} 💰` : '<span style="color:#00ff88;font-weight:900">FREE</span>';

      btn.className = 'shop-item' + (cantAfford ? ' shop-item-blocked' : '');
      btn.innerHTML = `
        <span class="item-icon">${item.icon}</span>
        <span class="item-name">${item.name}</span>
        <span class="item-cost">${costLabel}</span>
        ${cantAfford ? '<span class="shop-cant-afford">LOSER: YOU DON\'T HAVE THE COINS!</span>' : ''}`;

      if (cantAfford) {
        btn.onclick = () => this._showNotEnoughCoinsModal();
      } else {
        btn.onclick = () => onBuy(item);
      }
      this.$shopItems.appendChild(btn);
    }

    // Premium checkout vault
    const vault = document.createElement('div');
    vault.className = 'premium-checkout-vault';
    vault.innerHTML = `
      <div class="premium-vault-title">⚡ PREMIUM UPGRADE VAULT</div>
      <div class="premium-vault-sub">Real money. Instant power. No regrets.</div>
      <div class="prem-grid-row" id="prem-grid-row"></div>
      <div id="prem-status" class="prem-status"></div>`;
    this.$shopItems.appendChild(vault);

    const row = vault.querySelector('#prem-grid-row');
    for (const pi of PREMIUM_ITEMS) {
      const btn = document.createElement('button');
      btn.className = 'prem-card-trigger';
      btn.innerHTML = `${pi.label}<br><span class="prem-price">${pi.price}</span>`;
      btn.addEventListener('click', () => {
        window.triggerStripeCheckout(pi.id, vault.querySelector('#prem-status'));
      });
      row.appendChild(btn);
    }

    document.getElementById('btn-leave-shop').onclick = onLeave;
    this.$shop.classList.remove('hidden');
  }
  hideShop() { this.$shop.classList.add('hidden'); }

  updateShopCoins(n) {
    this.$shopCoins.textContent = n;
  }

  updateShopResources(hearts, prompts) {
    if (this.$shopHearts)  this.$shopHearts.textContent  = hearts;
    if (this.$shopPrompts) this.$shopPrompts.textContent = prompts;
  }

  // ── Not Enough Coins modal (injected into DOM on demand) ──────────────────
  _showNotEnoughCoinsModal() {
    let el = document.getElementById('not-enough-coins-modal');
    if (!el) {
      el = document.createElement('div');
      el.id = 'not-enough-coins-modal';
      document.body.appendChild(el);
    }
    el.innerHTML = `
      <div class="nec-box">
        <div class="nec-icon">❌</div>
        <div class="nec-title">NOT ENOUGH COINS</div>
        <div class="nec-msg">You need more coins to buy this item.</div>
        <div class="nec-btns">
          <button id="nec-watch-ad" class="nec-btn-ad">📺 WATCH AD FOR +15 COINS</button>
          <button id="nec-buy-coins" class="nec-btn-buy">🪙 BUY MORE COINS</button>
        </div>
        <button id="nec-close" class="btn-ghost nec-cancel">CANCEL</button>
      </div>`;
    el.classList.remove('hidden');

    document.getElementById('nec-watch-ad').onclick = () => {
      el.classList.add('hidden');
      if (this._shopOnWatchAd) this._shopOnWatchAd();
    };
    document.getElementById('nec-buy-coins').onclick = () => {
      el.classList.add('hidden');
      if (this._shopOnBuyCoins) this._shopOnBuyCoins();
    };
    document.getElementById('nec-close').onclick = () => {
      el.classList.add('hidden');
    };
  }

  // ── Continue Window (0 hearts game-over last-chance screen) ──────────────
  showContinueWindow(coins, adUsed, onBuyHeart, onWatchAd, onBuyCoins, onGiveUp) {
    let el = document.getElementById('continue-window');
    if (!el) {
      el = document.createElement('div');
      el.id = 'continue-window';
      document.body.appendChild(el);
    }
    const canAffordHeart = coins >= 30;
    const showBuyCoins   = adUsed && !canAffordHeart;

    el.innerHTML = `
      <div class="continue-box">
        <div class="continue-skull">💀</div>
        <div class="continue-title">YOU DIED</div>
        <div class="continue-sub">Hearts: 0 &nbsp;|&nbsp; Coins: ${coins}</div>
        <div class="continue-btns">
          <button id="cw-buy-heart" ${canAffordHeart ? '' : 'disabled'} class="cw-btn-heart">
            ❤️ BUY EXTRA HEART
            <span class="cw-price">30 🪙</span>
          </button>
          ${showBuyCoins
            ? '<button id="cw-buy-coins" class="cw-btn-coins">🪙 BUY MORE COINS<span class="cw-price">Real money</span></button>'
            : `<button id="cw-watch-ad" ${adUsed ? 'disabled' : ''} class="cw-btn-ad">
                 📺 WATCH AD TO CONTINUE
                 <span class="cw-price">${adUsed ? '⛔ ALREADY USED' : 'FREE — once per run'}</span>
               </button>`}
        </div>
        <button id="cw-give-up" class="btn-danger">☠ GIVE UP</button>
      </div>`;
    el.classList.remove('hidden');

    const buyBtn  = document.getElementById('cw-buy-heart');
    const giveBtn = document.getElementById('cw-give-up');

    if (canAffordHeart && buyBtn) buyBtn.onclick = onBuyHeart;
    if (giveBtn) giveBtn.onclick = onGiveUp;

    if (showBuyCoins) {
      const bcBtn = document.getElementById('cw-buy-coins');
      if (bcBtn) bcBtn.onclick = onBuyCoins;
    } else {
      const adBtn = document.getElementById('cw-watch-ad');
      if (adBtn && !adUsed) adBtn.onclick = onWatchAd;
    }
  }

  hideContinueWindow() {
    const el = document.getElementById('continue-window');
    if (el) el.classList.add('hidden');
  }

  showGameOver(score, aiTaunt, onRestart) {
    this.$goScore.textContent  = `SCORE: ${score}`;
    this.$goAi.textContent     = `"${aiTaunt}"`;
    this.$btnRestart.onclick   = onRestart;
    this.$gameover.classList.remove('hidden');
  }
  hideGameOver() { this.$gameover.classList.add('hidden'); }

  hideAll() {
    this.hideHUD(); this.hideAnnounce(); this.hidePromptBar();
    this.hideResult(); this.hideShop(); this.hideGameOver();
    this.hidePause(); this.hidePauseBtn();
    this.hideContinueWindow();
    const necModal = document.getElementById('not-enough-coins-modal');
    if (necModal) necModal.classList.add('hidden');
  }
}
