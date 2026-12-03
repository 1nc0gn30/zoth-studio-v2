/**
 * Zoth Studio v2 — Payload & Entropy Studio Shareable View Deep Links (v2.5.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/entropyDeepLink.js) and loopback Studio API (server/entropy-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const ENTROPY_DEEP_LINK_VERSION = '2.5.1';
export const ENTROPY_TABS = Object.freeze([0, 1, 2, 3]);
export const ENTROPY_SAMPLES = Object.freeze([0, 1, 2, 3]);

export function parseEntropyDeepLink(search) {
  const out = { tab: 0, sample: 0 };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const t = Number.parseInt(params.get('tab') || '', 10);
  if (ENTROPY_TABS.indexOf(t) !== -1) out.tab = t;
  const s = Number.parseInt(params.get('sample') || '', 10);
  if (ENTROPY_SAMPLES.indexOf(s) !== -1) out.sample = s;
  return out;
}

export function buildEntropyDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const t = Number.parseInt(String(opts.tab), 10);
  if (ENTROPY_TABS.indexOf(t) !== -1 && t !== 0) q.set('tab', String(t));
  const s = Number.parseInt(String(opts.sample), 10);
  if (ENTROPY_SAMPLES.indexOf(s) !== -1 && s !== 0) q.set('sample', String(s));
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
