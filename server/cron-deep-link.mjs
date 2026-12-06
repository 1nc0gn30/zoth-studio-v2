/**
 * Zoth Studio v2 — Cron Rhythm Shareable Deck Deep Links (v1.0.0)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/cronDeepLink.js) and loopback Studio API (server/cron-deep-link.mjs).
 *
 * Links carry ?tab=<schedule|transpile|dst|heatmap> + ?dialect=<transpiler id>.
 * The cron expression NEVER enters URLs (user input stays local); dialect
 * resolves against the deck's built-in transpiler list.
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const CRON_DEEP_LINK_VERSION = '1.0.0';
export const CRON_TABS = Object.freeze(['schedule', 'transpile', 'dst', 'heatmap']);
export const CRON_DIALECTS = Object.freeze(['systemd', 'kubernetes', 'github', 'eventbridge', 'quartz', 'unix']);
export const CRON_DEFAULT_TAB = 'schedule';
export const CRON_DEFAULT_DIALECT = 'systemd';

export function parseCronDeepLink(search) {
  const out = { tab: CRON_DEFAULT_TAB, dialect: CRON_DEFAULT_DIALECT };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const t = String(params.get('tab') || '');
  if (CRON_TABS.indexOf(t) !== -1) out.tab = t;
  const d = String(params.get('dialect') || '');
  if (CRON_DIALECTS.indexOf(d) !== -1) out.dialect = d;
  return out;
}

export function cronTabIndex(tab) {
  const i = CRON_TABS.indexOf(String(tab || ''));
  return i === -1 ? 0 : i;
}

export function buildCronDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const t = String(opts.tab || '');
  if (CRON_TABS.indexOf(t) !== -1 && t !== CRON_DEFAULT_TAB) q.set('tab', t);
  const d = String(opts.dialect || '');
  if (CRON_DIALECTS.indexOf(d) !== -1 && d !== CRON_DEFAULT_DIALECT) q.set('dialect', d);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
