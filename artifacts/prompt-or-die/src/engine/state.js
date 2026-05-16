export const STATE = {
  BOOT: 'BOOT',
  START: 'START',
  CUTSCENE: 'CUTSCENE',
  MENU: 'MENU',
  ANNOUNCE: 'ANNOUNCE',
  MICROGAME: 'MICROGAME',
  PAUSE: 'PAUSE',
  RESULT: 'RESULT',
  SHOP: 'SHOP',
  GAMEOVER: 'GAMEOVER',
};

export class StateMachine {
  constructor() {
    this.current = STATE.BOOT;
    this._handlers = {};
  }
  register(state, handlers) { this._handlers[state] = handlers; }
  transition(state, payload) {
    const old = this._handlers[this.current];
    if (old?.exit) old.exit();
    this.current = state;
    const next = this._handlers[state];
    if (next?.enter) next.enter(payload);
  }
  update(dt) {
    const h = this._handlers[this.current];
    if (h?.update) h.update(dt);
  }
}
