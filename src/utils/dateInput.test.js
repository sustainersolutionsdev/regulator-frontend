/**
 * dateInput.test.js - unit tests for the typed-date helpers (v0.14.0,
 * task 10). Run with `npm run test:unit` (Node's own test runner).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATE_FORMAT_MESSAGE, formatAsTyped, parseTyped } from './dateInput.js';

/** Types `keys` one character at a time, as the box would see them. */
function typeKeys(keys, start = '') {
  let text = start;
  for (const key of keys) {
    text = key === '\b' ? formatAsTyped(text.slice(0, -1), text) : formatAsTyped(text + key, text);
  }
  return text;
}

test('two digits of the month move on to the day', () => {
  assert.equal(typeKeys('1'), '1');
  assert.equal(typeKeys('12'), '12/');
  assert.equal(typeKeys('121'), '12/1');
});

test('two digits of the day move on to the year', () => {
  assert.equal(typeKeys('1218'), '12/18/');
  assert.equal(typeKeys('12182026'), '12/18/2026');
  assert.equal(parseTyped(typeKeys('12182026')).iso, '2026-12-18');
});

test('a single-digit month or day followed by "/" works', () => {
  assert.equal(typeKeys('1/'), '1/');
  assert.equal(typeKeys('1/5/'), '1/5/');
  assert.equal(typeKeys('1/5/2027'), '1/5/2027');
  assert.equal(parseTyped(typeKeys('1/5/2027')).iso, '2027-01-05');
  assert.equal(typeKeys('1/18'), '1/18/');
});

test('typing the slash yourself after an automatic one adds nothing', () => {
  assert.equal(typeKeys('12/'), '12/');
  assert.equal(typeKeys('12/18/2026'), '12/18/2026');
  assert.equal(typeKeys('12//'), '12/');
});

test('Backspace steps back across a slash', () => {
  assert.equal(typeKeys('\b', '12/'), '12');
  assert.equal(typeKeys('\b\b', '12/'), '1');
  assert.equal(typeKeys('\b\b', '12/18/'), '12/1');
  assert.equal(typeKeys('\b9', '12/18/'), '12/18/9'); // typing again moves on
  assert.equal(formatAsTyped('12/8/2026', '12/18/2026'), '12/8/2026'); // deleting mid-text
});

test('pasted dates still work', () => {
  assert.equal(formatAsTyped('12/18/2026', ''), '12/18/2026');
  assert.equal(formatAsTyped('12182026', ''), '12/18/2026');
  assert.equal(formatAsTyped('2026-12-18', ''), '2026-12-18');
  assert.equal(parseTyped(formatAsTyped('2026-12-18', '')).iso, '2026-12-18');
  assert.equal(formatAsTyped('12.18.2026', ''), '12.18.2026');
});

test('digits past the year and stray characters are dropped', () => {
  assert.equal(typeKeys('121820261'), '12/18/2026');
  assert.equal(formatAsTyped('/12', ''), '12/');
  assert.equal(formatAsTyped('', 'x'), '');
  assert.equal(formatAsTyped(null), '');
});

test('the error message is unchanged', () => {
  assert.equal(DATE_FORMAT_MESSAGE, 'Enter the date as MM/DD/YYYY');
  assert.deepEqual(parseTyped(typeKeys('13')), { error: DATE_FORMAT_MESSAGE });
  assert.deepEqual(parseTyped(typeKeys('1218')), { error: DATE_FORMAT_MESSAGE });
});
