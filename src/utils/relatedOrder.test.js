/**
 * relatedOrder.test.js - v0.14.0 (task 4b). Run with `npm run test:unit`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeRelatedBelow, regulationsById, relatedLine } from './relatedOrder.js';
import { partitionByWindow } from './roadmapDates.js';

const reg = (id, dueDate, relatedTo, extra = {}) => ({ id, title: `Reg ${id}`, dueDate, relatedTo, ...extra });
const ids = (rows) => rows.map((r) => r.rowKey || r.id);

test('a related regulation sits directly below the earlier one', () => {
  const rows = [reg('A', '2027-01-01'), reg('X', '2027-02-01'), reg('Y', '2027-03-01'), reg('B', '2027-04-01', ['A'])];
  assert.deepEqual(ids(placeRelatedBelow(rows)), ['A', 'B', 'X', 'Y']);
});

test('it moves below the earlier one even when its own date is earlier', () => {
  const rows = [reg('B', '2026-06-01', ['A']), reg('X', '2026-09-01'), reg('A', '2027-01-01')];
  assert.deepEqual(ids(placeRelatedBelow(rows)), ['X', 'A', 'B']);
});

test('chains and several new versions stay together, in their own order', () => {
  const rows = [reg('A', '1'), reg('X', '2'), reg('C', '3', ['B']), reg('B', '4', ['A']), reg('B2', '5', ['A'])];
  assert.deepEqual(ids(placeRelatedBelow(rows)), ['A', 'B', 'C', 'B2', 'X']);
});

test('the first related id in the list is used; missing ones are skipped', () => {
  const rows = [reg('A', '1'), reg('X', '2'), reg('B', '3', ['gone', 'X', 'A'])];
  assert.deepEqual(ids(placeRelatedBelow(rows)), ['A', 'X', 'B']);
});

test('if the earlier one is not in the list (filtered out), nothing moves', () => {
  const rows = [reg('X', '1'), reg('B', '2', ['A']), reg('Y', '3')];
  assert.deepEqual(ids(placeRelatedBelow(rows)), ['X', 'B', 'Y']);
  assert.equal(placeRelatedBelow(rows).length, 3);
});

test('no links: the same list comes back; a loop of links loses nothing', () => {
  const plain = [reg('A', '1'), reg('B', '2')];
  assert.equal(placeRelatedBelow(plain), plain);
  const loop = [reg('A', '1', ['B']), reg('X', '2'), reg('B', '3', ['A']), reg('S', '4', ['S'])];
  const out = ids(placeRelatedBelow(loop));
  assert.equal(out.length, 4);
  assert.deepEqual([...out].sort(), ['A', 'B', 'S', 'X']);
  assert.deepEqual(placeRelatedBelow([]), []);
});

test('By Business Unit rows go below the same unit of the earlier regulation', () => {
  const row = (id, bu, relatedTo) => ({ ...reg(id, '1', relatedTo), rowBu: bu, rowKey: `${id}:${bu}` });
  const rows = [row('A', 'BU1'), row('A', 'BU2'), row('X', 'BU1'), row('B', 'BU1', ['A']), row('B', 'BU3', ['A'])];
  assert.deepEqual(ids(placeRelatedBelow(rows)), ['A:BU1', 'B:BU1', 'A:BU2', 'X:BU1', 'B:BU3']);
});

test('the Roadmap due-date order places related regulations below', () => {
  const regs = [reg('B', '2027-09-01', ['A']), reg('X', '2027-05-01'), reg('A', '2027-01-01')];
  const { visible } = partitionByWindow(regs, 2027, 3);
  assert.deepEqual(ids(visible), ['A', 'B', 'X']);
});

test('relatedLine names the earlier regulations still in Regulator', () => {
  const all = [reg('A', '1', [], { abbreviatedTitle: 'Rule A' }), reg('C', '2'), reg('B', '3', ['A', 'gone', 'C'])];
  const byId = regulationsById(all);
  assert.equal(relatedLine(all[2], byId), 'Related to Rule A, Reg C');
  assert.equal(relatedLine(all[0], byId), '');
  assert.equal(relatedLine(reg('Z', '1', ['gone']), byId), '');
});

test('the Dashboard places related regulations below only in its default order', async () => {
  const { DEFAULT_SORT, sortRegulations } = await import('./dashboardTable.js');
  const regs = [reg('B', '2027-09-01', ['A']), reg('X', '2027-05-01'), reg('A', '2027-01-01')];
  assert.deepEqual(ids(sortRegulations(regs, DEFAULT_SORT)), ['A', 'B', 'X']);
  assert.deepEqual(ids(sortRegulations(regs, { key: 'due', dir: 'desc' })), ['B', 'X', 'A']);
  assert.deepEqual(ids(sortRegulations(regs, { key: 'name', dir: 'asc' })), ['A', 'B', 'X']);
  assert.deepEqual(ids(sortRegulations([...regs].reverse(), { key: 'added', dir: 'asc' })).length, 3);
});
