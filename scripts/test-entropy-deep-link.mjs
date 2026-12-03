import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ENTROPY_DEEP_LINK_VERSION,
  ENTROPY_TABS,
  ENTROPY_SAMPLES,
  parseEntropyDeepLink,
  buildEntropyDeepLink,
} from '../src/utils/entropyDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('entropyDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'entropyDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'entropy-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server entropy deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(ENTROPY_DEEP_LINK_VERSION, '2.5.1');
});

test('parseEntropyDeepLink validates tab and sample with safe defaults', () => {
  assert.deepEqual(parseEntropyDeepLink('?tab=1&sample=3'), { tab: 1, sample: 3 });
  assert.deepEqual(parseEntropyDeepLink('?tab=9&sample=9'), { tab: 0, sample: 0 });
  assert.deepEqual(parseEntropyDeepLink(''), { tab: 0, sample: 0 });
  assert.deepEqual([...ENTROPY_TABS], [0, 1, 2, 3]);
  assert.deepEqual([...ENTROPY_SAMPLES], [0, 1, 2, 3]);
});

test('buildEntropyDeepLink emits only non-default validated params', () => {
  assert.equal(buildEntropyDeepLink('http://127.0.0.1:3000', '/tools/payload-entropy-studio', { tab: 1, sample: 3 }), 'http://127.0.0.1:3000/tools/payload-entropy-studio?tab=1&sample=3');
  assert.equal(buildEntropyDeepLink('http://x', '/w', { tab: 9, sample: 9 }), 'http://x/w');
  assert.equal(buildEntropyDeepLink('http://x', '/w', { tab: 0, sample: 0 }), 'http://x/w');
});
