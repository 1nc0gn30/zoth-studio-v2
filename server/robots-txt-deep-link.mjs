/**
 * Zoth Studio v2 — Robots.txt Auditor Shareable Preset Deep Links (v1.0.0 → deck v1.0.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/robotsTxtDeepLink.js) and loopback Studio API (server/robots-txt-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const ROBOTS_TXT_DEEP_LINK_VERSION = '1.0.1';
export const ROBOTS_TXT_PRESETS = Object.freeze(['ai-welcome', 'balanced', 'saas', 'strict']);
export const ROBOTS_TXT_DEFAULT_PRESET = 'ai-welcome';
export const ROBOTS_TXT_DEFAULT_PATH = '/';
export const ROBOTS_TXT_MAX_PATH = 200;

export function sanitizeRobotsPath(raw) {
  let p = String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f]+/g, '');
  if (!p.startsWith('/')) return '';
  return p.slice(0, ROBOTS_TXT_MAX_PATH);
}

export function parseRobotsTxtDeepLink(search) {
  const out = { preset: ROBOTS_TXT_DEFAULT_PRESET, path: null };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const p = String(params.get('preset') || '').toLowerCase();
  if (ROBOTS_TXT_PRESETS.indexOf(p) !== -1) out.preset = p;
  if (params.has('path')) {
    const clean = sanitizeRobotsPath(params.get('path'));
    if (clean) out.path = clean;
  }
  return out;
}

export function buildRobotsTxtDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const p = String(opts.preset || '').toLowerCase();
  if (ROBOTS_TXT_PRESETS.indexOf(p) !== -1 && p !== ROBOTS_TXT_DEFAULT_PRESET) q.set('preset', p);
  const clean = sanitizeRobotsPath(opts.path);
  if (clean && clean !== ROBOTS_TXT_DEFAULT_PATH) q.set('path', clean);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
