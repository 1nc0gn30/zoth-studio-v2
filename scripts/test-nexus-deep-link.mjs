import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  NEXUS_DEEP_LINK_VERSION,
  NEXUS_SHAPES,
  NEXUS_SPINS,
  parseNexusDeepLink,
  buildNexusDeepLink,
} from '../src/utils/nexusDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('nexusDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'nexusDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'nexus-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server nexus deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(NEXUS_DEEP_LINK_VERSION, '2.5.1');
});

test('parseNexusDeepLink validates shape and spin with safe defaults', () => {
  assert.deepEqual(parseNexusDeepLink('?shape=klein&spin=0'), { shape: 'klein', spin: '0' });
  assert.deepEqual(parseNexusDeepLink('?shape=xx&spin=2'), { shape: 'tesseract', spin: '1' });
  assert.deepEqual(parseNexusDeepLink(''), { shape: 'tesseract', spin: '1' });
  assert.deepEqual([...NEXUS_SHAPES], ['tesseract', 'torusKnot', 'klein', 'dodeca', 'mobius']);
  assert.deepEqual([...NEXUS_SPINS], ['0', '1']);
});

test('buildNexusDeepLink emits only non-default validated params', () => {
  assert.equal(buildNexusDeepLink('http://127.0.0.1:3000', '/tools/nexus-3d-scene-studio', { shape: 'klein', spin: '0' }), 'http://127.0.0.1:3000/tools/nexus-3d-scene-studio?shape=klein&spin=0');
  assert.equal(buildNexusDeepLink('http://x', '/w', { shape: 'xx', spin: '2' }), 'http://x/w');
  assert.equal(buildNexusDeepLink('http://x', '/w', { shape: 'tesseract', spin: '1' }), 'http://x/w');
});
