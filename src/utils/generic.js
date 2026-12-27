/**
 * generic.js - v0.16.0 (T068, DL-15 (7)): Generic regulations, in one place.
 *
 * A regulation with no Business Unit is Generic: it concerns the whole
 * company. Every screen treats it as having exactly one unit, GENERIC, whose
 * status any User of the company may update (brief G1, G2). Mirrors the
 * server (core/generic.py), which checks everything again.
 */
export const GENERIC = 'GENERIC';
export const GENERIC_LABEL = 'Generic';
export const GENERIC_LONG_LABEL = 'Generic (all Business Units)'; // Insights and AI (brief G5)
export const GENERIC_HINT = 'No Business Unit: a Generic regulation. Anyone in the company can update its status.';

export function isGeneric(reg) {
  return !(reg?.businessUnitIds || []).length;
}

/** The regulation's unit codes; [GENERIC] when it has none. */
export function unitsOf(reg) {
  return isGeneric(reg) ? [GENERIC] : reg.businessUnitIds;
}

/** code -> name for the screens, with Generic added. */
export function unitLabelMap(businessUnits) {
  return { ...Object.fromEntries((businessUnits || []).map((bu) => [bu.code, bu.label])), [GENERIC]: GENERIC_LABEL };
}

/** "Printers (BU1)", the bare code when it has no name, or "Generic". */
export function unitWithCode(code, labelByCode = {}) {
  if (code === GENERIC) return GENERIC_LABEL;
  return labelByCode[code] ? `${labelByCode[code]} (${code})` : code;
}

/** May this person update this unit's status? Generic is everyone's. */
export function mayUpdateUnit(claims, code) {
  if (code === GENERIC) return true;
  if (claims?.role === 'admin' || claims?.role === 'sme' || claims?.allBusinessUnits === true) return true;
  return (claims?.businessUnitIds || []).includes(code);
}

/**
 * The Edit panel's warning before a change between Generic and units
 * (brief G4), or '' when there is nothing to warn about.
 */
export function switchWarning(before, after) {
  if (!before.length && after.length) {
    return 'the Generic status will leave the Dashboard and stay in the activity history. Each Business Unit you ticked starts as “Not set”.';
  }
  if (before.length && !after.length) {
    return 'this will become a Generic regulation, and every User will get its emails. The Business Units’ statuses will leave the Dashboard and stay in the activity history, and Generic starts as “Not set”.';
  }
  return '';
}
