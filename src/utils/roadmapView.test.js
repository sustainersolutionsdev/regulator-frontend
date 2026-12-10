/**
 * roadmapView.test.js - v0.14.0 (task 2): the Roadmap's sort by regulation.
 * Run with `npm run test:unit`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeView, nextSort, screenPart, sortFromParams, sortLabel, sortRoadmapRows, writeSort } from './roadmapView.js';

const name = (r) => r.name;
const rows = [{ name: 'TSCA PFAS' }, { name: 'battery rule' }, { name: 'Rule 10' }, { name: 'Rule 9' }, { name: 'Battery Rule' }];

test('A to Z and Z to A sort by the name shown, ignoring case, numbers in order', () => {
  assert.deepEqual(sortRoadmapRows(rows, 'az', name).map(name), ['battery rule', 'Battery Rule', 'Rule 9', 'Rule 10', 'TSCA PFAS']);
  assert.deepEqual(sortRoadmapRows(rows, 'za', name).map(name), ['TSCA PFAS', 'Rule 10', 'Rule 9', 'battery rule', 'Battery Rule']);
});

test('by due date leaves the due-date order alone', () => {
  assert.equal(sortRoadmapRows(rows, 'due', name), rows);
  assert.equal(sortRoadmapRows(rows, 'anything', name), rows);
});

test('the header cycles due -> A to Z -> Z to A -> due', () => {
  assert.equal(nextSort('due'), 'az');
  assert.equal(nextSort('az'), 'za');
  assert.equal(nextSort('za'), 'due');
  assert.equal(nextSort('odd'), 'due');
  assert.equal(sortLabel('az'), 'A to Z');
  assert.equal(sortLabel('due'), 'by due date');
});

test('the sort lives in the URL; by due date is left out', () => {
  assert.equal(sortFromParams(new URLSearchParams('sort=za&years=6')), 'za');
  assert.equal(sortFromParams(new URLSearchParams('sort=weird')), 'due');
  assert.equal(sortFromParams(new URLSearchParams('')), 'due');
  assert.equal(writeSort(new URLSearchParams('years=6'), 'az').toString(), 'years=6&sort=az');
  assert.equal(writeSort(new URLSearchParams('years=6&sort=az'), 'due').toString(), 'years=6');
});

test('the sort is saved with the timeline part of the Roadmap view', () => {
  const saved = mergeView('screen=calendar&month=2027-03', 'timeline', new URLSearchParams('years=6&sort=za'));
  assert.equal(screenPart(saved, 'timeline').get('sort'), 'za');
  assert.equal(screenPart(saved, 'calendar').get('sort'), null);
  assert.equal(screenPart(saved, 'calendar').get('month'), '2027-03');
});
