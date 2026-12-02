import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  POLYGLOT_DEEP_LINK_VERSION,
  POLYGLOT_FRAMEWORKS,
  parsePolyglotDeepLink,
  buildPolyglotDeepLink,
} from '../src/utils/polyglotDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('polyglotDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'polyglotDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'polyglot-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server polyglot deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(POLYGLOT_DEEP_LINK_VERSION, '2.5.1');
});

test('parsePolyglotDeepLink validates framework with astro default', () => {
  assert.deepEqual(parsePolyglotDeepLink('?fw=sveltekit'), { fw: 'sveltekit' });
  assert.deepEqual(parsePolyglotDeepLink('?fw=xx'), { fw: 'astro' });
  assert.deepEqual(parsePolyglotDeepLink(''), { fw: 'astro' });
  assert.equal(POLYGLOT_FRAMEWORKS.length, 10);
  assert.ok(POLYGLOT_FRAMEWORKS.indexOf('tauri') !== -1);
});

test('buildPolyglotDeepLink emits only non-default validated params', () => {
  assert.equal(buildPolyglotDeepLink('http://127.0.0.1:3000', '/tools/polyglot-framework-exporter', { fw: 'sveltekit' }), 'http://127.0.0.1:3000/tools/polyglot-framework-exporter?fw=sveltekit');
  assert.equal(buildPolyglotDeepLink('http://x', '/w', { fw: 'xx' }), 'http://x/w');
  assert.equal(buildPolyglotDeepLink('http://x', '/w', { fw: 'astro' }), 'http://x/w');
});
