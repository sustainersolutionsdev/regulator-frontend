/**
 * viewSummary.js - v0.16.0 (T086, DL-22): the "AI summary of what's in view"
 * on the Roadmap, the Dashboard and Insights. Pure helpers for what each page
 * sends and how the summary's title says what it covers.
 *
 * "In view" is the regulations the page is showing right now (brief V1):
 * Roadmap: its filters and its view window; Dashboard: its filters,
 * Status included; Insights: its filters.
 */
import { NOT_SET } from './regulationFilters';
import { GENERIC, GENERIC_LABEL } from './generic';
import { statusLabel } from '../constants/status';

export const VIEW_SUMMARY_TEXT = 'AI summary of what’s in view';

/**
 * The Roadmap's filters with its window as the due-date range. With a
 * due-date filter as well, the page shows only what is inside both, so the
 * summary covers the same.
 */
export function roadmapViewFilters(filters, startYear, years) {
  const from = `${startYear}-01-01`;
  const to = `${startYear + years - 1}-12-31`;
  return {
    ...filters,
    status: [], // the Roadmap shows no status (DL-8)
    dueFrom: filters.dueFrom > from ? filters.dueFrom : from,
    dueTo: filters.dueTo && filters.dueTo < to ? filters.dueTo : to,
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function day(iso) {
  const [y, m, d] = iso.split('-');
  return `${MONTHS[Number(m) - 1]} ${Number(d)}, ${y}`;
}

/** "2026–2031" or "2026" for whole years, else the exact dates; '' for no range. */
export function dueRangeText({ dueFrom, dueTo }) {
  if (dueFrom && dueTo) {
    if (dueFrom.endsWith('-01-01') && dueTo.endsWith('-12-31')) {
      const [a, b] = [dueFrom.slice(0, 4), dueTo.slice(0, 4)];
      return a === b ? a : `${a}–${b}`;
    }
    return `due ${day(dueFrom)} – ${day(dueTo)}`;
  }
  if (dueFrom) return `due from ${day(dueFrom)}`;
  if (dueTo) return `due by ${day(dueTo)}`;
  return '';
}

const MAX_NAMES = 3;

function names(values, nameOf) {
  const list = values.map(nameOf);
  const more = list.length - MAX_NAMES;
  return list.slice(0, MAX_NAMES).join(', ') + (more > 0 ? ` +${more} more` : '');
}

/** Every filter in use, in words: ["2026–2031", "Printers", "Batteries"]. */
export function viewParts(filters, labelByCode = {}) {
  const plain = (v) => v;
  const orBlank = (what) => (v) => (v === NOT_SET ? `${what} not specified` : v);
  const parts = [dueRangeText(filters)];
  if (filters.bu?.length) parts.push(names(filters.bu, (c) => (c === GENERIC ? GENERIC_LABEL : labelByCode[c] || c)));
  if (filters.status?.length) parts.push(names(filters.status, (v) => (v === NOT_SET ? 'Not set' : statusLabel(v))));
  if (filters.domain?.length) parts.push(names(filters.domain, plain));
  if (filters.country?.length) parts.push(names(filters.country, orBlank('country')));
  if (filters.region?.length) parts.push(names(filters.region, orBlank('region')));
  if (filters.state?.length) parts.push(names(filters.state, orBlank('state')));
  if (filters.docs) parts.push(filters.docs === 'with' ? 'with documents' : 'without documents');
  if (filters.q?.trim()) parts.push(`search “${filters.q.trim()}”`);
  return parts.filter(Boolean);
}

const ON_PAGE = { Roadmap: 'on the Roadmap', Dashboard: 'on the Dashboard', Insights: 'in Insights' };

/** "13 regulations on the Roadmap, 2026–2031, Printers". */
export function viewSummaryTitle(page, count, filters, labelByCode) {
  return [`${count} ${count === 1 ? 'regulation' : 'regulations'} ${ON_PAGE[page] || ''}`.trim(), ...viewParts(filters, labelByCode)].join(', ');
}
