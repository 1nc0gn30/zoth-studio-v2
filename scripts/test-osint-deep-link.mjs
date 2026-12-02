import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  OSINT_DEEP_LINK_VERSION,
  OSINT_PIVOTS,
  parseOsintDeepLink,
  buildOsintDeepLink,
} from '../src/utils/osintDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('osintDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'osintDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'osint-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server osint deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(OSINT_DEEP_LINK_VERSION, '2.5.1');
});

test('parseOsintDeepLink validates pivot with ct default', () => {
  assert.deepEqual(parseOsintDeepLink('?pivot=rdap'), { pivot: 'rdap' });
  assert.deepEqual(parseOsintDeepLink('?pivot=xx'), { pivot: 'ct' });
  assert.deepEqual(parseOsintDeepLink(''), { pivot: 'ct' });
  assert.deepEqual([...OSINT_PIVOTS], ['ct', 'doh', 'rdap', 'github', 'headers']);
});

test('buildOsintDeepLink emits only non-default validated params', () => {
  assert.equal(buildOsintDeepLink('http://127.0.0.1:3000', '/tools/osint-scout-skill', { pivot: 'rdap' }), 'http://127.0.0.1:3000/tools/osint-scout-skill?pivot=rdap');
  assert.equal(buildOsintDeepLink('http://x', '/w', { pivot: 'xx' }), 'http://x/w');
  assert.equal(buildOsintDeepLink('http://x', '/w', { pivot: 'ct' }), 'http://x/w');
});
