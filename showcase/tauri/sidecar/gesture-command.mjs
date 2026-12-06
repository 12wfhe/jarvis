export const DEFAULT_GESTURE_PHRASE = 'Gesture control';
const START = new Set(['gesture control', 'start gesture control', 'enable gesture control', 'turn on gesture control']);
const STOP = new Set(['stop gesture control', 'end gesture control', 'disable gesture control', 'turn off gesture control']);

const commandWords = (text) => String(text ?? '').normalize('NFKC').toLowerCase()
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().replace(/^(?:hey )?jarvis(?:\s+|$)/, '');

export function validGesturePhrase(value) {
  if (typeof value !== 'string') return null;
  const phrase = value.trim().replace(/\s+/gu, ' '), words = commandWords(phrase);
  return phrase.length <= 64 && /[\p{L}\p{N}]/u.test(words) && !STOP.has(words) ? phrase : null;
}

export function gestureControlAction(text, phrase = DEFAULT_GESTURE_PHRASE) {
  const words = commandWords(text);
  if (STOP.has(words)) return 'stop';
  const trigger = commandWords(validGesturePhrase(phrase) ?? DEFAULT_GESTURE_PHRASE);
  if (words === trigger || (trigger === 'gesture control' && START.has(words))) return 'start';
  return null;
}
