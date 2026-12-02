import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  REALITY_SHADER_DEEP_LINK_VERSION,
  REALITY_SHADER_REALITIES,
  REALITY_SHADER_TABS,
  REALITY_SHADER_DEFAULT_REALITY,
  parseRealityShaderDeepLink,
  buildRealityShaderDeepLink,
} from '../src/utils/realityShaderDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('realityShaderDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'realityShaderDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'reality-shader-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server reality-shader deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(REALITY_SHADER_DEEP_LINK_VERSION, '3.4.1');
});

test('parseRealityShaderDeepLink validates reality and tab with defaults', () => {
  assert.deepEqual(parseRealityShaderDeepLink('?reality=matrix&tab=css'), { reality: 'matrix', tab: 2 });
  assert.deepEqual(parseRealityShaderDeepLink('?reality=xx&tab=xx'), { reality: 'gold', tab: 0 });
  assert.deepEqual(parseRealityShaderDeepLink(''), { reality: 'gold', tab: 0 });
  assert.deepEqual([...REALITY_SHADER_REALITIES], ['gold', 'matrix', 'ghost', 'cyan', 'incognito']);
  assert.deepEqual([...REALITY_SHADER_TABS], ['colors', 'toml', 'css', 'frag']);
});

test('buildRealityShaderDeepLink emits only non-default validated params', () => {
  assert.equal(buildRealityShaderDeepLink('http://127.0.0.1:3000', '/tools/reality-shader-forge', { reality: 'ghost', tab: 3 }), 'http://127.0.0.1:3000/tools/reality-shader-forge?reality=ghost&tab=frag');
  assert.equal(buildRealityShaderDeepLink('http://x', '/w', { reality: 'xx', tab: 9 }), 'http://x/w');
  assert.equal(buildRealityShaderDeepLink('http://x', '/w', { reality: 'gold', tab: 0 }), 'http://x/w');
});
