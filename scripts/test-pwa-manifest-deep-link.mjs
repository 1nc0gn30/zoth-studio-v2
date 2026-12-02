import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PWA_MANIFEST_DEEP_LINK_VERSION,
  PWA_MANIFEST_PRESETS,
  PWA_MANIFEST_DEFAULT_PRESET,
  parsePwaManifestDeepLink,
  buildPwaManifestDeepLink,
} from '../src/utils/pwaManifestDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('pwaManifestDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'pwaManifestDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'pwa-manifest-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server PWA manifest deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(PWA_MANIFEST_DEEP_LINK_VERSION, '2.5.1');
});

test('parsePwaManifestDeepLink validates preset with defaults', () => {
  assert.deepEqual(parsePwaManifestDeepLink('?preset=game'), { preset: 'game' });
  assert.deepEqual(parsePwaManifestDeepLink('?preset=xx'), { preset: 'ecommerce' });
  assert.deepEqual(parsePwaManifestDeepLink(''), { preset: 'ecommerce' });
  assert.equal(PWA_MANIFEST_DEFAULT_PRESET, 'ecommerce');
  assert.equal(PWA_MANIFEST_PRESETS.length, 12);
});

test('buildPwaManifestDeepLink emits only non-default validated params', () => {
  assert.equal(buildPwaManifestDeepLink('http://127.0.0.1:3000', '/tools/pwa-manifest-builder', { preset: 'fitness' }), 'http://127.0.0.1:3000/tools/pwa-manifest-builder?preset=fitness');
  assert.equal(buildPwaManifestDeepLink('http://x', '/w', { preset: 'xx' }), 'http://x/w');
  assert.equal(buildPwaManifestDeepLink('http://x', '/w', { preset: 'ecommerce' }), 'http://x/w');
});
