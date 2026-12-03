import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  NOTES_DEEP_LINK_VERSION,
  NOTES_LEFT_TABS,
  NOTES_RIGHT_TABS,
  parseNotesDeepLink,
  buildNotesDeepLink,
} from '../src/utils/notesDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('notesDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'notesDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'notes-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server notes deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(NOTES_DEEP_LINK_VERSION, '1.0.1');
});

test('parseNotesDeepLink validates left and right tab ranges with safe defaults', () => {
  assert.deepEqual(parseNotesDeepLink('?left=1&right=2'), { left: 1, right: 2 });
  assert.deepEqual(parseNotesDeepLink('?left=9&right=9'), { left: 0, right: 0 });
  assert.deepEqual(parseNotesDeepLink(''), { left: 0, right: 0 });
  assert.deepEqual([...NOTES_LEFT_TABS], [0, 1]);
  assert.deepEqual([...NOTES_RIGHT_TABS], [0, 1, 2, 3, 4]);
});

test('buildNotesDeepLink emits only non-default validated params', () => {
  assert.equal(buildNotesDeepLink('http://127.0.0.1:3000', '/tools/notes-reviewer', { left: 1, right: 2 }), 'http://127.0.0.1:3000/tools/notes-reviewer?left=1&right=2');
  assert.equal(buildNotesDeepLink('http://x', '/w', { left: 9, right: 9 }), 'http://x/w');
  assert.equal(buildNotesDeepLink('http://x', '/w', { left: 0, right: 0 }), 'http://x/w');
});
