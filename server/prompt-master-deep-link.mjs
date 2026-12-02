/**
 * Zoth Studio v2 — PromptMaster Studio Shareable Dialect Deep Links (v3.0 → rev v3.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/promptMasterDeepLink.js) and loopback Studio API (server/prompt-master-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const PROMPT_MASTER_DEEP_LINK_VERSION = '3.1';
export const PROMPT_MASTER_DIALECTS = Object.freeze(['claude', 'openai', 'dspy', 'ollama']);
export const PROMPT_MASTER_DEFAULT_DIALECT = 0;
export const PROMPT_MASTER_MAX_PROMPT = 500;

export function parsePromptMasterDeepLink(search) {
  const out = { dialect: PROMPT_MASTER_DEFAULT_DIALECT, prompt: null };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const d = String(params.get('dialect') || '').toLowerCase();
  const di = PROMPT_MASTER_DIALECTS.indexOf(d);
  if (di !== -1) out.dialect = di;
  if (params.has('prompt')) {
    out.prompt = String(params.get('prompt') || '').slice(0, PROMPT_MASTER_MAX_PROMPT);
  }
  return out;
}

export function buildPromptMasterDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const dn = Number(opts.dialect);
  if (Number.isInteger(dn) && dn > 0 && dn < PROMPT_MASTER_DIALECTS.length) q.set('dialect', PROMPT_MASTER_DIALECTS[dn]);
  const p = String(opts.prompt == null ? '' : opts.prompt).slice(0, PROMPT_MASTER_MAX_PROMPT);
  if (p) q.set('prompt', p);
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
