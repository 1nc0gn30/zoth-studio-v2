import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ROBOTS_TXT_DEEP_LINK_VERSION,
  ROBOTS_TXT_PRESETS,
  ROBOTS_TXT_DEFAULT_PRESET,
  ROBOTS_TXT_MAX_PATH,
  sanitizeRobotsPath,
  parseRobotsTxtDeepLink,
  buildRobotsTxtDeepLink,
} from '../src/utils/robotsTxtDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('robotsTxtDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'robotsTxtDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'robots-txt-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server robots-txt deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(ROBOTS_TXT_DEEP_LINK_VERSION, '1.0.1');
});

test('parseRobotsTxtDeepLink validates preset and path with defaults', () => {
  assert.deepEqual(parseRobotsTxtDeepLink('?preset=strict&path=/admin/'), { preset: 'strict', path: '/admin/' });
  assert.deepEqual(parseRobotsTxtDeepLink('?preset=xx&path=evil'), { preset: 'ai-welcome', path: null });
  assert.deepEqual(parseRobotsTxtDeepLink(''), { preset: 'ai-welcome', path: null });
  assert.equal(ROBOTS_TXT_MAX_PATH, 200);
  assert.equal(parseRobotsTxtDeepLink('?path=' + 'x'.repeat(300)).path, null);
});

test('buildRobotsTxtDeepLink emits only non-default validated params', () => {
  assert.equal(buildRobotsTxtDeepLink('http://127.0.0.1:3000', '/tools/robots-txt-auditor', { preset: 'strict', path: '/admin/' }), 'http://127.0.0.1:3000/tools/robots-txt-auditor?preset=strict&path=%2Fadmin%2F');
  assert.equal(buildRobotsTxtDeepLink('http://x', '/w', { preset: 'xx', path: 'evil' }), 'http://x/w');
  assert.equal(buildRobotsTxtDeepLink('http://x', '/w', { preset: 'ai-welcome', path: '/' }), 'http://x/w');
});

test('sanitizeRobotsPath enforces leading slash and strips controls', () => {
  assert.equal(sanitizeRobotsPath('/ok/path?q=1'), '/ok/path?q=1');
  assert.equal(sanitizeRobotsPath('nope'), '');
  assert.equal(sanitizeRobotsPath('/a\nb'), '/ab');
});
