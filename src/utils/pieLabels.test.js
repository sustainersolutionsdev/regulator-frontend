/**
 * pieLabels.test.js - v0.14.0 (task 9c). Run with `npm run test:unit`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LABEL_RADIUS, pieLabelSpots } from './pieLabels.js';

const near = (a, b) => Math.abs(a - b) < 1e-9;

test('slices of 8% and up get a label on their middle; smaller ones do not', () => {
  const spots = pieLabelSpots([{ count: 50 }, { count: 35 }, { count: 8 }, { count: 7 }], 0, 0, 100);
  assert.equal(spots.length, 4);
  // The first slice (top, clockwise) is labelled; 8 of 100 is, 7 of 100 is not.
  assert.ok(spots[0] && spots[1] && spots[2]);
  assert.equal(spots[3], null);
});

test('a half-pie slice is labelled straight to the right of centre', () => {
  const [first, second] = pieLabelSpots([{ count: 1 }, { count: 1 }], 70, 70, 100);
  assert.ok(near(first.x, 70 + 100 * LABEL_RADIUS) && near(first.y, 70));
  assert.ok(near(second.x, 70 - 100 * LABEL_RADIUS) && near(second.y, 70));
});

test('one slice is labelled in the centre; an empty pie has no labels', () => {
  assert.deepEqual(pieLabelSpots([{ count: 3 }], 70, 70, 68), [{ x: 70, y: 70 }]);
  assert.deepEqual(pieLabelSpots([{ count: 0 }, { count: 0 }], 70, 70, 68), [null, null]);
});

test('exactly 8% is labelled', () => {
  const spots = pieLabelSpots([{ count: 92 }, { count: 8 }], 0, 0, 10);
  assert.ok(spots[1]);
});
