(function (root) {
  'use strict';
  function create() {
    let states = new WeakMap();
    function sample(entity, now, duration, snap) {
      let s = states.get(entity);
      if (!s) { s = { x: entity.x, y: entity.y, fromX: entity.x, fromY: entity.y, at: now, direction: 'down' }; states.set(entity, s); }
      const interpolate = () => {
        const t = Math.max(0, Math.min(1, (now - s.at) / Math.max(1, duration)));
        return { x: s.fromX + (s.x - s.fromX) * t, y: s.fromY + (s.y - s.fromY) * t, moving: t < 1 && (s.fromX !== s.x || s.fromY !== s.y) };
      };
      if (s.x !== entity.x || s.y !== entity.y) {
        const previous = interpolate(), dx = entity.x - s.x, dy = entity.y - s.y;
        if (Math.abs(dx) + Math.abs(dy) === 1) s.direction = dx ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        const teleport = snap || Math.abs(dx) + Math.abs(dy) !== 1;
        s.fromX = teleport ? entity.x : previous.x; s.fromY = teleport ? entity.y : previous.y;
        s.x = entity.x; s.y = entity.y; s.at = now;
      }
      return { ...interpolate(), direction: s.direction };
    }
    return { sample, reset: () => { states = new WeakMap(); } };
  }
  root.GenesisMotion = { create };
})(typeof window === 'undefined' ? globalThis : window);
