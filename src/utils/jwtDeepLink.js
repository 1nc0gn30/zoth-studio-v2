/**
 * Zoth Studio v2 — JWT Inspector Guard Shareable Deck Deep Links (v1.0.0)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/jwtDeepLink.js) and loopback Studio API (server/jwt-deep-link.mjs).
 *
 * Links carry ?tab=<decode|verify|tamper|dpop> + ?preset=<sample slug>.
 * Raw tokens are NEVER encoded (user-supplied secrets must not enter URLs);
 * presets resolve to the deck's built-in public demo samples by index.
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const JWT_DEEP_LINK_VERSION = '1.0.0';
export const JWT_TABS = Object.freeze(['decode', 'verify', 'tamper', 'dpop']);
export const JWT_PRESETS = Object.freeze(['standard', 'alg-none', 'kid-traversal', 'cred-leak']);
export const JWT_DEFAULT_TAB = 'decode';
export const JWT_DEFAULT_PRESET = 'standard';

export function parseJwtDeepLink(search) {
  const out = { tab: JWT_DEFAULT_TAB, preset: JWT_DEFAULT_PRESET };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const t = String(params.get('tab') || '');
  if (JWT_TABS.indexOf(t) !== -1) out.tab = t;
  const p = String(params.get('preset') || '');
  if (JWT_PRESETS.indexOf(p) !== -1) out.preset = p;
  return out;
}

export function jwtTabIndex(tab) {
  const i = JWT_TABS.indexOf(String(tab || ''));
  return i === -1 ? 0 : i;
}

export function jwtPresetIndex(preset) {
  const i = JWT_PRESETS.indexOf(String(preset || ''));
  return i === -1 ? 0 : i;
}

export function buildJwtDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const t = String(opts.tab || '');
  if (JWT_TABS.indexOf(t) !== -1 && t !== JWT_DEFAULT_TAB) q.set('tab', t);
  const p = String(opts.preset || '');
  if (JWT_PRESETS.indexOf(p) !== -1 && p !== JWT_DEFAULT_PRESET) q.set('preset', p);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
