import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SOVEREIGN_BRIDGE_DEEP_LINK_VERSION,
  SOVEREIGN_BRIDGE_CHANNELS,
  SOVEREIGN_BRIDGE_DEFAULT_CHANNEL,
  parseSovereignBridgeDeepLink,
  buildSovereignBridgeDeepLink,
} from '../src/utils/sovereignBridgeDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('sovereignBridgeDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'sovereignBridgeDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'sovereign-bridge-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server sovereign-bridge deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(SOVEREIGN_BRIDGE_DEEP_LINK_VERSION, '0.1.1');
});

test('parseSovereignBridgeDeepLink validates channel with defaults', () => {
  assert.deepEqual(parseSovereignBridgeDeepLink('?channel=matrix'), { channel: 'matrix' });
  assert.deepEqual(parseSovereignBridgeDeepLink('?channel=xx'), { channel: 'signal' });
  assert.deepEqual(parseSovereignBridgeDeepLink(''), { channel: 'signal' });
  assert.equal(SOVEREIGN_BRIDGE_DEFAULT_CHANNEL, 'signal');
  assert.equal(SOVEREIGN_BRIDGE_CHANNELS.length, 5);
});

test('buildSovereignBridgeDeepLink emits only non-default validated params', () => {
  assert.equal(buildSovereignBridgeDeepLink('http://127.0.0.1:3000', '/tools/sovereign-agent-bridge', { channel: 'telegram' }), 'http://127.0.0.1:3000/tools/sovereign-agent-bridge?channel=telegram');
  assert.equal(buildSovereignBridgeDeepLink('http://x', '/w', { channel: 'xx' }), 'http://x/w');
  assert.equal(buildSovereignBridgeDeepLink('http://x', '/w', { channel: 'signal' }), 'http://x/w');
});
