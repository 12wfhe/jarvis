// MediaPipe's 21 hand joints, in the same order as the detector output.
const FINGERS = [[0, 1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const PALM = [0, 5, 9, 13, 17, 0];

export function createHandProjection() {
  const canvas = document.createElement('canvas');
  canvas.className = 'gesture-hand-projection';
  canvas.hidden = true;
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', display: 'none', pointerEvents: 'none', zIndex: '990', cursor: 'inherit',
  });
  const ctx = canvas.getContext('2d');
  document.body.append(canvas);

  function draw(result, bounds, aspect) {
    const hands = result.landmarks.filter((hand) => hand.length === 21 &&
      hand.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
    canvas.hidden = !ctx || !bounds || !hands.length;
    canvas.style.display = canvas.hidden ? 'none' : 'block';
    if (canvas.hidden) return;
    const [left, top, width, height] = bounds;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pixelsWide = Math.max(1, Math.round(width * dpr)), pixelsHigh = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
    }
    Object.assign(canvas.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineJoin = ctx.lineCap = 'round';
    const h = Math.min(height, width / aspect), w = h * aspect;

    for (const [i, hand] of hands.entries()) {
      const points = hand.map(({ x, y }) => [(width - w) / 2 + (1 - x) * w, (height - h) / 2 + y * h]);
      const color = i === 0 ? '#87ffe5' : '#9ad9ff';
      const trace = (jointIds) => {
        ctx.beginPath();
        ctx.moveTo(...points[jointIds[0]]);
        for (const id of jointIds.slice(1)) ctx.lineTo(...points[id]);
      };
      trace(PALM);
      ctx.fillStyle = `${color}26`;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.stroke();
      for (const finger of FINGERS) { trace(finger); ctx.stroke(); }
      ctx.shadowBlur = 0;
      ctx.fillStyle = color;
      for (const [x, y] of points) {
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return { draw, close: () => canvas.remove() };
}
