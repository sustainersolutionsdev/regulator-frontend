/**
 * roadmapView.js - the Roadmap's view in the URL and the saved view
 * (v0.13.0, task 5; F3; November feedback 20).
 *
 * The timeline keeps its filters and its window in the URL:
 *   years=2|4|6|10   window length (4 when absent, FR-1.1)
 *   from=YYYY        first year shown (this year when absent)
 * The calendar keeps ?month=YYYY-MM. The saved view (GET/PUT
 * /me/roadmap-view) is one query string holding both screens' parts plus
 * screen=timeline|calendar, so opening the Roadmap brings back the screen
 * the person was on, and each screen keeps its own settings.
 */
export const WINDOW_OPTIONS = [2, 4, 6, 10];
export const DEFAULT_WINDOW_YEARS = 4; // FR-1.1

const CALENDAR_KEYS = ['month'];
const OWN_KEYS = ['screen'];

/** { years, startYear } from the URL, with defaults for anything missing or odd. */
export function windowFromParams(params, thisYear) {
  const years = Number(params.get('years'));
  const from = Number(params.get('from'));
  return {
    years: WINDOW_OPTIONS.includes(years) ? years : DEFAULT_WINDOW_YEARS,
    startYear: Number.isInteger(from) && from >= thisYear - 50 && from <= thisYear + 50 ? from : thisYear,
  };
}

/** The URL with the window written in; defaults are left out. */
export function writeWindow(params, { years, startYear }, thisYear) {
  const next = new URLSearchParams(params);
  if (years === DEFAULT_WINDOW_YEARS) next.delete('years');
  else next.set('years', String(years));
  if (startYear === thisYear) next.delete('from');
  else next.set('from', String(startYear));
  return next;
}

/** The part of a saved view that belongs to `screen` ('timeline' | 'calendar'). */
export function screenPart(saved, screen) {
  const out = new URLSearchParams();
  for (const [k, v] of new URLSearchParams(saved)) {
    if (OWN_KEYS.includes(k)) continue;
    if (CALENDAR_KEYS.includes(k) === (screen === 'calendar')) out.append(k, v);
  }
  return out;
}

/** The saved view after `screen` was shown with `current` params (the other screen's part kept). */
export function mergeView(saved, screen, current) {
  const other = screenPart(saved || '', screen === 'calendar' ? 'timeline' : 'calendar');
  const own = screenPart(current.toString(), screen);
  const out = new URLSearchParams([['screen', screen]]);
  for (const [k, v] of own) out.append(k, v);
  for (const [k, v] of other) out.append(k, v);
  return out.toString();
}

export function savedScreen(saved) {
  return new URLSearchParams(saved || '').get('screen') === 'calendar' ? 'calendar' : 'timeline';
}
