import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MISSION_TAB_COUNT,
  MISSION_STATUS_FILTERS,
  MISSION_QUERY_CAP,
  parseMissionDeepLink,
  buildMissionDeepLink,
} from '../src/utils/missionControlEngine.js';

test('missionControl deep-link constants are sane', () => {
  assert.equal(MISSION_TAB_COUNT, 4);
  assert.deepEqual(MISSION_STATUS_FILTERS, ['all', 'live', 'dark', 'core']);
  assert.equal(MISSION_QUERY_CAP, 200);
});

test('parseMissionDeepLink validates tab, status, q with defaults', () => {
  assert.deepEqual(parseMissionDeepLink('?tab=2&status=live&q=hermes'), { tab: 2, status: 'live', q: 'hermes' });
  assert.deepEqual(parseMissionDeepLink('?tab=3'), { tab: 3, status: 'all', q: '' });
  assert.deepEqual(parseMissionDeepLink('?status=dark'), { tab: 0, status: 'dark', q: '' });
  assert.deepEqual(parseMissionDeepLink('?tab=9&status=bogus'), { tab: 0, status: 'all', q: '' });
  assert.deepEqual(parseMissionDeepLink('?tab=-1'), { tab: 0, status: 'all', q: '' });
  assert.deepEqual(parseMissionDeepLink('?tab=NaN'), { tab: 0, status: 'all', q: '' });
  assert.deepEqual(parseMissionDeepLink(''), { tab: 0, status: 'all', q: '' });
  assert.deepEqual(parseMissionDeepLink(null), { tab: 0, status: 'all', q: '' });
  assert.deepEqual(parseMissionDeepLink('?q=' + 'x'.repeat(300)), { tab: 0, status: 'all', q: 'x'.repeat(MISSION_QUERY_CAP) });
});

test('buildMissionDeepLink emits only non-default validated params', () => {
  assert.equal(
    buildMissionDeepLink('http://127.0.0.1:3000', '/tools/mission-control', { tab: 2, status: 'live', q: 'hermes' }),
    'http://127.0.0.1:3000/tools/mission-control?tab=2&status=live&q=hermes'
  );
  // default tab (0) and default status are omitted; empty q is omitted
  assert.equal(buildMissionDeepLink('http://x', '/w', { tab: 0, status: 'all', q: '' }), 'http://x/w');
  // status=all is dropped even when tab is set
  assert.equal(buildMissionDeepLink('http://x', '/w', { tab: 3, status: 'all' }), 'http://x/w?tab=3');
  // invalid tab/status fall back to no param
  assert.equal(buildMissionDeepLink('http://x', '/w', { tab: 9, status: 'nope' }), 'http://x/w');
  // q is capped
  assert.equal(
    buildMissionDeepLink('http://x', '/w', { q: 'y'.repeat(500) }),
    'http://x/w?q=' + 'y'.repeat(MISSION_QUERY_CAP)
  );
});

test('missionControl deep-link round-trips', () => {
  const url = buildMissionDeepLink('http://127.0.0.1:3000', '/tools/mission-control', { tab: 1, status: 'core', q: 'pbft' });
  const parsed = parseMissionDeepLink(url.slice(url.indexOf('?')));
  assert.deepEqual(parsed, { tab: 1, status: 'core', q: 'pbft' });
});

test('missionControl deep-link is raw state-free (no tool payload in URL)', () => {
  const url = buildMissionDeepLink('http://x', '/w', { tab: 1, status: 'live' });
  assert.doesNotMatch(url, /stages|pbft|fleet|snapshot|preset/i);
});
