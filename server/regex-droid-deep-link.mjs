/**
 * Zoth Studio v2 — Regex Droid Shareable Preset Deep Links (v1.0.0 → deck v1.0.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/regexDroidDeepLink.js) and loopback Studio API (server/regex-droid-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const REGEX_DROID_DEEP_LINK_VERSION = '1.0.1';
export const REGEX_DROID_PRESETS = Object.freeze(['email', 'url', 'ipv4', 'uuid_v4', 'jwt_token', 'semver', 'hex_color', 'redos_vulnerable']);
export const REGEX_DROID_TABS = Object.freeze(['matcher', 'ast', 'export']);
export const REGEX_DROID_DEFAULT_PRESET = 'email';
export const REGEX_DROID_DEFAULT_TAB = 0;

export function parseRegexDroidDeepLink(search) {
  const out = { preset: REGEX_DROID_DEFAULT_PRESET, tab: REGEX_DROID_DEFAULT_TAB };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const p = String(params.get('preset') || '').toLowerCase();
  if (REGEX_DROID_PRESETS.indexOf(p) !== -1) out.preset = p;
  const t = String(params.get('tab') || '').toLowerCase();
  const ti = REGEX_DROID_TABS.indexOf(t);
  if (ti !== -1) out.tab = ti;
  return out;
}

export function buildRegexDroidDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const p = String(opts.preset || '').toLowerCase();
  if (REGEX_DROID_PRESETS.indexOf(p) !== -1 && p !== REGEX_DROID_DEFAULT_PRESET) q.set('preset', p);
  const t = Number(opts.tab);
  if (Number.isInteger(t) && t > 0 && t < REGEX_DROID_TABS.length) q.set('tab', REGEX_DROID_TABS[t]);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
