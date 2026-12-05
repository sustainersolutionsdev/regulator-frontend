/**
 * dateInput.js - typed dates for DateField (v0.13.0, task 3; November
 * feedback 16c, 25c; T033 check 10; the Dec 2 "can't save" report).
 *
 * People type US dates: MM/DD/YYYY (M/D/YYYY and 8 digits "12312027" also
 * work; a pasted ISO "2027-12-31" too). Dates are still stored as ISO
 * "YYYY-MM-DD" (see roadmapDates.js), so only this file knows the typed form.
 */
import { parseDueDate } from './roadmapDates';

export const DATE_FORMAT_MESSAGE = 'Enter the date as MM/DD/YYYY';

const pad = (n) => String(n).padStart(2, '0');

/** "2027-12-31" -> "12/31/2027"; anything else -> "". */
export function isoToTyped(iso) {
  const d = parseDueDate(iso);
  return d ? `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}` : '';
}

/**
 * Typed text -> { iso } for a real date, { iso: '' } for blank, or
 * { error } for anything partial or impossible (13/40/2027, 02/31/2027,
 * 12/31/27).
 */
export function parseTyped(text) {
  const t = String(text ?? '').trim();
  if (!t) return { iso: '' };
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t) || /^(\d{2})(\d{2})(\d{4})$/.exec(t);
  let year;
  let month;
  let day;
  if (m) {
    [, month, day, year] = m;
  } else if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t))) {
    [, year, month, day] = m;
  } else {
    return { error: DATE_FORMAT_MESSAGE };
  }
  const iso = `${year}-${pad(Number(month))}-${pad(Number(day))}`;
  return parseDueDate(iso) && Number(year) >= 1900 ? { iso } : { error: DATE_FORMAT_MESSAGE };
}

/** The message for `text`, or '' when it is fine. min / max are ISO dates. */
export function dateProblem(text, { required = false, min, max } = {}) {
  const { iso, error } = parseTyped(text);
  if (error) return error;
  if (!iso) return required ? DATE_FORMAT_MESSAGE : '';
  if (min && iso < min) return `Enter a date on or after ${isoToTyped(min)}`;
  if (max && iso > max) return `Enter a date on or before ${isoToTyped(max)}`;
  return '';
}
