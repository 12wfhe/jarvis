// Shared by the settings panel, desktop overlay and sidecar.
(() => {
  const choices = [
    { id: 'pixel', name: 'Pixel', description: 'Original pixel art with a teal palette.' },
    { id: 'smooth', name: 'Smooth', description: 'Crisp edges and shaded color. Good for everyday use.' },
    { id: 'realistic', name: 'Realistic', description: 'Finer curves, metallic finishes and more detailed lighting.' },
  ];
  const pick = (id) => choices.find((choice) => choice.id === id) ?? choices[1];
  const api = { choices, pick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.JarvisModelQuality = api;
})();
