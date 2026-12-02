/**
 * Zoth Studio v2 — PWA Manifest Builder Shareable Preset Deep Links (npm 2.5.0 → deck 2.5.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/pwaManifestDeepLink.js) and loopback Studio API (server/pwa-manifest-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const PWA_MANIFEST_DEEP_LINK_VERSION = '2.5.1';
export const PWA_MANIFEST_PRESETS = Object.freeze(['ecommerce', 'game', 'productivity', 'dashboard', 'social', 'media', 'offline-doc', 'fitness', 'travel', 'food', 'portfolio', 'minimal']);
export const PWA_MANIFEST_DEFAULT_PRESET = 'ecommerce';

export function parsePwaManifestDeepLink(search) {
  const out = { preset: PWA_MANIFEST_DEFAULT_PRESET };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const p = String(params.get('preset') || '').toLowerCase();
  if (PWA_MANIFEST_PRESETS.indexOf(p) !== -1) out.preset = p;
  return out;
}

export function buildPwaManifestDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const p = String(opts.preset || '').toLowerCase();
  if (PWA_MANIFEST_PRESETS.indexOf(p) !== -1 && p !== PWA_MANIFEST_DEFAULT_PRESET) q.set('preset', p);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
