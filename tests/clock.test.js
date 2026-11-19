const assert = require('node:assert/strict');
require('../js/clock.js');
const clock = GenesisClock.create();
assert.equal(clock.ready(0, 1, true), false);
assert.equal(clock.ready(999, 1, true), false);
assert.equal(clock.ready(1000, 1, true), true);
assert.equal(clock.ready(1001, 1, true), false);
assert.equal(clock.ready(1500, 5, true), false);
assert.equal(clock.ready(1700, 5, true), true);
assert.equal(clock.ready(5000, 5, true), true);
assert.equal(clock.ready(5016, 5, true), false, 'no backlog burst');
assert.equal(clock.ready(5200, 5, true), true);
assert.equal(clock.ready(6000, 5, false), false);
assert.equal(clock.ready(10000, 5, true), false, 'resume without catching up');
assert.equal(clock.ready(10200, 5, true), true);
for (const speed of [1, 2, 5]) {
 const c = GenesisClock.create(); let ticks = 0;
 for (let frame = 0; frame <= 60 * 60; frame++) if (c.ready(frame * 1000 / 60, speed, true)) ticks++;
 assert(Math.abs(ticks - 60 * speed) <= 1, `${speed}x cadence: ${ticks}`);
}
console.log('clock cadence, speed changes, overload and resume: passed');
