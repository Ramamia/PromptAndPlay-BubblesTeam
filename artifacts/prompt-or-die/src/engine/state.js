/**
 * State machine for the game.
 *
 * States:
 *   START       — title screen, waiting to begin
 *   PLAYING     — active microgame in progress
 *   TRANSITION  — brief pause between microgames (shows result)
 *   GAME_OVER   — player has lost all lives
 */

export const STATE = {
  START: 'START',
  PLAYING: 'PLAYING',
  TRANSITION: 'TRANSITION',
  GAME_OVER: 'GAME_OVER',
};

export class StateMachine {
  constructor() {
    this.current = STATE.START;
    this._handlers = {};
    this._transitionTimer = 0;
  }

  /**
   * Register enter/update/exit callbacks for a state.
   * @param {string} state
   * @param {{ enter?: Function, update?: Function, exit?: Function }} handlers
   */
  register(state, handlers) {
    this._handlers[state] = handlers;
  }

  /**
   * Transition to a new state immediately, calling exit on old and enter on new.
   * @param {string} newState
   * @param {any} [payload]  — optional data passed to enter()
   */
  transition(newState, payload) {
    const old = this._handlers[this.current];
    if (old?.exit) old.exit();

    this.current = newState;

    const next = this._handlers[this.current];
    if (next?.enter) next.enter(payload);
  }

  /**
   * Must be called every frame with the delta time.
   * @param {number} dt — seconds since last frame
   */
  update(dt) {
    const handler = this._handlers[this.current];
    if (handler?.update) handler.update(dt);
  }
}
