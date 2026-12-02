/**
 * Zoth Studio v2 — Sovereign Agent Bridge Shareable Channel Deep Links (v0.1.0 → deck v0.1.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/sovereignBridgeDeepLink.js) and loopback Studio API (server/sovereign-bridge-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const SOVEREIGN_BRIDGE_DEEP_LINK_VERSION = '0.1.1';
export const SOVEREIGN_BRIDGE_CHANNELS = Object.freeze(['signal', 'simplex', 'matrix', 'telegram', 'webhook']);
export const SOVEREIGN_BRIDGE_DEFAULT_CHANNEL = 'signal';

export function parseSovereignBridgeDeepLink(search) {
  const out = { channel: SOVEREIGN_BRIDGE_DEFAULT_CHANNEL };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const c = String(params.get('channel') || '').toLowerCase();
  if (SOVEREIGN_BRIDGE_CHANNELS.indexOf(c) !== -1) out.channel = c;
  return out;
}

export function buildSovereignBridgeDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const c = String(opts.channel || '').toLowerCase();
  if (SOVEREIGN_BRIDGE_CHANNELS.indexOf(c) !== -1 && c !== SOVEREIGN_BRIDGE_DEFAULT_CHANNEL) q.set('channel', c);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
