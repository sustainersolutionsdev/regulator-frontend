/**
 * generic.test.js - v0.16.0 (T068, DL-15 (7); brief G1-G5). Run with
 * `npm run test:unit`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GENERIC, mayUpdateUnit, switchWarning, unitLabelMap, unitWithCode, unitsOf } from './generic.js';
import { NOT_SET, applyFilters, businessUnitOptions, EMPTY_FILTERS, statusOptions } from './regulationFilters.js';
import { buildInsights } from './insights.js';
import { visibleDocuments } from './dashboardTable.js';

const UNITS = [{ code: 'BU1', label: 'Printers' }, { code: 'BU2', label: 'Computers' }];
const reg = (id, units, statuses = {}, extra = {}) => ({
  id, title: id, dueDate: '2027-01-01', businessUnitIds: units, buStatuses: statuses, addToRoadmapDashboard: true, documents: [], ...extra,
});
const REGS = [
  reg('g', [], { GENERIC: { status: 'action_needed', note: 'No owner' } }),
  reg('p', ['BU1', 'BU2'], { BU1: { status: 'pending' } }),
];
const filter = (patch) => applyFilters(REGS, { ...EMPTY_FILTERS, ...patch }).map((r) => r.id);

test('a regulation with no unit has one: Generic', () => {
  assert.deepEqual(unitsOf(REGS[0]), [GENERIC]);
  assert.deepEqual(unitsOf({}), [GENERIC]);
  assert.deepEqual(unitsOf(REGS[1]), ['BU1', 'BU2']);
  assert.equal(unitWithCode(GENERIC, {}), 'Generic');
  assert.equal(unitWithCode('BU1', unitLabelMap(UNITS)), 'Printers (BU1)');
});

test('anyone in the company may update Generic; units are unchanged', () => {
  const user = { role: 'user', businessUnitIds: ['BU1'] };
  assert.ok(mayUpdateUnit(user, GENERIC) && mayUpdateUnit(user, 'BU1') && !mayUpdateUnit(user, 'BU2'));
  assert.ok(mayUpdateUnit({ role: 'sme' }, 'BU2') && mayUpdateUnit({ role: 'user', allBusinessUnits: true }, 'BU2'));
});

test('Generic is a choice in the Business Unit filter, last, and Status counts it', () => {
  assert.deepEqual(businessUnitOptions(REGS, UNITS).map((o) => o.label), ['Computers (BU2)', 'Printers (BU1)', 'Generic']);
  assert.deepEqual(filter({ bu: [GENERIC] }), ['g']);
  assert.deepEqual(filter({ bu: ['BU1'] }), ['p']);
  assert.deepEqual(filter({ status: ['action_needed'] }), ['g']);
  assert.deepEqual(filter({ status: [NOT_SET], bu: ['BU1'] }), []);
  assert.deepEqual(statusOptions(REGS).map((o) => [o.value, o.count]), [['action_needed', 1], ['pending', 1], [NOT_SET, 1]]);
});

test('Insights counts and names Generic as one unit; search narrows the page', () => {
  const m = buildInsights(REGS, UNITS, EMPTY_FILTERS);
  assert.equal(m.unitStatuses, 3);
  assert.equal(m.units, 3);
  assert.ok(m.byUnit.some((r) => r.label === 'Generic (all Business Units)' && r.count === 1));
  assert.equal(buildInsights(REGS, UNITS, { ...EMPTY_FILTERS, q: 'owner' }).total, 1);
});

test('the Edit panel warns only when changing between Generic and units', () => {
  assert.match(switchWarning([], ['BU1']), /Generic status will leave the Dashboard/);
  assert.match(switchWarning(['BU1'], []), /will become a Generic regulation/);
  assert.equal(switchWarning([], []), '');
  assert.equal(switchWarning(['BU1'], ['BU2']), '');
});

test('a former unit’s document counts as the whole regulation’s, so it never disappears', () => {
  const r = reg('d', [], {}, { documents: [{ key: '1', buCode: 'BU1' }, { key: '2' }, { key: '3', buCode: GENERIC }, { key: '4', hidden: true }] });
  assert.deepEqual(visibleDocuments(r, GENERIC).map((d) => d.key), ['1', '2', '3']);
  const tagged = { ...r, businessUnitIds: ['BU1', 'BU2'] };
  assert.deepEqual(visibleDocuments(tagged, 'BU2').map((d) => d.key), ['2', '3']); // BU1's own stays BU1's
});
