import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PRODUCT_HUNT_DEEP_LINK_VERSION,
  PRODUCT_HUNT_CHECKS,
  PRODUCT_HUNT_DEFAULT_CHECKS,
  parseProductHuntDeepLink,
  buildProductHuntDeepLink,
} from '../src/utils/productHuntDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('productHuntDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'productHuntDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'product-hunt-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server product-hunt deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(PRODUCT_HUNT_DEEP_LINK_VERSION, '1.1.1');
});

test('parseProductHuntDeepLink validates checklist with defaults', () => {
  assert.deepEqual(parseProductHuntDeepLink('?checks=gallery-1270x760,demo-video').checks, ['gallery-1270x760', 'demo-video']);
  assert.deepEqual(parseProductHuntDeepLink('?checks=xx,demo-video,xx').checks, ['demo-video']);
  assert.deepEqual(parseProductHuntDeepLink('?checks=').checks, []);
  assert.deepEqual(parseProductHuntDeepLink('').checks, [...PRODUCT_HUNT_DEFAULT_CHECKS]);
  assert.deepEqual([...PRODUCT_HUNT_CHECKS], ['gallery-1270x760', 'thumb-240x240', 'demo-video', 'maker-comment', 'schedule-pt', 'makers-linked']);
});

test('buildProductHuntDeepLink emits only non-default validated params', () => {
  assert.equal(buildProductHuntDeepLink('http://127.0.0.1:3000', '/tools/producthunt-connector', { checks: ['gallery-1270x760', 'demo-video'] }), 'http://127.0.0.1:3000/tools/producthunt-connector?checks=gallery-1270x760%2Cdemo-video');
  assert.equal(buildProductHuntDeepLink('http://x', '/w', { checks: ['xx'] }), 'http://x/w');
  assert.equal(buildProductHuntDeepLink('http://x', '/w', { checks: [...PRODUCT_HUNT_DEFAULT_CHECKS] }), 'http://x/w');
});
