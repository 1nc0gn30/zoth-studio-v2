/**
 * Zoth Studio v2 — Shopify Connector Shareable Preset Deep Links (v2.5.0 → deck v2.5.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/shopifyDeepLink.js) and loopback Studio API (server/shopify-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const SHOPIFY_DEEP_LINK_VERSION = '2.5.1';
export const SHOPIFY_PRESETS = Object.freeze(['japandi-poster', 'heavyweight-hoodie', 'ceramic-mug-set']);
export const SHOPIFY_OPS = Object.freeze(['productCreate', 'productUpdate', 'inventorySetQuantities', 'productsSearch']);
export const SHOPIFY_DEFAULT_PRESET = 'japandi-poster';
export const SHOPIFY_DEFAULT_OP = 'productCreate';

export function parseShopifyDeepLink(search) {
  const out = { preset: SHOPIFY_DEFAULT_PRESET, op: SHOPIFY_DEFAULT_OP };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const p = String(params.get('preset') || '').toLowerCase();
  if (SHOPIFY_PRESETS.indexOf(p) !== -1) out.preset = p;
  const o = String(params.get('op') || '');
  if (SHOPIFY_OPS.indexOf(o) !== -1) out.op = o;
  return out;
}

export function buildShopifyDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const p = String(opts.preset || '').toLowerCase();
  if (SHOPIFY_PRESETS.indexOf(p) !== -1 && p !== SHOPIFY_DEFAULT_PRESET) q.set('preset', p);
  const o = String(opts.op || '');
  if (SHOPIFY_OPS.indexOf(o) !== -1 && o !== SHOPIFY_DEFAULT_OP) q.set('op', o);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
