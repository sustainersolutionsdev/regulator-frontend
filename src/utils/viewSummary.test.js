/**
 * viewSummary.test.js - v0.16.0 (T086, DL-22; brief V1): what the view summary
 * covers, and how its title says so. Run with `npm run test:unit`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roadmapViewFilters, viewSummaryTitle } from './viewSummary.js';
import { EMPTY_FILTERS, NOT_SET, applyFilters } from './regulationFilters.js';
import { partitionByWindow } from './roadmapDates.js';
import { insightSummaryToText } from './summaryText.js';

const F = (patch) => ({ ...EMPTY_FILTERS, ...patch });
const LABELS = { BU1: 'Printers', BU2: 'Computers', GENERIC: 'Generic' };

test('the Roadmap window is the due-date range; with a due-date filter, what is inside both', () => {
  const range = (patch) => {
    const { dueFrom, dueTo } = roadmapViewFilters(F(patch), 2026, 6);
    return [dueFrom, dueTo];
  };
  assert.deepEqual(range({}), ['2026-01-01', '2031-12-31']);
  assert.deepEqual(range({ dueFrom: '2027-03-01', dueTo: '2028-01-01' }), ['2027-03-01', '2028-01-01']);
  assert.deepEqual(range({ dueFrom: '2020-01-01', dueTo: '2040-01-01' }), ['2026-01-01', '2031-12-31']);
  assert.deepEqual(range({ dueTo: '2027-06-30' }), ['2026-01-01', '2027-06-30']);
});

test('the filters sent match exactly what the timeline shows', () => {
  const regs = ['2025-12-31', '2026-01-01', '2028-05-05', '2031-12-31', '2032-01-01', ''].map((dueDate, i) => ({
    id: String(i), title: String(i), dueDate, businessUnitIds: ['BU1'],
  }));
  for (const patch of [{}, { dueFrom: '2028-01-01' }, { dueFrom: '2020-01-01', dueTo: '2028-12-31' }]) {
    const shown = partitionByWindow(applyFilters(regs, F(patch)), 2026, 6).visible.map((r) => r.id);
    const covered = applyFilters(regs, roadmapViewFilters(F(patch), 2026, 6)).map((r) => r.id);
    assert.deepEqual(covered, shown);
  }
});

test('titles say what is covered', () => {
  assert.equal(viewSummaryTitle('Roadmap', 13, roadmapViewFilters(F({ bu: ['BU1'] }), 2026, 6), LABELS), '13 regulations on the Roadmap, 2026–2031, Printers');
  assert.equal(viewSummaryTitle('Dashboard', 1, F({ status: ['action_needed', NOT_SET], bu: ['GENERIC'] }), LABELS), '1 regulation on the Dashboard, Generic, Action needed, Not set');
  assert.equal(viewSummaryTitle('Insights', 4, F({ dueFrom: '2026-01-01', dueTo: '2026-12-31', country: [NOT_SET] }), LABELS), '4 regulations in Insights, 2026, country not specified');
  assert.equal(
    viewSummaryTitle('Dashboard', 2, F({ dueFrom: '2026-03-05', domain: ['A', 'B', 'C', 'D'], q: ' lead ', docs: 'with' }), LABELS),
    '2 regulations on the Dashboard, due from Mar 5, 2026, A, B, C +1 more, with documents, search “lead”'
  );
  assert.equal(viewSummaryTitle('Dashboard', 9, F({}), LABELS), '9 regulations on the Dashboard');
});

test('Copy carries the title, and "everyone in the company" for Generic', () => {
  const text = insightSummaryToText(
    { short: 'S', aiGenerated: true, disclaimer: 'D', entries: [{ name: 'R', unit: 'Generic (all Business Units)', statusLabel: 'Not set', text: 'T', contacts: [], contactNote: 'everyone in the company' }] },
    '1 regulation on the Dashboard'
  );
  assert.ok(text.startsWith('AI summary: 1 regulation on the Dashboard'));
  assert.ok(text.includes('Contact: everyone in the company.') && text.endsWith('D'));
});
