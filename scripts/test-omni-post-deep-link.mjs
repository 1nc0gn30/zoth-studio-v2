import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  OMNIPOST_DEEP_LINK_VERSION,
  OMNIPOST_PLATFORMS,
  parseOmniPostDeepLink,
  buildOmniPostDeepLink,
} from '../src/utils/omniPostDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('omniPostDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'omniPostDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'omni-post-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server omni-post deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(OMNIPOST_DEEP_LINK_VERSION, '2.5.1');
});

test('parseOmniPostDeepLink validates platform with x default', () => {
  assert.deepEqual(parseOmniPostDeepLink('?platform=bluesky'), { platform: 'bluesky' });
  assert.deepEqual(parseOmniPostDeepLink('?platform=xx'), { platform: 'x' });
  assert.deepEqual(parseOmniPostDeepLink(''), { platform: 'x' });
  assert.deepEqual([...OMNIPOST_PLATFORMS], ['x', 'linkedin', 'bluesky', 'json']);
});

test('buildOmniPostDeepLink emits only non-default validated params', () => {
  assert.equal(buildOmniPostDeepLink('http://127.0.0.1:3000', '/tools/omnipost-social-engine', { platform: 'bluesky' }), 'http://127.0.0.1:3000/tools/omnipost-social-engine?platform=bluesky');
  assert.equal(buildOmniPostDeepLink('http://x', '/w', { platform: 'xx' }), 'http://x/w');
  assert.equal(buildOmniPostDeepLink('http://x', '/w', { platform: 'x' }), 'http://x/w');
});
