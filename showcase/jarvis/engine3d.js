// A single-cylinder, spark-ignition engine cutaway. Angles start at top dead center on the intake stroke.
(() => {
  const STROKE_SECONDS = 2;
  const STROKES = [
    { name: 'Intake', text: 'The piston draws in air and fuel.' },
    { name: 'Compression', text: 'Both valves close. The piston compresses the mixture.' },
    { name: 'Power', text: 'A spark ignites the mix and drives the piston down.' },
    { name: 'Exhaust', text: 'The piston pushes gas out through the exhaust valve.' },
  ];
  const crankY = -0.91, throwRadius = 0.34, rodLength = 1.01, headY = 0.79;

  function cycle(t) {
    const turn = (t / STROKE_SECONDS) % 4;
    const stage = Math.floor(turn), progress = turn - stage, angle = turn * Math.PI;
    const pin = [throwRadius * Math.sin(angle), crankY + throwRadius * Math.cos(angle), 0];
    const piston = pin[1] + Math.sqrt(rodLength ** 2 - pin[0] ** 2);
    // Ideal valve timing. The valves ease in and out at each end of their stroke.
    const lift = 0.12 * Math.sin(progress * Math.PI) ** 2;
    return { stage, progress, angle, pin, piston, intake: stage === 0 ? lift : 0, exhaust: stage === 3 ? lift : 0 };
  }

  const part = (shape, at, size, color, extra = {}) => ({ shape, at, size, color, material: 'metal', ...extra });
  const wheel = (at, size, color, extra = {}) => part('cylinder', at, size, color, { rot: [90, 0, 0], ...extra });
  const steel = '#8fa0ab', bright = '#c9d5df', dark = '#344451', brass = '#ca9349';
  const valve = (x, color, key, label) => {
    const move = (y) => (s) => ({ at: [x, y - s[key], 0] });
    return [
      part('cylinder', [x, headY, 0], [0.26, 0.046, 0.28], color, { label, pose: move(headY) }),
      part('cylinder', [x, 1.02, 0], [0.059, 0.44, 0.059], bright, { pose: move(1.02) }),
      part('torus', [x, 1.17, 0], [0.17, 0.064, 0.17], color, { pose: move(1.17) }),
    ];
  };
  const parts = [
    part('cutaway', [0, 0.24, 0], [1.32, 1.13, 1.30], steel),
    part('cutaway', [0, 0.90, 0], [1.45, 0.23, 1.41], dark),
    part('cutaway', [0, -0.35, 0], [1.42, 0.11, 1.38], dark),
    ...[-0.4, -0.03, 0.31, 0.63].map((y) => part('cutaway', [0, y, 0], [1.41, 0.055, 1.38], steel)),
    part('box', [0, -1.32, -0.08], [1.46, 0.15, 1.00], dark),
    ...[-0.57, 0.57].map((x) => part('cylinder', [x, 0.99, -0.14], [0.12, 0.10, 0.12], bright)),
    wheel([0, crankY, 0], [0.27, 1.18, 0.27], steel, { label: 'Crankshaft' }),
    ...[-0.30, 0.30].map((z) => wheel([0, crankY, z], [0.89, 0.14, 0.89], dark, {
      pose: (s) => ({ at: [-s.pin[0] * 0.21, crankY - (s.pin[1] - crankY) * 0.21, z], rot: [90, 0, -s.angle * 180 / Math.PI] }),
    })),
    wheel([0, crankY + throwRadius, 0], [0.21, 0.69, 0.21], brass, { pose: (s) => ({ at: s.pin }) }),
    part('box', [0, 0, 0], [0.13, rodLength, 0.15], steel, {
      pose: (s) => ({
        at: [s.pin[0] / 2, (s.pin[1] + s.piston) / 2, 0],
        rot: [0, 0, Math.atan2(s.pin[0], s.piston - s.pin[1]) * 180 / Math.PI],
      }),
    }),
    wheel([0, 0, 0], [0.31, 0.20, 0.31], bright, { pose: (s) => ({ at: s.pin }) }),
    part('cylinder', [0, 0, 0], [0.89, 0.32, 0.89], bright, { label: 'Piston', pose: (s) => ({ at: [0, s.piston + 0.045, 0] }) }),
    ...[0.112, 0.157].map((y) => part('cylinder', [0, 0, 0], [0.91, 0.022, 0.91], dark, { pose: (s) => ({ at: [0, s.piston + y, 0] }) })),
    ...valve(-0.31, '#55b6ef', 'intake', 'Intake valve'),
    ...valve(0.31, '#df8253', 'exhaust', 'Exhaust valve'),
    part('cylinder', [0, 1.04, -0.03], [0.118, 0.39, 0.118], '#e3e7e9', { material: 'matte' }),
    part('cylinder', [0, 0.84, -0.03], [0.13, 0.16, 0.13], brass),
    part('sphere', [0, 0.73, 0.017], [0.18, 0.16, 0.18], '#ffd458', {
      emissive: true, pose: (s) => ({ visible: s.stage === 2 && s.progress < 0.12 }),
    }),
    // Tracers show the intake, expanding hot gas and exhaust. They illustrate flow, rather than solving it.
    ...Array.from({ length: 10 }, (_, i) => part('sphere', [0, 0, 0], [0.066, 0.066, 0.066], '#55b6ef', {
      emissive: true,
      pose: (s) => {
        const colors = ['#55c7ff', '#7cc7e8', '#ff833b', '#b69b8c'];
        const p = (s.progress + i / 10) % 1;
        const x = 0.29 * Math.sin(i * 2.4 + p), z = 0.24 * Math.cos(i * 2.4);
        const bottom = s.piston + 0.23, gap = Math.max(0.03, headY - bottom - 0.04);
        return { at: [x, bottom + gap * (s.stage === 0 ? 1 - p : p), z], color: colors[s.stage] };
      },
    })),
  ];
  const api = { STROKES, STROKE_SECONDS, cycle, parts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.JarvisEngine3D = api;
})();
