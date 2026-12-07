(() => {
  const R = window.Jarvis;
  const icons = {
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
    brain: '<path d="M12 5a4 4 0 0 0-7-2 4 4 0 0 0-3 6 4 4 0 0 0 1 7 4 4 0 0 0 7 4l2-2m0-13a4 4 0 0 1 7-2 4 4 0 0 1 3 6 4 4 0 0 1-1 7 4 4 0 0 1-7 4l-2-2V5Z"/><path d="M5 9c3-1 4 1 4 3m10-3c-3-1-4 1-4 3M5 16c2-2 4-1 5 1m9-1c-2-2-4-1-5 1"/>',
    memory: '<path d="M4 4h7v16H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm9 0h7a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-7Z"/><path d="M6 8h2m-2 4h2m9-4h2m-2 4h2"/>',
    abilities: '<path d="m13 2-9 12h7l-1 8 10-13h-7Z"/>',
    settings: '<path d="m10 3-1 3-3 1-3-1-1 4 2 2-1 3 3 3 3-1 2 2 4-1 1-3 3-1 1-4-3-2-1-3-4-1Z"/><circle cx="11" cy="11" r="3"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/>',
    map: '<circle cx="12" cy="12" r="3"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="4" cy="20" r="2"/><circle cx="20" cy="20" r="2"/><path d="m6 7 4 3m4 0 4-3M6 18l4-4m4 0 4 4"/>',
    cube: '<path d="m12 2 9 5v10l-9 5-9-5V7Zm0 10 9-5M12 12 3 7m9 5v10"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const root = document.createElement('main');
  root.className = 'jarvis-workspace';
  root.hidden = true;
  root.innerHTML = `
    <header class="jw-top"><div class="jw-brand"><span class="jw-brand-mark">${icon('spark')}</span><strong>JARVIS<span>PERSONAL WORKSPACE</span></strong></div>
      <div class="jw-nav">
        <button data-home aria-pressed="true">${icon('home')} Overview</button>
        <button data-settings aria-pressed="false">${icon('settings')} Settings</button>
        <button data-close>Desktop <kbd>Esc</kbd></button>
      </div></header>
    <aside class="jw-library">
      <p class="jw-eyebrow">YOUR LIBRARY</p>
      <div class="jw-library-heading"><h2>History</h2><span data-history-count>0</span></div>
      <div class="jw-history-filters" role="group" aria-label="Filter history by type">
        <button data-history-filter="all" aria-pressed="true">All<span>0</span></button>
        <button data-history-filter="text" aria-pressed="false">Text<span>0</span></button>
        <button data-history-filter="diagram" aria-pressed="false">Diagrams<span>0</span></button>
        <button data-history-filter="simulation" aria-pressed="false">3D simulations<span>0</span></button>
      </div>
      <nav aria-label="Saved history" data-library></nav>
      <div class="jw-history-empty"><span>${icon('map')}</span><strong>Space for your next idea</strong><p>Your conversations, diagrams and simulations will be waiting here.</p></div>
      <p class="jw-history-note">Up to 50 items saved across your topics on this device</p>
      <button data-clear-history hidden>Clear history</button>
      <section class="jw-inspector"><h2>Inspector</h2><div data-inspector></div></section>
    </aside>
    <div class="jw-main">
    <section class="jw-stage" aria-label="Explanation view">
      <div class="jw-tools"><strong data-title></strong><div class="jw-scene-actions"><button data-new-topic>New topic</button><button data-unfocus hidden>Back to topic</button><div data-controls>
        <button data-reset>Reset view</button><button data-play>Play / Pause</button>
        <button data-next>Next stroke</button></div></div></div>
      <div class="jw-viewport">
        <section class="jw-overview" aria-label="Workspace overview">
          <div class="jw-constellation" aria-hidden="true"></div>
          <div class="jw-overview-content">
            <p class="jw-eyebrow">A SPACE TO THINK, TOGETHER</p>
            <button class="jw-core" data-orb aria-label="Start a conversation with Jarvis"><span class="jw-core-orbit"></span><span class="jw-core-ring"></span><span class="jw-core-center">J<span>JARVIS</span></span></button>
            <h1>Follow your curiosity.<br><em>Find your clarity.</em></h1>
            <p class="jw-overview-copy">A question, an idea, a little inspiration.<br>Let's turn it into something you can see.</p>
            <div class="jw-starters" aria-label="Things to explore">
              <button data-explain>${icon('spark')}<span>Explain a concept</span>${icon('arrow')}</button>
              <button data-mindmap>${icon('map')}<span>Map an idea</span>${icon('arrow')}</button>
              <button data-demo-engine>${icon('cube')}<span>Explore a 3D model</span>${icon('arrow')}</button>
            </div>
          </div>
          <p class="jw-overview-footnote"><span></span> Your next idea starts with a conversation</p>
        </section>
        <section class="jw-topic" aria-label="Topic scene" hidden>
          <div class="jw-topic-zones"><div class="jw-topic-diagrams" aria-label="Topic diagrams"></div><div class="jw-topic-models" aria-label="Topic 3D simulations"></div></div>
          <div class="jw-topic-focus" hidden></div>
          <p class="jw-topic-hint">One topic, connected views · Click a diagram or explanation to explore it</p>
        </section>
        <section class="jw-brain" aria-label="Personal Wikipedia connections" hidden>
          <div class="jw-brain-heading"><div><p class="jw-eyebrow">YOUR PERSONAL WIKIPEDIA</p><h1>Connected knowledge</h1></div>
            <div><button data-brain-refresh>Refresh</button><button data-brain-setup>Configure</button></div></div>
          <div class="jw-brain-bar"><input data-brain-search type="search" placeholder="Find a note…" aria-label="Find a wiki note"><span data-brain-summary role="status"></span></div>
          <div class="jw-brain-content"><div class="jw-wiki-map" aria-label="Linked wiki notes"><div class="jw-wiki-network"></div>
            <div class="jw-brain-empty" role="status"><strong data-brain-empty-title></strong><p data-brain-empty-copy></p></div>
            <div class="jw-wiki-zoom"><button data-wiki-out aria-label="Zoom out">−</button><button data-wiki-reset>Fit</button><button data-wiki-in aria-label="Zoom in">+</button></div></div>
            <aside class="jw-wiki-detail"><p class="jw-eyebrow">NOTE EXPLORER</p><h2 data-wiki-title>Select a dot</h2><p data-wiki-path></p><div data-wiki-links></div><pre data-wiki-preview>Click a note to read it and highlight its connections. Drag the map to pan; scroll to zoom.</pre></aside></div>
          <p class="jw-brain-legend"><i></i> One dot per note <span>—</span> Lines are links between your notes</p>
        </section>
      </div>
      <p class="jw-caption" role="status" hidden></p>
    </section>
    <section class="jw-settings" aria-label="Settings" hidden>
      <div class="jw-tools"><strong>Settings</strong><button data-settings-close>Back to Workspace</button></div>
      <iframe title="Jarvis settings"></iframe>
    </section>
    <div class="jw-conversation" aria-label="Conversation controls">
    <section class="jw-reply" aria-label="Jarvis reply" hidden><div data-reply-text role="log"></div>
      <button data-reply-close>Dismiss</button></section>
    <footer class="jw-bottom">
      <button class="jw-command" data-ask>${icon('spark')}<span>Ask Jarvis anything…</span><kbd> / </kbd><span class="jw-command-send">${icon('arrow')}</span></button>
      <nav class="jw-shortcuts" aria-label="Workspace shortcuts">
        <button data-brain title="Open Second Brain">${icon('brain')}<span>Second brain</span></button>
        <button data-memory title="Open Memory">${icon('memory')}<span>Memory</span></button>
        <button data-abilities title="Open Abilities">${icon('abilities')}<span>Abilities</span></button>
        <button data-dock-settings title="Open Settings">${icon('settings')}<span>Settings</span></button>
      </nav>
    </footer>
    </div>
    <section class="jw-prompt" aria-label="Jarvis prompt" hidden></section>
    </div>
    <aside class="jw-camera">
      <p class="jw-eyebrow">YOUR ASSISTANT</p>
      <div class="jw-dial" aria-hidden="true"><span>J.A.R.V.I.S.</span></div>
      <div class="jw-state-bubble">
        <p class="jw-status" data-status role="status">Ready</p>
        <p class="jw-heard" data-heard hidden></p>
      </div>
      <div class="jw-gesture-heading"><span></span><h2>Hands-free canvas</h2></div>
      <button data-gestures type="button" aria-pressed="false">Gesture control: Off</button><div data-gesture-status></div>
      <dl><dt>Rotate</dt><dd>Move an open palm</dd>
        <dt>Pan</dt><dd>Move one pinch</dd>
        <dt>Zoom into detail</dt><dd>Pinch both hands, then spread around the part you want to inspect. Bring them together to zoom out.</dd>
        <dt>Turn the view</dt><dd>Twist two pinches</dd></dl>
      <section class="jw-explanations" aria-label="Topic explanations" hidden><p class="jw-eyebrow">TOPIC EXPLANATION</p><div class="jw-topic-texts"></div></section>
    </aside>`;
  document.body.append(root);
  const find = (selector) => root.querySelector(selector);
  const library = find('[data-library]'), gestureStatus = find('[data-gesture-status]'), gestures = find('[data-gestures]');
  const inspector = find('[data-inspector]'), title = find('[data-title]');
  const viewport = find('.jw-viewport'), topicView = find('.jw-topic'), focusDeck = find('.jw-topic-focus');
  const zones = { diagram: find('.jw-topic-diagrams'), simulation: find('.jw-topic-models'), text: find('.jw-topic-texts') };
  const play = find('[data-play]'), next = find('[data-next]');
  const stage = find('.jw-stage'), settings = find('.jw-settings'), settingsFrame = settings.querySelector('iframe');
  const settingsButton = find('[data-settings]'), promptBox = find('.jw-prompt'), replyBox = find('.jw-reply'), reply = find('[data-reply-text]');
  const status = find('[data-status]'), heard = find('[data-heard]');
  const overview = find('.jw-overview');
  const brainView = find('.jw-brain'), wikiNetwork = find('.jw-wiki-network'), wikiMap = find('.jw-wiki-map');
  let brainVisible = false, brainSequence = 0, brainTimer, wikiData = null, wikiSelected = null;
  let wikiX = 0, wikiY = 0, wikiZoom = 1, wikiPointer = null;
  // An ambient constellation, rather than a pretend graph of the user's notes or memories.
  const stars = Array.from({ length: 68 }, (_, i) => {
    const cluster = i % 4, a = i * 2.39996, r = 28 + (i * 43 % 175);
    return { x: [100, 660, 150, 620][cluster] + Math.cos(a) * r,
      y: [100, 120, 470, 450][cluster] + Math.sin(a) * r * 0.7, color: ['#6bd4bd', '#8e88ce', '#6293ba', '#9d8bc5'][cluster] };
  });
  find('.jw-constellation').innerHTML = `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">${stars.map((p, i) => {
    const q = stars[(i + 4) % stars.length], next = stars[(i + 8) % stars.length];
    return `<path d="M${p.x},${p.y}L${q.x},${q.y}M${p.x},${p.y}L${next.x},${next.y}"/><circle cx="${p.x}" cy="${p.y}" r="${i % 9 === 0 ? 3.8 : 1.8}" fill="${p.color}"/>`;
  }).join('')}</svg>`;
  const native = window.__TAURI__?.core?.invoke;
  const invoke = (name, args) => native?.(name, args).catch(() => {});
  const send = (msg) => invoke('sidecar_send', { msg });
  let storage;
  try { storage = localStorage; } catch { /* history still works for this session */ }
  const history = JarvisExplanationHistory.create(storage), liveCards = new Map();
  const category = JarvisExplanationHistory.category;
  const categoryLabels = { text: 'Text', diagram: 'Diagram', simulation: '3D simulation' };
  const entryLabel = (entry) => entry.mark.title || entry.mark.heading || entry.question ||
    `${entry.mark.kind[0].toUpperCase()}${entry.mark.kind.slice(1)}`;
  let selected = null, frame = 0, lastScan = -Infinity, settingsLoaded = false;
  let selectedEntry = null, selection = 0, question = '', activeTopic = null, focusedLayer = null, activeLayer = null, preferredLayer = null;
  const sceneLayers = new Map(), collapsedDates = new Set();
  let settingsPage = 'home', draftAsk = '';
  let historyFilter = 'all', renderedFilter = null, renderedEntries = null;
  const replySession = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  let replyTurn = null, replySequence = 0;
  let topicSequence = 0;
  let agentPhase = 'ready', micPhase = 'ready', saidUntil = 0;
  const bound = (value, min, max) => Math.max(min, Math.min(max, value));

  function reset() {
    if (activeLayer) activeLayer.transform = { x: 0, y: 0, zoom: 1, angle: 0 };
    selected?.modelView?.camera.reset();
  }

  function inspect(text, items = []) {
    const heading = document.createElement('strong');
    heading.textContent = text;
    const list = document.createElement('ul');
    for (const item of items) {
      const li = document.createElement('li');
      li.textContent = item;
      list.append(li);
    }
    inspector.replaceChildren(heading, list);
  }
  function topicMeta(topic) { return { topicId: topic.id, topicTitle: topic.title, topicAt: topic.at }; }
  function ensureTopic(text = question || 'A new idea') {
    if (!activeTopic) activeTopic = { id: `topic-${replySession}-${++topicSequence}`, title: text || 'A new idea', at: Date.now() };
    return activeTopic;
  }
  function activateLayer(layer) {
    if (layer !== activeLayer) R.gestureControl?.stop();
    activeLayer = layer;
    selected = layer?.card ?? null;
    selectedEntry = layer?.entry ?? null;
    find('[data-controls]').hidden = !selected;
    play.hidden = next.hidden = !selected?.workspaceModel?.engine;
    if (layer) inspect(entryLabel(layer.entry), [layer.entry.question, layer.entry.caption].filter(Boolean));
  }
  function updateScene() {
    hideBrain();
    const home = !activeTopic;
    title.textContent = activeTopic?.title || 'Overview';
    overview.hidden = !home;
    topicView.hidden = home;
    find('.jw-explanations').hidden = home || ![...sceneLayers.values()].some((layer) => layer.type === 'text');
    root.classList.toggle('is-overview', home);
    find('[data-home]').setAttribute('aria-pressed', String(home));
    topicView.classList.toggle('has-model', [...sceneLayers.values()].some((layer) => layer.type === 'simulation'));
    topicView.classList.toggle('has-diagram', [...sceneLayers.values()].some((layer) => layer.type === 'diagram'));
    topicView.classList.toggle('has-text', [...sceneLayers.values()].some((layer) => layer.type === 'text'));
    activateLayer(focusedLayer || (preferredLayer?.entry.mark.kind !== 'text' && preferredLayer && sceneLayers.get(preferredLayer.entry.id) === preferredLayer ? preferredLayer : null) || [...sceneLayers.values()].findLast((layer) => layer.type === 'simulation') || [...sceneLayers.values()].findLast((layer) => layer.card) || [...sceneLayers.values()].at(-1));
    for (const button of library.querySelectorAll('[data-topic-id]')) button.setAttribute('aria-pressed', String(button.dataset.topicId === activeTopic?.id));
  }
  function unfocusLayer() {
    if (!focusedLayer) return false;
    const layer = focusedLayer;
    focusedLayer = null;
    // Keep chronological order when returning from the foreground.
    for (const item of sceneLayers.values()) if (item.type === layer.type) zones[item.type].append(item.element);
    layer.element.classList.remove('is-focused');
    layer.expand.setAttribute('aria-expanded', 'false');
    focusDeck.hidden = true;
    topicView.classList.remove('is-focused');
    find('[data-unfocus]').hidden = true;
    updateScene();
    layer.expand.focus({ preventScroll: true });
    return true;
  }
  function focusLayer(layer) {
    if (focusedLayer === layer) return;
    unfocusLayer();
    focusedLayer = layer;
    preferredLayer = layer;
    focusDeck.hidden = false;
    focusDeck.append(layer.element);
    layer.element.classList.add('is-focused');
    layer.expand.setAttribute('aria-expanded', 'true');
    topicView.classList.add('is-focused');
    find('[data-unfocus]').hidden = false;
    activateLayer(layer);
    layer.expand.focus({ preventScroll: true });
  }
  function clearScene() {
    R.gestureControl?.stop();
    focusedLayer = null;
    preferredLayer = null;
    sceneLayers.clear();
    for (const zone of Object.values(zones)) zone.replaceChildren();
    focusDeck.replaceChildren();
    focusDeck.hidden = true;
    topicView.classList.remove('is-focused');
    find('[data-unfocus]').hidden = true;
    activateLayer(null);
  }
  function addLayer(entry, card = null) {
    let layer = sceneLayers.get(entry.id);
    if (layer) {
      layer.entry = entry;
      layer.card = card || layer.card;
      layer.heading.textContent = entryLabel(entry);
      if (layer.text) layer.text.textContent = entry.mark.text;
      return layer;
    }
    const type = category(entry.mark), element = document.createElement('article');
    element.className = `jw-layer jw-layer-${type}`;
    element.dataset.layerId = entry.id;
    element.setAttribute('aria-label', `${categoryLabels[type]}: ${entryLabel(entry)}`);
    const header = document.createElement('header'), expand = document.createElement('button'), heading = document.createElement('strong'), badge = document.createElement('span');
    expand.className = 'jw-layer-expand';
    expand.setAttribute('aria-expanded', 'false');
    heading.textContent = entryLabel(entry);
    badge.textContent = categoryLabels[type];
    expand.append(badge, heading);
    header.append(expand);
    const surface = document.createElement('div');
    surface.className = 'jw-layer-surface';
    element.append(header, surface);
    layer = { entry, card, type, element, expand, heading, surface, transform: { x: 0, y: 0, zoom: 1, angle: 0 } };
    if (entry.mark.kind === 'text') {
      layer.text = document.createElement('div');
      layer.text.className = 'jw-layer-prose';
      layer.text.tabIndex = 0;
      layer.text.textContent = entry.mark.text;
      surface.append(layer.text);
    } else {
      layer.canvas = document.createElement('canvas');
      layer.canvas.setAttribute('role', 'img');
      layer.canvas.setAttribute('aria-label', entryLabel(entry));
      layer.context = layer.canvas.getContext('2d');
      surface.append(layer.canvas);
      if (!card) {
        const loading = document.createElement('p');
        loading.className = 'jw-layer-loading';
        loading.textContent = 'Opening saved view…';
        surface.append(loading);
      }
    }
    expand.onclick = () => focusedLayer === layer ? unfocusLayer() : focusLayer(layer);
    bindLayerInput(layer);
    sceneLayers.set(entry.id, layer);
    zones[type].append(element);
    return layer;
  }
  async function openTopic(topic) {
    closeSettings();
    const token = ++selection;
    clearScene();
    activeTopic = { id: topic.id, title: topic.title, at: topic.at };
    replyBox.hidden = true;
    for (const entry of topic.entries) addLayer(entry, liveCards.get(entry.id));
    updateScene();
    R.workspace.caption('');
    // Rebuild every saved layer, in order, without replaying speech or actions.
    for (const layer of [...sceneLayers.values()]) {
      if (layer.entry.mark.kind === 'text' || (layer.card?.alive && !layer.card.leaving)) continue;
      let card;
      try { card = await R.ink.restoreWorkspace(layer.entry.mark); } catch (error) { console.error('topic history', error); }
      if (token !== selection) { if (card) card.alive = false; return; }
      layer.card = card;
      if (card) liveCards.set(layer.entry.id, card);
      const loading = layer.surface.querySelector('.jw-layer-loading');
      if (loading) { loading.textContent = 'This view could not be restored. Your other topic layers are still available.'; loading.hidden = !!card; }
      updateScene();
    }
  }
  function syncCards() {
    for (const [id, card] of liveCards) if (!card.alive || card.leaving) liveCards.delete(id);
    if (renderedEntries === history.entries && renderedFilter === historyFilter) return;
    renderedEntries = history.entries;
    renderedFilter = historyFilter;
    const topics = JarvisExplanationHistory.topics(history.entries);
    const visible = topics.filter((topic) => historyFilter === 'all' || topic.entries.some((e) => category(e.mark) === historyFilter));
    for (const id of ['all', 'text', 'diagram', 'simulation']) {
      const button = find(`[data-history-filter="${id}"]`);
      const count = id === 'all' ? topics.length : topics.filter((topic) => topic.entries.some((e) => category(e.mark) === id)).length;
      button.querySelector('span').textContent = String(count);
      button.setAttribute('aria-pressed', String(id === historyFilter));
    }
    const days = new Map();
    for (const topic of visible) {
      for (const date of new Set(topic.entries.map((entry) => JarvisExplanationHistory.dateKey(entry.at)))) {
        if (!days.has(date)) days.set(date, []);
        days.get(date).push(topic);
      }
    }
    const groups = [...days].sort(([a], [b]) => b.localeCompare(a)).map(([date, topics]) => {
      const group = document.createElement('section'), toggle = document.createElement('button'), list = document.createElement('div');
      group.className = 'jw-history-day';
      group.dataset.date = date;
      toggle.className = 'jw-date-toggle';
      const triangle = document.createElement('i'), day = document.createElement('time'), count = document.createElement('small');
      triangle.setAttribute('aria-hidden', 'true');
      day.textContent = date; day.dateTime = date;
      count.textContent = String(topics.length);
      toggle.append(triangle, day, count);
      list.className = 'jw-history-topics';
      list.id = `jw-history-${date}`;
      toggle.setAttribute('aria-controls', list.id);
      const setExpanded = (expanded) => { toggle.setAttribute('aria-expanded', String(expanded)); list.hidden = !expanded; };
      setExpanded(!collapsedDates.has(date));
      toggle.onclick = () => {
        if (collapsedDates.has(date)) collapsedDates.delete(date); else collapsedDates.add(date);
        setExpanded(!collapsedDates.has(date));
      };
      for (const topic of topics) {
        const button = document.createElement('button'), name = document.createElement('strong'), types = document.createElement('span');
        button.dataset.topicId = topic.id;
        name.textContent = topic.title;
        types.className = 'jw-history-type';
        types.textContent = [...new Set(topic.entries.map((e) => category(e.mark)))].map((type) => categoryLabels[type]).join(' · ');
        button.append(name, types);
        button.title = topic.title;
        button.onclick = () => openTopic(topic);
        button.setAttribute('aria-pressed', String(topic.id === activeTopic?.id));
        list.append(button);
      }
      group.append(toggle, list);
      return group;
    });
    library.replaceChildren(...groups);
    find('.jw-history-empty').hidden = visible.length > 0;
    find('.jw-history-empty').querySelector('strong').textContent = historyFilter === 'all' ? 'Space for your next idea' : `No ${historyFilter === 'simulation' ? '3D simulations' : historyFilter === 'text' ? 'text responses' : 'diagrams'} yet`;
    find('.jw-history-empty').querySelector('p').textContent = historyFilter === 'all' ? 'Your conversations, diagrams and simulations will be waiting here.' : 'Saved results of this type will appear here. Choose All to see everything.';
    find('[data-history-count]').textContent = String(topics.length);
    find('[data-clear-history]').hidden = history.entries.length === 0;
  }
  function showReplyLayer() {
    if (!replyTurn || activeTopic?.id !== replyTurn.topic.id) return;
    R.workspace.open();
    addLayer({ ...topicMeta(replyTurn.topic), id: replyTurn.id, at: Date.now(), question: replyTurn.question, caption: '',
      mark: { kind: 'text', title: replyTurn.question || 'Explanation', text: replyTurn.text } });
    updateScene();
  }
  function saveReply() {
    if (replyTurn?.text.trim()) {
      const entry = history.record({ ...topicMeta(replyTurn.topic), id: replyTurn.id, question: replyTurn.question, mark: { kind: 'text', title: replyTurn.question || 'Conversation with Jarvis', text: replyTurn.text }, caption: '' });
      if (entry && activeTopic?.id === replyTurn.topic.id) { addLayer(entry); updateScene(); }
      syncCards();
    }
    replyTurn = null;
  }
  const phases = { ready: 'Ready', listening: 'Listening', thinking: 'Thinking', responding: 'Responding' };
  function syncActivity(now) {
    const speaking = R.voiceOut?.playing?.() || now < saidUntil;
    const phase = speaking ? 'responding' : agentPhase !== 'ready' ? agentPhase : micPhase;
    if (root.dataset.phase !== phase) {
      root.dataset.phase = phase;
      status.textContent = phases[phase];
    }
    heard.hidden = phase !== 'listening' || !heard.textContent;
  }
  function render(now) {
    syncActivity(now);
    if (now - lastScan > 150) {
      syncCards();
      lastScan = now;
      const on = R.gestureControl?.runningFor(selected?.part);
      gestures.disabled = brainVisible || !settings.hidden || !selected?.alive || activeLayer?.entry.mark.kind === 'text' || (!!selected?.modelView && !selected.modelView.available);
      gestures.textContent = on ? 'Gesture control: On' : 'Gesture control: Off';
      gestures.setAttribute('aria-pressed', String(!!on));
      root.classList.toggle('gestures-on', !!on);
    }
    if (settings.hidden && !topicView.hidden) for (const layer of sceneLayers.values()) {
      const { card, canvas, context } = layer;
      if (!canvas || !card?.alive || card.leaving) continue;
      const box = layer.surface.getBoundingClientRect(), visible = (layer.type === 'text' && focusedLayer !== layer ? zones.text : topicView).getBoundingClientRect();
      if (box.left + box.width <= visible.left || box.top + box.height <= visible.top || box.left >= visible.left + visible.width || box.top >= visible.top + visible.height) continue;
      const width = layer.surface.clientWidth, height = layer.surface.clientHeight;
      if (!(width > 0 && height > 0)) continue;
      const ratio = Math.min(2, devicePixelRatio || 1), w = Math.round(width * ratio), h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      context.clearRect(0, 0, w, h);
      const model = card.workspaceModel;
      if (model) {
        const scale = Math.min(width / model.width, height / model.height) * ratio;
        const view = card.workspaceFrame(scale);
        if (view) R.ink3d.paintFrame(context, view, (w - model.width * scale) / 2,
          (h - model.height * scale) / 2, model.width * scale, model.height * scale);
      } else layer.view = R.ink.paintWorkspace(context, card, width, height, layer.transform);
    }
    frame = requestAnimationFrame(render);
  }

  function applyGraph({ mode, dx, dy, zoom: scale, twist = 0, anchor }) {
    if (!activeLayer) return;
    const view = activeLayer.transform;
    if (mode === 'zoom') {
      const next = bound(view.zoom * scale, 0.6, 6), ratio = next / view.zoom;
      const px = ((anchor?.x ?? .5) - .5) * activeLayer.surface.clientWidth;
      const py = ((anchor?.y ?? .5) - .5) * activeLayer.surface.clientHeight;
      view.x = px + (view.x - px) * ratio;
      view.y = py + (view.y - py) * ratio;
      view.zoom = next;
      view.angle += twist;
    } else if (mode === 'rotate') {
      view.angle += dx * 5;
    } else {
      view.x = bound(view.x + dx * activeLayer.surface.clientWidth, -activeLayer.surface.clientWidth, activeLayer.surface.clientWidth);
      view.y = bound(view.y + dy * activeLayer.surface.clientHeight, -activeLayer.surface.clientHeight, activeLayer.surface.clientHeight);
    }
  }
  function bindLayerInput(layer) {
    const { surface } = layer;
    let drag = null;
    surface.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      if (layer.text && focusedLayer === layer) return;
      preferredLayer = layer;
      activateLayer(layer);
      drag = [event.clientX, event.clientY, event.clientX, event.clientY];
      surface.setPointerCapture(event.pointerId);
    });
    surface.addEventListener('pointermove', (event) => {
      if (layer.card?.workspaceMarks) {
        const box = surface.getBoundingClientRect();
        R.ink.workspaceHover(layer.card, layer.view, event.clientX - box.left, event.clientY - box.top);
      }
      if (!drag || layer.text) return;
      const dx = (event.clientX - drag[0]) / surface.clientWidth, dy = (event.clientY - drag[1]) / surface.clientHeight;
      drag = [event.clientX, event.clientY, drag[2], drag[3]];
      if (!layer.card?.modelView) applyGraph({ mode: 'pan', dx, dy });
      else if (event.shiftKey) layer.card.modelView.camera.pan(dx, dy);
      else layer.card.modelView.camera.orbit(dx * 7, dy * 6);
    });
    surface.addEventListener('pointerup', (event) => {
      if (drag && Math.hypot(event.clientX - drag[2], event.clientY - drag[3]) < 5) {
        if (focusedLayer !== layer) focusLayer(layer);
        else if (!layer.text && !layer.card?.modelView) {
          const box = surface.getBoundingClientRect();
          R.ink.workspacePick(layer.card, layer.view, event.clientX - box.left, event.clientY - box.top);
        }
      }
      drag = null;
    });
    for (const event of ['pointercancel', 'lostpointercapture']) surface.addEventListener(event, () => { drag = null; });
    surface.addEventListener('wheel', (event) => {
      if (layer.text) return;
      preferredLayer = layer;
      activateLayer(layer);
      event.preventDefault();
      if (layer.card?.scrollMax > 0 && !event.ctrlKey && !layer.card.modelView) {
        layer.card.sy = bound(layer.card.sy + event.deltaY, 0, layer.card.scrollMax);
        return;
      }
      const factor = Math.exp(-bound(event.deltaY, -150, 150) * .002);
      if (layer.card?.modelView) layer.card.modelView.camera.zoomBy(factor, 0, 0);
      else applyGraph({ mode: 'zoom', zoom: factor });
    }, { passive: false });
  }
  viewport.addEventListener('pointermove', (event) => {
    if (!activeTopic && !brainVisible) {
      const box = viewport.getBoundingClientRect();
      overview.style.setProperty('--jw-drift-x', `${((event.clientX - box.left) / box.width - 0.5) * 12}px`);
      overview.style.setProperty('--jw-drift-y', `${((event.clientY - box.top) / box.height - 0.5) * 12}px`);
    }
  });

  function hideBrain() {
    clearTimeout(brainTimer);
    brainVisible = false;
    brainView.hidden = true;
    find('[data-brain]').setAttribute('aria-pressed', 'false');
  }
  function wikiTransform() { wikiNetwork.style.transform = `translate(${wikiX}px, ${wikiY}px) scale(${wikiZoom})`; }
  function wikiFit() { wikiX = wikiY = 0; wikiZoom = 1; wikiTransform(); }
  function highlightWiki() {
    const query = find('[data-brain-search]').value?.trim().toLowerCase() || '';
    const neighbors = new Set([wikiSelected]);
    for (const link of wikiData?.links || []) {
      if (link.from === wikiSelected) neighbors.add(link.to);
      if (link.to === wikiSelected) neighbors.add(link.from);
    }
    for (const button of wikiNetwork.querySelectorAll('button')) {
      const note = wikiData.nodes.find((n) => n.id === button.dataset.note);
      const match = !query || `${note.title} ${note.id}`.toLowerCase().includes(query);
      button.classList.toggle('is-muted', !match || (!!wikiSelected && !neighbors.has(note.id)));
      button.setAttribute('aria-pressed', String(note.id === wikiSelected));
    }
    for (const line of wikiNetwork.querySelectorAll('line')) {
      const active = line.dataset.from === wikiSelected || line.dataset.to === wikiSelected;
      line.classList.toggle('is-active', active);
      line.classList.toggle('is-muted', !!wikiSelected && !active);
    }
  }
  function pickWiki(note) {
    wikiSelected = note.id;
    find('[data-wiki-title]').textContent = note.title;
    find('[data-wiki-path]').textContent = note.id;
    find('[data-wiki-preview]').textContent = note.preview;
    const linked = new Set();
    for (const edge of wikiData.links) {
      if (edge.from === note.id) linked.add(edge.to);
      if (edge.to === note.id) linked.add(edge.from);
    }
    const buttons = wikiData.nodes.filter((n) => linked.has(n.id)).map((n) => {
      const button = document.createElement('button');
      button.textContent = n.title;
      button.onclick = () => pickWiki(n);
      return button;
    });
    find('[data-wiki-links]').replaceChildren(...buttons);
    highlightWiki();
  }
  function displayWiki(data) {
    wikiData = data;
    wikiSelected = null;
    wikiFit();
    wikiNetwork.replaceChildren();
    wikiNetwork.classList.toggle('is-dense', data.nodes.length > 40);
    find('[data-wiki-title]').textContent = 'Select a dot';
    find('[data-wiki-path]').textContent = '';
    find('[data-wiki-links]').replaceChildren();
    find('[data-wiki-preview]').textContent = 'Click a note to read it and highlight its connections. Drag the map to pan; scroll to zoom.';
    const messages = {
      loading: ['Connecting your knowledge…', 'Reading the notes in your second brain.'],
      unconfigured: ['Your knowledge map starts here', 'Choose your second brain folder with Configure to see your notes and their connections.'],
      empty: ['No wiki notes yet', 'Add Markdown notes to your wiki. Connect them with [[Note name]] or Markdown links to see lines here.'],
      unavailable: ['Could not load your wiki', 'Check your folder in Configure, then try Refresh.'],
    };
    const message = messages[data.status];
    find('.jw-brain-empty').hidden = !message;
    find('[data-brain-empty-title]').textContent = message?.[0] || '';
    find('[data-brain-empty-copy]').textContent = message?.[1] || '';
    find('[data-brain-summary]').textContent = data.status === 'ready' ? `${data.nodes.length} ${data.nodes.length === 1 ? 'note' : 'notes'} · ${data.links.length} ${data.links.length === 1 ? 'connection' : 'connections'}${data.limited ? ' · Showing a limited selection' : ''}` : '';
    if (data.status !== 'ready') return;
    // Deterministic force layout: connected notes gather together; unlinked notes remain visible.
    const positions = data.nodes.map((note, i) => {
      const a = i * 2.399963, r = 65 + 210 * Math.sqrt((i + 1) / data.nodes.length);
      return { note, x: 500 + Math.cos(a) * r * 1.4, y: 340 + Math.sin(a) * r };
    });
    const byId = new Map(positions.map((p) => [p.note.id, p]));
    for (let step = 0; step < 140; step++) {
      const forces = positions.map((p) => ({ x: (500 - p.x) * .006, y: (340 - p.y) * .006 }));
      for (let i = 0; i < positions.length; i++) for (let j = i + 1; j < positions.length; j++) {
        const dx = positions[i].x - positions[j].x, dy = positions[i].y - positions[j].y;
        const d2 = Math.max(dx * dx + dy * dy, 100), f = 1500 / d2;
        forces[i].x += dx * f; forces[i].y += dy * f;
        forces[j].x -= dx * f; forces[j].y -= dy * f;
      }
      for (const edge of data.links) {
        const a = byId.get(edge.from), b = byId.get(edge.to);
        if (!a || !b) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.max(1, Math.hypot(dx, dy)), f = (d - 140) * .015 / d;
        const fa = forces[positions.indexOf(a)], fb = forces[positions.indexOf(b)];
        fa.x += dx * f; fa.y += dy * f; fb.x -= dx * f; fb.y -= dy * f;
      }
      positions.forEach((p, i) => { p.x = bound(p.x + bound(forces[i].x, -12, 12), 75, 925); p.y = bound(p.y + bound(forces[i].y, -12, 12), 60, 620); });
    }
    const edges = document.createElement('div');
    edges.className = 'jw-wiki-edges';
    // Only numeric coordinates enter markup. Note text is always assigned with textContent.
    edges.innerHTML = `<svg viewBox="0 0 1000 680" preserveAspectRatio="none" aria-hidden="true">${data.links.map((edge) => {
      const a = byId.get(edge.from), b = byId.get(edge.to);
      return a && b ? `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>` : '';
    }).join('')}</svg>`;
    edges.querySelectorAll('line').forEach((line, i) => { line.dataset.from = data.links[i].from; line.dataset.to = data.links[i].to; });
    wikiNetwork.append(edges);
    const groups = [...new Set(data.nodes.map((n) => n.group))];
    for (const p of positions) {
      const button = document.createElement('button'), dot = document.createElement('i'), text = document.createElement('span');
      button.className = 'jw-wiki-node';
      button.dataset.note = p.note.id;
      button.style.left = `${p.x / 10}%`; button.style.top = `${p.y / 6.8}%`;
      button.style.setProperty('--wiki-color', ['#9adeca', '#b6a1e4', '#78b9df', '#e3b58a', '#c4d48e'][groups.indexOf(p.note.group) % 5]);
      button.title = `${p.note.title}\n${p.note.id}`;
      text.textContent = p.note.title;
      button.append(dot, text);
      button.onclick = () => pickWiki(p.note);
      wikiNetwork.append(button);
    }
    highlightWiki();
  }
  function loadWiki() {
    const seq = ++brainSequence;
    clearTimeout(brainTimer);
    displayWiki({ status: 'loading', nodes: [], links: [] });
    send({ type: 'secondbrain', op: 'graph', seq });
    brainTimer = setTimeout(() => {
      if (brainVisible && seq === brainSequence) displayWiki({ status: 'unavailable', nodes: [], links: [] });
    }, 15000);
  }
  function openBrain() {
    R.workspace.open();
    closeSettings();
    selection++;
    clearScene();
    activeTopic = null;
    topicView.hidden = true;
    find('.jw-explanations').hidden = true;
    find('[data-controls]').hidden = true;
    R.gestureControl?.stop();
    brainVisible = true;
    brainView.hidden = false;
    overview.hidden = true;
    root.classList.remove('is-overview');
    find('[data-home]').setAttribute('aria-pressed', 'false');
    find('[data-brain]').setAttribute('aria-pressed', 'true');
    title.textContent = 'Second brain';
    inspect('Your personal Wikipedia', ['Select a dot to explore a note and its links.']);
    replyBox.hidden = true;
    R.workspace.caption('');
    loadWiki();
  }
  find('[data-brain-refresh]').onclick = loadWiki;
  find('[data-brain-setup]').onclick = () => openSettings('secondbrain');
  find('[data-brain-search]').addEventListener('input', () => { wikiSelected = null; highlightWiki(); });
  find('[data-wiki-reset]').onclick = wikiFit;
  find('[data-wiki-in]').onclick = () => { wikiZoom = bound(wikiZoom * 1.25, .5, 3); wikiTransform(); };
  find('[data-wiki-out]').onclick = () => { wikiZoom = bound(wikiZoom / 1.25, .5, 3); wikiTransform(); };
  wikiMap.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('button')) return;
    wikiPointer = [event.clientX, event.clientY]; wikiMap.setPointerCapture(event.pointerId);
  });
  wikiMap.addEventListener('pointermove', (event) => {
    if (!wikiPointer) return;
    wikiX += event.clientX - wikiPointer[0]; wikiY += event.clientY - wikiPointer[1];
    wikiPointer = [event.clientX, event.clientY]; wikiTransform();
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) wikiMap.addEventListener(event, () => { wikiPointer = null; });
  wikiMap.addEventListener('wheel', (event) => {
    event.preventDefault(); wikiZoom = bound(wikiZoom * Math.exp(-bound(event.deltaY, -150, 150) * .002), .5, 3); wikiTransform();
  }, { passive: false });

  function close() {
    if (root.hidden) return;
    R.workspace.onClose?.();
    closeSettings();
    R.gestureControl?.stop();
    cancelAnimationFrame(frame);
    clearTimeout(brainTimer);
    selection++;
    root.hidden = true;
    invoke('workspace_mode', { on: false });
    R.ink.gestureChanged();
  }
  function openSettings(page = 'home') {
    settingsPage = page;
    R.workspace.open();
    if (!settings.hidden) { settingsFrame.contentWindow?.__panelNavigate?.(settingsPage); return; }
    R.gestureControl?.stop();
    settings.hidden = false;
    root.classList.add('settings-open');
    stage.hidden = true;
    settingsButton.setAttribute('aria-pressed', 'true');
    if (!settingsFrame.hasAttribute('src')) settingsFrame.src = 'panel/index.html?embedded=1';
    else if (settingsLoaded) {
      settingsFrame.contentWindow?.__panelOpen?.();
      settingsFrame.contentWindow?.__panelNavigate?.(settingsPage);
      send({ type: 'panel_open' });
    }
  }
  settingsFrame.addEventListener('load', () => {
    settingsLoaded = true;
    settingsFrame.contentWindow?.__panelNavigate?.(settingsPage);
    if (!settings.hidden) send({ type: 'panel_open' });
  });
  function closeSettings() {
    if (settings.hidden) return false;
    settings.hidden = true;
    root.classList.remove('settings-open');
    settingsFrame.contentWindow?.__panelShut?.();
    stage.hidden = false;
    settingsButton.setAttribute('aria-pressed', 'false');
    send({ type: 'panel_closed', why: 'workspace' });
    if (brainVisible) loadWiki();
    return true;
  }
  function prompt(message, finish) {
    closeSettings();
    const form = document.createElement('form');
    const label = document.createElement('label');
    label.textContent = message.prompt || message.placeholder || 'Ask Jarvis';
    form.append(label);
    const button = (text, action) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.textContent = text;
      el.onclick = action;
      form.append(el);
      return el;
    };
    let focus;
    if (message.choices?.length) {
      message.choices.forEach((text, i) => button(text, () => finish(i === 0 ? 'yes' : null)));
      focus = form.lastElementChild;
    } else {
      const input = document.createElement('input');
      input.type = message.mask ? 'password' : 'text';
      input.autocomplete = 'off';
      input.value = message.bar && draftAsk ? draftAsk : message.value ?? '';
      if (message.bar) draftAsk = '';
      label.append(input);
      const submit = button('Send', () => finish(input.value));
      submit.type = 'submit';
      submit.onclick = null;
      form.onsubmit = (event) => { event.preventDefault(); finish(input.value); };
      button('Cancel', () => finish(null));
      focus = input;
    }
    promptBox.replaceChildren(form);
    promptBox.hidden = false;
    requestAnimationFrame(() => focus.focus());
    return { close() { promptBox.hidden = true; promptBox.replaceChildren(); }, focus() { focus.focus(); } };
  }
  find('[data-close]').onclick = close;
  for (const id of ['all', 'text', 'diagram', 'simulation']) {
    find(`[data-history-filter="${id}"]`).onclick = () => { historyFilter = id; syncCards(); };
  }
  function askJarvis(draft = '') { draftAsk = draft; closeSettings(); send({ type: 'menu', id: 'ask' }); }
  find('[data-ask]').onclick = () => askJarvis();
  find('[data-orb]').onclick = () => askJarvis();
  find('[data-explain]').onclick = () => askJarvis('Explain a concept to me: ');
  find('[data-mindmap]').onclick = () => askJarvis('Make a mind map about ');
  find('[data-demo-engine]').onclick = openEngine;
  find('[data-brain]').onclick = openBrain;
  find('[data-memory]').onclick = () => openSettings('memory');
  find('[data-abilities]').onclick = () => openSettings('abilities');
  find('[data-dock-settings]').onclick = () => openSettings('home');
  function showOverview() {
    closeSettings();
    selection++;
    clearScene();
    activeTopic = null;
    question = '';
    updateScene();
    R.workspace.caption('');
    replyBox.hidden = true;
  }
  find('[data-home]').onclick = showOverview;
  find('[data-new-topic]').onclick = () => { showOverview(); askJarvis(); };
  find('[data-unfocus]').onclick = unfocusLayer;
  settingsButton.onclick = () => { if (!closeSettings()) openSettings(); };
  find('[data-settings-close]').onclick = closeSettings;
  find('[data-reply-close]').onclick = () => { replyBox.hidden = true; };
  find('[data-clear-history]').onclick = () => {
    history.clear();
    selection++;
    for (const card of liveCards.values()) card.alive = false;
    liveCards.clear();
    clearScene();
    activeTopic = null;
    updateScene();
    R.workspace.caption('');
    syncCards();
    R.ink.gestureChanged();
  };
  find('[data-reset]').onclick = reset;
  play.onclick = () => selected?.pick('play');
  next.onclick = () => selected?.pick('next');
  gestures.onclick = () => R.gestureControl?.toggle(selected?.part);
  function openEngine() {
    if (R.ink.playing) return;
    R.ink.play({ id: 'workspace-engine', seg: 0, last: true, beats: [{
      caption: '', marks: [{ part: 'workspace-engine', title: 'Four-stroke engine', kind: 'model', preset: 'four_stroke_engine' }],
    }] });
  }
  R.workspace = {
    get isOpen() { return !root.hidden; },
    open() {
      invoke('workspace_mode', { on: true });
      if (!root.hidden) return;
      R.gestureControl?.stop();
      root.hidden = false;
      lastScan = -Infinity;
      if (brainVisible) { loadWiki(); }
      else if (activeTopic && [...sceneLayers.values()].some((layer) => layer.card && (!layer.card.alive || layer.card.leaving))) {
        const topic = JarvisExplanationHistory.topics(history.entries).find((topic) => topic.id === activeTopic.id);
        if (topic) openTopic(topic); else updateScene();
      } else updateScene();
      frame = requestAnimationFrame(render);
    },
    close,
    showOverview,
    unfocusLayer,
    holdsPart(part) {
      return !root.hidden && [...sceneLayers.values()].some(({ card }) => card?.alive && !card.leaving &&
        (card.part === part || card.workspaceMarks?.some((m) => m.part === part)));
    },
    updateCards() { if (!root.hidden) syncCards(); },
    record(mark, card, caption, drawing) {
      const topic = replyTurn?.topic || ensureTopic(question || mark.title);
      const entry = history.record({ ...topicMeta(topic), id: `${drawing}:${mark.part}`, mark, caption: caption ?? '', question });
      if (!entry) return;
      liveCards.set(entry.id, card);
      if (activeTopic?.id === topic.id) { addLayer(entry, card); updateScene(); }
      syncCards();
    },
    openSettings,
    closeSettings,
    prompt,
    panelMessage(message) {
      if (message.kind === 'wiki_graph') {
        if (brainVisible && message.seq === brainSequence) { clearTimeout(brainTimer); displayWiki(message.graph); }
        return;
      }
      if (!settings.hidden) settingsFrame.contentWindow?.__panel?.(message);
    },
    panelInvoke(name, args) {
      if (settings.hidden) return Promise.resolve(null);
      if (name === 'panel_hide') closeSettings();
      if (name === 'sidecar_send' || name === 'pick_folder') return invoke(name, args) ?? Promise.resolve(null);
      return Promise.resolve(null);
    },
    reply(event) {
      if (event.type === 'start') {
        if (event.question != null) question = event.question;
        replyTurn = { id: `text-${replySession}-${++replySequence}`, question, text: '', topic: { ...ensureTopic(question) } };
        agentPhase = 'thinking';
        // A Classic take ends when the turn starts. Live stays listening between turns.
        if (micPhase === 'thinking') micPhase = 'ready';
        reply.textContent = '';
        replyBox.hidden = true;
      } else if (event.type === 'text' && event.text) {
        if (replyTurn) { replyTurn.text += event.text; showReplyLayer(); }
        agentPhase = 'responding';
        reply.append(event.text);
        replyBox.hidden = true;
        reply.scrollTop = reply.scrollHeight;
      } else if (event.type === 'say' || event.type === 'error') {
        if (event.type === 'say' && replyTurn) { replyTurn.text = event.text ?? ''; showReplyLayer(); }
        reply.textContent = event.text ?? event.message ?? '';
        replyBox.hidden = event.type !== 'error';
        if (event.type === 'say') saidUntil = performance.now() + 1500;
      }
      if (event.type === 'done') saveReply();
      if (event.type === 'error' && replyTurn) {
        const failed = sceneLayers.get(replyTurn.id);
        if (failed) {
          if (focusedLayer === failed) unfocusLayer();
          failed.element.remove(); sceneLayers.delete(replyTurn.id); updateScene();
        }
        replyTurn = null;
      }
      if (event.type === 'done' || event.type === 'error') agentPhase = 'ready';
    },
    mic(event) {
      if (event.type === 'state' && event.state === 'listening') {
        agentPhase = 'ready';
        micPhase = 'listening';
        heard.textContent = '';
      } else if (event.type === 'partial' && micPhase === 'listening') {
        heard.textContent = event.text;
      } else if (event.type === 'final' || (event.type === 'state' && event.state === 'processing')) {
        if (event.text) question = event.text;
        micPhase = 'thinking';
      } else if (event.type === 'state' && event.state === 'idle') {
        micPhase = 'ready';
      }
    },
    live(event) {
      if (event.heard != null) {
        question = event.heard;
        micPhase = 'listening';
        heard.textContent = event.heard;
      } else if (event.state === 'listening') {
        micPhase = 'listening';
        heard.textContent = '';
      } else if (event.state === 'connecting' || event.state === 'thinking' || event.turn) {
        micPhase = 'thinking';
      } else if (event.state === 'closed') {
        micPhase = 'ready';
      }
    },
    caption(text) {
      const caption = find('.jw-caption');
      caption.textContent = text;
      caption.hidden = !text;
    },
    gestureDock: () => root.hidden ? null : gestureStatus,
    gestureTarget(part) {
      if (part != null && !focusedLayer) {
        const requested = [...sceneLayers.values()].find(({ card }) => card?.part === part);
        if (requested) { preferredLayer = requested; activateLayer(requested); }
      }
      if (root.hidden || !settings.hidden || brainVisible || !selected?.alive || selected.leaving || selectedEntry?.mark.kind === 'text' || (part != null && part !== selected?.part)) return null;
      const card = selected, layer = activeLayer;
      return {
        part: card?.part,
        available: () => !root.hidden && settings.hidden && !brainVisible && activeLayer === layer && card?.alive && !card.leaving && (!card.modelView || card.modelView.available),
        bounds: () => {
          const box = layer.surface.getBoundingClientRect();
          return [box.left, box.top, box.width, box.height];
        },
        apply(motion) {
          if (motion.mode === 'zoom' && motion.zoom > 1.015 && !focusedLayer) focusLayer(layer);
          // Use the same letterboxed, mirrored coordinate mapping as the hand silhouette.
          const box = layer.surface.getBoundingClientRect(), aspect = motion.aspect || 1;
          const height = Math.min(box.height, box.width / aspect), width = height * aspect;
          const anchor = { x: .5 + ((motion.anchor?.x ?? .5) - .5) * width / box.width,
            y: .5 + ((motion.anchor?.y ?? .5) - .5) * height / box.height };
          if (!card.modelView) { applyGraph({ ...motion, anchor }); return; }
          const camera = card.modelView.camera;
          if (motion.mode === 'rotate') camera.orbit(motion.dx * 7, motion.dy * 6);
          if (motion.mode === 'pan') camera.pan(motion.dx * 1.5, motion.dy * 1.5);
          if (motion.mode === 'zoom') {
            // The model frame is fitted inside its card: account for those margins too.
            const model = card.workspaceModel, scale = Math.min(box.width / model.width, box.height / model.height);
            const x = bound((anchor.x - .5) * box.width / (model.width * scale), -.5, .5);
            const y = bound((anchor.y - .5) * box.height / (model.height * scale), -.5, .5);
            if (motion.zoom !== 1) camera.zoomBy(motion.zoom, x, y);
            if (motion.twist) camera.twist(-motion.twist);
          }
        },
      };
    },
  };
  addEventListener('keydown', (event) => {
    if (event.key === '/' && !root.hidden && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.altKey &&
        !event.target?.closest?.('input, textarea, select, [contenteditable="true"]') && promptBox.hidden) {
      event.preventDefault();
      askJarvis();
    }
    if (event.key === 'Escape' && !root.hidden && !window.__TAURI__ && !event.defaultPrevented) {
      event.preventDefault();
      if (R.gestureControl?.active()) R.gestureControl.stop();
      else if (!closeSettings() && !unfocusLayer()) close();
    }
  });
})();
