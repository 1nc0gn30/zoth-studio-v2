/**
 * Zoth Studio v2 — Reality Shader Forge Shareable Reality Deep Links (v3.4.0 → deck v3.4.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/realityShaderDeepLink.js) and loopback Studio API (server/reality-shader-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const REALITY_SHADER_DEEP_LINK_VERSION = '3.4.1';
export const REALITY_SHADER_REALITIES = Object.freeze(['gold', 'matrix', 'ghost', 'cyan', 'incognito']);
export const REALITY_SHADER_TABS = Object.freeze(['colors', 'toml', 'css', 'frag']);
export const REALITY_SHADER_DEFAULT_REALITY = 'gold';
export const REALITY_SHADER_DEFAULT_TAB = 0;

export function parseRealityShaderDeepLink(search) {
  const out = { reality: REALITY_SHADER_DEFAULT_REALITY, tab: REALITY_SHADER_DEFAULT_TAB };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const r = String(params.get('reality') || '').toLowerCase();
  if (REALITY_SHADER_REALITIES.indexOf(r) !== -1) out.reality = r;
  const t = String(params.get('tab') || '').toLowerCase();
  const ti = REALITY_SHADER_TABS.indexOf(t);
  if (ti !== -1) out.tab = ti;
  return out;
}

export function buildRealityShaderDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const r = String(opts.reality || '').toLowerCase();
  if (REALITY_SHADER_REALITIES.indexOf(r) !== -1 && r !== REALITY_SHADER_DEFAULT_REALITY) q.set('reality', r);
  const t = Number(opts.tab);
  if (Number.isInteger(t) && t > 0 && t < REALITY_SHADER_TABS.length) q.set('tab', REALITY_SHADER_TABS[t]);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
