import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Render the real camera/projection math with a no-op GPU, using part labels as screen coordinates.
const noop = () => {};
const gl = new Proxy({ getShaderParameter: () => true, getProgramParameter: () => true, getExtension: () => null, isContextLost: () => false },
  { get: (target, key) => key in target ? target[key] : noop });
const R = {};
const context = vm.createContext({ window: { Jarvis: R }, document: { createElement: () => ({ getContext: () => gl }) }, console });
vm.runInContext(readFileSync(new URL('../../../jarvis/ink3d.js', import.meta.url), 'utf8'), context);
const view = R.ink3d.create([
  { shape: 'box', at: [-.45, 0, 0], label: 'Left part' },
  { shape: 'box', at: [.45, 0, 0], label: 'Right part' },
], 600, 400);
const baseline = view.frame(0, 1).labels.find((l) => l.text === 'Right part');
view.camera.zoomBy(6, baseline.x / 600 - .5, baseline.y / 400 - .5);
const closeup = view.frame(0, 1).labels.find((l) => l.text === 'Right part');
assert.ok(Math.abs(closeup.x - baseline.x) < 1e-8 && Math.abs(closeup.y - baseline.y) < 1e-8,
  'a close-up stays anchored on the selected part, including parts away from the model center');
view.camera.pan(.1, -.1);
const moved = view.frame(0, 1).labels.find((l) => l.text === 'Right part');
assert.ok(moved.x > closeup.x && moved.y < closeup.y, 'panning can inspect details at close zoom');
view.camera.reset();
const reset = view.frame(0, 1).labels.find((l) => l.text === 'Right part');
assert.ok(Math.abs(reset.x - baseline.x) < 1e-8 && Math.abs(reset.y - baseline.y) < 1e-8, 'Reset restores the original camera framing');
view.dispose();
console.log('3D detail camera tests: passed');
