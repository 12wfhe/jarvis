import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';
import historyAPI from '../../../jarvis/explanation-history.js';
import { parseTex } from '../draw.mjs';
import { handMotion } from '../../../jarvis/gesture-math.js';

const memory = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: (key) => data.delete(key) };
};
const storage = memory(), history = historyAPI.create(storage);
const day = new Date(2026, 11, 7, 12).getTime();
assert.equal(historyAPI.dateKey(day), '2026-12-07');
assert.equal(historyAPI.dateKey(new Date(2026, 0, 3, 0, 1).getTime()), '2026-01-03', 'date headings use the local day, including padded month/day');
const flow = { kind: 'flow', title: 'The engine cycle', part: 'cycle', nodes: [{ id: 'a', text: 'Intake' }, { id: 'b', text: 'Compression' }], links: [{ from: 'a', to: 'b' }], lay: { layers: [['a'], ['b']], via: {}, back: [] } };
history.record({ id: 'first', mark: flow, question: 'How does an engine work?', at: day });
const saved = historyAPI.create(storage);
assert.equal(saved.entries[0].mark.title, 'The engine cycle');
assert.equal(saved.entries[0].question, 'How does an engine work?');
history.record({ id: 'text', mark: { kind: 'text', text: 'A cycle of four strokes.' }, question: 'How does an engine work?', at: day });
assert.equal(historyAPI.topics(history.entries).length, 1, 'older results with the same question migrate into one topic');
assert.equal(historyAPI.topics(history.entries)[0].entries.length, 2);
for (const kind of ['text', 'card', 'note', 'list', 'sources']) assert.equal(historyAPI.category({ kind }), 'text');
for (const kind of ['flow', 'mindmap', 'map', 'table', 'drawing', 'math']) assert.equal(historyAPI.category({ kind }), 'diagram');
assert.equal(historyAPI.category({ kind: 'model' }), 'simulation');
for (let i = 0; i < 55; i++) history.record({ id: `next-${i}`, mark: { kind: 'note', text: 'Saved' } });
assert.equal(history.entries.length, 50);
assert.equal(historyAPI.create(storage).entries[0].id, 'next-5');
history.record({ id: 'next-54', mark: { kind: 'note', text: 'Updated' } });
assert.equal(history.entries.length, 50, 'updates do not duplicate results');
assert.equal(history.record({ id: 'action', mark: { kind: 'open', url: 'https://example.com' } }), null);
assert.equal(historyAPI.create({ getItem: () => '{bad json' }).entries.length, 0);
assert.equal(historyAPI.create({ getItem: () => '{}' }).entries.length, 0);
const unavailable = historyAPI.create({ getItem() { throw Error('disabled'); }, setItem() { throw Error('disabled'); } });
unavailable.record({ id: 'offline', mark: { kind: 'text', text: 'Still here' } });
assert.equal(unavailable.entries.length, 1);
const limitedStorage = memory();
limitedStorage.setItem = function (key, value) { if (JSON.parse(value).length > 2) throw Error('quota'); this.value = value; };
limitedStorage.getItem = () => limitedStorage.value;
const limited = historyAPI.create(limitedStorage);
for (let i = 0; i < 4; i++) limited.record({ id: `q${i}`, mark: { kind: 'text', text: 'Saved' } });
assert.deepEqual(historyAPI.create(limitedStorage).entries.map((e) => e.id), ['q2', 'q3']);
history.clear();
assert.equal(historyAPI.create(storage).entries.length, 0);
history.record({ id: 'topic-model', topicId: 'engine-topic', topicTitle: 'Engine', topicAt: day, at: day, mark: { kind: 'model', title: 'Engine', parts: [] } });
history.record({ id: 'topic-followup', topicId: 'engine-topic', topicTitle: 'Engine', topicAt: day, at: day + 86400000, question: 'Why does it compress?', mark: { kind: 'text', text: 'Compression heats the mixture.' } });
assert.equal(historyAPI.topics(historyAPI.create(storage).entries).length, 1, 'topic identity persists across days and different follow-up questions');

// Real DOM + the actual ink renderer, with deterministic time and a canvas stand-in.
const noop = () => {};
function makeUI(saved = memory()) {
  const { window, document } = parseHTML('<html><body></body></html>');
  const texts = [], errors = [], events = [], frames = new Map(), models = [];
  let videoTime = 0;
  let time = 0, frameID = 0, frameTime = 0;
  const drawingContext = () => new Proxy({
    measureText: (text) => ({ width: String(text).length * 7 }), fillText: (text) => texts.push(String(text)),
    createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }), getLineDash: () => [],
  }, { get: (target, key) => key in target ? target[key] : noop });
  const create = document.createElement.bind(document);
  document.createElement = (tag, ...args) => {
    const element = create(tag, ...args);
    if (tag === 'canvas') { const context = drawingContext(); element.getContext = () => context; }
    if (tag === 'video') {
      element.play = async () => {};
      Object.defineProperties(element, { readyState: { get: () => 2 }, currentTime: { get: () => (videoTime += .05) }, videoWidth: { get: () => 640 }, videoHeight: { get: () => 480 } });
    }
    element.setPointerCapture = noop;
    return element;
  };
  Object.defineProperties(window.HTMLElement.prototype, {
    clientWidth: { configurable: true, get() { return this.classList?.contains('jw-layer-surface') ? this.closest('.jw-layer.is-focused') ? 1000 : 300 : 800; } },
    clientHeight: { configurable: true, get() { return this.classList?.contains('jw-layer-surface') ? this.closest('.jw-layer.is-focused') ? 650 : 280 : 600; } },
  });
  window.HTMLElement.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight }; };
  document.fonts = { load: async () => [] };
  const R = { origin: { x: 0, y: 0 }, tiles: [], rtlFont: (_, font) => font, rtl: () => false, voiceOut: { playing: () => false }, sfx: { play: () => events.push('sound') } };
  R.ink3d = { create: () => {
    const calls = [];
    const camera = Object.fromEntries(['reset', 'orbit', 'pan', 'zoomBy', 'twist'].map((name) => [name, (...args) => calls.push({ name, args })]));
    camera.calls = calls;
    const model = { available: true, camera, frame: () => ({ labels: [] }), dispose: noop }; models.push(model); return model;
  }, paintFrame: () => texts.push('3D frame') };
  window.Jarvis = R;
  const context = vm.createContext({ window, document, localStorage: saved, JarvisExplanationHistory: historyAPI,
    console: { error: (...args) => errors.push(args), warn: noop }, performance: { now: () => (time += 200) },
    structuredClone, setTimeout: (fn) => setTimeout(fn, 0), clearTimeout, setInterval, clearInterval,
    requestAnimationFrame: (fn) => { frames.set(++frameID, fn); return frameID; }, cancelAnimationFrame: (id) => frames.delete(id),
    matchMedia: () => ({ matches: true }), addEventListener: noop, innerWidth: 1400, innerHeight: 900, devicePixelRatio: 1,
    Path2D: class { moveTo() {} lineTo() {} closePath() {} },
  });
  for (const file of ['engine3d.js', 'ink.js', 'workspace.js']) vm.runInContext(readFileSync(new URL(`../../../jarvis/${file}`, import.meta.url), 'utf8'), context);
  R.ink.send = (event) => events.push(event);
  const root = document.querySelector('.jarvis-workspace');
  return { R, root, document, window, texts, errors, events, models, storage: saved,
    installGestures() {
      window.Jarvis = R;
      const state = { requests: 0, stopped: 0, samples: 0, projectionClosed: 0 };
      const track = { stop() { state.stopped++; }, addEventListener: noop };
      const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
      const pinch = (x) => {
        const points = Array.from({ length: 21 }, () => ({ x, y: .6 }));
        for (const [i, joint] of [5, 9, 13, 17].entries()) {
          const fingerX = x + (i - 1.5) * .02;
          points[joint] = { x: fingerX, y: .5 }; points[joint + 1] = { x: fingerX, y: .45 }; points[joint + 3] = { x: fingerX, y: .38 };
        }
        points[4] = { x: points[8].x - .01, y: points[8].y }; return points;
      };
      Object.assign(context, {
        navigator: { mediaDevices: { getUserMedia: async () => { state.requests++; return stream; } } }, HTMLMediaElement: { HAVE_CURRENT_DATA: 2 },
        FilesetResolver: { forVisionTasks: async () => ({}) },
        HandLandmarker: { createFromOptions: async () => ({ close: noop, detectForVideo() {
          state.samples++; return { landmarks: state.samples < 3 ? [pinch(.15), pinch(.4)] : [pinch(.12), pinch(.43)] };
        } }) }, handMotion,
        createHandProjection: () => ({ draw: noop, close() { state.projectionClosed++; } }),
      });
      const source = readFileSync(new URL('../../../jarvis/gesture-control.js', import.meta.url), 'utf8').replace(/^import .*;\r?\n/gm, '');
      vm.runInContext(source, context);
      return state;
    },
    render() { const pending = [...frames.values()]; frames.clear(); frameTime += 50; for (const fn of pending) fn(frameTime); } };
}
const waitFor = async (predicate) => { for (let i = 0; i < 500; i++) { if (predicate()) return; await new Promise((r) => setTimeout(r, 2)); } assert.fail('Timed out waiting for topic layers'); };
const ui = makeUI(), find = (selector) => ui.root.querySelector(selector);
const dated = makeUI(storage);
dated.R.workspace.open(); dated.render();
assert.deepEqual([...dated.root.querySelectorAll('.jw-date-toggle time')].map((node) => node.textContent), ['2026-12-08', '2026-12-07'], 'history has an exact date accordion for every day the topic was discussed');
dated.R.workspace.close();
ui.R.workspace.reply({ type: 'start', question: 'How does an engine work?' });
ui.R.workspace.reply({ type: 'text', text: 'The piston compresses a fuel mixture.' });
assert.equal(ui.R.workspace.isOpen, true, 'text opens the middle screen');
assert.equal(find('.jw-topic-texts .jw-layer-prose').textContent, 'The piston compresses a fuel mixture.');
assert.ok(find('.jw-camera .jw-explanations .jw-topic-texts .jw-layer-prose'), 'explanations live in the right rail');
assert.equal(find('.jw-explanations').previousElementSibling.tagName, 'DL', 'the explanation rail follows the gesture guide');
assert.equal(find('.jw-main .jw-topic-texts'), null, 'the text rail does not take space from the visual stage');
assert.equal(historyAPI.create(ui.storage).entries.length, 0, 'streaming text is only persisted when completed');
const tracking = ui.installGestures();
await ui.R.gestureControl.start();
assert.equal(tracking.requests, 0, 'text reading does not fall back to a hidden desktop model or open the camera');
ui.R.gestureControl.stop();
ui.R.ink.play({ id: 'lesson', seg: 0, last: true, beats: [{ caption: 'The four strokes.', marks: [
  flow, { kind: 'model', title: 'Four-stroke engine', part: 'engine', preset: 'four_stroke_engine' },
] }] });
await ui.R.ink.whenIdle();
ui.R.workspace.reply({ type: 'done' });
ui.R.workspace.reply({ type: 'done' });
ui.render();
assert.equal(ui.errors.length, 0, ui.errors.map(String).join('; '));
assert.equal(ui.root.querySelectorAll('.jw-layer').length, 3, 'text, diagram and model stay together in the topic');
assert.equal(find('[data-title]').textContent, 'How does an engine work?');
assert.equal(find('.jw-topic').classList.contains('has-model'), true);
assert.ok(find('.jw-topic-models .jw-layer-simulation canvas'), 'the model occupies the middle zone');
assert.ok(find('.jw-topic-diagrams canvas'), 'the diagram remains beside the model');
assert.ok(ui.texts.includes('Intake') && ui.texts.includes('Compression') && ui.texts.includes('3D frame'), 'all visual layers are painted');
assert.equal(ui.R.inkRects().length, 0, 'topic layers never create desktop hit regions');
assert.equal(ui.R.workspace.holdsPart('cycle'), true);
assert.equal(ui.R.workspace.holdsPart('engine'), true, 'all scene layers survive incoming drawings');
assert.equal(find('.jw-reply').hidden, true, 'normal reply text lives in the topic');
const topicId = historyAPI.topics(historyAPI.create(ui.storage).entries)[0].id;
assert.equal(historyAPI.create(ui.storage).entries.length, 3, 'one completed reply is saved exactly once');
const diagram = find('.jw-layer-diagram'), model = find('.jw-layer-simulation'), explanation = find('.jw-layer-text').closest('.jw-layer');
const modelTarget = ui.R.workspace.gestureTarget('engine');
assert.equal(modelTarget.available(), true);
modelTarget.apply({ mode: 'zoom', zoom: 1.1, twist: 0, dx: 0, dy: 0, anchor: { x: .8, y: .4 }, aspect: 4 / 3 });
assert.equal(model.parentElement, find('.jw-topic-focus'), 'spreading two pinches automatically enlarges the model');
assert.equal(modelTarget.available(), true, 'the same gesture target stays available while enlarging');
const modelCamera = ui.models[0].camera;
const zoomCall = modelCamera.calls.findLast((call) => call.name === 'zoomBy');
assert.equal(zoomCall.args[0], 1.1);
assert.ok(zoomCall.args[1] > 0 && zoomCall.args[2] < 0, 'gesture zoom anchors to the detail between the hands instead of the model center');
assert.equal(modelCamera.calls.some((call) => call.name === 'reset'), false, 'enlarging keeps the existing camera pose');
modelTarget.apply({ mode: 'pan', dx: .03, dy: -.02 });
modelTarget.apply({ mode: 'zoom', zoom: .9, twist: .04, anchor: { x: .8, y: .4 }, aspect: 4 / 3 });
assert.ok(modelCamera.calls.some((call) => call.name === 'pan'));
assert.ok(modelCamera.calls.some((call) => call.name === 'twist'));
find('[data-unfocus]').click();
assert.equal(model.parentElement, find('.jw-topic-models'));
await ui.R.gestureControl.start('engine');
ui.render(); ui.render(); ui.render(); ui.render();
assert.ok(model.parentElement === find('.jw-topic-focus'), 'real two-pinch tracking enlarges the model');
assert.equal(ui.R.gestureControl.runningFor('engine'), true, 'enlarging does not stop hand tracking');
assert.equal(tracking.requests, 1, 'focusing reuses the active camera stream');
find('[data-unfocus]').click();
assert.equal(ui.R.gestureControl.runningFor('engine'), true, 'returning to the topic also keeps tracking active');
ui.R.gestureControl.stop();
assert.equal(tracking.stopped, 1, 'Stop releases the camera');
assert.equal(tracking.projectionClosed, 1, 'Stop removes the hand projection');
const thumbnailWidth = diagram.querySelector('canvas').width;
diagram.querySelector('button').click();
ui.render();
assert.equal(find('.jw-topic').classList.contains('is-focused'), true);
assert.equal(diagram.parentElement, find('.jw-topic-focus'), 'clicking a diagram moves it to the foreground');
assert.ok(diagram.querySelector('canvas').width > thumbnailWidth, 'the focused diagram is repainted at the larger size');
assert.equal(model.parentElement, find('.jw-topic-models'), 'the model remains behind the focused diagram');
assert.equal(find('[data-unfocus]').hidden, false);
find('[data-unfocus]').click();
assert.equal(diagram.parentElement, find('.jw-topic-diagrams'));
const diagramTarget = ui.R.workspace.gestureTarget('cycle');
diagramTarget.apply({ mode: 'zoom', zoom: 1.1, twist: 0, dx: 0, dy: 0, anchor: { x: .4, y: .5 }, aspect: 4 / 3 });
assert.equal(diagram.parentElement, find('.jw-topic-focus'), 'gesture zoom also enlarges a selected diagram');
assert.equal(diagramTarget.available(), true);
find('[data-unfocus]').click();
explanation.querySelector('button').click();
assert.equal(explanation.parentElement, find('.jw-topic-focus'), 'text can also be brought forward');
ui.R.workspace.reply({ type: 'start', question: 'What happens during compression?' });
ui.R.workspace.reply({ type: 'text', text: 'Both valves close as the piston rises.' });
ui.R.workspace.reply({ type: 'done' });
assert.equal(explanation.parentElement, find('.jw-topic-focus'), 'follow-ups do not interrupt a focused layer');
assert.equal(ui.root.querySelectorAll('.jw-layer').length, 4);
assert.equal(historyAPI.topics(historyAPI.create(ui.storage).entries).length, 1, 'follow-up questions stay in the same topic');
assert.equal(ui.R.workspace.unfocusLayer(), true);
assert.equal(ui.R.workspace.unfocusLayer(), false);

const dateToggle = find('.jw-date-toggle'), historyList = find('.jw-history-topics');
assert.equal(dateToggle.querySelector('time').textContent, historyAPI.dateKey(Date.now()));
assert.equal(dateToggle.getAttribute('aria-expanded'), 'true');
dateToggle.click();
assert.equal(historyList.hidden, true, 'collapsing a date hides its topics');
assert.equal(dateToggle.getAttribute('aria-expanded'), 'false');
find('[data-history-filter="diagram"]').click();
assert.equal(find('.jw-history-topics').hidden, true, 'collapse state survives filtering');
assert.equal(ui.root.querySelectorAll('[data-topic-id]').length, 1, 'type filters list topics with that type');
find('.jw-date-toggle').click();
assert.equal(find('.jw-history-topics').hidden, false, 'the triangle expands the dated history again');
find('[data-history-filter="all"]').click();

find('[data-new-topic]').click();
ui.R.workspace.reply({ type: 'start', question: 'What is gravity?' });
ui.R.workspace.reply({ type: 'text', text: 'Gravity attracts masses.' });
ui.R.workspace.reply({ type: 'done' });
assert.equal(ui.root.querySelectorAll('.jw-layer').length, 1, 'New topic starts a separate scene');
assert.equal(historyAPI.topics(historyAPI.create(ui.storage).entries).length, 2);
find(`[data-topic-id="${topicId}"]`).click();
await waitFor(() => ui.root.querySelectorAll('.jw-layer').length === 4 && !find('.jw-layer-loading:not([hidden])'));
assert.equal(find('[data-title]').textContent, 'How does an engine work?');

const reloaded = makeUI(ui.storage), reFind = (selector) => reloaded.root.querySelector(selector);
reloaded.R.workspace.open(); reloaded.render();
assert.equal(reFind('.jw-overview').hidden, false, 'a new launch starts on Overview');
reFind(`[data-topic-id="${topicId}"]`).click();
await waitFor(() => reloaded.root.querySelectorAll('.jw-layer').length === 4 && !reFind('.jw-layer-loading:not([hidden])'));
reloaded.render();
assert.equal(reFind('.jw-topic-texts').children.length, 2, 'all explanations survive a reload');
assert.ok(reFind('.jw-topic-models canvas') && reFind('.jw-topic-diagrams canvas'), 'opening history restores the entire scene');
assert.ok(reloaded.texts.includes('3D frame') && reloaded.texts.includes('Compression'));
assert.deepEqual(reloaded.events, [], 'history restores without speech or app actions');
assert.equal(await reloaded.R.ink.restoreWorkspace({ kind: 'open', url: 'https://example.com' }), null);
for (const mark of [
  { kind: 'table', title: 'Comparison', columns: ['A'], rows: [['B']] },
  { kind: 'math', steps: [{ tex: '1+1=2', tree: parseTex('1+1=2') }] },
  { kind: 'mindmap', title: 'Map', branches: [{ text: 'Branch', items: ['Detail'] }] },
]) {
  const card = await reloaded.R.ink.restoreWorkspace(mark);
  assert.ok(card?.card);
  assert.ok(reloaded.R.ink.paintWorkspace(reFind('canvas').getContext('2d'), card, 800, 600));
  card.alive = false;
}
reFind('[data-home]').click();
assert.equal(reFind('.jw-topic').hidden, true);
reFind('[data-brain]').click();
assert.equal(reFind('.jw-brain').hidden, false, 'Second brain still opens its wiki graph');
reloaded.R.workspace.panelMessage({ kind: 'wiki_graph', seq: 1, graph: { status: 'ready', nodes: [
  { id: 'a.md', title: '<script>Alpha</script>', group: 'Wiki', preview: '<img src=x onerror=alert(1)>' },
  { id: 'b.md', title: 'Beta', group: 'Wiki', preview: 'B note' },
], links: [{ from: 'a.md', to: 'b.md' }] } });
assert.equal(reloaded.root.querySelectorAll('.jw-wiki-edges line').length, 1);
reFind('.jw-wiki-node').click();
assert.equal(reFind('[data-wiki-preview]').textContent, '<img src=x onerror=alert(1)>');
assert.equal(reFind('[data-wiki-preview] img'), null);
assert.equal(reFind('.jw-brain script'), null);
const routes = [], settingsFrame = reFind('.jw-settings iframe');
settingsFrame.contentWindow = { __panelNavigate: (page) => routes.push(page), __panelOpen: noop, __panelShut: noop };
reFind('[data-brain-setup]').click(); settingsFrame.dispatchEvent(new reloaded.window.Event('load'));
assert.equal(routes.at(-1), 'secondbrain');
reFind('[data-memory]').click(); assert.equal(routes.at(-1), 'memory');
reFind('[data-abilities]').click(); assert.equal(routes.at(-1), 'abilities');
reFind('[data-home]').click();
reFind('[data-clear-history]').click();
assert.equal(historyAPI.create(ui.storage).entries.length, 0);
assert.equal(reFind('.jw-history-empty').hidden, false);
reloaded.R.workspace.close(); ui.R.workspace.close();
assert.equal(reloaded.errors.length, 0, reloaded.errors.map(String).join('; '));
console.log('workspace date accordions and immersive topic scenes: passed');
