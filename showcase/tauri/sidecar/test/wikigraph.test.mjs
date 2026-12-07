import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { wikiGraph } from '../wikigraph.mjs';

const home = await fs.mkdtemp(path.join(os.tmpdir(), 'jarvis-wikigraph-'));
try {
  const root = path.join(home, 'notes'), context = path.join(root, 'wiki');
  await fs.mkdir(path.join(context, 'topics'), { recursive: true });
  await fs.mkdir(path.join(context, '.ssh'));
  await fs.mkdir(path.join(context, '_raw'));
  await fs.writeFile(path.join(context, 'index.md'), '# My wiki\n[[Alpha|First note]]\n[Second](topics/beta.md#details)\n[[Missing]]\n[[Duplicate]]\n[[My wiki]]\n[Outside](../../outside.md)\n[Web](https://example.com)\n```\n[[Code only]]\n```');
  await fs.writeFile(path.join(context, 'topics', 'alpha.md'), '# Alpha\n[[topics/beta]]\n[[My wiki]]');
  await fs.writeFile(path.join(context, 'topics', 'beta.md'), '# Beta\n[Home](../index.md)');
  await fs.writeFile(path.join(context, 'code.md'), '# Code only');
  await fs.writeFile(path.join(context, 'one.md'), '# Duplicate');
  await fs.writeFile(path.join(context, 'two.md'), '# Duplicate');
  await fs.writeFile(path.join(context, '.ssh', 'private.md'), '# Secret');
  await fs.writeFile(path.join(context, '_raw', 'proof.md'), '# Raw evidence');
  await fs.writeFile(path.join(context, 'huge.md'), 'x'.repeat(256 * 1024 + 1));
  await fs.writeFile(path.join(home, 'outside.md'), '# Outside');
  const graph = await wikiGraph({ root, context }, home);
  assert.equal(graph.status, 'ready');
  assert.equal(graph.nodes.length, 6, 'only bounded Markdown notes are indexed');
  assert.equal(graph.links.length, 3, 'wiki links and relative Markdown links form unique real connections');
  assert.ok(graph.links.every((l) => !['one.md', 'two.md', 'code.md'].includes(l.to)), 'ambiguous names and code examples do not invent relationships');
  assert.equal(graph.nodes.find((n) => n.title === 'Alpha').group, 'topics');
  assert.equal(graph.limited, true, 'skipped oversized notes are disclosed');
  assert.equal((await wikiGraph(null, home)).status, 'unconfigured');
  assert.equal((await wikiGraph({ root: home }, home)).status, 'unavailable', 'safety rejects recursively reading the entire home');
  assert.equal((await wikiGraph({ root: path.join(home, '.ssh') }, home)).status, 'unavailable', 'secret paths go through safety');
  assert.equal((await wikiGraph({ root: path.join(home, 'gone') }, home)).status, 'unavailable');
  const empty = path.join(home, 'empty'); await fs.mkdir(empty);
  assert.equal((await wikiGraph({ root: empty }, home)).status, 'empty');
  const many = path.join(home, 'many'); await fs.mkdir(many);
  for (let i = 0; i < 125; i++) await fs.writeFile(path.join(many, `${i}.md`), `# Note ${i}`);
  const bounded = await wikiGraph({ root: many }, home);
  assert.equal(bounded.nodes.length, 120);
  assert.equal(bounded.limited, true);
} finally {
  await fs.rm(home, { recursive: true, force: true });
}
console.log('wiki graph tests: passed');
