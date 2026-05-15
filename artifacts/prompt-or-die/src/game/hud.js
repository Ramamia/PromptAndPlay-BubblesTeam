export class HUD {
  constructor() {
    this.$hud          = document.getElementById('hud');
    this.$round        = document.getElementById('round-num');
    this.$hearts       = document.getElementById('hud-hearts');
    this.$timer        = document.getElementById('timer-bar');
    this.$coins        = document.getElementById('coin-num');
    this.$prompt       = document.getElementById('prompt-bar');
    this.$input        = document.getElementById('prompt-input');
    this.$charges      = document.getElementById('charges-num');
    this.$promptInd    = document.getElementById('prompt-indicator');
    this.$announce     = document.getElementById('ai-announce');
    this.$announceMsg  = document.getElementById('ai-msg');
    this.$announceRules= document.getElementById('ai-rules');
    this.$result       = document.getElementById('result-screen');
    this.$verdict      = document.getElementById('result-verdict');
    this.$aiComment    = document.getElementById('result-ai-comment');
    this.$resultCoins  = document.getElementById('result-coins');
    this.$btnShop      = document.getElementById('btn-shop');
    this.$btnNext      = document.getElementById('btn-next');
    this.$progressBar  = document.getElementById('result-progress-bar');
    this.$progressLabel= document.getElementById('result-progress-label');
    this.$shop         = document.getElementById('shop-screen');
    this.$shopItems    = document.getElementById('shop-items');
    this.$shopCoins    = document.getElementById('shop-coin-num');
    this.$gameover     = document.getElementById('gameover-screen');
    this.$goScore      = document.getElementById('gameover-score');
    this.$goAi         = document.getElementById('gameover-ai');
    this.$btnRestart   = document.getElementById('btn-restart');
    this.$levelPopup   = document.getElementById('level-popup');
    this.$levelPopupTx = document.getElementById('level-popup-text');
    this.$levelPopupSb = document.getElementById('level-popup-sub');
    this.$adModal      = document.getElementById('ad-modal');
    this._popupTimer   = null;
    this._adCallback   = null;
    this._adInterval   = null;
    this._setupAd();
  }

  // ── HUD ──────────────────────────────────────────────────────────────────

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

  // ── Level Popup ──────────────────────────────────────────────────────────

  showLevelPopup(title, sub = '', duration = 2000) {
    clearTimeout(this._popupTimer);
    this.$levelPopupTx.textContent = title;
    this.$levelPopupSb.textContent = sub;
    this.$levelPopup.classList.remove('hidden');
    this._popupTimer = setTimeout(() => {
      this.$levelPopup.classList.add('hidden');
    }, duration);
  }
  hideLevelPopup() {
    clearTimeout(this._popupTimer);
    this.$levelPopup.classList.add('hidden');
  }

  // ── Announce ─────────────────────────────────────────────────────────────

  showAnnounce(msg, rules = []) {
    this.$announceMsg.textContent = msg;
    this.$announceRules.innerHTML = rules.map(r => `⚡ ${r}`).join('<br>');
    this.$announce.classList.remove('hidden');
  }
  hideAnnounce() { this.$announce.classList.add('hidden'); }

  // ── Prompt Bar ───────────────────────────────────────────────────────────

  showPromptBar(charges) {
    this.$prompt.classList.remove('hidden');
    this.$promptInd.classList.remove('hidden');
    this.$charges.textContent = charges;
    this.$input.value = '';
    setTimeout(() => this.$input.focus(), 50);
  }
  hidePromptBar() {
    this.$prompt.classList.add('hidden');
    this.$promptInd.classList.add('hidden');
    this.$input.blur();
  }
  getPrompt()    { return this.$input.value.trim().toLowerCase(); }
  clearPrompt()  { this.$input.value = ''; }
  setCharges(n)  { this.$charges.textContent = n; }

  // ── Result ───────────────────────────────────────────────────────────────

  showResult({ won, aiComment, coinsEarned, onShop, onNext }) {
    this.$verdict.textContent = won ? 'SURVIVED' : 'TERMINATED';
    this.$verdict.style.color = won ? '#00ff88' : '#ff2244';
    this.$aiComment.textContent = `"${aiComment}"`;
    this.$resultCoins.textContent = coinsEarned > 0 ? `+${coinsEarned} 💰` : '';
    this.$btnShop.onclick = onShop;
    this.$btnNext.onclick = onNext;
    this.$progressBar.style.transition = 'none';
    this.$progressBar.style.width = '0%';
    this.$result.classList.remove('hidden');
    setTimeout(() => {
      this.$progressBar.style.transition = 'width 3s linear';
      this.$progressBar.style.width = '100%';
    }, 50);
  }
  hideResult() { this.$result.classList.add('hidden'); }

  // ── Shop ─────────────────────────────────────────────────────────────────

  showShop(coins, items, onBuy, onLeave) {
    this.$shopCoins.textContent = coins;
    this.$shopItems.innerHTML = '';
    for (const item of items) {
      const btn = document.createElement('button');
      btn.className = 'shop-item';
      btn.innerHTML = `<span class="item-icon">${item.icon}</span><span class="item-name">${item.name}</span><span class="item-cost">${item.cost > 0 ? item.cost + ' 💰' : 'FREE'}</span>`;
      if (item.id !== 'ad') btn.disabled = coins < item.cost;
      btn.onclick = () => onBuy(item);
      this.$shopItems.appendChild(btn);
    }
    document.getElementById('btn-leave-shop').onclick = onLeave;
    this.$shop.classList.remove('hidden');
  }
  hideShop() { this.$shop.classList.add('hidden'); }
  updateShopCoins(n) { this.$shopCoins.textContent = n; }

  // ── Game Over ────────────────────────────────────────────────────────────

  showGameOver(score, aiTaunt, onRestart) {
    this.$goScore.textContent = `SCORE: ${score}`;
    this.$goAi.textContent = `"${aiTaunt}"`;
    this.$btnRestart.onclick = onRestart;
    this.$gameover.classList.remove('hidden');
  }
  hideGameOver() { this.$gameover.classList.add('hidden'); }

  // ── Rewarded Ad Modal ────────────────────────────────────────────────────

  _setupAd() {
    const skipBtn  = document.getElementById('ad-skip-btn');
    const dismissBtn = document.getElementById('ad-dismiss-btn');
    const fill     = document.getElementById('ad-fake-bar-fill');
    const timerSpan= document.getElementById('ad-timer');
    const rewardMsg= document.getElementById('ad-reward-msg');

    skipBtn.onclick = () => {
      // Collect reward
      clearInterval(this._adInterval);
      rewardMsg.textContent = '✅ +15 💰 ADDED TO YOUR WALLET!';
      skipBtn.classList.remove('visible');
      dismissBtn.classList.remove('hidden');
      dismissBtn.onclick = () => {
        this.$adModal.classList.add('hidden');
        if (this._adCallback) { this._adCallback(); this._adCallback = null; }
      };
    };
  }

  showAd(onComplete) {
    this._adCallback = onComplete;
    const skipBtn   = document.getElementById('ad-skip-btn');
    const fill      = document.getElementById('ad-fake-bar-fill');
    const timerSpan = document.getElementById('ad-timer');
    const rewardMsg = document.getElementById('ad-reward-msg');
    const dismissBtn= document.getElementById('ad-dismiss-btn');

    // Reset state
    skipBtn.classList.remove('visible');
    dismissBtn.classList.add('hidden');
    fill.style.width = '0%';
    rewardMsg.textContent = '🎁 REWARD: +15 💰';
    timerSpan.textContent = '5';
    this.$adModal.classList.remove('hidden');

    // Countdown
    let remaining = 5;
    clearInterval(this._adInterval);
    this._adInterval = setInterval(() => {
      remaining -= 0.1;
      const pct = ((5 - remaining) / 5) * 100;
      fill.style.width = `${Math.min(100, pct)}%`;
      timerSpan.textContent = Math.max(0, Math.ceil(remaining));
      if (remaining <= 0) {
        clearInterval(this._adInterval);
        timerSpan.textContent = '0';
        fill.style.width = '100%';
        skipBtn.classList.add('visible');
      }
    }, 100);
  }

  // ── Misc ─────────────────────────────────────────────────────────────────

  hideAll() {
    this.hideHUD();
    this.hideAnnounce();
    this.hidePromptBar();
    this.hideResult();
    this.hideShop();
    this.hideGameOver();
    this.hideLevelPopup();
    this.$adModal.classList.add('hidden');
    this.$promptInd.classList.add('hidden');
  }
}
