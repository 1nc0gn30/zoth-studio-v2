import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PRINTIFY_DEEP_LINK_VERSION,
  PRINTIFY_BLUEPRINTS,
  PRINTIFY_CHANNELS,
  parsePrintifyDeepLink,
  buildPrintifyDeepLink,
} from '../src/utils/printifyDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('printifyDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'printifyDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'printify-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server printify deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(PRINTIFY_DEEP_LINK_VERSION, '2.5.1');
});

test('parsePrintifyDeepLink validates blueprint and channel with defaults', () => {
  assert.deepEqual(parsePrintifyDeepLink('?bp=sherpa-blanket&channel=etsy'), { bp: 'sherpa-blanket', channel: 'etsy' });
  assert.deepEqual(parsePrintifyDeepLink('?bp=xx&channel=xx'), { bp: 'bc-3001', channel: 'direct' });
  assert.deepEqual(parsePrintifyDeepLink(''), { bp: 'bc-3001', channel: 'direct' });
  assert.deepEqual([...PRINTIFY_BLUEPRINTS], ['bc-3001', 'gildan-18500', 'ceramic-mug-11oz', 'matte-poster-18x24', 'sherpa-blanket']);
  assert.deepEqual([...PRINTIFY_CHANNELS], ['direct', 'shopify', 'etsy']);
});

test('buildPrintifyDeepLink emits only non-default validated params', () => {
  assert.equal(buildPrintifyDeepLink('http://127.0.0.1:3000', '/tools/printify-connector', { bp: 'sherpa-blanket', channel: 'etsy' }), 'http://127.0.0.1:3000/tools/printify-connector?bp=sherpa-blanket&channel=etsy');
  assert.equal(buildPrintifyDeepLink('http://x', '/w', { bp: 'xx', channel: 'xx' }), 'http://x/w');
  assert.equal(buildPrintifyDeepLink('http://x', '/w', { bp: 'bc-3001', channel: 'direct' }), 'http://x/w');
});
