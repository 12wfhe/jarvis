// Shared by the settings panel, desktop overlay and Node sidecar. All choices work offline.
(() => {
  const choices = [
    { id: 'martian', name: 'Martian Mono (default)', family: '"Martian Mono"' },
    { id: 'system', name: 'System monospace', family: 'ui-monospace, Consolas, Menlo' },
    { id: 'courier', name: 'Courier', family: '"Courier New", Courier' },
    { id: 'doto', name: 'Doto (dotted)', family: '"Doto"' },
  ];
  const pick = (id) => choices.find((f) => f.id === id) ?? choices[0];
  const stack = (id) => `${pick(id).family}, "Jarvis Arabic", ui-monospace, monospace`;
  // Existing renderers describe their fonts with Martian Mono / Doto. Keep their size and weight,
  // and preserve the Arabic-first stack produced by rtlFont when substituting another family.
  const resolve = (font, id) => pick(id).id === 'martian' || !String(font).includes('"Martian Mono"') ? font
    : String(font).replace(/"Doto",\s*/g, '').replace('"Martian Mono"', pick(id).family);
  const api = { choices, pick, stack, resolve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.JarvisFonts = api;

  if (typeof document === 'undefined' || !globalThis.Jarvis) return;
  const R = globalThis.Jarvis;
  let id = 'martian', request = 0;
  R.fonts = {
    get id() { return id; },
    resolve: (font, choice = id) => resolve(font, choice),
    async set(choice) {
      const next = pick(choice).id, ticket = ++request;
      // Measure bubbles and new drawings only after the bundled face is available.
      try { await document.fonts?.load(`500 13px ${stack(next)}`); } catch {}
      if (ticket !== request) return;
      id = next;
      document.documentElement.style.setProperty('--output-font', stack(id));
      globalThis.dispatchEvent(new CustomEvent('jarvis-font', { detail: id }));
    },
  };
  const rtlFont = R.rtlFont;
  if (rtlFont) R.rtlFont = (text, font, choice) => R.fonts.resolve(rtlFont(text, font), choice);
})();
