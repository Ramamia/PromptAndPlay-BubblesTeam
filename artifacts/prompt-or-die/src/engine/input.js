export class Input {
  constructor() {
    this.keys = {};
    this._down = new Set();
    this._up = new Set();
    this.mouse = { x: 0, y: 0, down: false, _jd: false, _ju: false, justDown: false, justUp: false };
    this._delayedKeys = {};   // key → remaining delay seconds (for DELAYED_INPUT modifier)
    this.delayMs = 0;         // set by chaos modifier
    this._invertControls = false;
    this._scrambleMap = null; // key remapping for SCRAMBLED modifier

    window.addEventListener('keydown', e => {
      if (!this.keys[e.code]) this._down.add(e.code);
      this.keys[e.code] = true;
      if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
    });
    window.addEventListener('keyup', e => {
      this._up.add(e.code);
      this.keys[e.code] = false;
    });
    window.addEventListener('mousemove', e => {
      this.mouse.x = e.clientX; this.mouse.y = e.clientY;
    });
    window.addEventListener('mousedown', e => {
      this.mouse.down = true; this.mouse._jd = true;
      this.mouse.x = e.clientX; this.mouse.y = e.clientY;
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false; this.mouse._ju = true;
    });
  }

  update() {
    this.justDown = this._down;
    this.justUp = this._up;
    this.mouse.justDown = this.mouse._jd;
    this.mouse.justUp = this.mouse._ju;
    this._down = new Set();
    this._up = new Set();
    this.mouse._jd = false;
    this.mouse._ju = false;
  }

  held(code) { return !!this.keys[code]; }
  pressed(code) { return this.justDown ? this.justDown.has(code) : false; }
  released(code) { return this.justUp ? this.justUp.has(code) : false; }

  getMovement() {
    let x = (this.held('ArrowRight') || this.held('KeyD') ? 1 : 0)
           - (this.held('ArrowLeft')  || this.held('KeyA') ? 1 : 0);
    let y = (this.held('ArrowDown')  || this.held('KeyS') ? 1 : 0)
           - (this.held('ArrowUp')    || this.held('KeyW') ? 1 : 0);
    if (this._invertControls) { x = -x; y = -y; }
    if (this._scrambleMap) {
      // Scramble X and Y axes
      const tmp = x;
      x = this._scrambleMap.swapXY ? y : x;
      if (this._scrambleMap.swapXY) y = tmp;
      x *= this._scrambleMap.flipX ? -1 : 1;
      y *= this._scrambleMap.flipY ? -1 : 1;
    }
    return { x, y };
  }

  setInvert(v) { this._invertControls = v; }
  setScramble(cfg) { this._scrambleMap = cfg; }
  clearModifiers() { this._invertControls = false; this._scrambleMap = null; }
}
