import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPayload,
  domainChoices,
  domainLabels,
  formFromPerson,
  hasAllDomains,
  scopeErrors,
  scopePayload,
  unitLabels,
} from './personScope.js';

const LABELS = { BU1: 'Printers', BU2: 'Computers' };

test('unit labels: All for Admin, SME and a User with All', () => {
  assert.deepEqual(unitLabels({ role: 'admin' }, LABELS), ['All Business Units']);
  assert.deepEqual(unitLabels({ role: 'user', allBusinessUnits: true }, LABELS), ['All Business Units']);
  assert.deepEqual(unitLabels({ role: 'user', businessUnitIds: ['BU2', 'BU9'] }, LABELS), ['Computers', 'BU9']);
});

test('domain labels: SMEs only; a record from before v0.15.0 counts as All', () => {
  assert.equal(hasAllDomains({ role: 'sme' }), true);
  assert.deepEqual(domainLabels({ role: 'sme' }), ['All domains']);
  assert.deepEqual(domainLabels({ role: 'sme', allDomains: false, domains: ['Chemicals'] }), ['Chemicals']);
  assert.deepEqual(domainLabels({ role: 'user', domains: ['x'] }), []);
});

test('form from a person', () => {
  assert.deepEqual(formFromPerson({ role: 'user', businessUnitIds: ['BU1'] }),
    { role: 'user', allUnits: false, unitIds: ['BU1'], allDomains: true, domains: [] });
  assert.deepEqual(formFromPerson({ role: 'sme', allDomains: false, domains: ['Batteries'] }),
    { role: 'sme', allUnits: false, unitIds: [], allDomains: false, domains: ['Batteries'] });
});

test('checks before sending', () => {
  assert.deepEqual(scopeErrors({ role: 'user', allUnits: false, unitIds: [], allDomains: true, domains: [] }),
    ['A User needs at least one Business Unit, or All Business Units.']);
  assert.deepEqual(scopeErrors({ role: 'user', allUnits: true, unitIds: [], allDomains: true, domains: [] }), []);
  assert.deepEqual(scopeErrors({ role: 'sme', allUnits: false, unitIds: [], allDomains: false, domains: [' '] }),
    ['An SME needs at least one domain, or All domains.']);
  assert.deepEqual(scopeErrors({ role: 'admin', allUnits: false, unitIds: [], allDomains: false, domains: [] }), []);
});

test('payload by role', () => {
  assert.deepEqual(scopePayload({ role: 'user', allUnits: false, unitIds: ['BU1'], allDomains: true, domains: ['x'] }),
    { role: 'user', business_unit_ids: ['BU1'], all_business_units: false, domains: [], all_domains: false });
  assert.deepEqual(scopePayload({ role: 'sme', allUnits: false, unitIds: ['BU1'], allDomains: false, domains: [' Chemicals '] }),
    { role: 'sme', business_unit_ids: [], all_business_units: true, domains: ['Chemicals'], all_domains: false });
  assert.deepEqual(scopePayload({ role: 'admin', allUnits: false, unitIds: [], allDomains: true, domains: [] }),
    { role: 'admin', business_unit_ids: [], all_business_units: true, domains: [], all_domains: false });
});

test('row after a save', () => {
  const row = applyPayload({ id: 'p', email: 'a@b.c', role: 'user', businessUnitIds: ['BU1'] },
    scopePayload({ role: 'sme', allUnits: false, unitIds: [], allDomains: true, domains: [] }), ['BU2', 'BU1']);
  assert.equal(row.role, 'sme');
  assert.deepEqual(row.businessUnitIds, ['BU1', 'BU2']);
  assert.equal(row.allDomains, true);
  assert.equal(row.email, 'a@b.c');
});

test('domain choices: the standard list, then domains in use, each once', () => {
  assert.deepEqual(domainChoices(['Batteries', 'Chemicals'], ['chemicals', ' Data  Centers', 'Ag', '', null, 'Ag']),
    ['Batteries', 'Chemicals', 'Ag', 'Data Centers']);
});
