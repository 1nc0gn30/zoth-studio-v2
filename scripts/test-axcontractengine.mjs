#!/usr/bin/env node
/**
 * Deterministic zero-dependency unit tests for src/utils/axContractEngine.js
 * Run: node --test scripts/test-axcontractengine.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AX_SPEC_IDS,
  FRONTIER_CRAWLERS,
  DEFAULT_AX_COMPILER_CONFIG,
  AX_DEEP_LINK_SPEC_CAP,
  AX_TAB_COUNT,
  utf8ByteLength,
  estimateTokens,
  gradeFromScore,
  validateLlmsTxt,
  validateAiTxt,
  validateRobotsTxt,
  validateMcpJson,
  validateAgentJson,
  validateJsonLdGraph,
  validateAxSpec,
  parseAxDeepLink,
  buildAxDeepLink,
  compileAxBundle,
} from '../src/utils/axContractEngine.js';

test('exported constants define expected specs, crawlers, deep-link bounds, and defaults', () => {
  assert.deepEqual(AX_SPEC_IDS, [
    'llms.txt',
    'ai.txt',
    'robots.txt',
    'mcp.json',
    'agent.json',
    'jsonld',
  ]);
  assert.deepEqual(FRONTIER_CRAWLERS, [
    'Googlebot',
    'GPTBot',
    'ClaudeBot',
    'PerplexityBot',
  ]);
  assert.equal(AX_DEEP_LINK_SPEC_CAP, 200);
  assert.equal(AX_TAB_COUNT, 3);
  assert.equal(DEFAULT_AX_COMPILER_CONFIG.siteName, 'Zoth Studio v2');
  assert.equal(DEFAULT_AX_COMPILER_CONFIG.crawlerPolicy, 'allow-all');
  assert.equal(DEFAULT_AX_COMPILER_CONFIG.openAccess, true);
  assert.ok(Array.isArray(DEFAULT_AX_COMPILER_CONFIG.capabilities));
  assert.ok(DEFAULT_AX_COMPILER_CONFIG.capabilities.length > 0);
});

test('utf8ByteLength and estimateTokens handle ASCII, multi-byte UTF-8, and empty/nullish inputs', () => {
  assert.equal(utf8ByteLength(''), 0);
  assert.equal(utf8ByteLength(null), 0);
  assert.equal(utf8ByteLength(undefined), 0);
  assert.equal(utf8ByteLength('abcd'), 4);
  assert.equal(utf8ByteLength(12345), 5);
  // 2-byte ('é'), 3-byte ('中'), 4-byte ('🚀') UTF-8 characters
  assert.equal(utf8ByteLength('é'), 2);
  assert.equal(utf8ByteLength('中'), 3);
  assert.equal(utf8ByteLength('🚀'), 4);
  assert.equal(utf8ByteLength('aé中🚀'), 10);

  assert.equal(estimateTokens(''), 0);
  assert.equal(estimateTokens(null), 0);
  assert.equal(estimateTokens(undefined), 0);
  assert.equal(estimateTokens('a'), 1);
  assert.equal(estimateTokens('abcd'), 1);
  assert.equal(estimateTokens('abcde'), 2);
  assert.equal(estimateTokens('aé中🚀'), 3); // ceil(10 / 4) = 3
});

test('gradeFromScore enforces all letter boundaries, rounding, clamping, and non-numeric inputs', () => {
  const cases = [
    [100, 'A+'],
    [150, 'A+'],
    [95, 'A+'],
    [94.5, 'A+'],
    [94.4, 'A'],
    [94, 'A'],
    [88, 'A'],
    [87, 'B'],
    [78, 'B'],
    [77, 'C'],
    [65, 'C'],
    [64, 'D'],
    [50, 'D'],
    [49, 'F'],
    [0, 'F'],
    [-25, 'F'],
    [NaN, 'F'],
    [null, 'F'],
    [undefined, 'F'],
    ['95', 'A+'],
    ['not-a-number', 'F'],
  ];
  for (const [input, expected] of cases) {
    assert.equal(gradeFromScore(input), expected, `gradeFromScore(${String(input)})`);
  }
});

test('validateLlmsTxt passes well-formed specs and catches empty, structural, email, token, and count-drift issues', () => {
  for (const emptyInput of ['', '   \n\t  ', null, undefined]) {
    const empty = validateLlmsTxt(emptyInput);
    assert.equal(empty.spec, 'llms.txt');
    assert.equal(empty.valid, false);
    assert.equal(empty.score, 0);
    assert.equal(empty.grade, 'F');
    assert.equal(empty.stats.lines, 0);
    assert.match(empty.errors[0], /empty/i);
  }

  const validDoc = [
    '# Example Platform',
    '',
    '> Compact summary for AI agents with 86 tools and 45 workstations.',
    '',
    '## Core Docs',
    '- [Home](https://example.com/)',
    '- [API](https://example.com/api)',
    '',
    '## Discovery',
    '- [MCP](https://example.com/.well-known/mcp.json)',
  ].join('\n');

  const ok = validateLlmsTxt(validDoc, { tools: 86, workstations: 45 });
  assert.equal(ok.valid, true);
  assert.equal(ok.score, 100);
  assert.equal(ok.grade, 'A+');
  assert.equal(ok.errors.length, 0);
  assert.equal(ok.warnings.length, 0);
  assert.equal(ok.sectionCount, 2);
  assert.equal(ok.linkCount, 3);
  assert.equal(ok.stats.lines, 10);
  assert.ok(ok.checks.some((c) => c.id === 'count-tools' && c.status === 'pass'));
  assert.ok(ok.checks.some((c) => c.id === 'count-workstations' && c.status === 'pass'));

  // Missing H1 (-25), missing blockquote (-12), 1 H2 (-15), 2 links (-20), fake email (-20),
  // stale tools (-15), stale workstations (-12) -> clamped to 0
  const brokenDoc = [
    'Plain Title',
    '## Only One Section',
    '[One](https://example.com/1) [Two](https://example.com/2)',
    'Contact SOVEREIGN@ZOTH.STUDIO for 60 tools, 60 tools, and 30 workstations.',
    'Ignored out-of-range counts: 5 tools, 999 tools, 3 workstations, 250 workstations.',
  ].join('\n');

  const bad = validateLlmsTxt(brokenDoc, { tools: 86, workstations: 45 });
  assert.equal(bad.valid, false);
  assert.equal(bad.score, 0);
  assert.equal(bad.grade, 'F');
  assert.equal(bad.sectionCount, 1);
  assert.equal(bad.linkCount, 2);
  assert.ok(bad.errors.some((e) => /Missing H1/i.test(e)));
  assert.ok(bad.errors.some((e) => /at least 3 canonical HTTPS links/i.test(e)));
  assert.ok(bad.errors.some((e) => /sovereign@zoth\.studio/i.test(e)));
  assert.ok(bad.warnings.some((w) => /blockquote/i.test(w)));
  assert.ok(bad.warnings.some((w) => /H2 section/i.test(w)));
  // Unique deduplicated stale tool count (60 once, not 5 or 999)
  assert.ok(bad.warnings.some((w) => w.includes('(60 vs live ground truth 86 tools)')));
  assert.ok(bad.warnings.some((w) => w.includes('(30 vs live ground truth 45 workstations)')));

  // Large token budget (> 8000 tokens -> > 32000 bytes) deducts 8 points as warning only
  const hugeDoc = validDoc + '\n' + 'x'.repeat(33000);
  const huge = validateLlmsTxt(hugeDoc);
  assert.equal(huge.valid, true);
  assert.equal(huge.score, 92);
  assert.equal(huge.grade, 'A');
  assert.ok(huge.warnings.some((w) => /Estimated token budget/i.test(w)));
});

test('validateAiTxt verifies directives, email hygiene, endpoint references, and count drift', () => {
  assert.equal(validateAiTxt('').valid, false);
  assert.equal(validateAiTxt(null).score, 0);

  const goodDoc = [
    '# ai.txt',
    'User-agent: *',
    'Allow-Training: yes',
    'Contact: team@example.com',
    'LLMs-Index: https://example.com/llms.txt',
    'Catalog: 86 free open-access tools and 45 Studio workstations.',
  ].join('\n');

  const ok = validateAiTxt(goodDoc, { tools: 86, workstations: 45 });
  assert.equal(ok.valid, true);
  assert.equal(ok.score, 100);
  assert.equal(ok.grade, 'A+');

  // Alternative policy directive (`Disallow:`) without email (-10) and without endpoint (-10)
  const minimal = 'User-agent: GPTBot\nDisallow: /private/';
  const minRes = validateAiTxt(minimal);
  assert.equal(minRes.valid, true);
  assert.equal(minRes.score, 80);
  assert.equal(minRes.grade, 'B');
  assert.equal(minRes.warnings.length, 2);

  // Missing User-agent (-25), missing policy (-25), fake email (-25), no HTTPS (-10), stale tools (-15) -> 0
  const bad = validateAiTxt('Contact: sovereign@zoth.studio\nInventory: 50 sovereign tools', { tools: 86 });
  assert.equal(bad.valid, false);
  assert.equal(bad.score, 0);
  assert.equal(bad.errors.length, 3);
  assert.ok(bad.warnings.some((w) => /HTTPS discovery endpoints/i.test(w)));
  assert.ok(bad.warnings.some((w) => /Stale tool count/i.test(w)));
});

test('validateRobotsTxt checks wildcard block, root disallow isolation, frontier crawlers, HTTPS sitemap, and crawl-delay', () => {
  assert.equal(validateRobotsTxt('').valid, false);
  assert.equal(validateRobotsTxt('   ').score, 0);

  const perfect = [
    'User-agent: *',
    'Allow: /',
    'Crawl-delay: 0',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'User-agent: GPTBot',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'Sitemap: https://example.com/sitemap.xml',
  ].join('\n');

  const ok = validateRobotsTxt(perfect);
  assert.equal(ok.valid, true);
  assert.equal(ok.score, 100);
  assert.equal(ok.grade, 'A+');
  assert.equal(ok.sitemap, 'https://example.com/sitemap.xml');
  assert.deepEqual(ok.missingCrawlers, []);

  // Disallow: / in a non-wildcard block should NOT fail root-allow for User-agent: *
  const nonWildcardDisallow = [
    'User-agent: *',
    'Allow: /',
    'Crawl-delay: 0',
    '',
    'User-agent: SomeOtherBot',
    'Disallow: /',
    '',
    'User-agent: Googlebot',
    'User-agent: GPTBot',
    'User-agent: ClaudeBot',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'Sitemap: https://example.com/sitemap.xml',
  ].join('\n');
  const isolated = validateRobotsTxt(nonWildcardDisallow);
  assert.equal(isolated.valid, true);
  assert.equal(isolated.score, 100);

  // Wildcard Disallow: /, HTTP (non-HTTPS) sitemap, missing 3 crawlers (-15), non-zero Crawl-delay (-10)
  const bad = [
    'User-agent: *',
    'Disallow: /',
    'Crawl-delay: 5',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'Sitemap: http://example.com/sitemap.xml',
  ].join('\n');
  const badRes = validateRobotsTxt(bad);
  assert.equal(badRes.valid, false);
  assert.equal(badRes.sitemap, null);
  assert.deepEqual(badRes.missingCrawlers, ['GPTBot', 'ClaudeBot', 'PerplexityBot']);
  assert.equal(badRes.score, 100 - 35 - 15 - 20 - 10);
  assert.ok(badRes.errors.some((e) => /Disallow: \//i.test(e)));
  assert.ok(badRes.errors.some((e) => /HTTPS/i.test(e)));
  assert.ok(badRes.warnings.some((w) => /Non-zero Crawl-delay/i.test(w)));

  // Missing Crawl-delay (-5) and missing User-agent: * (-25)
  const noWildcard = [
    'User-agent: Googlebot',
    'User-agent: GPTBot',
    'User-agent: ClaudeBot',
    'User-agent: PerplexityBot',
    'Sitemap: https://example.com/sitemap.xml',
  ].join('\n');
  const noWcRes = validateRobotsTxt(noWildcard);
  assert.equal(noWcRes.valid, false);
  assert.equal(noWcRes.score, 70);
  assert.ok(noWcRes.warnings.some((w) => /No `Crawl-delay: 0`/i.test(w)));
});

test('validateMcpJson handles malformed JSON, non-object roots, tools-only manifests, invalid URIs, duplicates, and commercial copy', () => {
  assert.equal(validateMcpJson('').valid, false);
  assert.equal(validateMcpJson('{bad json').score, 0);
  assert.match(validateMcpJson('{bad json').errors[0], /Invalid JSON syntax/i);

  for (const nonObj of ['[]', '"hello"', '42', 'null']) {
    const res = validateMcpJson(nonObj);
    assert.equal(res.valid, false);
    assert.equal(res.score, 0);
    assert.match(res.errors[0], /must be a JSON object/i);
  }

  // Valid tools-only manifest (0 resources, 1 tool)
  const toolsOnly = validateMcpJson(
    JSON.stringify({
      mcpVersion: '2025-03-26',
      name: 'tools-only-mcp',
      version: '1.0.0',
      description: 'Clean single-phrase description.',
      tools: [{ name: 'ping' }],
    })
  );
  assert.equal(toolsOnly.valid, true);
  assert.equal(toolsOnly.score, 100);
  assert.equal(toolsOnly.resourceCount, 0);
  assert.equal(toolsOnly.toolCount, 1);

  // Invalid resource URIs (-15), missing version (-10), duplicate phrase (-12), commercial copy (-10)
  const flawed = validateMcpJson(
    JSON.stringify({
      mcpVersion: '2025-03-26',
      name: 'flawed-mcp',
      description: 'NullAI (nullai.tech), NullAI (nullai.tech) promo FOUNDER25',
      resources: [
        { uri: 'https://example.com/ok' },
        { uri: 'ftp://example.com/bad' },
        { name: 'missing-uri' },
      ],
    })
  );
  assert.equal(flawed.valid, false);
  assert.equal(flawed.score, 100 - 10 - 15 - 12 - 10);
  assert.equal(flawed.resourceCount, 3);
  assert.ok(flawed.errors.some((e) => /2 resource\(s\)/.test(e)));
  assert.ok(flawed.warnings.some((w) => /version/i.test(w)));
  assert.ok(flawed.warnings.some((w) => /Duplicate repeated phrase/i.test(w)));
  assert.ok(flawed.warnings.some((w) => /Commercial checkout\/promo copy/i.test(w)));

  // Missing mcpVersion (-20), missing name (-15), empty resources & tools (-25), missing version (-10)
  const minimalBad = validateMcpJson(JSON.stringify({}));
  assert.equal(minimalBad.valid, false);
  assert.equal(minimalBad.score, 30);
  assert.equal(minimalBad.errors.length, 3);
});

test('validateAgentJson validates name, HTTPS url, capabilities, apis/endpoints maps, and instantCheckout policy', () => {
  assert.equal(validateAgentJson('').valid, false);
  assert.match(validateAgentJson('not-json').errors[0], /Invalid JSON syntax/i);
  assert.match(validateAgentJson('[]').errors[0], /must be a JSON object/i);

  // Valid using `endpoints` alias instead of `apis`
  const good = validateAgentJson(
    JSON.stringify({
      name: 'Agent Alpha',
      url: 'https://agent.example.com',
      capabilities: { instantCheckout: false },
      endpoints: {
        index: 'https://agent.example.com/index.json',
        local: 'http://127.0.0.1:3000/health',
      },
    })
  );
  assert.equal(good.valid, true);
  assert.equal(good.score, 100);
  assert.equal(good.grade, 'A+');

  // Missing name (-20), HTTP url (-15), instantCheckout true (-12), invalid endpoint (-15), stale count (-15)
  const bad = validateAgentJson(
    JSON.stringify({
      url: 'http://insecure.example.com',
      description: 'Includes 40 sovereign tools',
      capabilities: { instantCheckout: true },
      apis: { ok: 'https://ok.example.com', bad: '/relative/path' },
    }),
    { tools: 86 }
  );
  assert.equal(bad.valid, false);
  assert.equal(bad.score, 100 - 20 - 15 - 12 - 15 - 15);
  assert.equal(bad.errors.length, 3);
  assert.ok(bad.warnings.some((w) => /instantCheckout/i.test(w)));
  assert.ok(bad.warnings.some((w) => /Stale tool count/i.test(w)));

  // Missing capabilities (-20) and empty apis map (-20)
  const missingBlocks = validateAgentJson(
    JSON.stringify({
      name: 'Bare Agent',
      url: 'https://example.com',
      apis: {},
    })
  );
  assert.equal(missingBlocks.valid, false);
  assert.equal(missingBlocks.score, 60);
  assert.equal(missingBlocks.grade, 'D');
  assert.ok(missingBlocks.errors.some((e) => /capabilities/i.test(e)));
  assert.ok(missingBlocks.errors.some((e) => /apis` or `endpoints/i.test(e)));
});

test('validateJsonLdGraph checks @context, @graph vs single node, app fields, FAQPage, and node/type stats', () => {
  assert.equal(validateJsonLdGraph('').valid, false);
  assert.match(validateJsonLdGraph('{').errors[0], /Invalid JSON syntax/i);

  // Full valid @graph with array @type and 2 FAQ entries
  const full = validateJsonLdGraph(
    JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': ['WebApplication', 'SoftwareApplication'],
          name: 'Test Studio',
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'Web',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            { '@type': 'Question', name: 'Q1?' },
            { '@type': 'Question', name: 'Q2?' },
          ],
        },
      ],
    })
  );
  assert.equal(full.valid, true);
  assert.equal(full.score, 100);
  assert.equal(full.grade, 'A+');
  assert.equal(full.nodeCount, 2);
  assert.deepEqual(full.types, ['WebApplication', 'SoftwareApplication', 'FAQPage']);

  // Single root node (no @graph), missing 4 recommended fields (capped at -20), missing FAQPage (-20), bad @context (-25)
  const singlePartial = validateJsonLdGraph(
    JSON.stringify({
      '@context': 'https://example.org',
      '@type': 'SoftwareApplication',
    })
  );
  assert.equal(singlePartial.valid, false);
  assert.equal(singlePartial.nodeCount, 1);
  assert.deepEqual(singlePartial.types, ['SoftwareApplication']);
  assert.equal(singlePartial.score, 100 - 25 - 20 - 20);
  assert.ok(singlePartial.errors.some((e) => /@context/i.test(e)));
  assert.ok(singlePartial.errors.some((e) => /FAQPage/i.test(e)));
  assert.ok(singlePartial.warnings.some((w) => /missing recommended fields/i.test(w)));

  // App node missing 1 field (-6) and FAQPage with only 1 question (-10) -> valid true, score 84 (B)
  const warnOnly = validateJsonLdGraph(
    JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          name: 'MiniApp',
          applicationCategory: 'Utility',
          operatingSystem: 'Web',
        },
        {
          '@type': 'FAQPage',
          mainEntity: [{ '@type': 'Question', name: 'Only one?' }],
        },
      ],
    })
  );
  assert.equal(warnOnly.valid, true);
  assert.equal(warnOnly.score, 84);
  assert.equal(warnOnly.grade, 'B');
  assert.equal(warnOnly.warnings.length, 2);
});

test('validateAxSpec routes canonical names and aliases case-insensitively and rejects unsupported specs', () => {
  const bundle = compileAxBundle(DEFAULT_AX_COMPILER_CONFIG);

  const aliasMatrix = [
    ['llms.txt', bundle.files['llms.txt'], 'llms.txt'],
    ['  LLMS  ', bundle.files['llms.txt'], 'llms.txt'],
    ['ai.txt', bundle.files['ai.txt'], 'ai.txt'],
    ['AI', bundle.files['ai.txt'], 'ai.txt'],
    ['robots.txt', bundle.files['robots.txt'], 'robots.txt'],
    ['Robots', bundle.files['robots.txt'], 'robots.txt'],
    ['mcp.json', bundle.files['.well-known/mcp.json'], 'mcp.json'],
    ['mcp', bundle.files['.well-known/mcp.json'], 'mcp.json'],
    ['.well-known/mcp.json', bundle.files['.well-known/mcp.json'], 'mcp.json'],
    ['agent.json', bundle.files['.well-known/agent.json'], 'agent.json'],
    ['agent', bundle.files['.well-known/agent.json'], 'agent.json'],
    ['.well-known/agent.json', bundle.files['.well-known/agent.json'], 'agent.json'],
    ['jsonld', bundle.files['schema-graph.jsonld'], 'jsonld'],
    ['schema-graph.jsonld', bundle.files['schema-graph.jsonld'], 'jsonld'],
    ['SCHEMA.ORG', bundle.files['schema-graph.jsonld'], 'jsonld'],
  ];

  for (const [alias, content, expectedSpec] of aliasMatrix) {
    const res = validateAxSpec(alias, content, { tools: 86, workstations: 45 });
    assert.equal(res.spec, expectedSpec, `alias "${alias}"`);
    assert.equal(res.valid, true, `alias "${alias}" should be valid`);
    assert.equal(res.score, 100, `alias "${alias}" should score 100`);
  }

  const unsupported = validateAxSpec('sitemap.xml', '<urlset/>');
  assert.equal(unsupported.spec, 'sitemap.xml');
  assert.equal(unsupported.valid, false);
  assert.equal(unsupported.score, 0);
  assert.equal(unsupported.grade, 'F');
  assert.equal(unsupported.stats.bytes, 9);
  assert.match(unsupported.errors[0], /Unsupported AX spec/i);

  const emptySpec = validateAxSpec('', 'abc');
  assert.equal(emptySpec.spec, 'unknown');
  assert.equal(emptySpec.valid, false);
});

test('parseAxDeepLink and buildAxDeepLink validate bounds, allowlist, cap, and round-trip cleanly', () => {
  assert.deepEqual(parseAxDeepLink(''), { tab: 0, spec: 'llms.txt' });
  assert.deepEqual(parseAxDeepLink(null), { tab: 0, spec: 'llms.txt' });
  assert.deepEqual(parseAxDeepLink(undefined), { tab: 0, spec: 'llms.txt' });
  assert.deepEqual(parseAxDeepLink('tab=2&spec=agent.json'), { tab: 2, spec: 'agent.json' });
  assert.deepEqual(parseAxDeepLink('?tab=-1&spec=robots.txt'), { tab: 0, spec: 'robots.txt' });
  assert.deepEqual(parseAxDeepLink('?tab=3&spec=jsonld'), { tab: 0, spec: 'jsonld' });
  assert.deepEqual(parseAxDeepLink('?tab=abc&spec=unknown'), { tab: 0, spec: 'llms.txt' });
  assert.deepEqual(parseAxDeepLink(`?spec=${'x'.repeat(AX_DEEP_LINK_SPEC_CAP + 50)}`), {
    tab: 0,
    spec: 'llms.txt',
  });

  // Every spec ID and every valid tab index round-trips through build -> parse
  for (let tab = 0; tab < AX_TAB_COUNT; tab++) {
    for (const spec of AX_SPEC_IDS) {
      const url = buildAxDeepLink('https://zoth.nullai.tech', '/ax', tab, spec);
      const query = url.slice(url.indexOf('?'));
      assert.deepEqual(parseAxDeepLink(query), { tab, spec });
    }
  }

  // Invalid inputs omitted cleanly from built URL
  assert.equal(buildAxDeepLink('https://example.com', '/ax', -1, 'bad'), 'https://example.com/ax');
  assert.equal(buildAxDeepLink('https://example.com', '/ax', 3, 'bad'), 'https://example.com/ax');
  assert.equal(buildAxDeepLink('https://example.com', '/ax', '1', 'bad'), 'https://example.com/ax?tab=1');
  assert.equal(buildAxDeepLink('https://example.com', '/ax', 99, 'mcp.json'), 'https://example.com/ax?spec=mcp.json');
  assert.equal(buildAxDeepLink(null, null, 0, 'ai.txt'), '?tab=0&spec=ai.txt');
});

test('compileAxBundle produces deterministic 100/A+ contracts and honors custom config flags and normalization', () => {
  const defaultA = compileAxBundle();
  const defaultB = compileAxBundle(DEFAULT_AX_COMPILER_CONFIG);

  assert.equal(typeof defaultA.generatedAt, 'string');
  assert.ok(!Number.isNaN(Date.parse(defaultA.generatedAt)), 'generatedAt should be valid ISO date');
  assert.deepEqual(defaultA.files, defaultB.files);
  assert.deepEqual(defaultA.summaries, defaultB.summaries);
  assert.equal(defaultA.totalBytes, defaultB.totalBytes);
  assert.equal(defaultA.totalEstimatedTokens, defaultB.totalEstimatedTokens);

  const expectedFilenames = [
    'llms.txt',
    'ai.txt',
    'robots.txt',
    '.well-known/mcp.json',
    '.well-known/agent.json',
    'schema-graph.jsonld',
  ];
  assert.deepEqual(Object.keys(defaultA.files), expectedFilenames);
  assert.equal(defaultA.summaries.length, 6);
  for (const summary of defaultA.summaries) {
    assert.equal(summary.valid, true, `${summary.filename} valid`);
    assert.equal(summary.score, 100, `${summary.filename} score`);
    assert.equal(summary.grade, 'A+', `${summary.filename} grade`);
  }
  assert.equal(
    defaultA.totalBytes,
    defaultA.summaries.reduce((acc, s) => acc + s.bytes, 0)
  );
  assert.equal(
    defaultA.totalEstimatedTokens,
    defaultA.summaries.reduce((acc, s) => acc + s.estimatedTokens, 0)
  );
  // Default config has empty solanaWallet -> no Solana Tip Address line in llms.txt
  assert.doesNotMatch(defaultA.files['llms.txt'], /Solana Tip Address/);

  // Custom configuration: search-only policy, closed access, solanaWallet, trailing slashes, symbol-only siteName
  const custom = compileAxBundle({
    siteName: '!!!',
    tagline: 'Custom zero-egress workstation bundle.',
    canonicalUrl: 'https://custom.example.org///',
    creatorUrl: 'https://creator.example.org/',
    creatorHandle: '@alice',
    contactEmail: 'alice@example.org',
    version: '3.1.4',
    toolCount: -5,
    workstationCount: 12,
    crawlerPolicy: 'search-only',
    openAccess: false,
    capabilities: [],
    solanaWallet: 'SolanaWalletAddr123',
  });

  // Trailing slashes stripped
  assert.match(custom.files['llms.txt'], /Canonical URL: https:\/\/custom\.example\.org\n/);
  assert.equal(custom.files['llms.txt'].includes('custom.example.org//'), false);
  // Solana wallet included & non-open-access policy reflected
  assert.match(custom.files['llms.txt'], /Solana Tip Address: `SolanaWalletAddr123`/);
  assert.match(custom.files['llms.txt'], /Documented licensing terms on canonical domain\./);
  // search-only disables training in ai.txt and restricts GPTBot /private/ in robots.txt
  assert.match(custom.files['ai.txt'], /Allow-Training: no/);
  assert.match(custom.files['robots.txt'], /User-agent: GPTBot\nDisallow: \/private\//);
  assert.match(custom.files['robots.txt'], /User-agent: ClaudeBot\nAllow: \//);

  // Symbol-only siteName falls back to slug 'sovereign-site', negative toolCount clamped to 0
  const mcp = JSON.parse(custom.files['.well-known/mcp.json']);
  assert.equal(mcp.name, 'sovereign-site-mcp');
  assert.equal(mcp.author.name, 'alice');
  assert.equal(mcp.pricing, 'See homepage');
  assert.match(mcp.description, /0 free open-access tools and 12 workstations/);

  // Empty capabilities falls back to defaults; openAccess false reflected
  const agent = JSON.parse(custom.files['.well-known/agent.json']);
  assert.equal(agent.pricing, 'custom');
  assert.equal(agent.capabilities.openAccess, false);
  assert.equal(agent.capabilities.instantCheckout, false);
  assert.deepEqual(agent.capabilities.declared, DEFAULT_AX_COMPILER_CONFIG.capabilities);

  // All 6 custom compiled artifacts validate as valid A+
  for (const summary of custom.summaries) {
    assert.equal(summary.valid, true, `custom ${summary.filename} valid`);
    assert.equal(summary.score, 100, `custom ${summary.filename} score`);
    assert.equal(summary.grade, 'A+', `custom ${summary.filename} grade`);
  }

  // Changing workstationCount while retaining default tagline (mentions 45 workstations) triggers drift penalty (-12)
  const driftBundle = compileAxBundle({ workstationCount: 12 });
  const llmsSummary = driftBundle.summaries.find((s) => s.filename === 'llms.txt');
  assert.equal(llmsSummary.valid, true);
  assert.equal(llmsSummary.score, 88);
  assert.equal(llmsSummary.grade, 'A');
});
