/**
 * Zoth Studio v2 — POD Mockup Forge Shareable Scene Deep Links (v2.5.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/podMockupDeepLink.js) and loopback Studio API (server/pod-mockup-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const POD_MOCKUP_DEEP_LINK_VERSION = '2.5.1';
export const POD_SURFACES = Object.freeze(['wall-art', 'apparel']);
export const POD_FRAMES = Object.freeze(['oak', 'walnut', 'black', 'gold']);
export const POD_BACKDROPS = Object.freeze(['ivory', 'plaster', 'slate', 'obsidian']);

export function parsePodMockupDeepLink(search) {
  const out = { surface: 'wall-art', frame: 'oak', backdrop: 'ivory' };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const s = String(params.get('surface') || '');
  if (POD_SURFACES.indexOf(s) !== -1) out.surface = s;
  const f = String(params.get('frame') || '');
  if (POD_FRAMES.indexOf(f) !== -1) out.frame = f;
  const b = String(params.get('backdrop') || '');
  if (POD_BACKDROPS.indexOf(b) !== -1) out.backdrop = b;
  return out;
}

export function buildPodMockupDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const s = String(opts.surface || '');
  if (POD_SURFACES.indexOf(s) !== -1 && s !== 'wall-art') q.set('surface', s);
  const f = String(opts.frame || '');
  if (POD_FRAMES.indexOf(f) !== -1 && f !== 'oak') q.set('frame', f);
  const b = String(opts.backdrop || '');
  if (POD_BACKDROPS.indexOf(b) !== -1 && b !== 'ivory') q.set('backdrop', b);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
