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
