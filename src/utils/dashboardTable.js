/**
 * dashboardTable.js - pure helpers for the Compliance Dashboard table
 * (T017, FR-2.1).
 *
 * Kept out of the page so the sorting rules can be checked on their own.
 * T018 added the Status sort (urgency order; "Not set" always last).
 * T020 (DL-8): status is per Business Unit.
 * v0.16.0 (T086, DL-23): one view, one row per regulation. With a Business
 * Unit filter, each row also shows the chosen units' details (chosenUnits).
 * The By Business Unit view and its sorts are gone; upgradeDashboardParams
 * opens its old links and saved views in the single view.
 * Status sort: a regulation sorts on its most urgent unit (never shown as a
 * colour - only used for ordering); with a Business Unit filter, on its most
 * urgent chosen unit.
 * Sort lives in the URL (?sort=due&dir=asc), next to the filter params the
 * Dashboard filters (T019) will add through utils/regulationFilters, which
 * leaves non-filter params such as these untouched.
 */
import { countriesOf, regionsOf, statesOf } from './locations';
import { parseDueDate } from './roadmapDates';
import { placeRelatedBelow } from './relatedOrder';
import { STATUS_SEVERITY, isKnownStatus } from '../constants/status';
import { unitsInScope } from './regulationFilters';
import { unitsOf } from './generic';

// The sorts that existed only in the By Business Unit view.
const OLD_SORTS = ['unit', 'explanation'];

/**
 * v0.16.0 (brief D3): a link or saved view from before the single view
 * (?view=bu, sorted by Business unit or Explanation) opens the single view
 * with its filters kept. Returns the same `params` when there is nothing to
 * change, else a cleaned copy.
 */
export function upgradeDashboardParams(params) {
  const oldSort = OLD_SORTS.includes(params.get('sort'));
  if (!params.has('view') && !oldSort) return params;
  const next = new URLSearchParams(params);
  next.delete('view');
  if (oldSort) {
    next.delete('sort');
    next.delete('dir');
  }
  return next;
}

/**
 * v0.16.0 (brief D2): the chosen units' details shown inside a row, in the
 * regulation's unit order: [{ code, status, note, updatedBy, updatedAt,
 * documents }]. [] when no Business Unit filter is set.
 */
export function chosenUnits(reg, buFilter) {
  if (!buFilter?.length) return [];
  return unitsInScope(reg, buFilter).map((code) => {
    const entry = unitEntry(reg, code);
    return {
      code,
      status: isKnownStatus(entry.status) ? entry.status : null,
      note: text(entry.note),
      updatedBy: entry.updatedBy || null,
      updatedAt: entry.updatedAt || null,
      documents: unitDocuments(reg, code),
    };
  });
}

/** The status entry for one unit ({} when none has been set). */
export function unitEntry(reg, bu) {
  return ((reg.buStatuses || {})[bu]) || {};
}

/**
 * v0.16.0 (T068): a document for the whole regulation: one with no unit, or
 * one whose unit is no longer on the regulation (for example after it became
 * Generic), so it never disappears from the pop-ups.
 */
export function isWholeRegulationDocument(reg, doc) {
  return !doc.buCode || !unitsOf(reg).includes(doc.buCode);
}

/** Supporting documents that apply to one unit: its own, plus regulation-wide ones. */
export function visibleDocuments(reg, bu = null) {
  return (reg.documents || []).filter((d) => !d.hidden && (!bu || d.buCode === bu || isWholeRegulationDocument(reg, d)));
}

// Oct 26 feedback (T062): every column sorts.
export const SORT_KEYS = ['name', 'due', 'status', 'domain', 'country', 'region', 'state', 'notes', 'docs', 'added', 'updated'];
export const DEFAULT_SORT = Object.freeze({ key: 'due', dir: 'asc' });

export function displayName(reg) {
  return (reg.abbreviatedTitle || '').trim() || reg.title || '';
}

export function sortFromSearchParams(params) {
  const key = params.get('sort');
  const dir = params.get('dir');
  return {
    key: SORT_KEYS.includes(key) ? key : DEFAULT_SORT.key,
    dir: dir === 'desc' ? 'desc' : 'asc',
  };
}

/** Writes sort into a copy of `params`; the default sort leaves the URL clean. */
export function writeSortToSearchParams(sort, params) {
  const next = new URLSearchParams(params);
  if (sort.key === DEFAULT_SORT.key && sort.dir === DEFAULT_SORT.dir) {
    next.delete('sort');
    next.delete('dir');
  } else {
    next.set('sort', sort.key);
    next.set('dir', sort.dir);
  }
  return next;
}

/** Next sort after a header click: same column flips, a new column starts ascending. */
export function nextSort(current, key) {
  if (current.key === key) return { key, dir: current.dir === 'asc' ? 'desc' : 'asc' };
  return { key, dir: key === 'updated' ? 'desc' : 'asc' };
}

/**
 * createdAt / lastUpdated arrive as ISO date-time strings (Firestore
 * timestamps encoded by FastAPI). Returns null for anything unusable.
 */
export function parseTimestamp(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatTimestamp(value) {
  const date = parseTimestamp(value);
  return date ? date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '';
}

/** T065: date and time for the activity history, e.g. "Oct 27, 2026, 4:12 PM". */
export function formatDateTime(value) {
  const date = parseTimestamp(value);
  return date
    ? date.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : '';
}

/**
 * T064/T065: uid -> { name, email } from GET /users, for "who changed it".
 * Someone no longer in the directory shows as "Former user".
 */
export function peopleById(users) {
  return Object.fromEntries(
    (users || []).map((u) => [u.id, { name: (u.displayName || '').trim() || u.email || 'Unknown', email: u.email || '' }])
  );
}

export function personFor(people, uid) {
  return (uid && people[uid]) || { name: uid ? 'Former user' : 'Unknown', email: '' };
}

/** Initials for the small avatar circles: "Priya Shah" -> "PS". */
export function initialsOf(name) {
  return (
    String(name || '')
      .replace(/@.*/, '')
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?'
  );
}

/** T065: a unit's own documents (not the regulation-wide ones), newest first. */
export function unitDocuments(reg, bu) {
  return (reg.documents || [])
    .filter((d) => !d.hidden && d.buCode === bu)
    .sort((a, b) => (parseTimestamp(b.uploadedAt)?.getTime() || 0) - (parseTimestamp(a.uploadedAt)?.getTime() || 0));
}

function text(value) {
  return String(value ?? '').trim();
}

function compareText(a, b) {
  return a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
}

// Each returns a comparable value, or '' when the record has none. The second
// argument is the Business Unit filter.
const SORT_VALUE = {
  name: (reg) => displayName(reg),
  // Ascending = most urgent first (Action needed, Pending, Compliant).
  status: (reg, buFilter) => {
    const ranks = unitsInScope(reg, buFilter)
      .map((bu) => unitEntry(reg, bu).status)
      .filter(isKnownStatus)
      .map((st) => STATUS_SEVERITY[st]);
    return ranks.length ? String(Math.min(...ranks)) : '';
  },
  domain: (reg) => text(reg.domain),
  // v0.13.0: lists, sorted by their text ("Canada, USA")
  country: (reg) => text(countriesOf(reg).join(', ')),
  region: (reg) => text(regionsOf(reg).join(', ')),
  state: (reg) => text(statesOf(reg).join(', ')),
  notes: (reg) => text(reg.notes),
  // Count of visible documents, zero-padded so text order is number order (0 docs is a value, not blank).
  docs: (reg) => String(visibleDocuments(reg).length).padStart(5, '0'),
  added: (reg) => {
    const date = parseTimestamp(reg.createdAt);
    return date ? date.toISOString() : '';
  },
  // Valid "YYYY-MM-DD" strings sort correctly as plain strings.
  due: (reg) => (parseDueDate(reg.dueDate) ? text(reg.dueDate) : ''),
  updated: (reg) => {
    const date = parseTimestamp(reg.lastUpdated || reg.createdAt);
    return date ? date.toISOString() : '';
  },
};

/**
 * Returns a sorted copy. Records with no value for the sort column always go
 * last, whichever direction is chosen; ties fall back to name, then id, so the
 * order is stable between reloads. buFilter: the Business Unit filter, for
 * the Status sort.
 */
export function sortRegulations(regulations, sort, buFilter = []) {
  const sorted = sortPlain(regulations, sort, buFilter);
  // v0.14.0 (task 4b): in the default order (due date, earliest first) a new
  // version sits directly below the earlier one. Other sorts are unchanged.
  const isDefault = sort.key === DEFAULT_SORT.key && sort.dir === DEFAULT_SORT.dir;
  return isDefault ? placeRelatedBelow(sorted) : sorted;
}

function sortPlain(regulations, sort, buFilter) {
  const valueOf = SORT_VALUE[sort.key] || SORT_VALUE[DEFAULT_SORT.key];
  const sign = sort.dir === 'desc' ? -1 : 1;
  const textual = ['name', 'domain', 'country', 'region', 'notes'].includes(sort.key);

  return [...regulations].sort((a, b) => {
    const va = valueOf(a, buFilter);
    const vb = valueOf(b, buFilter);
    if (!va && vb) return 1;
    if (va && !vb) return -1;
    let primary = 0;
    if (va && vb) {
      if (textual) primary = compareText(va, vb);
      else primary = va < vb ? -1 : va > vb ? 1 : 0;
    }
    return (
      primary * sign ||
      compareText(displayName(a), displayName(b)) ||
      String(a.id).localeCompare(String(b.id))
    );
  });
}
