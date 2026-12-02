import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  POD_ROUTER_DEEP_LINK_VERSION,
  POD_SCENARIOS,
  POD_OBJECTIVES,
  parsePodRouterDeepLink,
  buildPodRouterDeepLink,
} from '../src/utils/podRouterDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('podRouterDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'podRouterDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'pod-router-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server pod router deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(POD_ROUTER_DEEP_LINK_VERSION, '2.5.1');
});

test('parsePodRouterDeepLink validates scenario and objective', () => {
  assert.deepEqual(parsePodRouterDeepLink('?preset=uk-hoodie-balanced&objective=fastest'), { preset: 'uk-hoodie-balanced', objective: 'fastest' });
  assert.deepEqual(parsePodRouterDeepLink('?preset=xx&objective=xx'), { preset: 'us-apparel', objective: null });
  assert.deepEqual(parsePodRouterDeepLink(''), { preset: 'us-apparel', objective: null });
  assert.deepEqual([...POD_SCENARIOS], ['us-apparel', 'eu-framed-art', 'au-poster-pack', 'uk-hoodie-balanced']);
  assert.deepEqual([...POD_OBJECTIVES], ['lowest-cost', 'fastest', 'zero-tariff']);
});

test('buildPodRouterDeepLink emits only non-default validated params', () => {
  assert.equal(buildPodRouterDeepLink('http://127.0.0.1:3000', '/tools/pod-smart-router', { preset: 'uk-hoodie-balanced', objective: 'fastest' }), 'http://127.0.0.1:3000/tools/pod-smart-router?preset=uk-hoodie-balanced&objective=fastest');
  assert.equal(buildPodRouterDeepLink('http://x', '/w', { preset: 'xx', objective: 'xx' }), 'http://x/w');
  assert.equal(buildPodRouterDeepLink('http://x', '/w', { preset: 'us-apparel', objective: null }), 'http://x/w');
});
