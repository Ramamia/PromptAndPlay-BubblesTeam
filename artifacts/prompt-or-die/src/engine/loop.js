export class GameLoop {
  constructor({ update, render }) {
    this._update = update;
    this._render = render;
    this._rafId = null;
    this._last = null;
    this._running = false;
    this._maxDt = 1 / 20;
  }
  start() {
    if (this._running) return;
    this._running = true;
    this._last = performance.now();
    this._rafId = requestAnimationFrame(this._tick.bind(this));
  }
  stop() {
    this._running = false;
    if (this._rafId) { cancelAnimationFrame(this._rafId); this._rafId = null; }
  }
  _tick(ts) {
    if (!this._running) return;
    const dt = Math.min((ts - this._last) / 1000, this._maxDt);
    this._last = ts;
    try { this._update(dt); } catch(e) { console.error('[loop] update error:', e); }
    try { this._render(); } catch(e) { console.error('[loop] render error:', e); }
    this._rafId = requestAnimationFrame(this._tick.bind(this));
  }
}
