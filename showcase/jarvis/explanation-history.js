// Saved drawing data, independent of the short-lived overlay marks. Never replay actions from history.
(() => {
  const KEY = 'jarvis.explanations.v1', LIMIT = 50;
  const KINDS = new Set(['text', 'drawing', 'card', 'note', 'list', 'mindmap', 'clip', 'sources', 'photo', 'graph', 'legend',
    'timeline', 'molecule', 'model', 'flow', 'table', 'bars', 'map', 'math', 'geometry', 'quiz', 'ticket', 'medal']);
  const TEXT = new Set(['text', 'card', 'note', 'list', 'clip', 'sources', 'legend', 'quiz', 'ticket', 'medal']);
  const category = (mark) => mark.kind === 'model' ? 'simulation' : TEXT.has(mark.kind) ? 'text' : 'diagram';
  function dateKey(at) {
    const date = new Date(at);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
  function topicId(entry) {
    // Older saved results with the same question belong together, including their text reply.
    return entry.topicId || `legacy:${dateKey(entry.at)}:${entry.question?.trim().toLowerCase() || entry.id}`;
  }
  function topics(entries) {
    const grouped = new Map();
    for (const entry of entries) {
      const id = topicId(entry);
      let topic = grouped.get(id);
      if (!topic) {
        topic = { id, title: entry.topicTitle || entry.question || entry.mark.title || entry.mark.heading || 'Explanation', at: entry.topicAt ?? entry.at, updated: entry.at, entries: [] };
        grouped.set(id, topic);
      }
      topic.updated = Math.max(topic.updated, entry.at);
      topic.entries.push(entry);
    }
    return [...grouped.values()].sort((a, b) => b.updated - a.updated);
  }
  const valid = (e) => e && typeof e.id === 'string' && Number.isFinite(e.at) && Math.abs(e.at) <= 8.64e15 &&
    e.mark && KINDS.has(e.mark.kind) && (e.mark.kind !== 'text' || typeof e.mark.text === 'string') && typeof e.caption === 'string';
  function create(storage) {
    let entries = [];
    try { entries = JSON.parse(storage?.getItem(KEY) ?? '[]'); } catch { /* unavailable or damaged storage */ }
    entries = Array.isArray(entries) ? entries.filter(valid).slice(-LIMIT) : [];
    function save() {
      // Photos can be large. Keep the newest results when the webview's storage fills up.
      let saved = entries.slice();
      while (saved.length) {
        try { storage?.setItem(KEY, JSON.stringify(saved)); return; } catch { saved = saved.slice(1); }
      }
      try { storage?.removeItem(KEY); } catch { /* keep this session's history in memory */ }
    }
    return {
      get entries() { return entries; },
      record({ id, mark, caption = '', question = '', at = Date.now(), topicId, topicTitle, topicAt }) {
        if (!KINDS.has(mark?.kind)) return null;
        // Store only plain data; DOM nodes, rendering functions and GPU resources belong to ink.js.
        const entry = JSON.parse(JSON.stringify({ id, mark, caption, question, at, topicId, topicTitle, topicAt }));
        if (!valid(entry)) return null;
        entries = [...entries.filter((e) => e.id !== id), entry].slice(-LIMIT);
        save();
        return entry;
      },
      clear() {
        entries = [];
        try { storage?.removeItem(KEY); } catch { /* storage may be disabled */ }
      },
    };
  }
  const api = { create, category, dateKey, topicId, topics, KINDS, LIMIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.JarvisExplanationHistory = api;
})();
