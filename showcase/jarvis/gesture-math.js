const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
const distance = (a, b, aspect) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
const palmJoints = [0, 5, 9, 13, 17];
const fingers = [[8, 6], [12, 10], [16, 14], [20, 18]];

function readHand(points, aspect) {
  if (!Array.isArray(points) || points.length !== 21 ||
      !points.every((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y))) return null;
  const wrist = points[0];
  const size = Math.max(distance(wrist, points[9], aspect), distance(points[5], points[17], aspect));
  if (size < 0.025) return null;
  const extended = fingers.filter(([tip, joint]) =>
    distance(wrist, points[tip], aspect) > distance(wrist, points[joint], aspect) + size * 0.16);
  return {
    x: 1 - palmJoints.reduce((sum, i) => sum + points[i].x, 0) / palmJoints.length,
    y: palmJoints.reduce((sum, i) => sum + points[i].y, 0) / palmJoints.length,
    gap: distance(points[4], points[8], aspect) / size,
    open: extended.length === fingers.length,
  };
}

export function handMotion(landmarks, previous, aspect = 1, elapsed = 50) {
  // Match by position because the detector can change the order of its hands between frames.
  const hands = landmarks.map((points) => readHand(points, aspect)).filter(Boolean);
  if (hands.length === 2 && distance(hands[0], hands[1], aspect) < 0.06) {
    // Close duplicate detections cannot start a two-hand gesture.
    hands.length = 1;
  }
  const remaining = [...(previous?.hands ?? [])];
  for (const hand of hands) {
    remaining.sort((a, b) => distance(a, hand, aspect) - distance(b, hand, aspect));
    const old = remaining[0];
    if (old && distance(hand, old, aspect) < 0.19) hand.old = remaining.shift();
    hand.pinchFrames = hand.gap < 0.29 ? (hand.old?.pinchFrames ?? 0) + 1 : 0;
    hand.pinching = hand.old?.pinching ? hand.gap < 0.43 : hand.pinchFrames >= 2;
    if (hand.old) {
      const speed = distance(hand, hand.old, aspect) * 1000 / Math.max(elapsed, 1);
      const weight = 1 - Math.exp(-elapsed / (85 / (1 + 4 * speed)));
      hand.x = hand.old.x + (hand.x - hand.old.x) * weight;
      hand.y = hand.old.y + (hand.y - hand.old.y) * weight;
    }
  }
  const pinches = hands.filter((hand) => hand.pinching);
  const mode = pinches.length === 2 ? 'zoom' : pinches.length === 1 ? 'pan'
    : hands.some((hand) => hand.open) ? 'rotate' : 'idle';
  const hand = mode === 'pan' ? pinches[0] : hands.find((h) => h.open && h.old?.moving) ?? hands.find((h) => h.open);
  if (hand && (mode === 'pan' || mode === 'rotate')) hand.moving = true;
  const span = mode === 'zoom' ? distance(pinches[0], pinches[1], aspect) : 0;
  const angle = mode === 'zoom'
    ? Math.atan2(pinches[1].y - pinches[0].y, (pinches[1].x - pinches[0].x) * aspect) : 0;
  const next = { mode, span, angle, hands: hands.map(({ x, y, moving, pinching, pinchFrames }) =>
    ({ x, y, moving, pinching, pinchFrames })) };
  const anchorHands = mode === 'zoom' ? pinches : hand ? [hand] : [];
  const anchor = anchorHands.length ? { x: anchorHands.reduce((sum, h) => sum + h.x, 0) / anchorHands.length,
    y: anchorHands.reduce((sum, h) => sum + h.y, 0) / anchorHands.length } : { x: .5, y: .5 };
  const result = { next, mode, dx: 0, dy: 0, zoom: 1, twist: 0, anchor, aspect };
  if (mode !== previous?.mode) return result;
  if (mode === 'zoom' && pinches.every((h) => h.old?.pinching) && span > 0.08 && previous.span > 0.08) {
    if (Math.abs(span - previous.span) > 0.003) result.zoom = clamp(span / previous.span, 0.9, 1.11);
    const turn = 2 * (angle - previous.angle);
    const twist = Math.atan2(Math.sin(turn), Math.cos(turn)) / 2;
    if (Math.abs(twist) > 0.015) result.twist = clamp(twist, -0.15, 0.15);
  } else if ((mode === 'pan' || mode === 'rotate') && hand?.old?.moving) {
    const dx = hand.x - hand.old.x, dy = hand.y - hand.old.y;
    if (Math.hypot(dx, dy) > 0.0025) {
      result.dx = clamp(dx, -0.08, 0.08);
      result.dy = clamp(dy, -0.08, 0.08);
    }
  }
  return result;
}
