// Frontend item config — mirrors server ITEMS (qty only; type used for display)
const PREMIUM_ITEMS = [
  { id: 'hearts_3',  label: '❤️ Buy 3 Hearts',     price: '$0.99' },
  { id: 'coins_50',  label: '🪙 Buy 50 Coins',      price: '$1.49' },
  { id: 'prompts_4', label: '⌨️ Buy 4 Prompts',     price: '$1.99' },
];

export class HUD {
  constructor() {
    this.$hud     = document.getElementById('hud');
    this.$round   = document.getElementById('round-num');
    this.$hearts  = document.getElementById('hud-hearts');
    this.$timer   = document.getElementById('timer-bar');
    this.$coins   = document.getElementById('coin-num');
    this.$prompt  = document.getElementById('prompt-bar');
    this.$input   = document.getElementById('prompt-input');
    this.$charges = document.getElementById('charges-num');
    this.$announce     = document.getElementById('ai-announce');
    this.$announceMsg  = document.getElementById('ai-msg');
    this.$announceRules = document.getElementById('ai-rules');
    this.$result  = document.getElementById('result-screen');
    this.$verdict = document.getElementById('result-verdict');
    this.$aiComment = document.getElementById('result-ai-comment');
    this.$resultCoins = document.getElementById('result-coins');
    this.$btnShop = document.getElementById('btn-shop');
    this.$btnNext = document.getElementById('btn-next');
    this.$progressBar = document.getElementById('result-progress-bar');
    this.$progressLabel = document.getElementById('result-progress-label');
    this.$shop    = document.getElementById('shop-screen');
    this.$shopItems = document.getElementById('shop-items');
    this.$shopCoins = document.getElementById('shop-coin-num');
    this.$shopHearts = document.getElementById('shop-hearts-num');
    this.$shopPrompts = document.getElementById('shop-prompts-num');
    this.$gameover = document.getElementById('gameover-screen');
    this.$goScore = document.getElementById('gameover-score');
    this.$goAi    = document.getElementById('gameover-ai');
    this.$btnRestart = document.getElementById('btn-restart');
    this.$pauseOverlay = document.getElementById('pause-overlay');
    this.$pauseBtn = document.getElementById('pause-btn');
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

  showPause() {
    if (this.$pauseOverlay) this.$pauseOverlay.classList.remove('hidden');
  }
  hidePause() {
    if (this.$pauseOverlay) this.$pauseOverlay.classList.add('hidden');
  }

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
    setTimeout(() => this.$input.focus(), 50);
  }
  hidePromptBar() { this.$prompt.classList.add('hidden'); this.$input.blur(); }
  getPrompt() { return this.$input.value.trim().toLowerCase(); }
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
    this.$progressBar.style.width = '0%';
    this.$result.classList.remove('hidden');
    setTimeout(() => {
      this.$progressBar.style.transition = 'width 3s linear';
      this.$progressBar.style.width = '100%';
    }, 50);
  }
  hideResult() { this.$result.classList.add('hidden'); }

  showShop(coins, hearts, prompts, items, onBuy, onLeave) {
    this.$shopCoins.textContent = coins;
    if (this.$shopHearts)  this.$shopHearts.textContent  = hearts;
    if (this.$shopPrompts) this.$shopPrompts.textContent = prompts;

    // Standard in-game items
    this.$shopItems.innerHTML = '';
    for (const item of items) {
      const btn = document.createElement('button');
      btn.className = 'shop-item';
      const cantAfford = item.cost > 0 && coins < item.cost;
      const costLabel  = item.cost > 0 ? `${item.cost} 💰` : 'FREE';
      btn.innerHTML = `<span class="item-icon">${item.icon}</span><span class="item-name">${item.name}</span><span class="item-cost">${costLabel}</span>${cantAfford ? '<span class="shop-cant-afford">LOSER: YOU DON\'T HAVE THE COINS!</span>' : ''}`;
      if (cantAfford) {
        btn.disabled = true;
      } else {
        btn.onclick = () => onBuy(item);
      }
      this.$shopItems.appendChild(btn);
    }

    // ── Premium checkout vault ──────────────────────────────────────────────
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
    const buttons = this.$shopItems ? this.$shopItems.querySelectorAll('.shop-item') : [];
    buttons.forEach(btn => { /* cost is in btn text; re-disable if needed */ });
  }

  updateShopResources(hearts, prompts) {
    if (this.$shopHearts)  this.$shopHearts.textContent  = hearts;
    if (this.$shopPrompts) this.$shopPrompts.textContent = prompts;
  }

  showGameOver(score, aiTaunt, onRestart) {
    this.$goScore.textContent = `SCORE: ${score}`;
    this.$goAi.textContent = `"${aiTaunt}"`;
    this.$btnRestart.onclick = onRestart;
    this.$gameover.classList.remove('hidden');
  }
  hideGameOver() { this.$gameover.classList.add('hidden'); }

  hideAll() {
    this.hideHUD(); this.hideAnnounce(); this.hidePromptBar();
    this.hideResult(); this.hideShop(); this.hideGameOver();
    this.hidePause(); this.hidePauseBtn();
  }
}
