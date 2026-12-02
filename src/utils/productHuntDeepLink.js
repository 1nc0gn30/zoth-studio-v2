/**
 * Zoth Studio v2 — Product Hunt Connector Shareable Checklist Deep Links (v1.0.0 → deck v1.1.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/productHuntDeepLink.js) and loopback Studio API (server/product-hunt-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const PRODUCT_HUNT_DEEP_LINK_VERSION = '1.1.1';
export const PRODUCT_HUNT_CHECKS = Object.freeze(['gallery-1270x760', 'thumb-240x240', 'demo-video', 'maker-comment', 'schedule-pt', 'makers-linked']);
export const PRODUCT_HUNT_DEFAULT_CHECKS = Object.freeze(['gallery-1270x760', 'thumb-240x240', 'maker-comment', 'makers-linked']);

function normChecks(ids) {
  const seen = [];
  for (const id of (Array.isArray(ids) ? ids : [])) {
    const s = String(id || '');
    if (PRODUCT_HUNT_CHECKS.indexOf(s) !== -1 && seen.indexOf(s) === -1) seen.push(s);
  }
  return seen;
}

export function parseProductHuntDeepLink(search) {
  const out = { checks: [...PRODUCT_HUNT_DEFAULT_CHECKS] };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  if (!params.has('checks')) return out;
  out.checks = normChecks(String(params.get('checks') || '').split(','));
  return out;
}

export function buildProductHuntDeepLink(origin, pathname, opts = {}) {
  const ids = normChecks(opts.checks);
  const same = ids.length === PRODUCT_HUNT_DEFAULT_CHECKS.length
    && PRODUCT_HUNT_DEFAULT_CHECKS.every((id) => ids.indexOf(id) !== -1);
  const q = new URLSearchParams();
  if (!same && ids.length > 0) q.set('checks', ids.join(','));
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
