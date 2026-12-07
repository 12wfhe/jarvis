import assert from 'node:assert/strict';
import { gestureControlAction, validGesturePhrase } from '../gesture-command.mjs';
import { handMotion } from '../../../jarvis/gesture-math.js';

assert.equal(gestureControlAction('Gesture control!'), 'start');
assert.equal(gestureControlAction('Hey Jarvis, start gesture control.'), 'start');
assert.equal(gestureControlAction('Turn off gesture control'), 'stop');
assert.equal(gestureControlAction('stop gesture control'), 'stop');
assert.equal(gestureControlAction('Can you explain gesture control?'), null);
assert.equal(gestureControlAction('Hey Jarvis, HAND TRACKING!', 'Hand tracking'), 'start');
assert.equal(gestureControlAction('Can you explain hand tracking?', 'Hand tracking'), null);
assert.equal(gestureControlAction('Gesture control', 'Hand tracking'), null);
assert.equal(gestureControlAction('Stop gesture control', 'Hand tracking'), 'stop');
assert.equal(gestureControlAction('Gesture control', null), 'start');
assert.equal(validGesturePhrase('  Activer   les gestes  '), 'Activer les gestes');
assert.equal(validGesturePhrase('---'), null);
assert.equal(validGesturePhrase('Turn off gesture control'), null);
assert.equal(validGesturePhrase('x'.repeat(65)), null);

function hand(x, pose, y = 0.6) {
  const points = Array.from({ length: 21 }, () => ({ x, y }));
  for (const [i, joint] of [5, 9, 13, 17].entries()) {
    const fingerX = x + (i - 1.5) * 0.02;
    points[joint] = { x: fingerX, y: y - 0.1 };
    points[joint + 1] = { x: fingerX, y: y - 0.15 };
    points[joint + 3] = { x: fingerX, y: y - (pose === 'fist' ? 0.12 : 0.22) };
  }
  points[4] = { x: pose === 'pinch' ? points[8].x - 0.01 : x - 0.12, y: points[8].y };
  return points;
}

const open = handMotion([hand(0.4, 'open')], null);
assert.equal(open.mode, 'rotate');
assert.equal(open.dx, 0, 'the first frame establishes a baseline');
const rotate = handMotion([hand(0.36, 'open')], open.next);
assert.ok(rotate.dx > 0, 'horizontal motion matches the mirrored preview');
const firstPinch = handMotion([hand(0.36, 'pinch')], rotate.next);
assert.notEqual(firstPinch.mode, 'pan', 'a single pinch observation does not grab');
const pinch = handMotion([hand(0.36, 'pinch')], firstPinch.next);
assert.equal(pinch.mode, 'pan');
assert.equal(pinch.dx, 0, 'switching poses does not move the model');
const pan = handMotion([hand(0.37, 'pinch', 0.56)], pinch.next);
assert.ok(pan.dx < 0 && pan.dy < 0);
const secondHand = [hand(0.37, 'pinch'), hand(0.67, 'pinch')];
const pair = handMotion(secondHand, handMotion(secondHand, pan.next).next);
assert.equal(pair.mode, 'zoom');
assert.equal(pair.zoom, 1, 'a newly seen hand does not jump the zoom level');
const spread = handMotion([hand(0.69, 'pinch'), hand(0.35, 'pinch')], pair.next);
assert.ok(spread.zoom > 1, 'moving both hands apart zooms in even if detection order changes');
assert.ok(Number.isFinite(spread.anchor.x) && Number.isFinite(spread.anchor.y), 'zoom carries a stable focal point between the hands');
assert.ok(Math.abs(spread.anchor.x - .5) < .04, 'the two-hand focal point uses mirrored camera coordinates');
assert.equal(spread.aspect, 1);
const together = handMotion([hand(0.37, 'pinch'), hand(0.66, 'pinch')], spread.next);
assert.ok(together.zoom < 1, 'moving both hands together zooms out');
const turned = handMotion([hand(0.66, 'pinch', 0.66), hand(0.37, 'pinch', 0.55)], together.next);
assert.ok(Math.abs(turned.twist) > 0.02, 'two pinches can twist with either detection order');
assert.notEqual(handMotion([hand(0.37, 'pinch'), hand(0.38, 'pinch')], turned.next).mode, 'zoom', 'duplicates cannot activate zoom');
assert.equal(handMotion([hand(0.36, 'pinch')], together.next).dx, 0, 'losing one hand reanchors the pinch');
const lost = handMotion([], rotate.next);
assert.equal(lost.mode, 'idle');
assert.equal(handMotion([hand(0.6, 'open')], lost.next).dx, 0, 'reacquisition reanchors motion');
assert.equal(handMotion([hand(0.4, 'fist')], open.next).mode, 'idle');
console.log('gesture command and motion tests: passed');
