import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  NOTES_ENGINE_VERSION,
  extractHeadings,
  extractTasks,
  extractLinks,
  countFencedBlocks,
  reviewNotes,
  diffLines,
  parsePriority,
  parseOwner,
  parseDeadline,
  deadlineStatus,
  dueLabel,
  buildActionIntel,
  applyTriage,
  filterTriage,
  triageStats,
  buildHandoff,
  TRIAGE_STATUS,
  PRIORITY_ORDER,
  DUE_STATUS,
} from '../src/utils/notesEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const FIXED_NOW = new Date('2026-12-05T12:00:00Z');

test('notesEngine is pure and versioned', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'notesEngine.js')).toString('utf8');
  assert.doesNotMatch(src, /\beval\s*\(/);
  assert.doesNotMatch(src, /\bnew\s+Function\b/);
  assert.doesNotMatch(src, /\bMath\.random\s*\(/);
  assert.doesNotMatch(src, /\bdocument\./);
  assert.equal(NOTES_ENGINE_VERSION, '1.2.0');
});

test('extractHeadings captures level and text', () => {
  const md = '# One\n## Two\n### Three\nplain\n# 4\n';
  const out = extractHeadings(md);
  assert.deepEqual(out.map((h) => h.level), [1, 2, 3, 1]);
  assert.deepEqual(out.map((h) => h.text), ['One', 'Two', 'Three', '4']);
});

test('extractTasks honors [ ] / [x] / [X]', () => {
  const md = '- [ ] open\n- [x] done\n* [X] upper\n- not a task\n';
  const out = extractTasks(md);
  assert.equal(out.length, 3);
  assert.equal(out[0].done, false);
  assert.equal(out[1].done, true);
  assert.equal(out[2].done, true);
  assert.equal(out[2].text, 'upper');
});

test('extractLinks collects markdown links only', () => {
  const md = '[Home](https://zoth.nullai.tech) and [local](/workstations/notes-reviewer) and [bad]() here';
  const out = extractLinks(md);
  assert.equal(out.length, 2);
  assert.equal(out[0].url, 'https://zoth.nullai.tech');
  assert.equal(out[1].url, '/workstations/notes-reviewer');
});

test('countFencedBlocks balances fences', () => {
  assert.deepEqual(countFencedBlocks('```\ncode\n```\n```js\nx\n```'), { fences: 4, balanced: true, blocks: 2 });
  assert.equal(countFencedBlocks('```\nopen').balanced, false);
});

test('reviewNotes scores 7-point synthesis deterministically', () => {
  const good = '# Title\n\n- [ ] do thing\n- [x] done\n\n[Link](https://example.com) next steps\n\n```\ncode\n```\n' + 'word '.repeat(40);
  const r = reviewNotes(good);
  assert.equal(r.checks.length, 7);
  assert.ok(r.score > 0);
  assert.equal(r.score, 100);
  // Missing H1 drops the check.
  const noTitle = reviewNotes('solo paragraph\n' + 'word '.repeat(40));
  assert.equal(noTitle.checks[0].pass, false);
});

test('diffLines produces a zero-positive LCS diff', () => {
  const rows = diffLines('a\nb\nc', 'a\nx\nc');
  const adds = rows.filter((r) => r.type === 'add').map((r) => r.text);
  const dels = rows.filter((r) => r.type === 'del').map((r) => r.text);
  assert.deepEqual(adds, ['x']);
  assert.deepEqual(dels, ['b']);
  assert.deepEqual(diffLines('same', 'same'), [{ type: 'same', text: 'same' }]);
});

test('parsePriority recognizes marker forms', () => {
  assert.equal(parsePriority('P0: ship now').priority, 'P0');
  assert.equal(parsePriority('P1 audit').priority, 'P1');
  assert.equal(parsePriority('P2 later').priority, 'P2');
  assert.equal(parsePriority('[URGENT] fire drill').priority, 'P0');
  assert.equal(parsePriority('[HIGH] deploy').priority, 'P1');
  assert.equal(parsePriority('🔥 burning').priority, 'P0');
  assert.equal(parsePriority('⚠️ watch this').priority, 'P1');
  assert.equal(parsePriority('!! flag').priority, 'P0');
  assert.equal(parsePriority('plain task').priority, null);
});

test('parseOwner extracts the first @handle', () => {
  assert.equal(parseOwner('deploy to @neal by noon').owner, 'neal');
  assert.equal(parseOwner('sync with @antigravity and @muse').owner, 'antigravity');
  assert.equal(parseOwner('no owner here').owner, null);
});

test('parseDeadline handles ISO, human, and bare dates', () => {
  assert.equal(parseDeadline('due: 2026-12-05').iso, '2026-12-05');
  assert.equal(parseDeadline('due:2026-12-08').iso, '2026-12-08');
  assert.equal(parseDeadline('by 2026-12-09').iso, '2026-12-09');
  assert.equal(parseDeadline('⏰ 2026-12-10').iso, '2026-12-10');
  assert.equal(parseDeadline('due: 06 Dec 2026').iso, '2026-12-06');
  assert.equal(parseDeadline('2026-12-11').iso, '2026-12-11');
  assert.equal(parseDeadline('no deadline here').parsed, false);
  assert.equal(parseDeadline('no deadline here').iso, null);
});

test('deadlineStatus buckets relative to a reference date', () => {
  assert.equal(deadlineStatus('2026-12-04', FIXED_NOW), DUE_STATUS.OVERDUE);
  assert.equal(deadlineStatus('2026-12-05', FIXED_NOW), DUE_STATUS.TODAY);
  assert.equal(deadlineStatus('2026-12-06', FIXED_NOW), DUE_STATUS.UPCOMING);
  assert.equal(deadlineStatus(null, FIXED_NOW), DUE_STATUS.NONE);
});

test('dueLabel humanizes status', () => {
  assert.equal(dueLabel(DUE_STATUS.OVERDUE), 'Overdue');
  assert.equal(dueLabel(DUE_STATUS.TODAY), 'Due today');
  assert.equal(dueLabel(DUE_STATUS.UPCOMING), 'Scheduled');
  assert.equal(dueLabel(DUE_STATUS.NONE), 'No deadline');
});

test('buildActionIntel ranks open>priority>deadline and rolls stats', () => {
  const md = [
    '# Fleet Sync',
    '- [ ] P0: shard sync due: 2026-12-04 @neal',
    '- [ ] P1: audit due: 2026-12-06 @muse',
    '- [ ] P2: polish notes @antigravity',
    '- [x] P1: sealed done 2026-12-02 @muse',
    '- [ ] plain no meta',
  ].join('\n');
  const { items, stats } = buildActionIntel(md, FIXED_NOW);

  assert.equal(items.length, 5);
  // Open items come before done; P0 first among equals of open.
  assert.equal(items[0].done, false);
  assert.equal(items[0].priority, 'P0');
  assert.equal(items[0].deadline.status, DUE_STATUS.OVERDUE);
  assert.equal(items[0].owner, 'neal');
  // All items retained original text.
  assert.ok(items.some((it) => it.text === 'plain no meta'));

  assert.equal(stats.total, 5);
  assert.equal(stats.done, 1);
  assert.equal(stats.open, 4);
  assert.equal(stats.overdue, 1);
  assert.equal(stats.dueToday, 0);
  assert.equal(stats.upcoming, 1);
  assert.deepEqual(stats.byPriority, { P0: 1, P1: 2, P2: 1, NONE: 1 });
});

test('PRIORITY_ORDER is stable P0<P1<P2', () => {
  assert.deepEqual([...PRIORITY_ORDER], ['P0', 'P1', 'P2']);
});

test('applyTriage merges decisions, defaults to open/done, and is non-mutating', () => {
  const md = '- [ ] P0: shard sync @neal\n- [x] done thing\n- [ ] deferred one';
  const { items } = buildActionIntel(md, FIXED_NOW);
  const find = (text) => items.find((i) => i.text === text);
  const decisions = { 'deferred one': TRIAGE_STATUS.DEFER };
  const out = applyTriage(items, decisions);
  const ofind = (text) => out.find((i) => i.text === text);
  // Defaults.
  assert.equal(ofind('P0: shard sync @neal').triage, TRIAGE_STATUS.OPEN); // unchecked, not in decisions
  assert.equal(ofind('done thing').triage, TRIAGE_STATUS.DONE);           // checked
  assert.equal(ofind('deferred one').triage, TRIAGE_STATUS.DEFER);        // decision override
  // Override an open item to DROP.
  const dropped = applyTriage(items, { 'P0: shard sync @neal': TRIAGE_STATUS.DROP });
  assert.equal(dropped.find((i) => i.text === 'P0: shard sync @neal').triage, TRIAGE_STATUS.DROP);
  // Source untouched + original text preserved.
  assert.ok(!('triage' in find('P0: shard sync @neal')));
  assert.equal(find('P0: shard sync @neal').text, 'P0: shard sync @neal');
  // Original task text is untouched by triage (only a spread clone is annotated).
  assert.equal(items.length, out.length);
});

test('filterTriage constrains each axis independently and pures', () => {
  const md = [
    '- [ ] P0: a @neal due: 2026-12-04',
    '- [ ] P1: b @muse due: 2026-12-06',
    '- [ ] P2: c @neal',
    '- [x] done @muse',
  ].join('\n');
  const { items } = buildActionIntel(md, FIXED_NOW);
  assert.equal(filterTriage(items, {}).length, 4);
  assert.deepEqual(filterTriage(items, { owner: 'neal' }).map((i) => i.priority), ['P0', 'P2']);
  assert.deepEqual(filterTriage(items, { priority: 'P1' }).map((i) => i.owner), ['muse']);
  const triaged = applyTriage(items, { 'P1: b @muse due: 2026-12-06': TRIAGE_STATUS.DONE });
  assert.equal(filterTriage(triaged, { triage: TRIAGE_STATUS.DONE }).length, 2);
  // Exclude axis removes whole buckets (e.g. hide dropped).
  const withDrop = applyTriage(items, { 'P0: a @neal due: 2026-12-04': TRIAGE_STATUS.DROP });
  assert.equal(filterTriage(withDrop, { exclude: [TRIAGE_STATUS.DROP] }).length, 3);
  assert.equal(filterTriage(withDrop, { exclude: [TRIAGE_STATUS.DROP] }).find((i) => i.text === 'P0: a @neal due: 2026-12-04'), undefined);
});

test('triageStats rolls all four buckets + total', () => {
  const items = [
    { triage: TRIAGE_STATUS.OPEN },
    { triage: TRIAGE_STATUS.OPEN },
    { triage: TRIAGE_STATUS.DEFER },
    { triage: TRIAGE_STATUS.DROP },
    { triage: TRIAGE_STATUS.DONE },
  ];
  assert.deepEqual(triageStats(items), { open: 2, defer: 1, drop: 1, done: 1, total: 5 });
});

test('buildHandoff groups by @owner, orders open-first, drops dropped items, emits copyable markdown', () => {
  const items = [
    { triage: TRIAGE_STATUS.OPEN, owner: 'neal', priority: 'P0', deadline: { iso: '2026-12-04' }, text: 'shard sync' },
    { triage: TRIAGE_STATUS.DONE, owner: 'muse', priority: 'P1', deadline: { iso: '2026-12-02' }, text: 'sealed' },
    { triage: TRIAGE_STATUS.DEFER, owner: 'muse', priority: 'P1', deadline: { iso: null }, text: 'polish docs' },
    { triage: TRIAGE_STATUS.DROP, owner: 'antigravity', priority: 'P2', deadline: { iso: null }, text: 'drop me' },
    { triage: TRIAGE_STATUS.OPEN, owner: null, priority: null, deadline: { iso: null }, text: 'unassigned task' },
  ];
  const ref = new Date('2026-12-05T00:00:00Z');
  const { markdown, stats, groups } = buildHandoff(items, ref);
  // Stats reflect every item.
  assert.deepEqual(stats, { open: 2, defer: 1, drop: 1, done: 1, total: 5 });
  // Groups: 3 buckets (antigravity has only a dropped item but still its own header).
  assert.equal(groups.length, 4); // @neal, @muse, @antigravity, unassigned
  assert.ok(markdown.includes('# Notes Triage Handoff — 2026-12-05'));
  assert.ok(markdown.includes('Open 2 · Deferred 1 · Dropped 1 · Done 1'));
  // Dropped item is suppressed from the actionable lines.
  assert.ok(!markdown.includes('drop me'));
  // Owner headers present.
  assert.ok(markdown.includes('## @neal'));
  assert.ok(markdown.includes('## @muse'));
  assert.ok(markdown.includes('## unassigned'));
  // Open P0 line carries icon + priority + due.
  assert.ok(markdown.includes('- [ ] P0 · shard sync · due 2026-12-04'));
  assert.ok(markdown.includes('- [x] P1 · sealed · due 2026-12-02'));
  assert.ok(markdown.includes('- [~] P1 · polish docs'));
});