import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  JWT_DEEP_LINK_VERSION,
  JWT_TABS,
  JWT_PRESETS,
  JWT_DEFAULT_TAB,
  JWT_DEFAULT_PRESET,
  parseJwtDeepLink,
  jwtTabIndex,
  jwtPresetIndex,
  buildJwtDeepLink,
} from '../src/utils/jwtDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('jwtDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'jwtDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'jwt-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server jwt deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(JWT_DEEP_LINK_VERSION, '1.0.0');
});

test('parseJwtDeepLink validates tab and preset with defaults', () => {
  assert.deepEqual(parseJwtDeepLink('?tab=tamper&preset=kid-traversal'), { tab: 'tamper', preset: 'kid-traversal' });
  assert.deepEqual(parseJwtDeepLink('?tab=dpop'), { tab: 'dpop', preset: 'standard' });
  assert.deepEqual(parseJwtDeepLink('?preset=cred-leak'), { tab: 'decode', preset: 'cred-leak' });
  assert.deepEqual(parseJwtDeepLink('?tab=xx&preset=yy'), { tab: 'decode', preset: 'standard' });
  assert.deepEqual(parseJwtDeepLink('?tab=VERIFY'), { tab: 'decode', preset: 'standard' });
  assert.deepEqual(parseJwtDeepLink(''), { tab: 'decode', preset: 'standard' });
  assert.equal(JWT_DEFAULT_TAB, 'decode');
  assert.equal(JWT_DEFAULT_PRESET, 'standard');
  assert.equal(JWT_TABS.length, 4);
  assert.equal(JWT_PRESETS.length, 4);
});

test('jwtTabIndex/jwtPresetIndex map names to deck indexes', () => {
  assert.equal(jwtTabIndex('decode'), 0);
  assert.equal(jwtTabIndex('verify'), 1);
  assert.equal(jwtTabIndex('tamper'), 2);
  assert.equal(jwtTabIndex('dpop'), 3);
  assert.equal(jwtTabIndex('nope'), 0);
  assert.equal(jwtPresetIndex('standard'), 0);
  assert.equal(jwtPresetIndex('alg-none'), 1);
  assert.equal(jwtPresetIndex('kid-traversal'), 2);
  assert.equal(jwtPresetIndex('cred-leak'), 3);
  assert.equal(jwtPresetIndex(''), 0);
});

test('buildJwtDeepLink emits only non-default validated params', () => {
  assert.equal(buildJwtDeepLink('http://127.0.0.1:3000', '/tools/jwt-inspector', { tab: 'tamper', preset: 'kid-traversal' }), 'http://127.0.0.1:3000/tools/jwt-inspector?tab=tamper&preset=kid-traversal');
  assert.equal(buildJwtDeepLink('http://x', '/w', { tab: 'xx', preset: 'yy' }), 'http://x/w');
  assert.equal(buildJwtDeepLink('http://x', '/w', { tab: 'decode', preset: 'standard' }), 'http://x/w');
  assert.equal(buildJwtDeepLink('http://x', '/w', { tab: 'verify' }), 'http://x/w?tab=verify');
});
