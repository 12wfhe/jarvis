// Font selection preserves font sizes, Arabic shaping and the font used to lay out existing drawings.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import fonts from '../../../jarvis/fonts.js';

const mono = '500 13px "Martian Mono", "Jarvis Arabic", monospace';
assert.equal(fonts.pick('unknown').id, 'martian', 'old or invalid settings fall back to the default');
assert.equal(fonts.resolve(mono, 'martian'), mono);
assert.match(fonts.resolve(mono, 'courier'), /^500 13px "Courier New", Courier, "Jarvis Arabic"/);
assert.match(fonts.resolve('800 16px "Doto", "Martian Mono", monospace', 'system'), /^800 16px ui-monospace/);
assert.equal(fonts.resolve(fonts.resolve(mono, 'doto'), 'doto'), fonts.resolve(mono, 'doto'), 'resolving a measured font again is harmless');

const pending = [], events = [], properties = new Map();
const page = {
  document: { fonts: { load: () => new Promise((done) => pending.push(done)) }, documentElement: { style: { setProperty: (k, v) => properties.set(k, v) } } },
  Jarvis: { rtlFont: (text, font) => text === 'عربي' ? font.replace('"Martian Mono"', '"Jarvis Arabic RTL", "Martian Mono"') : font },
  CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
  dispatchEvent: (e) => events.push(e),
};
vm.runInContext(fs.readFileSync(new URL('../../../jarvis/fonts.js', import.meta.url), 'utf8'), vm.createContext(page));
const first = page.Jarvis.fonts.set('courier'), last = page.Jarvis.fonts.set('doto');
pending[1](); await last;
pending[0](); await first;
assert.equal(page.Jarvis.fonts.id, 'doto', 'a slow earlier font load cannot overwrite the latest selection');
assert.equal(events.length, 1);
assert.equal(properties.get('--output-font'), fonts.stack('doto'), 'HTML replies receive the selected stack');
assert.match(page.Jarvis.rtlFont('عربي', mono), /^500 13px "Jarvis Arabic RTL", "Doto"/, 'Arabic stays first with a custom font');
assert.equal(page.Jarvis.fonts.resolve(mono, 'martian'), mono, 'an existing drawing can keep the font it was measured with');
assert.match(page.Jarvis.rtlFont('text', mono, 'courier'), /"Courier New"/, 'canvas text and exports can use their saved font');
console.log('font selection tests: passed');
