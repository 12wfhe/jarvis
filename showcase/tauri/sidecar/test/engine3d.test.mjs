import assert from 'node:assert/strict';
import engine from '../../../jarvis/engine3d.js';

const { cycle, STROKE_SECONDS: dt } = engine;
for (let i = 0; i < 80; i++) {
  const { pin, piston, intake, exhaust, stage } = cycle(i * dt / 20);
  const length = Math.hypot(pin[0], piston - pin[1]);
  assert.ok(Math.abs(length - 1.01) < 1e-10, 'the piston and the crank pin stay joined by a rigid rod');
  assert.ok(stage === 0 || intake === 0, 'intake valve stays shut outside the intake stroke');
  assert.ok(stage === 3 || exhaust === 0, 'exhaust valve stays shut outside the exhaust stroke');
}
assert.ok(cycle(dt / 2).intake > 0);
assert.ok(cycle(3.5 * dt).exhaust > 0);
assert.ok(cycle(0).piston > cycle(dt).piston);
assert.ok(Math.abs(cycle(0).piston - cycle(2 * dt).piston) < 1e-10);
assert.deepEqual(cycle(4 * dt), cycle(0), 'the four strokes take two crank revolutions');
console.log('engine cycle tests: passed');
