/**
 * Zoth Studio v2 — POD Margin Sentinel Shareable Preset Deep Links (v2.5.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/podMarginDeepLink.js) and loopback Studio API (server/pod-margin-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const POD_DEEP_LINK_VERSION = '2.5.1';
export const POD_PRODUCT_PRESETS = Object.freeze(['cc-1717-tee', 'japandi-poster-18x24', 'heavy-hoodie-18500', 'ceramic-mug-15oz']);

export function parsePodMarginDeepLink(search) {
  const out = { preset: 'cc-1717-tee' };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const p = String(params.get('preset') || '');
  if (POD_PRODUCT_PRESETS.indexOf(p) !== -1) out.preset = p;
  return out;
}

export function buildPodMarginDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const p = String(opts.preset || '');
  if (POD_PRODUCT_PRESETS.indexOf(p) !== -1 && p !== 'cc-1717-tee') q.set('preset', p);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
