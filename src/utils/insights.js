/**
 * insights.js - the numbers on the Insights page (T030; FR-4.3, FR-4.4;
 * DL-18). Pure functions, so they can be checked without a browser.
 *
 * Counting rules (decision 3A, Nov 9; DL-18 point 4):
 *  - "Total regulations" counts each regulation once.
 *  - The status counts count each regulation once PER BUSINESS UNIT, because
 *    one regulation can be red for one unit and green for another (DL-8:
 *    no combined colour). A regulation shared by 3 units adds 1 to the total
 *    and 3 to the status counts. "Not set" is counted too.
 *  - With a Business Unit filter, only the selected units count.
 *  - The time range filters by due date (DL-18 point 2).
 * Blank Domain / Country / Region is shown as "Not specified".
 * v0.13.0: Country and Region are lists; a regulation is counted once for
 * each of its values, so those charts can add up to more than the total.
 *
 * T077 adds two status views, counted the same way (once per Business Unit):
 *  - byQuarter: statuses by the due date's quarter ("No due date" last);
 *  - byUnitStatus: one row per Business Unit with its count per status.
 * The server counts the same numbers for the AI notes (core/chart_notes.py).
 *
 * v0.16.0 (T068, brief G5): a Generic regulation counts as one unit, named
 * "Generic (all Business Units)". The search box now narrows this page too,
 * as it always did the AI texts, so the summary covers what is shown (V1).
 */
import { STATUS_VALUES } from '../constants/status';
import { NOT_SET, applyFilters, unitStatusKey, unitsInScope } from './regulationFilters';
import { GENERIC, GENERIC_LONG_LABEL } from './generic';

export const STATUS_ORDER = ['compliant', 'pending', 'action_needed', NOT_SET]; // approved table order (examples doc)

function tally(items) {
  const counts = new Map();
  for (const key of items) counts.set(key, (counts.get(key) || 0) + 1);
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function field(reg, name) {
  const v = String(reg[name] ?? '').trim();
  return v || 'Not specified';
}

/** v0.13.0: one label per value of a list field, or "Not specified". */
function each(reg, name) {
  const values = [...new Set((Array.isArray(reg[name]) ? reg[name] : []).map((v) => String(v ?? '').trim()).filter(Boolean))];
  return values.length ? values : ['Not specified'];
}

/**
 * regulations: what the API returns; only those on the Roadmap and Dashboard
 * and not removed are counted. filters: as in utils/regulationFilters
 * (status is ignored here).
 */
export function buildInsights(regulations, businessUnits, filters) {
  const labelByCode = { ...Object.fromEntries((businessUnits || []).map((bu) => [bu.code, bu.label])), [GENERIC]: GENERIC_LONG_LABEL };
  const live = regulations.filter((r) => r.addToRoadmapDashboard === true && !r.hidden);
  const scoped = applyFilters(live, { ...filters, status: [] });

  const statusCounts = Object.fromEntries(STATUS_ORDER.map((k) => [k, 0]));
  const unitCodes = [];
  const quarters = new Map();
  const grid = new Map();
  const emptyCounts = () => Object.fromEntries(STATUS_ORDER.map((k) => [k, 0]));
  for (const reg of scoped) {
    const quarter = quarterOf(reg.dueDate);
    for (const bu of unitsInScope(reg, filters.bu)) {
      const key = unitStatusKey(reg, bu);
      const name = labelByCode[bu] || bu;
      statusCounts[key] += 1;
      unitCodes.push(bu);
      if (!quarters.has(quarter)) quarters.set(quarter, emptyCounts());
      quarters.get(quarter)[key] += 1;
      if (!grid.has(name)) grid.set(name, emptyCounts());
      grid.get(name)[key] += 1;
    }
  }
  const total = (counts) => Object.values(counts).reduce((a, b) => a + b, 0);
  const byQuarter = [...quarters.entries()]
    .sort(([a], [b]) => (a === NO_DUE_DATE) - (b === NO_DUE_DATE) || a.localeCompare(b))
    .map(([key, counts]) => ({ key, label: quarterLabel(key), counts, total: total(counts) }));
  const byUnitStatus = [...grid.entries()]
    .map(([label, counts]) => ({ label, counts, total: total(counts) }))
    .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
  const unitStatuses = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  const byDomain = tally(scoped.map((r) => field(r, 'domain')));
  // v0.13.0: a regulation counts once for each of its regions / countries,
  // so these can add up to more than the number of regulations.
  const byRegion = tally(scoped.flatMap((r) => each(r, 'regions')));
  const byCountry = tally(scoped.flatMap((r) => each(r, 'countries')));
  const byUnit = tally(unitCodes.map((code) => labelByCode[code] || code));

  return {
    regulations: scoped,
    total: scoped.length,
    unitStatuses,
    statusCounts,
    domains: byDomain.filter((d) => d.label !== 'Not specified').length,
    countries: byCountry.filter((d) => d.label !== 'Not specified').length,
    units: byUnit.length,
    byDomain,
    byRegion,
    byCountry,
    byUnit,
    byQuarter,
    byUnitStatus,
  };
}

export const NO_DUE_DATE = 'No due date';

/** '2026-10-21' -> '2026 Q4' (sorts by time; same key as the server); no date -> 'No due date'. */
export function quarterOf(due) {
  const m = /^(\d{4})-(\d{2})/.exec(String(due ?? '').trim());
  return m ? `${m[1]} Q${Math.floor((Number(m[2]) - 1) / 3) + 1}` : NO_DUE_DATE;
}

/** '2026 Q4' -> 'Q4 2026' for display. */
export function quarterLabel(key) {
  const m = /^(\d{4}) (Q\d)$/.exec(key);
  return m ? `${m[2]} ${m[1]}` : key;
}

/** At most `max` slices: the largest, then "Other" for the rest (pies stay readable). */
export function topWithOther(rows, max = 6) {
  if (rows.length <= max) return rows;
  const head = rows.slice(0, max - 1);
  const rest = rows.slice(max - 1).reduce((sum, r) => sum + r.count, 0);
  return [...head, { label: `Other (${rows.length - (max - 1)})`, count: rest, other: true }];
}

/** Default time range: the current calendar year, by due date. */
export function currentYearRange(now = new Date()) {
  const y = now.getFullYear();
  return { dueFrom: `${y}-01-01`, dueTo: `${y}-12-31` };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function monthYear(iso) {
  const [y, m] = iso.split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** "Jan 2026 – Dec 2026", "from Mar 2026", "to Dec 2027", or "all due dates". */
export function rangeLabel(filters) {
  const { dueFrom, dueTo } = filters;
  if (dueFrom && dueTo) return `${monthYear(dueFrom)} – ${monthYear(dueTo)}`;
  if (dueFrom) return `from ${monthYear(dueFrom)}`;
  if (dueTo) return `to ${monthYear(dueTo)}`;
  return 'all due dates';
}

export function percent(count, total) {
  return total ? Math.round((count / total) * 100) : 0;
}

export { STATUS_VALUES, NOT_SET };
