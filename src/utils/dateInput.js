/**
 * dateInput.js - typed dates for DateField (v0.13.0, task 3; November
 * feedback 16c, 25c; T033 check 10; the Dec 2 "can't save" report).
 *
 * People type US dates: MM/DD/YYYY (M/D/YYYY and 8 digits "12312027" also
 * work; a pasted ISO "2027-12-31" too). Dates are still stored as ISO
 * "YYYY-MM-DD" (see roadmapDates.js), so only this file knows the typed form.
 *
 * v0.14.0 (task 10; Business Owner, Dec 9): formatAsTyped moves on by
 * itself - two digits of the month add "/" and move to the day, two of the
 * day add "/" and move to the year.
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

const PART_LENGTHS = [2, 2, 4]; // month, day, year

/**
 * The text to show after a keystroke (v0.14.0, task 10). `next` is what the
 * box now holds, `prev` what it held before.
 *  - Typing: "12" -> "12/", "12/18" -> "12/18/", "12182026" -> "12/18/2026".
 *    A single-digit month or day ended with "/" stays ("1/" -> "1/").
 *    Extra slashes and digits past the year are dropped.
 *  - Deleting (the text got shorter): left exactly as it is, so Backspace
 *    can step back across a slash without it coming back.
 *  - Text with "-" or "." (a pasted "2026-12-18", "12.18.2026"): unchanged;
 *    parseTyped reads it.
 */
export function formatAsTyped(next, prev = '') {
  const text = String(next ?? '');
  if (text.length < String(prev ?? '').length) return text;
  if (/[-.]/.test(text)) return text;

  const done = [];
  let current = '';
  for (const ch of text) {
    const index = done.length;
    if (ch === '/') {
      if (index < 2 && current) {
        done.push(current);
        current = '';
      }
      continue;
    }
    if (!/\d/.test(ch)) continue;
    if (current.length === PART_LENGTHS[index]) {
      if (index === 2) break; // the year is complete
      done.push(current);
      current = '';
    }
    current += ch;
  }
  // A full month or day moves on to the next part.
  if (done.length < 2 && current.length === PART_LENGTHS[done.length]) {
    done.push(current);
    current = '';
  }
  return done.length ? `${done.join('/')}/${current}` : current;
}
