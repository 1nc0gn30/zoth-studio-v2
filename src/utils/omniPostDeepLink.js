/**
 * Zoth Studio v2 — OmniPost Social Engine Shareable Platform Deep Links (v2.5.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/omniPostDeepLink.js) and loopback Studio API (server/omni-post-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const OMNIPOST_DEEP_LINK_VERSION = '2.5.1';
export const OMNIPOST_PLATFORMS = Object.freeze(['x', 'linkedin', 'bluesky', 'json']);

export function parseOmniPostDeepLink(search) {
  const out = { platform: 'x' };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const p = String(params.get('platform') || '');
  if (OMNIPOST_PLATFORMS.indexOf(p) !== -1) out.platform = p;
  return out;
}

export function buildOmniPostDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const p = String(opts.platform || '');
  if (OMNIPOST_PLATFORMS.indexOf(p) !== -1 && p !== 'x') q.set('platform', p);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
