import assert from 'node:assert/strict';
import { createHandProjection } from '../../../jarvis/hand-projection.js';

const canvases = [];
function canvas() {
  const calls = [];
  const ctx = { globalAlpha: 1, setTransform() {}, clearRect() { calls.push('clear'); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
    arc() { calls.push('mask-disc'); }, fill() { calls.push('fill'); }, fillRect() {},
    createLinearGradient() { return { addColorStop() {} }; }, save() {}, restore() {},
    drawImage(source) { calls.push({ composite: true, source, alpha: this.globalAlpha }); }, stroke() { calls.push('stroke'); } };
  const element = { style: {}, hidden: true, setAttribute() {}, getContext: () => ctx, remove() { this.removed = true; }, ctx, calls };
  canvases.push(element); return element;
}
const mounted = [];
globalThis.document = { createElement: (tag) => { assert.equal(tag, 'canvas'); return canvas(); }, body: { append: (element) => mounted.push(element) } };
globalThis.window = { devicePixelRatio: 2 };
try {
  const projection = createHandProjection(), [screen, mask] = canvases;
  const hand = Array.from({ length: 21 }, (_, i) => ({ x: .35 + (i % 5) * .03, y: .3 + Math.floor(i / 5) * .08 }));
  projection.draw({ landmarks: [hand] }, [100, 50, 640, 480], 4 / 3);
  assert.equal(screen.hidden, false);
  assert.equal(screen.width, 1280);
  assert.equal(screen.style.pointerEvents, 'none');
  assert.deepEqual(mounted, [screen], 'only the silhouette canvas is mounted; no camera image is shown');
  const composite = screen.calls.find((call) => call.composite);
  assert.equal(composite.source, mask);
  assert.ok(composite.alpha > 0 && composite.alpha < .4, 'the combined silhouette is translucent');
  assert.equal(screen.calls.includes('mask-disc'), false, 'no landmark dots are drawn on screen');
  assert.equal(screen.calls.includes('stroke'), false, 'no bone lines or internal joints are drawn');
  assert.ok(mask.calls.includes('fill'), 'the hand has a filled shape');
  projection.draw({ landmarks: [hand, hand] }, [0, 0, 800, 600], 4 / 3);
  assert.equal(screen.calls.filter((call) => call.composite).length, 3, 'each hand is composited once per frame without dark finger overlaps');
  projection.draw({ landmarks: [] }, [0, 0, 800, 600], 4 / 3);
  assert.equal(screen.hidden, true, 'lost hands disappear immediately');
  projection.draw({ landmarks: [hand] }, [0, 0, 0, 600], 4 / 3);
  assert.equal(screen.hidden, true, 'collapsed targets do not render a hand');
  projection.close();
  assert.equal(screen.removed, true);
  assert.equal(mask.width, 1, 'the mask backing store is released');
} finally { delete globalThis.document; delete globalThis.window; }
console.log('translucent hand silhouette tests: passed');
