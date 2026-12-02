import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  REGEX_DROID_DEEP_LINK_VERSION,
  REGEX_DROID_PRESETS,
  REGEX_DROID_TABS,
  REGEX_DROID_DEFAULT_PRESET,
  parseRegexDroidDeepLink,
  buildRegexDroidDeepLink,
} from '../src/utils/regexDroidDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('regexDroidDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'regexDroidDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'regex-droid-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server regex-droid deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(REGEX_DROID_DEEP_LINK_VERSION, '1.0.1');
});

test('parseRegexDroidDeepLink validates preset and tab with defaults', () => {
  assert.deepEqual(parseRegexDroidDeepLink('?preset=ipv4&tab=ast'), { preset: 'ipv4', tab: 1 });
  assert.deepEqual(parseRegexDroidDeepLink('?preset=xx&tab=xx'), { preset: 'email', tab: 0 });
  assert.deepEqual(parseRegexDroidDeepLink(''), { preset: 'email', tab: 0 });
  assert.equal(REGEX_DROID_DEFAULT_PRESET, 'email');
  assert.equal(REGEX_DROID_PRESETS.length, 8);
});

test('buildRegexDroidDeepLink emits only non-default validated params', () => {
  assert.equal(buildRegexDroidDeepLink('http://127.0.0.1:3000', '/tools/regex-droid-builder', { preset: 'redos_vulnerable', tab: 2 }), 'http://127.0.0.1:3000/tools/regex-droid-builder?preset=redos_vulnerable&tab=export');
  assert.equal(buildRegexDroidDeepLink('http://x', '/w', { preset: 'xx', tab: 9 }), 'http://x/w');
  assert.equal(buildRegexDroidDeepLink('http://x', '/w', { preset: 'email', tab: 0 }), 'http://x/w');
});
