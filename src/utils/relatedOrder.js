/**
 * relatedOrder.js - v0.14.0 (task 4b; DL-27; the Business Owner's M5 test
 * notes): a new version shown next to the earlier one.
 *
 * A regulation saved after the duplicate box, or with a Related note,
 * carries `relatedTo` (the earlier regulations' ids, set by the server).
 *  - placeRelatedBelow: in the Roadmap's due-date order and the Dashboard's
 *    default order, each such regulation moves to directly below the one it
 *    relates to (the first of its relatedTo that is in the list), keeping
 *    their own order among several. Chains stay together (A, then B, then
 *    C). If the earlier one is filtered out or not in the list, the
 *    regulation stays where its date puts it. Other sorts don't call this.
 *  - In the Dashboard's By Business Unit view (rows with rowBu), a row goes
 *    below the earlier regulation's row for the same unit.
 *  - relatedLine: the small "Related to ..." text.
 */

function keyOf(row, id = row.id) {
  return row.rowBu ? `${id}:${row.rowBu}` : String(id);
}

/** The key of the row this one goes below, or null. */
function anchorKey(row, present) {
  for (const id of row.relatedTo || []) {
    if (id === row.id) continue;
    const key = keyOf(row, id);
    if (present.has(key)) return key;
  }
  return null;
}

/** Returns a new list with each related regulation directly below the earlier one. */
export function placeRelatedBelow(rows) {
  const list = rows || [];
  if (!list.some((r) => r.relatedTo?.length)) return list;

  const present = new Set(list.map((r) => keyOf(r)));
  const below = new Map(); // anchor key -> rows placed under it, in list order
  const anchored = new Set();
  for (const row of list) {
    const anchor = anchorKey(row, present);
    if (!anchor) continue;
    anchored.add(row);
    if (!below.has(anchor)) below.set(anchor, []);
    below.get(anchor).push(row);
  }

  const out = [];
  const seen = new Set();
  const visit = (row) => {
    if (seen.has(row)) return;
    seen.add(row);
    out.push(row);
    for (const child of below.get(keyOf(row)) || []) visit(child);
  };
  for (const row of list) if (!anchored.has(row)) visit(row);
  for (const row of list) visit(row); // only a loop of links is left here; keep its order
  return out;
}

function nameOf(reg) {
  return (reg.abbreviatedTitle || '').trim() || reg.title || '';
}

/** "Related to <name>, <name>" for the earlier regulations still in Regulator, or ''. */
export function relatedLine(reg, regsById) {
  const names = (reg?.relatedTo || [])
    .filter((id) => id !== reg.id)
    .map((id) => regsById?.get(id))
    .filter(Boolean)
    .map(nameOf)
    .filter(Boolean);
  return names.length ? `Related to ${names.join(', ')}` : '';
}

/** Map of id -> regulation, for relatedLine. */
export function regulationsById(regulations) {
  return new Map((regulations || []).map((r) => [r.id, r]));
}

// --- v0.15.0 (v0.14.0 test note 6) ------------------------------------------------

const MAX_DEPTH = 3;

/**
 * How far to indent each row placed by placeRelatedBelow: 0 for a row in
 * its own place, 1 for a version directly under its original, 2 under that
 * one, and so on (at most MAX_DEPTH). Keyed like placeRelatedBelow (the id,
 * or id:unit in the By Business Unit view). Use it only in the orders that
 * place related regulations below (Roadmap by due date, Dashboard default).
 */
export function relatedDepths(rows) {
  const list = rows || [];
  const present = new Set(list.map((r) => keyOf(r)));
  const depth = new Map();
  for (const row of list) {
    const anchor = anchorKey(row, present);
    depth.set(keyOf(row), anchor && depth.has(anchor) ? Math.min(depth.get(anchor) + 1, MAX_DEPTH) : 0);
  }
  return depth;
}

/** The key relatedDepths uses for a row. */
export function relatedKey(row) {
  return keyOf(row);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dueLabel(dueDate) {
  const m = /^(\d{4})-(\d{2})/.exec(dueDate || '');
  return m ? `due ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : 'no due date';
}

/**
 * The Edit panel's "Related to" choices: every other regulation, labelled
 * "<name> · due <Mon YYYY>" (two with the same label get " (2)", " (3)"),
 * sorted by label. Returns { labels, idOf(label), labelOf(id) }.
 */
export function relatedChoices(reg, regulations) {
  const others = (regulations || []).filter((r) => r.id !== reg?.id && !r.hidden);
  const rows = others
    .map((r) => ({ id: r.id, base: `${nameOf(r) || 'Untitled'} · ${dueLabel(r.dueDate)}` }))
    .sort((a, b) => a.base.localeCompare(b.base, undefined, { sensitivity: 'base', numeric: true }) || a.id.localeCompare(b.id));
  const seen = new Map();
  const byLabel = new Map();
  const byId = new Map();
  for (const { id, base } of rows) {
    const n = (seen.get(base.toLowerCase()) || 0) + 1;
    seen.set(base.toLowerCase(), n);
    const label = n === 1 ? base : `${base} (${n})`;
    byLabel.set(label.toLowerCase(), id);
    byId.set(id, label);
  }
  return {
    labels: [...byId.values()],
    idOf: (label) => byLabel.get(String(label).toLowerCase()) || null,
    labelOf: (id) => byId.get(id) || null,
  };
}
