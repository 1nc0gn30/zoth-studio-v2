import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  HEXSTRIKE_DEEP_LINK_VERSION,
  HEXSTRIKE_TABS,
  HEXSTRIKE_TACTICS,
  HEXSTRIKE_DEFAULT_TAB,
  HEXSTRIKE_DEFAULT_TACTIC,
  parseHexstrikeDeepLink,
  hexstrikeTabIndex,
  buildHexstrikeDeepLink,
} from '../src/utils/hexstrikeDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('hexstrikeDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'hexstrikeDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'hexstrike-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server hexstrike deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(HEXSTRIKE_DEEP_LINK_VERSION, '1.0.0');
});

test('parseHexstrikeDeepLink validates tab and tactic with defaults', () => {
  assert.deepEqual(parseHexstrikeDeepLink('?tab=mitre&tactic=TA0001'), { tab: 'mitre', tactic: 'TA0001' });
  assert.deepEqual(parseHexstrikeDeepLink('?tab=cve'), { tab: 'cve', tactic: 'TA0043' });
  assert.deepEqual(parseHexstrikeDeepLink('?tactic=ta0005'), { tab: 'audit', tactic: 'TA0005' });
  assert.deepEqual(parseHexstrikeDeepLink('?tab=xx&tactic=TA9999'), { tab: 'audit', tactic: 'TA0043' });
  assert.deepEqual(parseHexstrikeDeepLink('?tab=MITRE'), { tab: 'audit', tactic: 'TA0043' });
  assert.deepEqual(parseHexstrikeDeepLink(''), { tab: 'audit', tactic: 'TA0043' });
  assert.equal(HEXSTRIKE_DEFAULT_TAB, 'audit');
  assert.equal(HEXSTRIKE_DEFAULT_TACTIC, 'TA0043');
  assert.equal(HEXSTRIKE_TABS.length, 7);
  assert.equal(HEXSTRIKE_TACTICS.length, 14);
});

test('hexstrikeTabIndex maps tabs to deck indexes', () => {
  assert.equal(hexstrikeTabIndex('audit'), 0);
  assert.equal(hexstrikeTabIndex('terminal'), 1);
  assert.equal(hexstrikeTabIndex('arsenal'), 2);
  assert.equal(hexstrikeTabIndex('ports'), 3);
  assert.equal(hexstrikeTabIndex('mitre'), 4);
  assert.equal(hexstrikeTabIndex('cve'), 5);
  assert.equal(hexstrikeTabIndex('report'), 6);
  assert.equal(hexstrikeTabIndex('nope'), 0);
});

test('buildHexstrikeDeepLink emits only non-default validated params', () => {
  assert.equal(buildHexstrikeDeepLink('http://127.0.0.1:3000', '/tools/hexstrike', { tab: 'mitre', tactic: 'TA0001' }), 'http://127.0.0.1:3000/tools/hexstrike?tab=mitre&tactic=TA0001');
  assert.equal(buildHexstrikeDeepLink('http://x', '/w', { tab: 'xx', tactic: 'TA9999' }), 'http://x/w');
  assert.equal(buildHexstrikeDeepLink('http://x', '/w', { tab: 'audit', tactic: 'TA0043' }), 'http://x/w');
  assert.equal(buildHexstrikeDeepLink('http://x', '/w', { tab: 'report' }), 'http://x/w?tab=report');
});
