/**
 * Zoth Studio v2 — Visual Notes & Agent Reviewer Shareable View Deep Links (v1.0.1)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/notesDeepLink.js) and loopback Studio API (server/notes-deep-link.mjs).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const NOTES_DEEP_LINK_VERSION = '1.0.1';
export const NOTES_LEFT_TABS = Object.freeze([0, 1]);
export const NOTES_RIGHT_TABS = Object.freeze([0, 1, 2, 3, 4]);

export function parseNotesDeepLink(search) {
  const out = { left: 0, right: 0 };
  let params = null;
  try {
    params = new URLSearchParams(String(search || ''));
  } catch {
    return out;
  }
  const l = Number.parseInt(params.get('left') || '', 10);
  if (NOTES_LEFT_TABS.indexOf(l) !== -1) out.left = l;
  const r = Number.parseInt(params.get('right') || '', 10);
  if (NOTES_RIGHT_TABS.indexOf(r) !== -1) out.right = r;
  return out;
}

export function buildNotesDeepLink(origin, pathname, opts = {}) {
  const q = new URLSearchParams();
  const l = Number.parseInt(String(opts.left), 10);
  if (NOTES_LEFT_TABS.indexOf(l) !== -1 && l !== 0) q.set('left', String(l));
  const r = Number.parseInt(String(opts.right), 10);
  if (NOTES_RIGHT_TABS.indexOf(r) !== -1 && r !== 0) q.set('right', String(r));
  const qs = q.toString();
  return `${String(origin || '')}${String(pathname || '')}${qs ? `?${qs}` : ''}`;
}
