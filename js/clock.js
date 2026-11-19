(function (root) {
  'use strict';
  // Advance at most one simulation tick per frame. When overloaded, slow down
  // instead of running a burst of ticks that blocks input and skips clock labels.
  function create() {
    let due = null, previousSpeed = 0;
    return {
      reset() { due = null; previousSpeed = 0; },
      ready(now, speed, active) {
        if (!active || !Number.isFinite(now) || speed <= 0) { this.reset(); return false; }
        const interval = 1000 / speed;
        if (due === null || speed !== previousSpeed) { due = now + interval; previousSpeed = speed; return false; }
        if (now < due) return false;
        due = now - due >= interval ? now + interval : due + interval;
        return true;
      }
    };
  }
  root.GenesisClock = { create };
})(typeof window === 'undefined' ? globalThis : window);
