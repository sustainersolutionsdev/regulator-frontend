/**
 * usersApi.js — User creation/listing calls for FR-0.4/FR-0.9, built on
 * the shared apiClient (same pattern as businessUnitsApi.js).
 */
import { apiRequest, ApiError } from './apiClient';

export const UserApiError = ApiError;

export function fetchUsers(idToken) {
  return apiRequest('/users', { idToken });
}

/**
 * createUser - scope fields as built by utils/personScope.scopePayload
 * (v0.15.0): role, business_unit_ids, all_business_units, domains, all_domains.
 */
export function createUser(idToken, { email, displayName, title, notes, ...scope }) {
  return apiRequest('/users', {
    method: 'POST',
    idToken,
    body: {
      email,
      display_name: displayName,
      title,
      notes,
      ...scope,
    },
  });
}

/**
 * updatePerson - v0.15.0 (T071, T085): Admin/SME change someone's role,
 * Business Units and (SME) domains. Body: scopePayload(form). Returns the
 * updated directory record. Their screens follow at their next sign-in or
 * within an hour; their emails at once (brief R6).
 */
export function updatePerson(idToken, uid, scope) {
  return apiRequest(`/users/${encodeURIComponent(uid)}`, { method: 'PATCH', idToken, body: scope });
}

/**
 * resendInvitation — T061 (approved Oct 26): Admin/SME send a fresh
 * invitation email ("Set my password", valid 1 hour) to someone in their company.
 */
export function resendInvitation(idToken, uid) {
  return apiRequest(`/users/${encodeURIComponent(uid)}/resend-invitation`, { method: 'POST', idToken });
}
