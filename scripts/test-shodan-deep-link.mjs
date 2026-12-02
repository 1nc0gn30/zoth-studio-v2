import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SHODAN_DEEP_LINK_VERSION,
  SHODAN_DORKS,
  SHODAN_DBS,
  SHODAN_DEFAULT_DORK,
  SHODAN_DEFAULT_DB,
  parseShodanDeepLink,
  buildShodanDeepLink,
} from '../src/utils/shodanDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('shodanDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'shodanDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'shodan-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server shodan deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(SHODAN_DEEP_LINK_VERSION, '3.5.2');
});

test('parseShodanDeepLink validates dork and db with defaults', () => {
  assert.deepEqual(parseShodanDeepLink('?dork=stale-ssh-nginx&db=rdp-bastion'), { dork: 'stale-ssh-nginx', db: 'rdp-bastion' });
  assert.deepEqual(parseShodanDeepLink('?db=rdp-bastion'), { dork: 'exposed-admin', db: 'rdp-bastion' });
  assert.deepEqual(parseShodanDeepLink('?dork=xx&db=yy'), { dork: 'exposed-admin', db: 'staging-db' });
  assert.deepEqual(parseShodanDeepLink(''), { dork: 'exposed-admin', db: 'staging-db' });
  assert.equal(SHODAN_DEFAULT_DORK, 'exposed-admin');
  assert.equal(SHODAN_DBS.length, 4);
});

test('buildShodanDeepLink emits only non-default validated params', () => {
  assert.equal(buildShodanDeepLink('http://127.0.0.1:3000', '/tools/shodan-surface-sentinel', { dork: 'stale-ssh-nginx', db: 'rdp-bastion' }), 'http://127.0.0.1:3000/tools/shodan-surface-sentinel?dork=stale-ssh-nginx&db=rdp-bastion');
  assert.equal(buildShodanDeepLink('http://x', '/w', { dork: 'xx', db: 'yy' }), 'http://x/w');
  assert.equal(buildShodanDeepLink('http://x', '/w', { dork: 'exposed-admin', db: 'staging-db' }), 'http://x/w');
});
