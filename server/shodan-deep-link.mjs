/**
 * Zoth Studio v2 — Shodan Surface Sentinel Shareable Preset Deep Links (v3.5.1 → deck v3.5.2)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/shodanDeepLink.js) and loopback Studio API (server/shodan-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const SHODAN_DEEP_LINK_VERSION = '3.5.2';
export const SHODAN_DORKS = Object.freeze(['exposed-admin', 'unencrypted-db', 'self-signed-tls', 'stale-ssh-nginx']);
export const SHODAN_DBS = Object.freeze(['staging-db', 'legacy-elastic', 'rdp-bastion', 'hardened-edge']);
export const SHODAN_DEFAULT_DORK = 'exposed-admin';
export const SHODAN_DEFAULT_DB = 'staging-db';

export function parseShodanDeepLink(search) {
  const out = { dork: SHODAN_DEFAULT_DORK, db: SHODAN_DEFAULT_DB };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const d = String(params.get('dork') || '').toLowerCase();
  if (SHODAN_DORKS.indexOf(d) !== -1) out.dork = d;
  const b = String(params.get('db') || '').toLowerCase();
  if (SHODAN_DBS.indexOf(b) !== -1) out.db = b;
  return out;
}

export function buildShodanDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const d = String(opts.dork || '').toLowerCase();
  if (SHODAN_DORKS.indexOf(d) !== -1 && d !== SHODAN_DEFAULT_DORK) q.set('dork', d);
  const b = String(opts.db || '').toLowerCase();
  if (SHODAN_DBS.indexOf(b) !== -1 && b !== SHODAN_DEFAULT_DB) q.set('db', b);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
