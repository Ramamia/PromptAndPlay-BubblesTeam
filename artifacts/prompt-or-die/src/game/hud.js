/**
 * HUD — manages the DOM overlay elements (round, lives, score, prompt bar).
 */
export class HUD {
  constructor() {
    this.$round   = document.getElementById('round-num');
    this.$lives   = document.getElementById('lives-num');
    this.$score   = document.getElementById('score-num');
    this.$prompt  = document.getElementById('prompt-bar');
    this.$input   = document.getElementById('prompt-input');
    this.$charges = document.getElementById('charges-num');
    this.$banner  = document.getElementById('status-banner');
    this._bannerTimeout = null;
  }

  setRound(n)  { this.$round.textContent  = n; }
  setLives(n)  { this.$lives.textContent  = n; this.$lives.style.color = n <= 1 ? '#ff2244' : ''; }
  setScore(n)  { this.$score.textContent  = n; }
  setCharges(n){ this.$charges.textContent = n; }

  showPromptBar(charges) {
    this.$prompt.classList.remove('hidden');
    this.setCharges(charges);
    this.$input.value = '';
    this.$input.focus();
  }

  hidePromptBar() {
    this.$prompt.classList.add('hidden');
    this.$input.blur();
  }

  getPromptValue() {
    return this.$input.value.trim().toLowerCase();
  }

  clearPromptInput() {
    this.$input.value = '';
  }

  /**
   * Show a banner message for a duration.
   * @param {string} text
   * @param {{ duration?: number, type?: 'normal'|'danger'|'warning' }} opts
   */
  showBanner(text, { duration = 1800, type = 'normal' } = {}) {
    if (this._bannerTimeout) clearTimeout(this._bannerTimeout);
    this.$banner.textContent = text;
    this.$banner.className = type === 'normal' ? '' : type;
    this.$banner.classList.remove('hidden');

    if (duration > 0) {
      this._bannerTimeout = setTimeout(() => {
        this.$banner.classList.add('hidden');
      }, duration);
    }
  }

  hideBanner() {
    if (this._bannerTimeout) clearTimeout(this._bannerTimeout);
    this.$banner.classList.add('hidden');
  }
}
