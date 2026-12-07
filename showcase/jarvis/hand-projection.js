// Landmarks shape an opaque mask; only its tinted silhouette is composited on screen.
// Rendering the union once avoids visible joints and darker overlapping finger segments.
const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const PALM = [0, 1, 2, 5, 9, 13, 17];

export function createHandProjection() {
  const canvas = document.createElement('canvas');
  canvas.className = 'gesture-hand-projection';
  canvas.hidden = true;
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', display: 'none', pointerEvents: 'none', zIndex: '990', cursor: 'inherit',
  });
  const ctx = canvas.getContext('2d');
  const mask = document.createElement('canvas'), shape = mask.getContext('2d');
  document.body.append(canvas);

  function draw(result, bounds, aspect) {
    const hands = (result.landmarks ?? []).filter((hand) => hand.length === 21 &&
      hand.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
    canvas.hidden = !ctx || !shape || !bounds || bounds.some((n) => !Number.isFinite(n)) || bounds[2] <= 0 || bounds[3] <= 0 || !hands.length;
    canvas.style.display = canvas.hidden ? 'none' : 'block';
    if (canvas.hidden) return;
    const [left, top, width, height] = bounds;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pixelsWide = Math.max(1, Math.round(width * dpr)), pixelsHigh = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
      mask.width = pixelsWide;
      mask.height = pixelsHigh;
    }
    Object.assign(canvas.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    aspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
    const h = Math.min(height, width / aspect), w = h * aspect;

    for (const [i, hand] of hands.entries()) {
      const points = hand.map(({ x, y }) => [(width - w) / 2 + (1 - x) * w, (height - h) / 2 + y * h]);
      const color = i === 0 ? '#a4e7d4' : '#aacce8';
      const size = Math.max(Math.hypot(points[0][0] - points[9][0], points[0][1] - points[9][1]),
        Math.hypot(points[5][0] - points[17][0], points[5][1] - points[17][1]));
      if (size < 2) continue;
      shape.setTransform(dpr, 0, 0, dpr, 0, 0);
      shape.clearRect(0, 0, width, height);
      shape.globalCompositeOperation = 'source-over';
      shape.fillStyle = '#fff';
      const disc = (point, radius) => {
        shape.beginPath(); shape.arc(...point, radius, 0, Math.PI * 2); shape.fill();
      };
      shape.beginPath(); shape.moveTo(...points[PALM[0]]);
      for (const id of PALM.slice(1)) shape.lineTo(...points[id]);
      shape.closePath(); shape.fill();
      // Round the palm perimeter and build tapered, rounded fingers into that same mask.
      PALM.forEach((id) => disc(points[id], size * (id === 0 ? .2 : .1)));
      for (const [finger, ids] of FINGERS.entries()) {
        const radii = [1, .9, .75, .6].map((r) => size * (finger === 0 ? .115 : finger === 4 ? .083 : .097) * r);
        ids.forEach((id, j) => disc(points[id], radii[j]));
        for (let j = 0; j < ids.length - 1; j++) {
          const a = points[ids[j]], b = points[ids[j + 1]], dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
          if (length < .1) continue;
          const nx = -dy / length, ny = dx / length, ra = radii[j], rb = radii[j + 1];
          shape.beginPath();
          shape.moveTo(a[0] + nx * ra, a[1] + ny * ra);
          shape.lineTo(b[0] + nx * rb, b[1] + ny * rb);
          shape.lineTo(b[0] - nx * rb, b[1] - ny * rb);
          shape.lineTo(a[0] - nx * ra, a[1] - ny * ra);
          shape.closePath(); shape.fill();
        }
      }
      const tint = shape.createLinearGradient(0, 0, width, height);
      tint.addColorStop(0, color); tint.addColorStop(1, '#6daba9');
      shape.globalCompositeOperation = 'source-in';
      shape.fillStyle = tint; shape.fillRect(0, 0, width, height);
      ctx.save();
      ctx.globalAlpha = .24;
      ctx.shadowColor = color; ctx.shadowBlur = 12;
      ctx.drawImage(mask, 0, 0, width, height);
      ctx.restore();
    }
  }
  return { draw, close() { canvas.remove(); mask.width = mask.height = 1; } };
}
