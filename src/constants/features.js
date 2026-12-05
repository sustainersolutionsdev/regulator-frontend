/**
 * features.js - switches for screens that are turned off but kept in the
 * code, so they can come back without code changes (v0.13.0, task 11).
 *
 * "Add to Roadmap and Dashboard" (T074, DL-16): hidden; every regulation
 * is added with Yes. Set VITE_SHOW_ROADMAP_DASHBOARD_OPTION=true in the
 * build settings to show the Yes/No option again.
 *
 * "Suggest fields" (T082, DL-27) is switched by the server instead
 * (FEATURE_CLASSIFY; GET /ai/status says suggestFields), so turning it back
 * on needs no new web build.
 */
export const SHOW_ROADMAP_DASHBOARD_OPTION = import.meta.env.VITE_SHOW_ROADMAP_DASHBOARD_OPTION === 'true';
