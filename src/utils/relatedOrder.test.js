/**
 * relatedOrder.test.js - v0.14.0 (task 4b). Run with `npm run test:unit`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeRelatedBelow, regulationsById, relatedLine } from './relatedOrder.js';
import { partitionByWindow } from './roadmapDates.js';

const reg = (id, dueDate, relatedTo, extra = {}) => ({ id, title: `Reg ${id}`, dueDate, relatedTo, ...extra });
const ids = (rows) => rows.map((r) => r.id);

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

test('v0.16.0: with a Business Unit filter, a version stays below its original and each row carries its chosen units', async () => {
  const { DEFAULT_SORT, chosenUnits, sortRegulations } = await import('./dashboardTable.js');
  const regs = [
    reg('B', '2027-09-01', ['A'], { businessUnitIds: ['BU1', 'BU3'] }),
    reg('X', '2027-05-01', [], { businessUnitIds: ['BU1'] }),
    reg('A', '2027-01-01', [], { businessUnitIds: ['BU1', 'BU2'] }),
  ];
  const rows = sortRegulations(regs, DEFAULT_SORT, ['BU1', 'BU2']);
  assert.deepEqual(rows.map((r) => [r.id, chosenUnits(r, ['BU1', 'BU2']).map((u) => u.code)]), [
    ['A', ['BU1', 'BU2']], ['B', ['BU1']], ['X', ['BU1']],
  ]);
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

// --- v0.15.0 (v0.14.0 test note 6) ---

test('relatedDepths indents each version under its original, chains deeper', async () => {
  const { relatedDepths } = await import('./relatedOrder.js');
  const placed = placeRelatedBelow([reg('A', '1'), reg('X', '2'), reg('C', '3', ['B']), reg('B', '4', ['A'])]);
  const depth = relatedDepths(placed);
  assert.deepEqual(placed.map((r) => [r.id, depth.get(r.id)]), [['A', 0], ['B', 1], ['C', 2], ['X', 0]]);
  const filtered = relatedDepths([reg('X', '1'), reg('B', '2', ['A'])]); // original filtered out
  assert.equal(filtered.get('B'), 0);
});

test('relatedChoices labels every other regulation by name and due month, uniquely', async () => {
  const { relatedChoices } = await import('./relatedOrder.js');
  const regs = [
    reg('v1', '2026-09-01', [], { title: 'Vietnam chemical inventory regulation' }),
    reg('v2', '2027-01-15', [], { title: 'Vietnam chemical inventory regulation 2026 revision' }),
    reg('d1', '2027-03-01', [], { title: '40 CFR 261.11' }),
    reg('d2', '2027-03-20', [], { title: '40 CFR 261.11' }),
    reg('gone', '2027-01-01', [], { title: 'Removed', hidden: true }),
  ];
  const c = relatedChoices(regs[1], regs);
  assert.deepEqual(c.labels, [
    '40 CFR 261.11 · due Mar 2027',
    '40 CFR 261.11 · due Mar 2027 (2)',
    'Vietnam chemical inventory regulation · due Sep 2026',
  ]);
  assert.equal(c.idOf('vietnam chemical inventory regulation · due sep 2026'), 'v1');
  assert.equal(c.labelOf('d2'), '40 CFR 261.11 · due Mar 2027 (2)');
  assert.equal(c.idOf('nothing'), null);
  assert.equal(c.labelOf('v2'), null); // not itself
});
