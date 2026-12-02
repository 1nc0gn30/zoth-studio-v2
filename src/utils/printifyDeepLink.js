/**
 * Zoth Studio v2 — Printify Connector Shareable Preset Deep Links (v1.0.0 → deck v2.5.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/printifyDeepLink.js) and loopback Studio API (server/printify-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const PRINTIFY_DEEP_LINK_VERSION = '2.5.1';
export const PRINTIFY_BLUEPRINTS = Object.freeze(['bc-3001', 'gildan-18500', 'ceramic-mug-11oz', 'matte-poster-18x24', 'sherpa-blanket']);
export const PRINTIFY_CHANNELS = Object.freeze(['direct', 'shopify', 'etsy']);

export function parsePrintifyDeepLink(search) {
  const out = { bp: 'bc-3001', channel: 'direct' };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const b = String(params.get('bp') || '');
  if (PRINTIFY_BLUEPRINTS.indexOf(b) !== -1) out.bp = b;
  const c = String(params.get('channel') || '');
  if (PRINTIFY_CHANNELS.indexOf(c) !== -1) out.channel = c;
  return out;
}

export function buildPrintifyDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const b = String(opts.bp || '');
  if (PRINTIFY_BLUEPRINTS.indexOf(b) !== -1 && b !== 'bc-3001') q.set('bp', b);
  const c = String(opts.channel || '');
  if (PRINTIFY_CHANNELS.indexOf(c) !== -1 && c !== 'direct') q.set('channel', c);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
