/**
 * Zoth Studio v2 — OSINT Scout Skill Shareable Pivot Deep Links (v2.5.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/osintDeepLink.js) and loopback Studio API (server/osint-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const OSINT_DEEP_LINK_VERSION = '2.5.1';
export const OSINT_PIVOTS = Object.freeze(['ct', 'doh', 'rdap', 'github', 'headers']);

export function parseOsintDeepLink(search) {
  const out = { pivot: 'ct' };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const p = String(params.get('pivot') || '');
  if (OSINT_PIVOTS.indexOf(p) !== -1) out.pivot = p;
  return out;
}

export function buildOsintDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const p = String(opts.pivot || '');
  if (OSINT_PIVOTS.indexOf(p) !== -1 && p !== 'ct') q.set('pivot', p);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
