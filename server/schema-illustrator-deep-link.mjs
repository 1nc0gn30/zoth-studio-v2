/**
 * Zoth Studio v2 — Schema Illustrator Shareable Sample Deep Links (v1.0.0 → deck v1.0.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/schemaIllustratorDeepLink.js) and loopback Studio API (server/schema-illustrator-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const SCHEMA_DEEP_LINK_VERSION = '1.0.1';
export const SCHEMA_SAMPLES = Object.freeze(['ecommerce', 'auth', 'social']);
export const SCHEMA_LANGS = Object.freeze(['typescript', 'pydantic', 'prisma', 'sql', 'graphql', 'mermaid']);
export const SCHEMA_DEFAULT_SAMPLE = 'ecommerce';
export const SCHEMA_DEFAULT_LANG = 'typescript';

export function parseSchemaDeepLink(search) {
  const out = { sample: SCHEMA_DEFAULT_SAMPLE, lang: SCHEMA_DEFAULT_LANG };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const s = String(params.get('sample') || '').toLowerCase();
  if (SCHEMA_SAMPLES.indexOf(s) !== -1) out.sample = s;
  const l = String(params.get('lang') || '').toLowerCase();
  if (SCHEMA_LANGS.indexOf(l) !== -1) out.lang = l;
  return out;
}

export function buildSchemaDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const s = String(opts.sample || '').toLowerCase();
  if (SCHEMA_SAMPLES.indexOf(s) !== -1 && s !== SCHEMA_DEFAULT_SAMPLE) q.set('sample', s);
  const l = String(opts.lang || '').toLowerCase();
  if (SCHEMA_LANGS.indexOf(l) !== -1 && l !== SCHEMA_DEFAULT_LANG) q.set('lang', l);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
