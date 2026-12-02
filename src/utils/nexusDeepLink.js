/**
 * Zoth Studio v2 — Nexus 3D Scene Studio Shareable View Deep Links (v2.5.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/nexusDeepLink.js) and loopback Studio API (server/nexus-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const NEXUS_DEEP_LINK_VERSION = '2.5.1';
export const NEXUS_SHAPES = Object.freeze(['tesseract', 'torusKnot', 'klein', 'dodeca', 'mobius']);
export const NEXUS_SPINS = Object.freeze(['0', '1']);

export function parseNexusDeepLink(search) {
  const out = { shape: 'tesseract', spin: '1' };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const s = String(params.get('shape') || '');
  if (NEXUS_SHAPES.indexOf(s) !== -1) out.shape = s;
  const p = String(params.get('spin') || '');
  if (NEXUS_SPINS.indexOf(p) !== -1) out.spin = p;
  return out;
}

export function buildNexusDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const s = String(opts.shape || '');
  if (NEXUS_SHAPES.indexOf(s) !== -1 && s !== 'tesseract') q.set('shape', s);
  const p = String(opts.spin || '');
  if (NEXUS_SPINS.indexOf(p) !== -1 && p !== '1') q.set('spin', p);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
