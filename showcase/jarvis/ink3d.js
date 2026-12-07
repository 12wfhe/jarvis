// WebGL models for the overlay and settings preview. Smooth modes composite the canvas directly.
// Pixel mode reads back a smaller frame and turns it into the original five LED levels.
(() => {
  const R = window.Jarvis;
  if (!R || typeof document === 'undefined') return;
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const LED = ['#051214', '#0e5c60', '#28c4b8', '#78ffe2', '#e6fffa'];
  const TONE_K = { white: 1.08, accent: 1, teal: 1, sky: 0.95, lime: 0.95, amber: 0.92, lilac: 0.88, coral: 0.85, red: 0.8 };
  const TONES = { accent: '#55ccc0', teal: '#55ccc0', sky: '#7cc8ff', lime: '#b6e686', amber: '#edbe65', lilac: '#b9a4ff', coral: '#ff8a7a', red: '#ed6b6b', white: '#e8fffa' };
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

  // ---------------------------------------------------------------- meshes: [positions, normals] as flat triangle lists
  function mesh(fn, nu, nv) {
    const pos = [], nor = [];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]];
      for (const [a, b] of q) { const [p, n] = fn(a / nu, b / nv); pos.push(...p); nor.push(...n); }
    }
    return [pos, nor];
  }
  const TAU = Math.PI * 2;
  const SHAPES = {
    sphere: (segments) => mesh((u, v) => { const t = u * TAU, f = v * Math.PI, n = [Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)]; return [n.map((x) => x * 0.5), n]; }, segments, Math.ceil(segments / 2)),
    torus: (segments) => mesh((u, v) => { const t = u * TAU, f = v * TAU, R0 = 0.36, r = 0.14, c = [Math.cos(t), 0, Math.sin(t)], n = [Math.cos(f) * c[0], Math.sin(f), Math.cos(f) * c[2]]; return [[c[0] * R0 + n[0] * r, n[1] * r, c[2] * R0 + n[2] * r], n]; }, segments, Math.ceil(segments / 2)),
    // Sides plus caps: cone is a cylinder whose top radius is 0.
    cylinder: (segments, top = 0.5) => {
      const side = mesh((u, v) => { const t = u * TAU, rr = 0.5 + (top - 0.5) * v, k = 0.5 - top, n = [Math.cos(t), k, Math.sin(t)], l = Math.hypot(...n); return [[Math.cos(t) * rr, v - 0.5, Math.sin(t) * rr], n.map((x) => x / l)]; }, segments, 1);
      const pos = [...side[0]], nor = [...side[1]];
      for (const [y, r, ny] of [[-0.5, 0.5, -1], [0.5, top, 1]]) {
        if (r <= 0) continue;
        for (let i = 0; i < segments; i++) { const a = (i / segments) * TAU, b = ((i + 1) / segments) * TAU; pos.push(0, y, 0, Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r); nor.push(0, ny, 0, 0, ny, 0, 0, ny, 0); }
      }
      return [pos, nor];
    },
    cone: (segments) => SHAPES.cylinder(segments, 0),
    // The rear half of a hollow cylinder, including the machined faces on the ends and along the cut.
    cutaway: (segments) => {
      const pos = [], nor = [];
      const add = ([p, n]) => { pos.push(...p); nor.push(...n); };
      const a = (u) => Math.PI + u * Math.PI;
      const point = (angle, y, r) => [r * Math.cos(angle), y, r * Math.sin(angle)];
      for (const [radius, sign] of [[0.5, 1], [0.36, -1]]) {
        add(mesh((u, v) => [point(a(u), v - 0.5, radius), [sign * Math.cos(a(u)), 0, sign * Math.sin(a(u))]], segments, 1));
      }
      for (const side of [-1, 1]) {
        add(mesh((u, v) => [point(a(u), side * 0.5, 0.36 + 0.14 * v), [0, side, 0]], segments, 1));
        add(mesh((u, v) => [[side * (0.36 + 0.14 * u), v - 0.5, 0], [0, 0, 1]], 1, 1));
      }
      return [pos, nor];
    },
    box: () => {
      const pos = [], nor = [];
      for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
        const u = (ax + 1) % 3, v = (ax + 2) % 3, c = (a, b) => { const p = [0, 0, 0]; p[ax] = 0.5 * s; p[u] = a * 0.5; p[v] = b * 0.5 * s; return p; }, n = [0, 0, 0]; n[ax] = s;
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { pos.push(...c(a, b)); nor.push(...n); }
      }
      return [pos, nor];
    },
  };

  // ---------------------------------------------------------------- 4×4 matrices (column-major, as GL wants)
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const S = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; };
  const apply = (m, [x, y, z]) => [0, 1, 2, 3].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);
  const rotation = (degrees) => {
    const [x, y, z] = degrees.map((d) => d * Math.PI / 180);
    return mul(RZ(z), mul(RY(y), RX(x)));
  };
  // The model matrix consists of orthogonal axes with possibly different scales.
  const normalMatrix = (m) => [0, 4, 8].flatMap((i) => {
    const v = m.slice(i, i + 3), scale2 = v.reduce((sum, n) => sum + n * n, 0);
    return v.map((n) => n / (scale2 || 1));
  });

  const VS = `attribute vec3 p; attribute vec3 n; uniform mat4 mvp; uniform mat4 model; uniform mat3 normal;
    varying vec3 vn; varying vec3 vp;
    void main(){ vp = (model * vec4(p, 1.0)).xyz; vn = normal * n; gl_Position = mvp * vec4(p, 1.0); }`;
  const FS = `precision mediump float;
    varying vec3 vn; varying vec3 vp;
    uniform float k, glass, quality, metal, emissive;
    uniform vec3 color;
    void main() {
      vec3 N = normalize(vn), V = normalize(-vp), L = normalize(vec3(-0.45, 0.75, 0.55));
      float diffuse = max(dot(N, L), 0.0), rim = pow(1.0 - max(dot(N, V), 0.0), 2.2);
      if (quality == 0.0) {
        if (glass > 0.5 && mod(floor(gl_FragCoord.x / 2.0) + floor(gl_FragCoord.y / 2.0), 2.0) < 0.5) discard;
        float v = clamp((0.16 + 0.72 * diffuse + 0.42 * rim) * k, 0.0, 1.0);
        gl_FragColor = vec4(v, v, v, 1.0);
      } else {
        vec3 lit = color * (0.33 + 0.60 * diffuse + 0.12 * rim);
        if (quality > 1.0) {
          vec3 fill = normalize(vec3(0.65, 0.25, -0.65));
          float specular = pow(max(dot(N, normalize(L + V)), 0.0), mix(18.0, 46.0, metal));
          vec3 reflected = reflect(-V, N);
          float softbox = smoothstep(0.15, 0.98, dot(reflected, normalize(vec3(-0.6, 0.6, 0.5))));
          lit = color * (0.28 + 0.50 * diffuse + 0.24 * max(dot(N, fill), 0.0));
          lit += vec3(1.0, 0.91, 0.79) * specular * mix(0.20, 0.58, metal);
          lit += vec3(0.70, 0.84, 1.0) * (0.14 * rim + 0.28 * softbox * metal);
        }
        gl_FragColor = vec4(clamp(mix(lit, color, emissive), 0.0, 1.0), mix(1.0, 0.22, glass));
      }
    }`;

  // How a part moves, each a loop of `secs` seconds: spin turns it in place about a world axis, orbit carries it round a
  // point (turning with it, like a blade on a hub), slide takes it to `to` and back, pulse swells and shrinks it.
  const ROT = { x: RX, y: RY, z: RZ }, CYCLE = { spin: 4, orbit: 6, slide: 2, pulse: 1.6 };
  function moved(it, t) {
    const mo = it.motion;
    let at = it.at, size = it.size, turn = null;
    if (mo) {
      const ph = (t / Math.max(0.3, Math.min(60, mo.secs ?? CYCLE[mo.do]))) * TAU;
      if (mo.do === 'spin') turn = ROT[mo.axis ?? 'y'](ph);
      else if (mo.do === 'orbit') { const c = mo.around ?? [0, 0, 0]; turn = ROT[mo.axis ?? 'y'](ph); at = apply(turn, at.map((v, i) => v - c[i])).slice(0, 3).map((v, i) => v + c[i]); }
      else if (mo.do === 'slide') { const k = (1 - Math.cos(ph)) / 2, to = mo.to ?? at; at = at.map((v, i) => v + (to[i] - v) * k); }
      else if (mo.do === 'pulse') size = size.map((v) => v * (1 + 0.14 * Math.sin(ph)));
    }
    const own = mul(it.turn, S(size[0], size[1], size[2]));
    return { at, local: mul(T(at[0], at[1], at[2]), turn ? mul(turn, own) : own) };
  }

  let quality = 'smooth';
  const setQuality = (id) => { quality = globalThis.JarvisModelQuality.pick(id).id; };

  function create(parts, w, h, engine = null) {
    const gw = Math.max(8, Math.floor(w / 3)), gh = Math.max(8, Math.floor(h / 3)), SS = 2;
    if (!parts?.length) return null;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const gl = cv.getContext('webgl', { antialias: true, preserveDrawingBuffer: true, alpha: true });
    if (!gl) return null;
    const lose = gl.getExtension('WEBGL_lose_context');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    try {
      for (const [type, source] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
        const shader = sh(type, source);
        gl.attachShader(prog, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) {
      console.error('ink3d', e);
      gl.deleteProgram(prog);
      lose?.loseContext();
      return null;
    }
    gl.useProgram(prog);
    const loc = Object.fromEntries(['mvp', 'model', 'normal', 'k', 'glass', 'quality', 'color', 'metal', 'emissive'].map((name) => [name, gl.getUniformLocation(prog, name)]));
    for (const name of ['p', 'n']) loc[name] = gl.getAttribLocation(prog, name);
    const cache = new Map(), colors = new Map();
    const buf = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
    const geometry = (shape, segments) => {
      const key = `${shape}/${segments}`;
      if (!cache.has(key)) {
        const [p, n] = SHAPES[shape](segments);
        cache.set(key, { p: buf(p), n: buf(n), count: p.length / 3 });
      }
      return cache.get(key);
    };
    const items = parts.slice(0, 40).map((q) => {
      const size = q.size ?? [0.5, 0.5, 0.5];
      return { ...q, turn: rotation(q.rot ?? [0, 0, 0]), size, at: q.at ?? [0, 0, 0],
        color: q.color ?? TONES[q.tone] ?? '#92adb7', k: TONE_K[q.tone] ?? 1,
        r: Math.max(...size) * (q.motion?.do === 'pulse' ? 1.14 : 1) };
    });
    // Fit the whole model in view, wherever its parts move to: centre it and scale its bounding sphere to about one unit.
    const reach = items.map((it) => (it.motion ? Array.from({ length: 8 }, (_, k) => moved(it, (k / 8) * Math.max(0.3, Math.min(60, it.motion.secs ?? CYCLE[it.motion.do]))).at) : [it.at]));
    // A still part that holds smaller ones inside it, wherever they move (a cylinder round its piston): see-through.
    const within = (it, q) => { const d = q.map((v, i) => v - it.at[i]), m = it.turn; return [0, 4, 8].every((c, i) => Math.abs((m[c] * d[0] + m[c + 1] * d[1] + m[c + 2] * d[2]) / (it.size[i] || 1e-6)) < 0.5); };
    if (!engine) for (const it of items) it.glass = !it.motion && items.some((o, n) => o !== it && o.r < it.r && reach[n].every((q) => within(it, q)));
    // Each part counts once, at the middle of where it goes.
    const c = reach.reduce((a, qs) => a.map((v, i) => v + qs.reduce((s2, q) => s2 + q[i], 0) / qs.length / items.length), [0, 0, 0]);
    // Unit shapes reach about 0.5 from their centre (a box's corner a little more), times their size.
    const rad = Math.max(0.3, ...items.flatMap((it, n) => reach[n].map((q) => Math.hypot(...q.map((v, i) => v - c[i])) + it.r * 0.6)));
    const fit = engine ? S(0.69, 0.69, 0.69) : mul(S(1 / rad, 1 / rad, 1 / rad), T(-c[0], -c[1], -c[2]));
    let px, lv, out, lastT, lastKey;
    const homeYaw = (t) => engine ? 0.42 : t * 0.45 + 0.6;
    const homePitch = engine ? 0.13 : 0.38;
    let yaw = null, pitch = homePitch, roll = 0, panX = 0, panY = 0, zoom = 1, revision = 0;
    const limit = (n, min, max) => Math.max(min, Math.min(n, max));
    const panLimit = () => .46 + Math.max(0, zoom - 1) * .5;
    const takeControl = () => { yaw ??= homeYaw(lastT ?? 0); revision++; };
    const camera = {
      orbit(dx, dy) {
        takeControl();
        yaw = (yaw + dx) % TAU;
        pitch = limit(pitch + dy, -1.35, 1.35);
      },
      pan(dx, dy) {
        takeControl();
        panX = limit(panX + dx, -panLimit(), panLimit());
        panY = limit(panY + dy, -panLimit(), panLimit());
      },
      zoomBy(factor, x, y) {
        takeControl();
        const next = limit(zoom * factor, 0.55, 6), ratio = next / zoom;
        zoom = next;
        // Keep the spot under the cursor or the midpoint of the pinch in place.
        panX = limit(x + (panX - x) * ratio, -panLimit(), panLimit());
        panY = limit(y + (panY - y) * ratio, -panLimit(), panLimit());
      },
      twist(angle) { takeControl(); roll = (roll + angle) % TAU; },
      reset() { yaw = null; pitch = homePitch; roll = panX = panY = 0; zoom = 1; revision++; },
    };
    gl.enable(gl.DEPTH_TEST);
    return {
      camera,
      get available() { return !gl.isContextLost(); },
      dispose() {
        for (const { p, n } of cache.values()) { gl.deleteBuffer(p); gl.deleteBuffer(n); }
        gl.deleteProgram(prog);
        lose?.loseContext();
        cv.width = cv.height = 1;
      },
      frame(t, scale = 1, mode = quality) {
        if (gl.isContextLost()) return null;
        const q = mode === 'pixel' ? 0 : mode === 'realistic' ? 2 : 1;
        // Pixel mode keeps its 3 px cells. The other modes follow the card's zoom and display scale,
        // with a cap to bound GPU use even if several cards are pinned or the card is full screen.
        const density = Math.min(1400 / Math.max(w, h), Math.ceil(Math.max(1, scale) * (q === 2 ? 1.3 : 1) * 2) / 2);
        const width = q ? Math.ceil(w * density) : gw * SS, height = q ? Math.ceil(h * density) : gh * SS;
        const key = `${q}/${width}/${revision}`;
        if (key === lastKey && (t === lastT || (t > lastT && t - lastT < 1 / 30))) return out;
        lastKey = key; lastT = t;
        if (cv.width !== width || cv.height !== height) { cv.width = width; cv.height = height; }
        gl.viewport(0, 0, width, height);
        const vw = q ? w : gw * 3, vh = q ? h : gh * 3;
        const turn = mul(RZ(roll), mul(RX(pitch), RY(yaw ?? homeYaw(t))));
        const view = mul(T(0, 0, -3.4), turn);
        const proj = persp(0.62, vw / vh, 0.1, 20);
        proj[0] *= zoom; proj[5] *= zoom;
        proj[8] = -2 * panX; proj[9] = 2 * panY;
        const vp = mul(proj, view);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform1f(loc.quality, q);
        const step = engine?.cycle(t);
        const visible = [];
        for (const it of items) {
          const pose = it.pose?.(step);
          if (pose?.visible === false) continue;
          const placed = pose ? { ...it, ...pose, turn: pose.rot ? rotation(pose.rot) : it.turn } : it;
          const { at, local } = moved(placed, t), model = mul(view, mul(fit, local));
          visible.push({ it: placed, at, model });
        }
        const paint = ({ it, model }) => {
          const mesh = geometry(it.shape, [24, 32, 48][q]);
          gl.uniformMatrix4fv(loc.model, false, model);
          gl.uniformMatrix4fv(loc.mvp, false, mul(proj, model));
          gl.uniformMatrix3fv(loc.normal, false, normalMatrix(model));
          gl.uniform1f(loc.k, it.k); gl.uniform1f(loc.glass, it.glass ? 1 : 0);
          if (!colors.has(it.color)) colors.set(it.color, rgb(it.color));
          gl.uniform3fv(loc.color, colors.get(it.color));
          gl.uniform1f(loc.metal, it.material === 'metal' ? 1 : 0);
          gl.uniform1f(loc.emissive, it.emissive ? 1 : 0);
          for (const name of ['p', 'n']) {
            gl.bindBuffer(gl.ARRAY_BUFFER, mesh[name]);
            gl.enableVertexAttribArray(loc[name]);
            gl.vertexAttribPointer(loc[name], 3, gl.FLOAT, false, 0, 0);
          }
          gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
        };
        if (q) {
          for (const item of visible) if (!item.it.glass) paint(item);
          gl.enable(gl.BLEND);
          gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
          for (const item of visible.filter((o) => o.it.glass).sort((a, b) => a.model[14] - b.model[14])) paint(item);
          gl.depthMask(true);
          gl.disable(gl.BLEND);
        } else {
          visible.forEach(paint);
          px ??= new Uint8Array(width * height * 4);
          lv ??= new Uint8Array(gw * gh);
          gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, px);
          for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
            let v = 0, a = 0;
            for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const o = (((gh - 1 - gy) * SS + j) * width + gx * SS + i) * 4; v += px[o]; a += px[o + 3]; }
            if (a < 255 * SS * SS * 0.4) { lv[gy * gw + gx] = 0; continue; }
            const lum = v / (255 * SS * SS) + (B4[(gy % 4) * 4 + (gx % 4)] / 16 - 0.5) * 0.24;
            lv[gy * gw + gx] = Math.max(1, Math.min(4, Math.floor(lum * 4.999)));
          }
        }
        // Labels follow their part's centre on screen.
        const labels = [];
        for (const { it, at } of visible) {
          if (!it.label) continue;
          const p = apply(mul(vp, fit), at);
          if (p[3] <= 0) continue;
          labels.push({ x: ((p[0] / p[3]) * 0.5 + 0.5) * vw, y: (1 - ((p[1] / p[3]) * 0.5 + 0.5)) * vh, text: it.label });
        }
        out = { image: q ? cv : null, gw, lv, labels };
        return out;
      },
    };
  }
  function paintFrame(b, frame, x, y, w, h, reveal = 1) {
    b.save();
    if (frame.image) {
      b.globalAlpha *= reveal;
      b.imageSmoothingEnabled = true;
      b.drawImage(frame.image, x, y, w, h);
    } else for (let i = 0; i < frame.lv.length; i++) {
      const v = frame.lv[i];
      if (!v) continue;
      const gx = i % frame.gw, gy = (i / frame.gw) | 0;
      if ((B4[(gy % 4) * 4 + (gx % 4)] + 0.5) / 16 > reveal * 1.05) continue;
      b.fillStyle = LED[v];
      b.fillRect(x + gx * 3, y + gy * 3, 3, 3);
    }
    b.restore();
  }
  R.ink3d = { create, paintFrame, setQuality };
})();
