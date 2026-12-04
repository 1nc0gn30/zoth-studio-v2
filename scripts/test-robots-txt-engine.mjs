import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ROBOTS_TXT_ENGINE_VERSION,
  parseRobotsTxt,
  matchRule,
  evaluateBot,
  computeCrawlabilityScore,
  auditRobotsTxt,
  summarizeAudit,
} from '../src/utils/robotsTxtEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('robotsTxtEngine mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'robotsTxtEngine.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'robots-txt-engine.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Client and server robotsTxtEngine must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(ROBOTS_TXT_ENGINE_VERSION, '1.0.2');
});

// ---------------------------------------------------------------------------
// Parser
// ---------------------------------------------------------------------------
test('parseRobotsTxt builds user-agent groups and sitemaps with line numbers', () => {
  const txt = [
    'User-agent: *',
    'Disallow: /admin/',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    'Disallow: /private/',
    'Sitemap: https://nullai.tech/sitemap.xml',
  ].join('\n');
  const parsed = parseRobotsTxt(txt);
  assert.equal(parsed.groups.length, 2);
  assert.deepEqual(parsed.groups[0].agents, ['*']);
  assert.equal(parsed.groups[0].rules[0].pattern, '/admin/');
  assert.equal(parsed.groups[0].rules[0].lineNum, 2);
  assert.deepEqual(parsed.groups[1].agents, ['googlebot']);
  assert.equal(parsed.groups[1].rules.length, 2);
  assert.deepEqual(parsed.sitemaps, ['https://nullai.tech/sitemap.xml']);
  assert.equal(parsed.seenAny, true);
});

test('parseRobotsTxt strips inline comments and skips blank/non-colon lines', () => {
  const parsed = parseRobotsTxt('User-agent: * # catch all\n\nmalformed-line-without-colon\nDisallow: /x/ # block\n');
  assert.equal(parsed.groups[0].agents[0], '*');
  assert.equal(parsed.groups[0].rules[0].pattern, '/x/');
});

test('parseRobotsTxt tolerates empty / whitespace input', () => {
  const p1 = parseRobotsTxt('');
  assert.equal(p1.groups.length, 0);
  assert.equal(p1.seenAny, false);
  const p2 = parseRobotsTxt('   \n# only a comment\n');
  assert.equal(p2.groups.length, 0);
});

// ---------------------------------------------------------------------------
// Router path matcher
// ---------------------------------------------------------------------------
test('matchRule handles wildcard, end-anchor and literal paths', () => {
  assert.equal(matchRule('/dashboard/settings', '/dashboard/*'), true);
  assert.equal(matchRule('/dashboard', '/dashboard/$'), false); // does not end with slash
  assert.equal(matchRule('/dashboard/', '/dashboard/$'), true);
  assert.equal(matchRule('/api/private/key', '/api/private/'), true);
  assert.equal(matchRule('/public', '/api/'), false);
  // scheme stripped
  assert.equal(matchRule('https://x.com/admin/panel', '/admin/'), true);
});

test('matchRule empty pattern returns false (non-matching)', () => {
  assert.equal(matchRule('/anything', ''), false);
});

// ---------------------------------------------------------------------------
// Per-crawler evaluation (RFC 9309 longest-match + type priority)
// ---------------------------------------------------------------------------
const AI_WELCOME = `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/private/

User-agent: GPTBot
Allow: /
`;
test('evaluateBot falls back to catch-all group and reports full URLs', () => {
  const parsed = parseRobotsTxt(AI_WELCOME);
  const hit = evaluateBot('googlebot', '/admin/x', parsed);
  assert.equal(hit.allowed, false);
  assert.match(hit.reason, /Disallowed by 'Disallow: \/admin\/'/);
  const miss = evaluateBot('googlebot', '/public', parsed);
  assert.equal(miss.allowed, true);
  const gpt = evaluateBot('GPTBot', '/admin/x', parsed); // GPTBot has explicit Allow:/
  assert.equal(gpt.allowed, true);
  assert.match(gpt.reason, /Allowed by 'Allow: \//);
});

test('evaluateBot longest-match + allow-type priority resolves specifics', () => {
  const parsed = parseRobotsTxt('User-agent: *\nDisallow: /a/\nAllow: /a/b/\nDisallow: /a/b/c/\n');
  // /a/b/x matches both Allow:/a/b/ (len 5) and Disallow:/a/ (len 3) -> longest wins
  assert.equal(evaluateBot('anybot', '/a/b/x', parsed).allowed, true);
  // /a/b/c/x matches Disallow:/a/b/c/ (len 7, still longest) -> blocked
  assert.equal(evaluateBot('anybot', '/a/b/c/x', parsed).allowed, false);
});

test('evaluateBot treats empty Disallow as explicit allow-all', () => {
  const parsed = parseRobotsTxt('User-agent: *\nDisallow:\n');
  const r = evaluateBot('googlebot', '/private/secret', parsed);
  assert.equal(r.allowed, true);
  assert.match(r.reason, /empty 'Disallow:'/);
});

test('evaluateBot default-permissive when no rules apply', () => {
  const parsed = parseRobotsTxt('User-agent: *\nDisallow: /gone/\n');
  assert.equal(evaluateBot('bot-foo', '/public', parsed).allowed, true);
});

// ---------------------------------------------------------------------------
// AEO scoring (heuristic preserved)
// ---------------------------------------------------------------------------
test('computeCrawlabilityScore rewards sitemap + frontier crawler groups', () => {
  const good = parseRobotsTxt('User-agent: *\nAllow: /\nSitemap: https://nullai.tech/s.xml\nUser-agent: GPTBot\nAllow: /');
  // base 50 + sitemap 20 + gptbot 15 + allowedCount>=5 bonus 5 = 90
  assert.equal(computeCrawlabilityScore(good, 6), 90);
});

test('computeCrawlabilityScore is bounded and floors at base', () => {
  const none = parseRobotsTxt('User-agent: *\nDisallow: /\n');
  assert.equal(computeCrawlabilityScore(none, 0), 50); // no sitemap/groups -> stays at base 50
  assert.ok(computeCrawlabilityScore(parseRobotsTxt('User-agent: *\nAllow: /\nSitemap: https://x/s.xml\nUser-agent: GPTBot\nAllow: /\nUser-agent: Googlebot\nAllow: /'), 20) <= 100);
});

// ---------------------------------------------------------------------------
// NEW: RFC 9309 compliance audit
// ---------------------------------------------------------------------------
test('audit flags root disallow as an error', () => {
  const parsed = parseRobotsTxt('User-agent: *\nDisallow: /\n');
  const f = auditRobotsTxt(parsed);
  assert.ok(f.some(x => x.code === 'ROOT-DISALLOW' && x.level === 'error'));
});

test('audit flags a relative sitemap as an error and absolute as clean', () => {
  const bad = auditRobotsTxt(parseRobotsTxt('User-agent: *\nSitemap: /sitemap.xml\n'));
  assert.ok(bad.some(x => x.code === 'SITEMAP-RELATIVE' && x.level === 'error'));
  const good = auditRobotsTxt(parseRobotsTxt('User-agent: *\nSitemap: https://nullai.tech/sitemap.xml\n'));
  assert.ok(!good.some(x => x.code === 'SITEMAP-RELATIVE'));
});

test('audit warns when catch-all group precedes specific groups', () => {
  const parsed = parseRobotsTxt('User-agent: *\nDisallow: /x/\nUser-agent: GPTBot\nAllow: /\n');
  const f = auditRobotsTxt(parsed);
  assert.ok(f.some(x => x.code === 'GLOBAL-AFTER-SPECIFIC' && x.level === 'warn'));
});

test('audit flags empty file and unknown directives', () => {
  assert.ok(auditRobotsTxt(parseRobotsTxt('')).some(x => x.code === 'EMPTY-FILE'));
  const typo = auditRobotsTxt(parseRobotsTxt('User-agent: *\nDisalow: /x/\n'));
  assert.ok(typo.some(x => x.code === 'UNKNOWN-DIRECTIVE' && /disalow/.test(x.message)));
});

test('audit flags allow-only groups and duplicate sitemaps as warnings', () => {
  const onlyAllow = auditRobotsTxt(parseRobotsTxt('User-agent: *\nAllow: /\n'));
  assert.ok(onlyAllow.some(x => x.code === 'ALLOW-ONLY-GROUP' && x.level === 'warn'));
  const dup = auditRobotsTxt(parseRobotsTxt(
    'User-agent: *\nSitemap: https://nullai.tech/s.xml\nSitemap: https://nullai.tech/s.xml\n'));
  assert.ok(dup.some(x => x.code === 'DUPLICATE-SITEMAP' && x.level === 'warn'));
});

test('summarizeAudit tallies severity counts', () => {
  const parsed = parseRobotsTxt('User-agent: *\nDisallow: /\nSitemap: /rel.xml\n');
  const s = summarizeAudit(auditRobotsTxt(parsed));
  assert.equal(s.errors, 2); // ROOT-DISALLOW + SITEMAP-RELATIVE
  assert.equal(s.ok, false);
  const clean = summarizeAudit(auditRobotsTxt(parseRobotsTxt('User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: https://nullai.tech/s.xml\n')));
  assert.equal(clean.errors, 0);
  assert.equal(clean.ok, true);
});
