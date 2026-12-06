// Exercise the real settings protocol: selecting a font, rejecting invalid values and restoring it after restart.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'jarvis-fonts-'));
function start() {
  const env = { ...process.env, HOME: home, USERPROFILE: home, JARVIS_DATA_DIR: path.join(home, 'data') };
  for (const k of Object.keys(env)) if (/_API_KEY$|^JARVIS_HANDS$|^JARVIS_AGENT$/.test(k)) delete env[k];
  const child = spawn(process.execPath, [fileURLToPath(new URL('../sidekick.mjs', import.meta.url))], { env, stdio: ['pipe', 'pipe', 'pipe'] });
  let buffer = '', error = '';
  const out = [], waiters = [];
  child.stderr.on('data', (d) => { error += d; });
  child.stdout.on('data', (d) => {
    buffer += d;
    let end;
    while ((end = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, end); buffer = buffer.slice(end + 1);
      let msg; try { msg = JSON.parse(line); } catch { continue; }
      out.push(msg);
      for (const w of [...waiters]) if (w.test(msg)) { waiters.splice(waiters.indexOf(w), 1); clearTimeout(w.timer); w.resolve(msg); }
    }
  });
  return {
    send: (msg) => child.stdin.write(`${JSON.stringify(msg)}\n`),
    next(test, from = 0) {
      const seen = out.slice(from).find(test);
      if (seen) return Promise.resolve(seen);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`Font protocol timed out: ${error.slice(-2000)}`)), 15000);
        waiters.push({ test, resolve, timer });
      });
    },
    get count() { return out.length; },
    async stop() {
      if (child.exitCode != null) return;
      const exited = new Promise((r) => child.once('exit', r));
      child.stdin.end(); // normal app shutdown flushes pending settings writes
      const timer = setTimeout(() => child.kill(), 5000);
      try { await exited; } finally { clearTimeout(timer); }
    },
  };
}
const isFont = (msg) => msg.type === 'ui' && msg.msg?.kind === 'font';
const isPanel = (msg) => msg.type === 'panel' && msg.msg?.kind === 'state';
let side = start();
try {
  side.send({ type: 'ui_ready' });
  assert.equal((await side.next(isFont)).msg.font, 'martian');
  side.send({ type: 'panel_open' });
  const initial = (await side.next(isPanel)).msg.state;
  assert.equal(initial.font, 'martian');
  assert.equal(initial.fonts.length, 4);
  for (const font of initial.fonts) {
    const from = side.count;
    side.send({ type: 'menu', id: `font:${font.id}` });
    assert.equal((await side.next(isFont, from)).msg.font, font.id);
    assert.equal((await side.next(isPanel, from)).msg.state.font, font.id);
  }
  const from = side.count;
  side.send({ type: 'menu', id: 'font:unknown' });
  side.send({ type: 'ui_ready' });
  assert.equal((await side.next(isFont, from)).msg.font, 'doto', 'invalid values never replace the saved selection');
  await side.stop();
  side = start();
  side.send({ type: 'ui_ready' });
  assert.equal((await side.next(isFont)).msg.font, 'doto', 'the font survives an app restart');
  console.log('font settings protocol tests: passed');
} finally {
  await side.stop();
  fs.rmSync(home, { recursive: true, force: true });
}
