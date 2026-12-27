/**
 * dashboardView.test.js - v0.16.0 (T086, DL-23; brief D1-D4): one Dashboard
 * view, the chosen units' details, and the downloads. Run with
 * `npm run test:unit`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SORT_KEYS, chosenUnits, sortFromSearchParams, sortRegulations, upgradeDashboardParams } from './dashboardTable.js';
import { buildExportModel } from './dashboardExport.js';
import { EMPTY_FILTERS } from './regulationFilters.js';

const UNITS = [{ code: 'BU1', label: 'Printers' }, { code: 'BU2', label: 'Computers' }];
const A = {
  id: 'a', title: 'A', dueDate: '2027-01-01', businessUnitIds: ['BU1', 'BU2'],
  buStatuses: {
    BU1: { status: 'action_needed', note: 'Gap', updatedBy: 'u1', updatedAt: '2026-12-20T10:00:00Z' },
    BU2: { status: 'compliant' },
  },
  documents: [{ key: '1', fileName: 'audit.pdf', buCode: 'BU1' }, { key: '2', fileName: 'law.pdf' }],
};
const G = { id: 'g', title: 'G', dueDate: '2027-02-01', businessUnitIds: [], buStatuses: { GENERIC: { status: 'pending' } } };

test('old By Business Unit links open the single view with their filters kept', () => {
  const up = (q) => upgradeDashboardParams(new URLSearchParams(q)).toString();
  assert.equal(up('view=bu&bu=BU1&status=pending'), 'bu=BU1&status=pending');
  assert.equal(up('view=bu&bu=BU1&sort=unit&dir=desc'), 'bu=BU1');
  assert.equal(up('sort=explanation&dir=desc&q=x'), 'q=x');
  const current = new URLSearchParams('bu=BU1&sort=status&dir=desc');
  assert.equal(upgradeDashboardParams(current), current); // nothing to change: no URL write
  assert.ok(!SORT_KEYS.includes('unit') && !SORT_KEYS.includes('explanation'));
  assert.equal(sortFromSearchParams(new URLSearchParams('sort=unit')).key, 'due');
});

test('chosen units: status, note, who, when and own documents, one per unit in the filter', () => {
  assert.deepEqual(chosenUnits(A, []), []);
  const [p, ...rest] = chosenUnits(A, ['BU1']);
  assert.equal(rest.length, 0);
  assert.deepEqual([p.code, p.status, p.note, p.updatedBy, p.documents.map((d) => d.fileName)], ['BU1', 'action_needed', 'Gap', 'u1', ['audit.pdf']]);
  assert.equal(chosenUnits(A, ['BU2', 'BU1']).length, 2);
  assert.deepEqual(chosenUnits(G, ['GENERIC']).map((u) => u.status), ['pending']);
});

test('with a unit filter, Status sorts by the chosen unit', () => {
  const sort = { key: 'status', dir: 'asc' };
  const B = { id: 'b', title: 'B', businessUnitIds: ['BU2'], buStatuses: { BU2: { status: 'pending' } } };
  assert.deepEqual(sortRegulations([B, A], sort).map((r) => r.id), ['a', 'b']);
  assert.deepEqual(sortRegulations([A, B], sort, ['BU2']).map((r) => r.id), ['b', 'a']);
});

test('downloads: one row per regulation, chosen units’ details only with a unit filter, Generic named', () => {
  const model = (bu) => buildExportModel({
    rows: [A, G], people: { u1: { name: 'Priya Shah' } }, businessUnits: UNITS, filters: { ...EMPTY_FILTERS, bu }, sortLabel: 'x',
  });
  const plain = model([]);
  assert.equal(plain.rows.length, 2);
  assert.deepEqual(plain.unitColumns.map((c) => c.name), ['Printers (BU1)', 'Computers (BU2)', 'Generic']);
  assert.deepEqual([plain.chosenColumns, plain.rows[1].units], [[], ['Generic']]);
  assert.deepEqual(plain.counts, { action_needed: 1, pending: 1, compliant: 1, none: 0 });
  const filtered = model(['BU1', 'GENERIC']);
  assert.deepEqual(filtered.chosenColumns.map((c) => c.code), ['BU1', 'GENERIC']);
  const [d] = filtered.rows[0].chosen;
  assert.deepEqual([d.unit, d.cell.label, d.cell.note, d.changedBy, d.documents], ['Printers (BU1)', 'Action needed', 'Gap', 'Priya Shah', ['audit.pdf']]);
});
