import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  POD_DEEP_LINK_VERSION,
  POD_PRODUCT_PRESETS,
  parsePodMarginDeepLink,
  buildPodMarginDeepLink,
} from '../src/utils/podMarginDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('podMarginDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'podMarginDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'pod-margin-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server pod margin deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(POD_DEEP_LINK_VERSION, '2.5.1');
});

test('parsePodMarginDeepLink validates preset with default first preset', () => {
  assert.deepEqual(parsePodMarginDeepLink('?preset=ceramic-mug-15oz'), { preset: 'ceramic-mug-15oz' });
  assert.deepEqual(parsePodMarginDeepLink('?preset=xx'), { preset: 'cc-1717-tee' });
  assert.deepEqual(parsePodMarginDeepLink(''), { preset: 'cc-1717-tee' });
  assert.deepEqual([...POD_PRODUCT_PRESETS], ['cc-1717-tee', 'japandi-poster-18x24', 'heavy-hoodie-18500', 'ceramic-mug-15oz']);
});

test('buildPodMarginDeepLink emits only non-default validated params', () => {
  assert.equal(buildPodMarginDeepLink('http://127.0.0.1:3000', '/tools/pod-margin-sentinel', { preset: 'ceramic-mug-15oz' }), 'http://127.0.0.1:3000/tools/pod-margin-sentinel?preset=ceramic-mug-15oz');
  assert.equal(buildPodMarginDeepLink('http://x', '/w', { preset: 'xx' }), 'http://x/w');
  assert.equal(buildPodMarginDeepLink('http://x', '/w', { preset: 'cc-1717-tee' }), 'http://x/w');
});
