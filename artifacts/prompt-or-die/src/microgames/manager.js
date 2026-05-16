import { DodgeMicrogame }      from './dodge.js';
import { TapMicrogame }        from './tap.js';
import { ClickMicrogame }      from './click.js';
import { SurvivalMicrogame }   from './survival.js';
import { BrokenMicrogame }     from './broken.js';
import { ObedienceMicrogame }  from './obedience.js';
import { TraceMicrogame }      from './trace.js';

// Core pool — always in rotation
const CORE_ROTATION = ['dodge', 'tap', 'survival', 'click', 'broken'];

// Special games — appear at controlled intervals per template spec:
//   Obedience: max 1 in every 4-5 levels → appears at levels 4, 9, 14, 19...
//   Trace:     max 1 in every 5-6 levels → appears at levels 7, 13, 19, 25...
const SPECIAL_AT = {
  4:  'obedience',
  7:  'trace',
  9:  'obedience',
  13: 'trace',
  14: 'obedience',
  19: 'obedience',
  20: 'trace',
  24: 'obedience',
  26: 'trace',
};

export class MicrogameManager {
  constructor() {
    this._games = {
      dodge:      new DodgeMicrogame(),
      tap:        new TapMicrogame(),
      click:      new ClickMicrogame(),
      survival:   new SurvivalMicrogame(),
      broken:     new BrokenMicrogame(),
      obedience:  new ObedienceMicrogame(),
      trace:      new TraceMicrogame(),
    };
    this._currentKey = null;
    this._current    = null;
    this._lastKey    = null;
  }

  pick(level) {
    // Check if this level triggers a special game
    const special = SPECIAL_AT[level];
    if (special && special !== this._lastKey) {
      this._lastKey    = special;
      this._currentKey = special;
      this._current    = this._games[special];
      return special;
    }

    // Regular rotation — never repeat the previous game
    const filtered = CORE_ROTATION.filter(k => k !== this._lastKey);
    const key = filtered[level % filtered.length];
    this._lastKey    = key;
    this._currentKey = key;
    this._current    = this._games[key];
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

  get name()        { return this._currentKey || ''; }
  get timeoutWins() { return this._current?.timeoutWins !== false; }
}
