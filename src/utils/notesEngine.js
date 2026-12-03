/**
 * Zoth Studio v2 — Notes Reviewer Action-Intelligence Engine (v1.1.0)
 *
 * Pure zero-dependency ESM module for the client-side Notes Reviewer
 * workstation (/workstations/notes-reviewer). Encapsulates deterministic
 * markdown extraction, 7-point synthesis review, LCS line diff, and a new
 * action-intelligence layer: per-task priority, @owner, and deadline parsing
 * plus a Due-Radar rollup so a fleet operator sees what is overdue / due
 * today at a glance. Header/docs mention the module char set is pure ESM with
 * no browser globals, no network, no eval — Node-testable.
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const NOTES_ENGINE_VERSION = '1.1.0';

/** Priority rank ordering (lower = more urgent). */
export const PRIORITY_ORDER = Object.freeze(['P0', 'P1', 'P2']);

/** Deadline status buckets. */
export const DUE_STATUS = Object.freeze({
  OVERDUE: 'overdue',
  TODAY: 'today',
  UPCOMING: 'upcoming',
  NONE: 'none',
});

/* ------------------------------------------------------------------ *
 *  Shared small extractors (kept indistinguishable from prior inline)  *
 * ------------------------------------------------------------------ */

const HYPE_RE = /\b(revolutionary|game-?changer|world-?class|blazingly|cutting-?edge|next-?gen|groundbreaking|disruptive|10x|100x|ultra-)\b/i;

export function extractHeadings(md) {
  return md
    .split('\n')
    .map((line) => (/^(#{1,6})\s+(.+?)\s*$/.exec(line) || null))
    .filter(Boolean)
    .map((m) => ({ level: m[1].length, text: m[2].trim() }));
}

export function extractTasks(md) {
  return md
    .split('\n')
    .map((line) => (/^\s*[-*]\s+\[( |x|X)\]\s+(.+?)\s*$/.exec(line) || null))
    .filter(Boolean)
    .map((m) => ({ done: m[1].toLowerCase() === 'x', text: m[2].trim() }));
}

export function extractLinks(md) {
  const out = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let m;
  while ((m = re.exec(md)) !== null) out.push({ text: m[1].trim(), url: m[2].trim() });
  return out;
}

export function countFencedBlocks(md) {
  const fences = (md.match(/```/g) || []).length;
  return { fences, balanced: fences % 2 === 0, blocks: Math.floor(fences / 2) };
}

export function reviewNotes(md) {
  const words = md.split(/\s+/).filter(Boolean).length;
  const headings = extractHeadings(md);
  const tasks = extractTasks(md);
  const links = extractLinks(md);
  const fenced = countFencedBlocks(md);
  const hype = md.match(new RegExp(HYPE_RE.source, 'gi')) || [];
  const hasNext = /(next|todo|follow-?up|action item)/i.test(md);
  const checks = [
    { id: 'title', label: headings.some((h) => h.level === 1) ? 'Has H1 title' : 'Missing H1 title', pass: headings.some((h) => h.level === 1) },
    { id: 'tasks', label: tasks.length > 0 ? `${tasks.length} action items (${tasks.filter((t) => t.done).length} done)` : 'No action items', pass: tasks.length > 0 },
    { id: 'links', label: links.length > 0 ? `${links.length} links, all well-formed` : 'No links found', pass: links.every((l) => /^(https?:\/\/|\/)/.test(l.url)) },
    { id: 'fenced', label: fenced.balanced ? `${fenced.blocks} fenced blocks, balanced` : 'Unbalanced code fences', pass: fenced.balanced },
    { id: 'hype', label: hype.length === 0 ? 'Zero hype adjectives' : `Hype found: ${[...new Set(hype.map((h) => h.toLowerCase()))].join(', ')}`, pass: hype.length === 0 },
    { id: 'next', label: hasNext ? 'Next steps referenced' : 'No next steps referenced', pass: hasNext },
    { id: 'length', label: words >= 30 ? `${words} words` : `Only ${words} words (thin)`, pass: words >= 30 },
  ];
  const score = Math.round((checks.filter((c) => c.pass).length / checks.length) * 100);
  return { words, headings, tasks, links, fenced, checks, score };
}

/** Deterministic LCS unified-diff between two documents (line level). */
export function diffLines(a, b) {
  const A = a.split('\n');
  const B = b.split('\n');
  const m = A.length;
  const n = B.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const rows = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (A[i] === B[j]) { rows.push({ type: 'same', text: A[i] }); i += 1; j += 1; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { rows.push({ type: 'del', text: A[i] }); i += 1; }
    else { rows.push({ type: 'add', text: B[j] }); j += 1; }
  }
  while (i < m) { rows.push({ type: 'del', text: A[i] }); i += 1; }
  while (j < n) { rows.push({ type: 'add', text: B[j] }); j += 1; }
  return rows;
}

/* ------------------------------------------------------------------ *
 *  Action-Intelligence layer (new in v1.1.0)                          *
 * ------------------------------------------------------------------ */

/**
 * Parse leading priority marker from a task body, if present.
 * Supported forms: "P0:" / "P0" prefix, "[URGENT]", "🔥", "⚠️", "!!".
 * Returns { priority } where priority is P0|P1|P2|null.
 */
export function parsePriority(text) {
  const t = String(text || '');
  const m = /^\s*(?:P([0-2])\s*:?\s*|\*\*\[(URGENT|HIGH)\]\*\*\s*|\[(URGENT|HIGH|LOW)\]\s*)/i.exec(t);
  if (m) {
    if (m[1]) return { priority: `P${m[1]}` };
    const label = (m[2] || m[3] || '').toUpperCase();
    if (label === 'URGENT') return { priority: 'P0' };
    if (label === 'HIGH') return { priority: 'P1' };
    if (label === 'LOW') return { priority: 'P2' };
  }
  if (/^\s*🔥/.test(t)) return { priority: 'P0' };
  if (/^\s*⚠️|^\s*⚠/.test(t)) return { priority: 'P1' };
  if (/^\s*!!/.test(t)) return { priority: 'P0' };
  return { priority: null };
}

/**
 * Parse an @owner handle from the task body (first match).
 */
export function parseOwner(text) {
  const m = /@([a-z0-9][a-z0-9._-]{0,31})/i.exec(String(text || ''));
  return { owner: m ? m[1] : null };
}

/**
 * Parse a due/deadline indicator from a task body.
 * Supported forms (in order of preference):
 *   "due: 2026-12-05" / "due:2026-12-05"
 *   "due: 05 Dec 2026"
 *   "(due 2026-12-05)" / "[due 2026-12-05]"
 *   "by 2026-12-05"
 *   "⏰ 2026-12-05"
 * Returns { parsed, iso } where iso is a YYYY-MM-DD string or null.
 */
const ISO_RE = /(\d{4})-(\d{2})-(\d{2})/;
const DUE_ISO_RE = /(?:due\s*[:=]?\s*|by\s+|⏰\s*)(\d{4})-(\d{2})-(\d{2})/i;
const DUE_HUMAN_RE = /(?:due\s*[:=]?\s*|by\s+|⏰\s*)(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4})/i;
const MONTH_INDEX = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

export function parseDeadline(text) {
  const t = String(text || '');
  let m = DUE_ISO_RE.exec(t);
  if (m) {
    const iso = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    return { parsed: true, iso };
  }
  m = DUE_HUMAN_RE.exec(t);
  if (m) {
    const monIdx = MONTH_INDEX[m[2].slice(0, 3).toLowerCase()];
    if (monIdx !== undefined) {
      const iso = `${m[3]}-${String(monIdx + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
      return { parsed: true, iso };
    }
  }
  // Bare ISO date that isn't tied to a keyword — accept when it appears after a task marker.
  m = ISO_RE.exec(t);
  if (m) {
    const iso = `${m[1]}-${m[2]}-${m[3]}`;
    return { parsed: true, iso };
  }
  return { parsed: false, iso: null };
}

/**
 * Classify a deadline relative to a reference 'now' Date.
 * Buckets: overdue (competely past), today, upcoming (same-or-later),
 * none (no deadline). String-sortable ISO comparison keeps it deterministic.
 */
export function deadlineStatus(iso, now = new Date()) {
  if (!iso) return DUE_STATUS.NONE;
  let refIso;
  try {
    const y = now.getFullYear();
    const mo = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    refIso = `${y}-${mo}-${d}`;
  } catch {
    refIso = '';
  }
  if (!refIso) return DUE_STATUS.NONE;
  if (iso < refIso) return DUE_STATUS.OVERDUE;
  if (iso === refIso) return DUE_STATUS.TODAY;
  return DUE_STATUS.UPCOMING;
}

/** Human-friendly display label for a deadline status. */
export function dueLabel(status) {
  switch (status) {
    case DUE_STATUS.OVERDUE: return 'Overdue';
    case DUE_STATUS.TODAY: return 'Due today';
    case DUE_STATUS.UPCOMING: return 'Scheduled';
    default: return 'No deadline';
  }
}

/**
 * Build the action-intelligence model for a markdown buffer.
 * Returns { items, stats } where:
 *   items — per checkbox task enriched with { priority, owner, deadline:{iso,status,label} }
 *   stats — { total, done, open, overdue, dueToday, upcoming, byPriority }
 * The resulting items are deterministically rank-ordered first by done
 * (open first), then priority (P0<P1<P2), then nearest deadline.
 */
export function buildActionIntel(md, now = new Date()) {
  const base = extractTasks(md);
  const items = base.map((t) => {
    const { priority } = parsePriority(t.text);
    const { owner } = parseOwner(t.text);
    const { iso } = parseDeadline(t.text);
    const status = deadlineStatus(iso, now);
    return {
      done: t.done,
      text: t.text,
      priority,
      owner,
      deadline: { iso, status, label: dueLabel(status) },
    };
  });

  const rank = (a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const pa = a.priority ? PRIORITY_ORDER.indexOf(a.priority) : PRIORITY_ORDER.length;
    const pb = b.priority ? PRIORITY_ORDER.indexOf(b.priority) : PRIORITY_ORDER.length;
    if (pa !== pb) return pa - pb;
    if (a.deadline.iso && b.deadline.iso) return a.deadline.iso < b.deadline.iso ? -1 : a.deadline.iso > b.deadline.iso ? 1 : 0;
    if (a.deadline.iso) return -1;
    if (b.deadline.iso) return 1;
    return 0;
  };
  items.sort(rank);

  const byPriority = { P0: 0, P1: 0, P2: 0, NONE: 0 };
  let overdue = 0;
  let dueToday = 0;
  let upcoming = 0;
  for (const it of items) {
    const k = it.priority || 'NONE';
    byPriority[k] += 1;
    if (it.done) continue; // only open work is actionable in the radar
    if (it.deadline.status === DUE_STATUS.OVERDUE) overdue += 1;
    else if (it.deadline.status === DUE_STATUS.TODAY) dueToday += 1;
    else if (it.deadline.status === DUE_STATUS.UPCOMING) upcoming += 1;
  }

  const stats = {
    total: items.length,
    done: items.filter((it) => it.done).length,
    open: items.filter((it) => !it.done).length,
    overdue,
    dueToday,
    upcoming,
    byPriority,
  };
  return { items, stats };
}