import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CRON_DEEP_LINK_VERSION,
  CRON_TABS,
  CRON_DIALECTS,
  CRON_DEFAULT_TAB,
  CRON_DEFAULT_DIALECT,
  parseCronDeepLink,
  cronTabIndex,
  buildCronDeepLink,
} from '../src/utils/cronDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('cronDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'cronDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'cron-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server cron deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(CRON_DEEP_LINK_VERSION, '1.0.0');
});

test('parseCronDeepLink validates tab and dialect with defaults', () => {
  assert.deepEqual(parseCronDeepLink('?tab=transpile&dialect=quartz'), { tab: 'transpile', dialect: 'quartz' });
  assert.deepEqual(parseCronDeepLink('?tab=heatmap'), { tab: 'heatmap', dialect: 'systemd' });
  assert.deepEqual(parseCronDeepLink('?dialect=unix'), { tab: 'schedule', dialect: 'unix' });
  assert.deepEqual(parseCronDeepLink('?tab=xx&dialect=yy'), { tab: 'schedule', dialect: 'systemd' });
  assert.deepEqual(parseCronDeepLink('?tab=TRANSPILE'), { tab: 'schedule', dialect: 'systemd' });
  assert.deepEqual(parseCronDeepLink(''), { tab: 'schedule', dialect: 'systemd' });
  assert.equal(CRON_DEFAULT_TAB, 'schedule');
  assert.equal(CRON_DEFAULT_DIALECT, 'systemd');
  assert.equal(CRON_TABS.length, 4);
  assert.equal(CRON_DIALECTS.length, 6);
});

test('cronTabIndex maps tabs to deck indexes', () => {
  assert.equal(cronTabIndex('schedule'), 0);
  assert.equal(cronTabIndex('transpile'), 1);
  assert.equal(cronTabIndex('dst'), 2);
  assert.equal(cronTabIndex('heatmap'), 3);
  assert.equal(cronTabIndex('nope'), 0);
});

test('buildCronDeepLink emits only non-default validated params', () => {
  assert.equal(buildCronDeepLink('http://127.0.0.1:3000', '/tools/cron-rhythm', { tab: 'transpile', dialect: 'quartz' }), 'http://127.0.0.1:3000/tools/cron-rhythm?tab=transpile&dialect=quartz');
  assert.equal(buildCronDeepLink('http://x', '/w', { tab: 'xx', dialect: 'yy' }), 'http://x/w');
  assert.equal(buildCronDeepLink('http://x', '/w', { tab: 'schedule', dialect: 'systemd' }), 'http://x/w');
  assert.equal(buildCronDeepLink('http://x', '/w', { dialect: 'unix' }), 'http://x/w?dialect=unix');
});
