/**
 * Zoth Studio v2 — POD Smart Router Shareable Scenario Deep Links (v2.5.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/podRouterDeepLink.js) and loopback Studio API (server/pod-router-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const POD_ROUTER_DEEP_LINK_VERSION = '2.5.1';
export const POD_SCENARIOS = Object.freeze(['us-apparel', 'eu-framed-art', 'au-poster-pack', 'uk-hoodie-balanced']);
export const POD_OBJECTIVES = Object.freeze(['lowest-cost', 'fastest', 'zero-tariff']);

export function parsePodRouterDeepLink(search) {
  const out = { preset: 'us-apparel', objective: null };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const p = String(params.get('preset') || '');
  if (POD_SCENARIOS.indexOf(p) !== -1) out.preset = p;
  const o = String(params.get('objective') || '');
  if (POD_OBJECTIVES.indexOf(o) !== -1) out.objective = o;
  return out;
}

export function buildPodRouterDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const p = String(opts.preset || '');
  if (POD_SCENARIOS.indexOf(p) !== -1 && p !== 'us-apparel') q.set('preset', p);
  const o = String(opts.objective || '');
  if (POD_OBJECTIVES.indexOf(o) !== -1) q.set('objective', o);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
