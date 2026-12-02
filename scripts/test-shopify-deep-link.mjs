import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SHOPIFY_DEEP_LINK_VERSION,
  SHOPIFY_PRESETS,
  SHOPIFY_OPS,
  SHOPIFY_DEFAULT_PRESET,
  parseShopifyDeepLink,
  buildShopifyDeepLink,
} from '../src/utils/shopifyDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('shopifyDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'shopifyDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'shopify-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server shopify deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(SHOPIFY_DEEP_LINK_VERSION, '2.5.1');
});

test('parseShopifyDeepLink validates preset and op with defaults', () => {
  assert.deepEqual(parseShopifyDeepLink('?preset=heavyweight-hoodie&op=inventorySetQuantities'), { preset: 'heavyweight-hoodie', op: 'inventorySetQuantities' });
  assert.deepEqual(parseShopifyDeepLink('?preset=xx&op=yy'), { preset: 'japandi-poster', op: 'productCreate' });
  assert.deepEqual(parseShopifyDeepLink(''), { preset: 'japandi-poster', op: 'productCreate' });
  assert.equal(SHOPIFY_DEFAULT_PRESET, 'japandi-poster');
  assert.equal(SHOPIFY_PRESETS.length, 3);
});

test('buildShopifyDeepLink emits only non-default validated params', () => {
  assert.equal(buildShopifyDeepLink('http://127.0.0.1:3000', '/tools/shopify-connector', { preset: 'ceramic-mug-set', op: 'productsSearch' }), 'http://127.0.0.1:3000/tools/shopify-connector?preset=ceramic-mug-set&op=productsSearch');
  assert.equal(buildShopifyDeepLink('http://x', '/w', { preset: 'xx', op: 'yy' }), 'http://x/w');
  assert.equal(buildShopifyDeepLink('http://x', '/w', { preset: 'japandi-poster', op: 'productCreate' }), 'http://x/w');
});
