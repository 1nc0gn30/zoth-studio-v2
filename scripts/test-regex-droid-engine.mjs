/**
 * Zoth Studio v2 — Regex Droid Match Engine unit tests.
 * Run: node --test scripts/test-regex-droid-engine.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MATCH_ENGINE_VERSION,
  MAX_MATCHES,
  extractMatches,
  buildHighlightSegments,
  normalizeSpans,
  auditReDoS
} from '../src/utils/regexDroidEngine.js';

test('MATCH_ENGINE_VERSION is defined', () => {
  assert.equal(typeof MATCH_ENGINE_VERSION, 'string');
  assert.ok(MATCH_ENGINE_VERSION.length > 0);
});

test('extractMatches returns full match text + index', () => {
  const { matches, error } = extractMatches('\\d{3}', 'g', 'call 123 then 456');
  assert.equal(error, null);
  assert.equal(matches.length, 2);
  assert.deepEqual(matches.map((m) => m.text), ['123', '456']);
  assert.deepEqual(matches.map((m) => m.index), [5, 14]);
  assert.deepEqual(matches.map((m) => m.span), [[5, 8], [14, 17]]);
});

test('extractMatches captures groups + groupCount', () => {
  const { matches, error } = extractMatches('(\\d{3})-(\\w+)', 'g', 'id 123-abc, 456-xyz');
  assert.equal(error, null);
  const first = matches[0];
  assert.equal(first.groupCount, 2);
  assert.deepEqual(first.groups, ['123', 'abc']);
  assert.equal(first.text, '123-abc');
});

test('extractMatches handles optional / nullable groups', () => {
  const { matches, error } = extractMatches('(a)?b', 'g', 'b ab');
  assert.equal(error, null);
  // matches: m0 'b' (groups [null]), m1 'ab' (groups ['a'])
  assert.equal(matches.length, 2);
  assert.deepEqual(matches[0].groups, [null]);
  assert.deepEqual(matches[1].groups, ['a']);
  assert.deepEqual(matches[0].groupCount, 1);
});

test('extractMatches non-global returns single match', () => {
  const { matches, error } = extractMatches('\\d+', '', 'one 12 two 34');
  assert.equal(error, null);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].text, '12');
});

test('extractMatches zero-width match does not infinite-loop', () => {
  const { matches, error } = extractMatches('a*', 'g', 'bbb');
  assert.equal(error, null);
  assert.ok(matches.length >= 1);
  assert.ok(matches.length <= MAX_MATCHES);
});

test('extractMatches respects global match cap', () => {
  const { matches, error } = extractMatches('a', 'g', 'a'.repeat(2500));
  assert.equal(error, null);
  assert.ok(matches.length <= MAX_MATCHES);
});

test('extractMatches invalid pattern returns error', () => {
  const { matches, error } = extractMatches('(', 'g', 'test');
  assert.equal(matches.length, 0);
  assert.ok(error && error.length > 0);
});

test('extractMatches measures execTimeMs as a string', () => {
  const { execTimeMs } = extractMatches('a', 'g', 'aaa');
  assert.equal(typeof execTimeMs, 'string');
  assert.ok(!Number.isNaN(parseFloat(execTimeMs)));
});

test('normalizeSpans merges overlapping + out-of-range spans', () => {
  const merged = normalizeSpans([[1, 5], [3, 8], [10, 12]], 20);
  assert.deepEqual(merged, [[1, 8], [10, 12]]);
});

test('normalizeSpans clips to text length and drops invalid', () => {
  const merged = normalizeSpans([[0, 50], [-5, 3], [7, 4]], 10);
  assert.deepEqual(merged, [[0, 10]]);
});

test('buildHighlightSegments produces matched/plain runs', () => {
  const segs = buildHighlightSegments('aa-bb-cc', [[3, 5]]);
  assert.deepEqual(segs, [
    { text: 'aa-', matched: false },
    { text: 'bb', matched: true },
    { text: '-cc', matched: false }
  ]);
});

test('buildHighlightSegments empty text returns []', () => {
  assert.deepEqual(buildHighlightSegments('', [[0, 0]]), []);
});

test('buildHighlightSegments no matches returns single plain segment', () => {
  assert.deepEqual(buildHighlightSegments('hello', []), [{ text: 'hello', matched: false }]);
});

test('buildHighlightSegments adjacent spans join into one matched segment', () => {
  const segs = buildHighlightSegments('abc', [[0, 1], [1, 3]]);
  assert.deepEqual(segs, [{ text: 'abc', matched: true }]);
});

test('auditReDoS flags nested quantifier as CRITICAL/vulnerable', () => {
  const report = auditReDoS('(a+)+');
  assert.equal(report.isVulnerable, true);
  assert.equal(report.severity, 'CRITICAL');
});

test('auditReDoS returns SAFE for linear pattern', () => {
  const report = auditReDoS('^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}$');
  assert.equal(report.isVulnerable, false);
  assert.equal(report.severity, 'SAFE');
});

// Regression: Apache Access Log preset (deck v1.1.0) must match its own sample
// text with capture groups. Bug found 2026-12-02: the preset pattern was
// over-escaped (`\\\\d` instead of `\\d`) AND used `([^ "]+)"` which could not
// span the ` HTTP/1.1` segment — the preset silently matched 0.
test('access_log preset matches 2 log lines with 5 groups each', () => {
  const pattern = '(\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}) - - \\[([^\\]]+)] "(GET|POST|PUT|DELETE) ([^"]*)" (\\d{3})';
  const testText = '94.23.0.19 - - [02/Dec/2026:14:22:11 +0000] "POST /api/v2/ingest HTTP/1.1" 200 5124\n203.0.113.7 - - [02/Dec/2026:14:22:12 +0000] "GET /healthz HTTP/1.1" 204 0';
  const { matches, error } = extractMatches(pattern, 'g', testText);
  assert.equal(error, null);
  assert.equal(matches.length, 2);
  assert.equal(matches[0].groupCount, 5);
  assert.deepEqual(matches[0].groups, ['94.23.0.19', '02/Dec/2026:14:22:11 +0000', 'POST', '/api/v2/ingest HTTP/1.1', '200']);
  assert.deepEqual(matches[1].groups, ['203.0.113.7', '02/Dec/2026:14:22:12 +0000', 'GET', '/healthz HTTP/1.1', '204']);
});