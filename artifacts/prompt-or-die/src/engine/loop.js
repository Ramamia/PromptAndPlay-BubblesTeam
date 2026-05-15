/**
 * Core game loop — drives update + render via requestAnimationFrame.
 * Provides a fixed-cap delta time to avoid spiral-of-death.
 */
export class GameLoop {
  /**
   * @param {{ update: Function, render: Function }} callbacks
   */
  constructor({ update, render }) {
    this._update = update;
    this._render = render;
    this._rafId = null;
    this._lastTime = null;
    this._running = false;
    this._maxDt = 1 / 20; // cap at 50ms (20fps min) to avoid death spirals
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._tick.bind(this));
  }

  stop() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _tick(timestamp) {
    if (!this._running) return;

    const dt = Math.min((timestamp - this._lastTime) / 1000, this._maxDt);
    this._lastTime = timestamp;

    this._update(dt);
    this._render();

    this._rafId = requestAnimationFrame(this._tick.bind(this));
  }
}
