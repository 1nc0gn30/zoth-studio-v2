/**
 * Zoth Studio v2 — HexStrike Arsenal Shareable Deck Deep Links (v1.0.0)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/hexstrikeDeepLink.js) and loopback Studio API (server/hexstrike-deep-link.mjs).
 *
 * Links carry ?tab=<audit|terminal|arsenal|ports|mitre|cve|report> +
 * ?tactic=<TA-id>. Scan targets and ports NEVER enter URLs (loopback scope
 * stays local); tactics resolve against the deck's built-in MITRE list.
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const HEXSTRIKE_DEEP_LINK_VERSION = '1.0.0';
export const HEXSTRIKE_TABS = Object.freeze(['audit', 'terminal', 'arsenal', 'ports', 'mitre', 'cve', 'report']);
export const HEXSTRIKE_TACTICS = Object.freeze([
  'TA0043', 'TA0042', 'TA0001', 'TA0002', 'TA0003', 'TA0004', 'TA0005',
  'TA0006', 'TA0007', 'TA0008', 'TA0009', 'TA0011', 'TA0010', 'TA0040',
]);
export const HEXSTRIKE_DEFAULT_TAB = 'audit';
export const HEXSTRIKE_DEFAULT_TACTIC = 'TA0043';

export function parseHexstrikeDeepLink(search) {
  const out = { tab: HEXSTRIKE_DEFAULT_TAB, tactic: HEXSTRIKE_DEFAULT_TACTIC };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const t = String(params.get('tab') || '');
  if (HEXSTRIKE_TABS.indexOf(t) !== -1) out.tab = t;
  const c = String(params.get('tactic') || '').toUpperCase();
  if (HEXSTRIKE_TACTICS.indexOf(c) !== -1) out.tactic = c;
  return out;
}

export function hexstrikeTabIndex(tab) {
  const i = HEXSTRIKE_TABS.indexOf(String(tab || ''));
  return i === -1 ? 0 : i;
}

export function buildHexstrikeDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const t = String(opts.tab || '');
  if (HEXSTRIKE_TABS.indexOf(t) !== -1 && t !== HEXSTRIKE_DEFAULT_TAB) q.set('tab', t);
  const c = String(opts.tactic || '').toUpperCase();
  if (HEXSTRIKE_TACTICS.indexOf(c) !== -1 && c !== HEXSTRIKE_DEFAULT_TACTIC) q.set('tactic', c);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
