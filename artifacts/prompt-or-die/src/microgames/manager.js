import { DodgeMicrogame }    from './dodge.js';
import { TapMicrogame }      from './tap.js';
import { ClickMicrogame }    from './click.js';
import { SurvivalMicrogame } from './survival.js';
import { BrokenMicrogame }   from './broken.js';

// Rotation order — always different from previous
const GAME_ROTATION = ['dodge', 'tap', 'survival', 'click', 'broken'];

export class MicrogameManager {
  constructor() {
    this._games = {
      dodge:    new DodgeMicrogame(),
      tap:      new TapMicrogame(),
      click:    new ClickMicrogame(),
      survival: new SurvivalMicrogame(),
      broken:   new BrokenMicrogame(),
    };
    this._currentKey = null;
    this._current = null;
    this._lastKey = null;
  }

  pick(level) {
    // Rotate through pool, never repeat consecutive
    const filtered = GAME_ROTATION.filter(k => k !== this._lastKey);
    const key = filtered[level % filtered.length];
    this._lastKey = key;
    this._currentKey = key;
    this._current = this._games[key];
    return key;
  }

  init(player, W, H, ruleset, worldCtx) {
    if (!this._current) this.pick(0);
    this._current.init(player, W, H, ruleset, worldCtx);
  }

  update(dt, input, player, worldCtx) {
    if (!this._current) return { done: false };
    return this._current.update(dt, input, player, worldCtx);
  }

  draw(renderer, player, worldCtx) {
    if (!this._current) return;
    this._current.draw(renderer, player, worldCtx);
  }

  get name()         { return this._currentKey || ''; }
  // true = timer expiry means player survived (win); false = partial score (fail)
  get timeoutWins()  { return this._current?.timeoutWins !== false; }
}
