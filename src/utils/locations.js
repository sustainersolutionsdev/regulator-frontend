/**
 * locations.js - reading a regulation's Region, State and Country lists
 * (v0.13.0, tasks 1-2).
 *
 * The server always sends `regions`, `states` and `countries` as lists (a
 * record not yet migrated is converted there), and never the old single
 * `region` / `country` texts. An Other region is stored as its typed name.
 * States only apply when the countries include the USA.
 */
import { USA } from '../constants/countryList';

const list = (value) =>
  Array.isArray(value) ? value.map((v) => String(v ?? '').trim()).filter(Boolean) : [];

export const regionsOf = (reg) => list(reg?.regions);
export const countriesOf = (reg) => list(reg?.countries);
export const statesOf = (reg) => list(reg?.states);

export const includesUSA = (countries) => (countries || []).includes(USA);

/** "North America, Europe", or `empty` for an empty list. */
export function joinList(values, empty = 'Not specified') {
  const v = list(values);
  return v.length ? v.join(', ') : empty;
}

/** Lists for saving: blanks and repeats dropped; states only with the USA. */
export function locationPayload({ regions, states, countries }) {
  const unique = (values) => {
    const seen = new Set();
    return list(values).filter((v) => {
      const k = v.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };
  const c = unique(countries);
  return { regions: unique(regions), states: includesUSA(c) ? unique(states) : [], countries: c };
}

// Region values used before v0.13.0 -> continents (same table as the
// backend's migration, core/locations.py).
const LEGACY_REGIONS = {
  apj: ['Asia'],
  asia: ['Asia'],
  'asia pacific': ['Asia'],
  eu: ['Europe'],
  emea: ['Europe'],
  europe: ['Europe'],
  uk: ['Europe'],
  'north america': ['North America'],
  'latin america': ['South America'],
  'south america': ['South America'],
  americas: ['North America', 'South America'],
  africa: ['Africa'],
};

/**
 * Filters saved or linked before v0.13.0 (a saved Dashboard view, a
 * bookmark) can hold old Region values such as "EU" or "California", and
 * old Country spellings such as "US". This moves them to the new values so
 * the view still finds the same regulations: EU -> Europe, a US state ->
 * the State filter, "US" -> "USA". Other values pass through.
 */
export function upgradeLocationFilters(filters, { usStates, countryName }) {
  const stateByKey = new Map(usStates.map((s) => [s.toLowerCase(), s]));
  const region = [];
  const state = [...(filters.state || [])];
  for (const v of filters.region || []) {
    const key = String(v).trim().toLowerCase();
    if (LEGACY_REGIONS[key]) region.push(...LEGACY_REGIONS[key]);
    else if (stateByKey.has(key)) state.push(stateByKey.get(key));
    else region.push(v);
  }
  const country = (filters.country || []).map((v) => countryName(v) || v);
  const dedupe = (values) => [...new Set(values)];
  return { ...filters, region: dedupe(region), state: dedupe(state), country: dedupe(country) };
}
