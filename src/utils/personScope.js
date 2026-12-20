/**
 * personScope.js - v0.15.0 (T071, T085; DL-24): a person's Business Units
 * and, for an SME, domains, as shown and edited on People & Directory.
 * Mirrors the server (core/people.py), which checks everything again.
 *
 * - Admin and SME always cover every Business Unit (DL-2).
 * - A User covers their units, or All Business Units (units added later too).
 * - An SME's domains decide which emails they get, never what they can edit
 *   (brief R1). A record from before v0.15.0 with no domain fields = All.
 */

export const ROLE_OPTIONS = [
  { value: 'user', label: 'User' },
  { value: 'sme', label: 'SME' },
  { value: 'admin', label: 'Admin' },
];

export const MAX_DOMAINS = 50;

/**
 * The SME domain choices: the standard list, then domains already in use on
 * regulations or by other SMEs ("Other" names), each once (case ignored),
 * standard names first and the rest A-Z.
 */
export function domainChoices(standard, inUse = []) {
  const seen = new Set(standard.map((d) => d.toLowerCase()));
  const extra = [];
  for (const raw of inUse) {
    const name = String(raw ?? '').replace(/\s+/g, ' ').trim();
    if (name && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      extra.push(name);
    }
  }
  return [...standard, ...extra.sort((a, b) => a.localeCompare(b))];
}

export function hasAllUnits(person) {
  return person?.role === 'admin' || person?.role === 'sme' || person?.allBusinessUnits === true;
}

export function hasAllDomains(person) {
  if (person?.role === 'admin') return true;
  if (person?.role !== 'sme') return false;
  if (person.allDomains === true) return true;
  return !('allDomains' in person) && !('domains' in person);
}

/** "All Business Units", or the unit names in the person's order. */
export function unitLabels(person, labelByCode = {}) {
  if (hasAllUnits(person)) return ['All Business Units'];
  return (person?.businessUnitIds || []).map((code) => labelByCode[code] || code);
}

/** SMEs only: "All domains", or the domain names; [] for others. */
export function domainLabels(person) {
  if (person?.role !== 'sme') return [];
  return hasAllDomains(person) ? ['All domains'] : [...(person.domains || [])];
}

/** The form's starting values for a person (Edit person). */
export function formFromPerson(person) {
  return {
    role: person?.role || 'user',
    allUnits: person?.role === 'user' ? person.allBusinessUnits === true : false,
    unitIds: person?.role === 'user' && person.allBusinessUnits !== true ? [...(person.businessUnitIds || [])] : [],
    allDomains: person?.role === 'sme' ? hasAllDomains(person) : true,
    domains: person?.role === 'sme' && !hasAllDomains(person) ? [...(person.domains || [])] : [],
  };
}

/** Problems to show before sending, in the server's words. [] = fine. */
export function scopeErrors(form) {
  const errors = [];
  if (form.role === 'user' && !form.allUnits && form.unitIds.length === 0) {
    errors.push('A User needs at least one Business Unit, or All Business Units.');
  }
  if (form.role === 'sme' && !form.allDomains) {
    const names = form.domains.map((d) => String(d).trim()).filter(Boolean);
    if (names.length === 0) errors.push('An SME needs at least one domain, or All domains.');
    if (names.length > MAX_DOMAINS) errors.push(`An SME can have at most ${MAX_DOMAINS} domains.`);
  }
  return errors;
}

/** The request body fields for the form (POST /users and PATCH /users/{uid}). */
export function scopePayload(form) {
  const isUser = form.role === 'user';
  const isSme = form.role === 'sme';
  return {
    role: form.role,
    business_unit_ids: isUser && !form.allUnits ? form.unitIds : [],
    all_business_units: isUser ? form.allUnits : true,
    domains: isSme && !form.allDomains ? form.domains.map((d) => String(d).trim()).filter(Boolean) : [],
    all_domains: isSme ? form.allDomains : false,
  };
}

/** The directory record after a successful edit, for updating the row without a reload. */
export function applyPayload(person, payload, allUnitCodes = []) {
  const isUser = payload.role === 'user';
  return {
    ...person,
    role: payload.role,
    allBusinessUnits: payload.all_business_units,
    businessUnitIds: isUser ? (payload.all_business_units ? [] : payload.business_unit_ids) : [...allUnitCodes].sort(),
    allDomains: payload.all_domains,
    domains: payload.domains,
  };
}
