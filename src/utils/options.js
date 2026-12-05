/**
 * options.js - matching rules for list fields with "Other" (OptionCombobox:
 * Domain, Oct 24 meeting item 2; Region, Oct 26 testing feedback). Kept apart
 * from the component so they can be tested alone.
 */

export const OTHER = 'Other';

export function isListed(choices, value) {
  const v = String(value ?? '').trim().toLowerCase();
  return Boolean(v) && choices.some((c) => c.toLowerCase() === v);
}

/** Lower case, accents removed: "Türkiye" -> "turkiye", "Côte d’Ivoire" -> "cote d'ivoire". */
export function searchKey(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .trim();
}

/**
 * Options matching the typed text: whole-name prefix first, then word prefix.
 * Accents are ignored ("tu" finds Türkiye). `aliases` (optional) maps an
 * option to other names it is found by ("Turkey" finds Türkiye); a match on
 * an alias counts as a word match.
 */
export function matchOptions(choices, query, aliases = {}) {
  const q = searchKey(query);
  if (!q) return choices;
  const starts = [];
  const wordStarts = [];
  const wordMatch = (text) => text.split(/[\s/&.,()'-]+/).some((w) => w && w.startsWith(q));
  for (const c of choices) {
    const key = searchKey(c);
    if (key.startsWith(q)) starts.push(c);
    else if (wordMatch(key) || (aliases[c] || []).some((a) => searchKey(a).startsWith(q) || wordMatch(searchKey(a)))) {
      wordStarts.push(c);
    }
  }
  return [...starts, ...wordStarts];
}

/**
 * v0.13.0 (multi-select): `values` with `label` added, in the list's own
 * spelling when it is listed. The same array back when it is already there
 * (ignoring case) or blank.
 */
export function addValue(values, choices, label) {
  const text = String(label ?? '').trim();
  if (!text || values.some((v) => v.toLowerCase() === text.toLowerCase())) return values;
  return [...values, choices.find((c) => c.toLowerCase() === text.toLowerCase()) || text];
}

/** `values` without `label` (ignoring case). */
export function removeValue(values, label) {
  const text = String(label ?? '').trim().toLowerCase();
  return values.filter((v) => v.toLowerCase() !== text);
}
