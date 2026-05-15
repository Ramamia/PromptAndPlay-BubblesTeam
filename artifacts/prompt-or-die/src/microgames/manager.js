import { DodgeMicrogame }      from './dodge.js';
import { TapMicrogame }        from './tap.js';
import { ClickMicrogame }      from './click.js';
import { SurvivalMicrogame }   from './survival.js';
import { BrokenMicrogame }     from './broken.js';
import { ObedienceMicrogame }  from './obedience.js';
import { TracingMicrogame }    from './tracing.js';

const GAME_ROTATION = ['dodge', 'tap', 'survival', 'click', 'broken', 'obedience', 'tracing'];

export class MicrogameManager {
  constructor() {
    this._games = {
      dodge:     new DodgeMicrogame(),
      tap:       new TapMicrogame(),
      click:     new ClickMicrogame(),
      survival:  new SurvivalMicrogame(),
      broken:    new BrokenMicrogame(),
      obedience: new ObedienceMicrogame(),
      tracing:   new TracingMicrogame(),
    };
    this._currentKey = null;
    this._current = null;
    this._lastKey = null;
  }

  pick(level) {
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

  get name() { return this._currentKey || ''; }
  get title() { return this._current?.title || this._currentKey?.toUpperCase() || ''; }
}
