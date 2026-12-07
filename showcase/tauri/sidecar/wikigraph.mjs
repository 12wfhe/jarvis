// A local, bounded view of the wiki. Links are references in notes, never inferred relationships.
import fs from 'node:fs/promises';
import path from 'node:path';
import { checkRead, SAFE } from './safety.mjs';

const MAX_NOTES = 120, MAX_FILE = 256 * 1024, MAX_BYTES = 4 * 1024 * 1024;
export async function wikiGraph(locations, home) {
  const empty = { nodes: [], links: [] };
  if (!locations) return { ...empty, status: 'unconfigured' };
  const root = locations.context || locations.root;
  if (!root || checkRead(root, home, { recursive: true }).level !== SAFE) return { ...empty, status: 'unavailable' };
  const notes = [], queue = [[root, 0]];
  let bytes = 0, visited = 0, limited = false, unreadable = false;
  while (queue.length && notes.length < MAX_NOTES && bytes < MAX_BYTES && visited < 2000) {
    const [dir, depth] = queue.shift();
    if (checkRead(dir, home).level !== SAFE) continue;
    let entries;
    try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { unreadable = true; continue; }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (++visited > 2000) { limited = true; break; }
      if (entry.name.startsWith('.') || ['node_modules', '_raw', 'raw', '.agents'].includes(entry.name.toLowerCase())) continue;
      const file = path.join(dir, entry.name);
      if (entry.isSymbolicLink() || checkRead(file, home).level !== SAFE) continue;
      if (entry.isDirectory()) {
        if (depth < 8) queue.push([file, depth + 1]); else limited = true;
        continue;
      }
      if (!entry.isFile() || !/\.(md|markdown)$/i.test(entry.name)) continue;
      try {
        const stat = await fs.stat(file);
        if (stat.size > MAX_FILE || bytes + stat.size > MAX_BYTES) { limited = true; continue; }
        const text = await fs.readFile(file, 'utf8');
        bytes += stat.size;
        const id = path.relative(root, file).split(path.sep).join('/');
        const heading = /^#\s+(.+)$/m.exec(text)?.[1]?.trim();
        notes.push({ id, title: heading || entry.name.replace(/\.(md|markdown)$/i, ''), group: id.includes('/') ? id.split('/')[0] : 'Wiki', text });
      } catch { unreadable = true; }
      if (notes.length >= MAX_NOTES || bytes >= MAX_BYTES) { limited = true; break; }
    }
  }
  if (queue.length) limited = true;
  // An ambiguous short name must not create a connection to an arbitrary note.
  const names = new Map(), exact = new Map();
  const key = (s) => s.replace(/\.(md|markdown)$/i, '').toLowerCase();
  for (const note of notes) {
    exact.set(key(note.id), note.id);
    for (const alias of new Set([key(path.posix.basename(note.id)), key(note.title)])) {
      names.set(alias, names.has(alias) ? null : note.id);
    }
  }
  const links = [], seen = new Set();
  for (const note of notes) {
    const body = note.text.replace(/^---\r?\n[\s\S]*?\r?\n---\s*\r?\n/, '').replace(/```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`/g, '');
    const refs = [...body.matchAll(/\[\[([^\]\n]+)\]\]|\[[^\]\n]*\]\(<?([^\s)>]+)>?(?:\s+"[^"]*")?\)/g)];
    for (const ref of refs) {
      let target = (ref[1] ? ref[1].split('|')[0] : ref[2]).split('#')[0].trim();
      try { target = decodeURIComponent(target); } catch { continue; }
      if (!target || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(target)) continue;
      target = target.replace(/\\/g, '/');
      const relative = key(path.posix.normalize(path.posix.join(path.posix.dirname(note.id), target)));
      const to = exact.get(relative) || (ref[1] ? exact.get(key(target.replace(/^\//, ''))) || names.get(key(target)) : null);
      if (!to || to === note.id) continue;
      const pair = [note.id, to].sort().join('\0');
      if (!seen.has(pair)) { seen.add(pair); links.push({ from: note.id, to }); }
    }
  }
  return { status: notes.length ? 'ready' : unreadable ? 'unavailable' : 'empty', name: path.basename(root), limited,
    nodes: notes.map(({ text, ...note }) => ({ ...note, preview: text.slice(0, 12000) })), links };
}
