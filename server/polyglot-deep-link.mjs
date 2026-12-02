/**
 * Zoth Studio v2 — Polyglot Framework Exporter Shareable Deep Links (v2.5.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/polyglotDeepLink.js) and loopback Studio API (server/polyglot-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const POLYGLOT_DEEP_LINK_VERSION = '2.5.1';
export const POLYGLOT_FRAMEWORKS = Object.freeze(['astro', 'nextjs', 'vite_react', 'sveltekit', 'nuxt', 'bun_hono', 'solidstart', 'tauri', 'electron', 'htmx']);

export function parsePolyglotDeepLink(search) {
  const out = { fw: 'astro' };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const f = String(params.get('fw') || '');
  if (POLYGLOT_FRAMEWORKS.indexOf(f) !== -1) out.fw = f;
  return out;
}

export function buildPolyglotDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const f = String(opts.fw || '');
  if (POLYGLOT_FRAMEWORKS.indexOf(f) !== -1 && f !== 'astro') q.set('fw', f);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
