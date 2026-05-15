/**
 * Input handler — tracks keyboard and mouse state each frame.
 * Call input.update() once per frame, then read input.keys, input.mouse.
 */
export class Input {
  constructor() {
    this.keys = {};
    this._keysDown = new Set();
    this._keysUp = new Set();

    this.mouse = { x: 0, y: 0, down: false, justDown: false, justUp: false };
    this._mouseJustDown = false;
    this._mouseJustUp = false;

    window.addEventListener('keydown', (e) => {
      if (!this.keys[e.code]) this._keysDown.add(e.code);
      this.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      this._keysUp.add(e.code);
      this.keys[e.code] = false;
    });
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    window.addEventListener('mousedown', () => {
      this.mouse.down = true;
      this._mouseJustDown = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
      this._mouseJustUp = true;
    });
  }

  /** Call once per frame at the start of the update step. */
  update() {
    this.justDown = this._keysDown;
    this.justUp = this._keysUp;
    this.mouse.justDown = this._mouseJustDown;
    this.mouse.justUp = this._mouseJustUp;

    this._keysDown = new Set();
    this._keysUp = new Set();
    this._mouseJustDown = false;
    this._mouseJustUp = false;
  }

  /** Returns true while key is held. */
  held(code) { return !!this.keys[code]; }

  /** Returns true only on the frame the key was pressed. */
  pressed(code) { return this.justDown ? this.justDown.has(code) : false; }

  /** Returns true only on the frame the key was released. */
  released(code) { return this.justUp ? this.justUp.has(code) : false; }

  /** Returns the movement vector from WASD / Arrow keys. */
  getMovement() {
    const x = (this.held('ArrowRight') || this.held('KeyD') ? 1 : 0)
            - (this.held('ArrowLeft')  || this.held('KeyA') ? 1 : 0);
    const y = (this.held('ArrowDown')  || this.held('KeyS') ? 1 : 0)
            - (this.held('ArrowUp')    || this.held('KeyW') ? 1 : 0);
    return { x, y };
  }
}
