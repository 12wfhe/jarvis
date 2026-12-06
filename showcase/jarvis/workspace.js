(() => {
  const R = window.Jarvis;
  const root = document.createElement('main');
  root.className = 'jarvis-workspace';
  root.hidden = true;
  root.innerHTML = `
    <header class="jw-top"><strong>JARVIS <span>Workspace</span></strong>
      <div class="jw-nav">
        <button data-ask>Ask Jarvis</button><button data-settings aria-pressed="false">Settings</button>
        <button data-close>Back to desktop <kbd>Esc</kbd></button>
      </div></header>
    <aside class="jw-library">
      <h2>Explanations</h2><nav aria-label="Explanations" data-library></nav>
      <section class="jw-inspector"><h2>Inspector</h2><div data-inspector></div></section>
    </aside>
    <section class="jw-stage" aria-label="Explanation view">
      <div class="jw-tools"><strong data-title></strong><div data-controls>
        <button data-reset>Reset view</button><button data-play>Play / Pause</button>
        <button data-next>Next stroke</button></div></div>
      <div class="jw-viewport">
        <canvas aria-label="Interactive 3D model" hidden></canvas>
        <div class="jw-graph" hidden></div>
      </div>
      <p class="jw-caption" role="status" hidden></p>
    </section>
    <section class="jw-settings" aria-label="Settings" hidden>
      <div class="jw-tools"><strong>Settings</strong><button data-settings-close>Back to Workspace</button></div>
      <iframe title="Jarvis settings"></iframe>
    </section>
    <aside class="jw-camera">
      <div class="jw-dial" aria-hidden="true"><span>J</span></div>
      <div class="jw-state-bubble">
        <p class="jw-status" data-status role="status">Ready</p>
        <p class="jw-heard" data-heard hidden></p>
      </div>
      <button data-gestures type="button" aria-pressed="false">Gesture control: Off</button><div data-gesture-status></div>
      <dl><dt>Rotate</dt><dd>Move an open palm</dd>
        <dt>Pan</dt><dd>Move one pinch</dd>
        <dt>Zoom &amp; turn</dt><dd>Spread or twist two pinches</dd></dl>
    </aside>
    <section class="jw-prompt" aria-label="Jarvis prompt" hidden></section>
    <section class="jw-reply" aria-label="Jarvis reply" hidden><div data-reply-text role="log"></div>
      <button data-reply-close>Dismiss</button></section>`;
  document.body.append(root);
  const find = (selector) => root.querySelector(selector);
  const library = find('[data-library]'), gestureStatus = find('[data-gesture-status]'), gestures = find('[data-gestures]');
  const inspector = find('[data-inspector]'), title = find('[data-title]');
  const canvas = find('canvas'), ctx = canvas.getContext('2d'), graph = find('.jw-graph'), viewport = find('.jw-viewport');
  const play = find('[data-play]'), next = find('[data-next]');
  const stage = find('.jw-stage'), settings = find('.jw-settings'), settingsFrame = settings.querySelector('iframe');
  const settingsButton = find('[data-settings]'), promptBox = find('.jw-prompt'), replyBox = find('.jw-reply'), reply = find('[data-reply-text]');
  const status = find('[data-status]'), heard = find('[data-heard]');
  const native = window.__TAURI__?.core?.invoke;
  const invoke = (name, args) => native?.(name, args).catch(() => {});
  const send = (msg) => invoke('sidecar_send', { msg });
  const label = (card) => card.workspaceMap?.title ?? card.title ?? '3D model';
  let cards = [], selected = null, frame = 0, lastScan = -Infinity, pointer = null, settingsLoaded = false;
  let x = 0, y = 0, zoom = 1, angle = 0;
  let agentPhase = 'ready', micPhase = 'ready', saidUntil = 0;
  const bound = (value, min, max) => Math.max(min, Math.min(max, value));

  function transformGraph() {
    graph.style.transform = `translate(${x}px, ${y}px) scale(${zoom}) rotate(${angle}rad)`;
    for (const node of graph.querySelectorAll('button')) node.style.setProperty('--counter-turn', `${-angle}rad`);
  }
  function reset() {
    x = y = angle = 0;
    zoom = 1;
    transformGraph();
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
  function drawGraph({ title, branches }, actions = null) {
    const node = (text, px, py, items, main) => {
      const el = document.createElement('button');
      el.className = main ? 'jw-node jw-node-main' : 'jw-node';
      el.style.left = `${px}%`;
      el.style.top = `${py}%`;
      el.textContent = text;
      el.title = text;
      el.onclick = () => inspect(text, items);
      return el;
    };
    const nodes = [node(title, 50, 50, branches.map((b) => b.text), true)];
    branches.forEach(({ text, items }, i) => {
      const a = (i / branches.length - 0.25) * Math.PI * 2;
      const px = 50 + Math.cos(a) * 37, py = 50 + Math.sin(a) * 37;
      const edge = document.createElement('span');
      edge.className = 'jw-edge';
      edge.style.transform = `rotate(${a}rad)`;
      const branch = node(text, px, py, items);
      if (actions?.[i]) branch.onclick = actions[i];
      if (actions && i === 1) branch.dataset.demo = '';
      nodes.push(edge, branch);
    });
    graph.replaceChildren(...nodes);
    if (actions) inspect('Explore an explanation', ['Ask for a mind map or 3D model, or try the engine.']);
    else inspect(title, branches.map((b) => b.text));
  }
  function select(card) {
    if (card !== selected) R.gestureControl?.stop();
    selected = card;
    reset();
    title.textContent = card ? label(card) : 'Overview';
    graph.hidden = !!card?.workspaceModel;
    canvas.hidden = !card?.workspaceModel;
    find('[data-controls]').hidden = !card;
    play.hidden = next.hidden = !card?.workspaceModel?.engine;
    if (card?.workspaceMap) drawGraph(card.workspaceMap);
    else if (card) inspect(label(card), card.workspaceModel.engine ? ['Intake', 'Compression', 'Power', 'Exhaust'] : []);
    else drawGraph({ title: 'Jarvis', branches: [
      { text: 'Ask Jarvis' }, { text: 'Four-stroke engine' }, { text: 'Settings' },
    ] }, [askJarvis, openEngine, openSettings]);
    for (const [i, button] of [...library.children].entries()) button.setAttribute('aria-pressed', cards[i] === card);
  }
  function syncCards() {
    const current = R.ink.workspaceCards();
    if (current.length === cards.length && current.every((card, i) => card === cards[i])) return;
    const newest = current.findLast((card) => !cards.includes(card));
    cards = current;
    library.replaceChildren(...cards.map((card) => {
      const button = document.createElement('button');
      const type = document.createElement('span');
      type.textContent = card.workspaceMap ? 'Mind map' : '3D model';
      button.textContent = label(card);
      button.append(type);
      button.onclick = () => select(card);
      return button;
    }));
    if (newest) select(newest);
    else if (!cards.includes(selected)) select(cards.at(-1) ?? null);
    else library.children[cards.indexOf(selected)]?.setAttribute('aria-pressed', 'true');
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
      gestures.disabled = !settings.hidden || (!!selected?.modelView && !selected.modelView.available);
      gestures.textContent = on ? 'Gesture control: On' : 'Gesture control: Off';
      gestures.setAttribute('aria-pressed', String(!!on));
      root.classList.toggle('gestures-on', !!on);
    }
    const model = selected?.workspaceModel;
    if (model && settings.hidden) {
      const scale = Math.min(canvas.clientWidth / model.width, canvas.clientHeight / model.height);
      if (scale > 0) {
        const ratio = Math.min(2, devicePixelRatio);
        const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        ctx.clearRect(0, 0, w, h);
        const view = selected.workspaceFrame(scale * ratio);
        if (view) R.ink3d.paintFrame(ctx, view, (w - model.width * scale * ratio) / 2,
          (h - model.height * scale * ratio) / 2, model.width * scale * ratio, model.height * scale * ratio);
      }
    }
    frame = requestAnimationFrame(render);
  }

  function applyGraph({ mode, dx, dy, zoom: scale, twist = 0 }) {
    if (mode === 'zoom') {
      zoom = bound(zoom * scale, 0.6, 3.5);
      angle += twist;
    } else if (mode === 'rotate') {
      angle += dx * 5;
    } else {
      x = bound(x + dx * viewport.clientWidth, -viewport.clientWidth, viewport.clientWidth);
      y = bound(y + dy * viewport.clientHeight, -viewport.clientHeight, viewport.clientHeight);
    }
    transformGraph();
  }
  viewport.addEventListener('pointerdown', (event) => {
    if (!selected || event.button !== 0 || event.target.closest('button')) return;
    pointer = [event.clientX, event.clientY];
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', (event) => {
    if (!pointer || !selected) return;
    const dx = (event.clientX - pointer[0]) / viewport.clientWidth;
    const dy = (event.clientY - pointer[1]) / viewport.clientHeight;
    pointer = [event.clientX, event.clientY];
    if (selected.workspaceMap) applyGraph({ mode: 'pan', dx, dy });
    else if (event.shiftKey) selected.modelView.camera.pan(dx, dy);
    else selected.modelView.camera.orbit(dx * 7, dy * 6);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) viewport.addEventListener(event, () => { pointer = null; });
  viewport.addEventListener('wheel', (event) => {
    if (!selected) return;
    event.preventDefault();
    const factor = Math.exp(-bound(event.deltaY, -150, 150) * 0.002);
    if (selected.workspaceMap) applyGraph({ mode: 'zoom', zoom: factor });
    else selected.modelView.camera.zoomBy(factor, 0, 0);
  }, { passive: false });

  function close() {
    if (root.hidden) return;
    R.workspace.onClose?.();
    closeSettings();
    R.gestureControl?.stop();
    cancelAnimationFrame(frame);
    root.hidden = true;
    pointer = null;
    invoke('workspace_mode', { on: false });
    R.ink.gestureChanged();
  }
  function openSettings() {
    R.workspace.open();
    if (!settings.hidden) return;
    R.gestureControl?.stop();
    settings.hidden = false;
    root.classList.add('settings-open');
    stage.hidden = true;
    settingsButton.setAttribute('aria-pressed', 'true');
    if (!settingsFrame.hasAttribute('src')) settingsFrame.src = 'panel/index.html?embedded=1';
    else if (settingsLoaded) {
      settingsFrame.contentWindow?.__panelOpen?.();
      send({ type: 'panel_open' });
    }
  }
  settingsFrame.addEventListener('load', () => {
    settingsLoaded = true;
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
      input.value = message.value ?? '';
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
  function askJarvis() { closeSettings(); send({ type: 'menu', id: 'ask' }); }
  find('[data-ask]').onclick = askJarvis;
  settingsButton.onclick = () => { if (!closeSettings()) openSettings(); };
  find('[data-settings-close]').onclick = closeSettings;
  find('[data-reply-close]').onclick = () => { replyBox.hidden = true; };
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
      if (!selected) select(null);
      frame = requestAnimationFrame(render);
    },
    close,
    holdsPart(part) { return !root.hidden && !!selected && selected.alive && !selected.leaving && selected.part === part; },
    updateCards() { if (!root.hidden) syncCards(); },
    openSettings,
    closeSettings,
    prompt,
    panelMessage(message) {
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
        agentPhase = 'thinking';
        // A Classic take ends when the turn starts. Live stays listening between turns.
        if (micPhase === 'thinking') micPhase = 'ready';
        reply.textContent = '';
        replyBox.hidden = true;
      } else if (event.type === 'text' && event.text) {
        agentPhase = 'responding';
        reply.append(event.text);
        replyBox.hidden = false;
        reply.scrollTop = reply.scrollHeight;
      } else if (event.type === 'say' || event.type === 'error') {
        reply.textContent = event.text ?? event.message ?? '';
        replyBox.hidden = false;
        if (event.type === 'say') saidUntil = performance.now() + 1500;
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
        micPhase = 'thinking';
      } else if (event.type === 'state' && event.state === 'idle') {
        micPhase = 'ready';
      }
    },
    live(event) {
      if (event.heard != null) {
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
      if (root.hidden || !settings.hidden || (part != null && part !== selected?.part)) return null;
      const card = selected;
      const model = card?.modelView ? R.ink.gestureTarget(card.part) : null;
      if (card?.modelView && !model) return null;
      return {
        part: card?.part,
        available: () => !root.hidden && settings.hidden && selected === card && (!card || (card.alive && !card.leaving && (!model || model.available()))),
        bounds: () => {
          const box = viewport.getBoundingClientRect();
          return [box.left, box.top, box.width, box.height];
        },
        apply: model?.apply ?? applyGraph,
      };
    },
  };
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !root.hidden && !window.__TAURI__) {
      if (R.gestureControl?.active()) R.gestureControl.stop();
      else if (!closeSettings()) close();
    }
  });
})();
