const SAVE_KEY = 'pod_economy_v1';

export class Economy {
  constructor() {
    this.hearts        = 3;
    this.maxHearts     = 5;
    this.coins         = 0;
    this.promptCharges = 0;
    this.score         = 0;
    this.totalRounds   = 0;
  }

  reset() {
    this.hearts = 3; this.coins = 0;
    this.promptCharges = 0; this.score = 0; this.totalRounds = 0;
    localStorage.removeItem(SAVE_KEY);
  }

  save() {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      hearts: this.hearts, coins: this.coins,
      promptCharges: this.promptCharges, score: this.score, totalRounds: this.totalRounds,
    }));
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      this.hearts        = d.hearts        ?? 3;
      this.coins         = d.coins         ?? 0;
      this.promptCharges = d.promptCharges ?? 0;
      this.score         = d.score         ?? 0;
      this.totalRounds   = d.totalRounds   ?? 0;
      return true;
    } catch { return false; }
  }

  addCoins(n)    { this.coins += n; }
  spendCoins(n)  { if (this.coins < n) return false; this.coins -= n; return true; }
  addHeart()     { this.hearts = Math.min(this.maxHearts, this.hearts + 1); }
  loseHeart()    { this.hearts = Math.max(0, this.hearts - 1); }
  addPromptCharge()  { this.promptCharges++; }
  usePromptCharge()  {
    if (this.promptCharges <= 0) return false;
    this.promptCharges--; return true;
  }

  onWin(level) {
    const earned = 10 + level * 5 + Math.floor(Math.random() * 15);
    this.coins += earned;
    this.score += 100 + level * 10;
    this.totalRounds++;
    if (this.totalRounds % 3 === 0) this.addPromptCharge();
    return earned;
  }

  onLose() {
    this.loseHeart();
    this.score = Math.max(0, this.score - 20);
    this.totalRounds++;
    if (this.totalRounds % 3 === 0) this.addPromptCharge();
  }

  get dead() { return this.hearts <= 0; }
}

export const SHOP_ITEMS = [
  { id: 'heart',   name: 'BUY HEART',      icon: '❤️',  cost: 30, description: '+1 heart' },
  { id: 'prompt',  name: 'BUY PROMPT',      icon: '💬',  cost: 20, description: '+1 prompt charge' },
  { id: 'shield',  name: 'BUY SHIELD',      icon: '🛡️', cost: 25, description: '+1 use shield item' },
  { id: 'ad',      name: 'WATCH AD (FAKE)', icon: '📺',  cost: 0,  description: '+15 coins (watch 15s ad)' },
];
